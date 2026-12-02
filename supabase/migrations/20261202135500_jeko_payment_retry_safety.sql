create or replace function public.claim_jeko_payment(
  p_order_id uuid,
  p_owner_id uuid,
  p_payment_id uuid,
  p_store_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order public.orders%rowtype;
  v_payment public.payments%rowtype;
  v_active_count integer;
begin
  select * into v_order
  from public.orders
  where id = p_order_id and owner_id = p_owner_id
  for update;

  if not found then
    return jsonb_build_object('state', 'not_found');
  end if;

  if v_order.status in ('paid', 'published') then
    return jsonb_build_object('state', 'already_paid');
  end if;

  if v_order.status = 'cancelled' then
    return jsonb_build_object('state', 'cancelled');
  end if;

  select count(*) into v_active_count
  from public.payments
  where order_id = p_order_id
    and provider = 'jeko'
    and status in ('creating', 'pending');

  if v_active_count > 1 then
    return jsonb_build_object('state', 'reconcile_required');
  end if;

  if v_active_count = 1 then
    select * into v_payment
    from public.payments
    where order_id = p_order_id
      and provider = 'jeko'
      and status in ('creating', 'pending')
    order by created_at desc
    limit 1
    for update;
  end if;

  if v_active_count = 1 and v_payment.status = 'creating' then
    return jsonb_build_object('state', 'in_progress');
  end if;

  if v_active_count = 1 and v_payment.status = 'pending' then
    if v_payment.provider_payment_link_id is null or v_payment.payment_url is null then
      return jsonb_build_object('state', 'in_progress');
    end if;
    return jsonb_build_object(
      'state', 'existing',
      'payment_id', v_payment.id,
      'payment_link_id', v_payment.provider_payment_link_id,
      'payment_url', v_payment.payment_url
    );
  end if;

  select * into v_payment
  from public.payments
  where order_id = p_order_id
    and provider = 'jeko'
    and status = 'failed'
    and provider_payment_link_id is not null
    and provider_transaction_id is not null
  order by created_at desc
  limit 1
  for update;

  if found then
    return jsonb_build_object(
      'state', 'failed_existing',
      'payment_id', v_payment.id,
      'payment_link_id', v_payment.provider_payment_link_id,
      'payment_url', v_payment.payment_url
    );
  end if;

  insert into public.payments (id, order_id, provider, store_id)
  values (p_payment_id, p_order_id, 'jeko', p_store_id);

  update public.orders
  set status = 'pending_payment', updated_at = now()
  where id = p_order_id;

  return jsonb_build_object('state', 'claimed', 'payment_id', p_payment_id);
end;
$$;

create or replace function public.resume_jeko_payment(p_payment_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order_id uuid;
  v_order_status text;
begin
  select order_id into v_order_id
  from public.payments
  where id = p_payment_id;

  if not found then
    return jsonb_build_object('state', 'not_found');
  end if;

  select status into v_order_status
  from public.orders
  where id = v_order_id
  for update;

  if not found then
    return jsonb_build_object('state', 'not_found');
  end if;

  if v_order_status in ('paid', 'published') then
    return jsonb_build_object('state', 'already_paid');
  end if;

  if v_order_status = 'cancelled' then
    return jsonb_build_object('state', 'cancelled');
  end if;

  update public.payments
  set status = 'pending',
      failure_code = null,
      updated_at = now()
  where id = p_payment_id
    and status = 'failed'
    and provider_payment_link_id is not null
    and provider_transaction_id is not null;

  if not found then
    return jsonb_build_object('state', 'changed');
  end if;

  update public.orders
  set status = 'pending_payment', updated_at = now()
  where id = v_order_id;

  return jsonb_build_object('state', 'resumed');
end;
$$;

create or replace function public.complete_jeko_payment_creation(
  p_payment_id uuid,
  p_payment_link_id text,
  p_payment_url text
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order_id uuid;
  v_order_status text;
begin
  select order_id into v_order_id
  from public.payments
  where id = p_payment_id;

  if not found then
    return false;
  end if;

  select status into v_order_status
  from public.orders
  where id = v_order_id
  for update;

  if not found then
    return false;
  end if;

  if v_order_status in ('paid', 'published', 'cancelled') then
    update public.payments
    set provider_payment_link_id = p_payment_link_id,
        payment_url = p_payment_url,
        status = 'failed',
        failure_code = case
          when v_order_status = 'cancelled' then 'order_cancelled_during_link_creation'
          else 'order_paid_during_link_creation'
        end,
        updated_at = now()
    where id = p_payment_id and status = 'creating';
    return false;
  end if;

  update public.payments
  set provider_payment_link_id = p_payment_link_id,
      payment_url = p_payment_url,
      status = 'pending',
      failure_code = null,
      updated_at = now()
  where id = p_payment_id and status = 'creating';

  return found;
end;
$$;

create or replace function public.fail_jeko_payment_creation(
  p_payment_id uuid,
  p_failure_code text
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order_id uuid;
  v_updated_order_id uuid;
begin
  select order_id into v_order_id
  from public.payments
  where id = p_payment_id;

  if not found then
    return;
  end if;

  perform 1
  from public.orders
  where id = v_order_id
  for update;

  update public.payments
  set status = 'failed',
      failure_code = left(coalesce(p_failure_code, 'provider_error'), 80),
      updated_at = now()
  where id = p_payment_id and status = 'creating'
  returning order_id into v_updated_order_id;

  if v_updated_order_id is not null
    and not exists (
      select 1 from public.payments
      where order_id = v_order_id and status in ('creating', 'pending', 'paid')
    )
  then
    update public.orders
    set status = 'failed', updated_at = now()
    where id = v_order_id and status = 'pending_payment';
  end if;
end;
$$;

create or replace function public.process_jeko_transaction(
  p_transaction_id text,
  p_event_name text,
  p_payment_link_id text,
  p_store_id text,
  p_amount_cents integer,
  p_currency text,
  p_transaction_type text,
  p_transaction_status text,
  p_payload jsonb,
  p_public_token text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_event_id uuid;
  v_payment public.payments%rowtype;
  v_order public.orders%rowtype;
  v_card public.cards%rowtype;
begin
  insert into public.webhook_events (
    provider, provider_event_id, event_name, payment_link_id,
    store_id, amount_cents, currency, transaction_type, transaction_status, payload
  ) values (
    'jeko', p_transaction_id, p_event_name, p_payment_link_id,
    p_store_id, p_amount_cents, p_currency, p_transaction_type, p_transaction_status,
    coalesce(p_payload, '{}'::jsonb)
  )
  on conflict (provider, provider_event_id) do update
    set attempts = public.webhook_events.attempts + 1,
        processing_error = null
    where public.webhook_events.processed_at is null
  returning id into v_event_id;

  if v_event_id is null then
    return jsonb_build_object('state', 'duplicate');
  end if;

  select * into v_payment
  from public.payments
  where provider = 'jeko' and provider_payment_link_id = p_payment_link_id;

  if not found then
    update public.webhook_events
    set processing_error = 'payment_link_not_found'
    where id = v_event_id;
    return jsonb_build_object('state', 'retry', 'reason', 'payment_link_not_found');
  end if;

  select * into v_order
  from public.orders
  where id = v_payment.order_id
  for update;

  if not found then
    update public.webhook_events
    set processed_at = now(), processing_error = 'order_not_found'
    where id = v_event_id;
    return jsonb_build_object('state', 'rejected', 'reason', 'order_not_found');
  end if;

  select * into v_payment
  from public.payments
  where id = v_payment.id
  for update;

  if not found then
    update public.webhook_events
    set processing_error = 'payment_not_found'
    where id = v_event_id;
    return jsonb_build_object('state', 'retry', 'reason', 'payment_not_found');
  end if;

  if p_transaction_type <> 'payment' then
    update public.webhook_events set processed_at = now() where id = v_event_id;
    return jsonb_build_object('state', 'ignored', 'reason', 'not_a_payment');
  end if;

  if p_store_id is distinct from v_payment.store_id
    or p_amount_cents is distinct from v_payment.amount_cents
    or p_currency is distinct from v_payment.currency
  then
    update public.webhook_events
    set processed_at = now(), processing_error = 'payment_details_mismatch'
    where id = v_event_id;
    return jsonb_build_object('state', 'rejected', 'reason', 'payment_details_mismatch');
  end if;

  if p_transaction_status = 'pending' then
    update public.webhook_events set processed_at = now() where id = v_event_id;
    return jsonb_build_object('state', 'pending');
  end if;

  if p_transaction_status not in ('success', 'error') then
    update public.webhook_events
    set processed_at = now(), processing_error = 'unsupported_transaction_status'
    where id = v_event_id;
    return jsonb_build_object('state', 'ignored', 'reason', 'unsupported_status');
  end if;

  if p_transaction_status = 'error' then
    update public.payments
    set status = 'failed',
        provider_transaction_id = coalesce(provider_transaction_id, p_transaction_id),
        updated_at = now()
    where id = v_payment.id and status <> 'paid';

    if not exists (
      select 1 from public.payments
      where order_id = v_order.id and status in ('creating', 'pending', 'paid')
    ) then
      update public.orders
      set status = 'failed', updated_at = now()
      where id = v_order.id and status not in ('paid', 'published', 'cancelled');
    end if;

    update public.webhook_events set processed_at = now() where id = v_event_id;
    return jsonb_build_object('state', 'failed');
  end if;
  if v_order.status in ('paid', 'published') then
    update public.payments
    set status = 'failed',
        failure_code = 'order_paid_before_this_payment',
        updated_at = now()
    where id = v_payment.id and status in ('creating', 'pending');

    update public.webhook_events
    set processed_at = now(), processing_error = 'multiple_successful_payments_for_order'
    where id = v_event_id;
    return jsonb_build_object('state', 'duplicate_payment');
  end if;

  select * into v_card
  from public.cards
  where id = v_order.card_id
  for update;

  update public.payments
  set status = 'paid',
      provider_transaction_id = p_transaction_id,
      failure_code = null,
      updated_at = now()
  where id = v_payment.id;

  update public.payments
  set status = 'failed',
      failure_code = 'superseded_by_confirmed_payment',
      updated_at = now()
  where order_id = v_order.id
    and id <> v_payment.id
    and status in ('creating', 'pending');

  update public.cards
  set status = 'published',
      public_token = coalesce(public_token, p_public_token),
      published_at = coalesce(published_at, now()),
      expires_at = coalesce(expires_at, now() + interval '30 days'),
      updated_at = now()
  where id = v_card.id;

  update public.orders
  set status = 'paid', updated_at = now()
  where id = v_order.id;

  update public.orders
  set status = 'published', updated_at = now()
  where id = v_order.id;

  update public.webhook_events set processed_at = now() where id = v_event_id;
  return jsonb_build_object(
    'state', 'published',
    'card_id', v_card.id,
    'expires_at', coalesce(v_card.expires_at, now() + interval '30 days')
  );
end;
$$;

revoke all on function public.claim_jeko_payment(uuid, uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.resume_jeko_payment(uuid) from public, anon, authenticated;
revoke all on function public.complete_jeko_payment_creation(uuid, text, text) from public, anon, authenticated;
revoke all on function public.fail_jeko_payment_creation(uuid, text) from public, anon, authenticated;
revoke all on function public.process_jeko_transaction(text, text, text, text, integer, text, text, text, jsonb, text) from public, anon, authenticated;

grant execute on function public.claim_jeko_payment(uuid, uuid, uuid, text) to service_role;
grant execute on function public.resume_jeko_payment(uuid) to service_role;
grant execute on function public.complete_jeko_payment_creation(uuid, text, text) to service_role;
grant execute on function public.fail_jeko_payment_creation(uuid, text) to service_role;
grant execute on function public.process_jeko_transaction(text, text, text, text, integer, text, text, text, jsonb, text) to service_role;
