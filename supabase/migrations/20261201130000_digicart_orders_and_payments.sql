create table public.cards (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  recipient_name text not null check (char_length(btrim(recipient_name)) between 1 and 32),
  sender_name text not null check (char_length(btrim(sender_name)) between 1 and 32),
  message text not null check (char_length(btrim(message)) between 1 and 500),
  model_id text not null check (model_id in (
    'pop-party',
    'type-explosion',
    'birthday-magazine',
    'retro-mixtape',
    'memory-book',
    'doodle-love'
  )),
  reveal_mode text not null check (reveal_mode in ('gift', 'cake', 'magical-card')),
  photo_path text,
  status text not null default 'draft' check (status in ('draft', 'published')),
  public_token text unique,
  published_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cards_published_has_access_window check (
    status <> 'published'
    or (public_token is not null and published_at is not null and expires_at is not null)
  )
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  client_request_id uuid not null,
  card_id uuid not null unique references public.cards(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  amount_xof integer not null default 700 check (amount_xof = 700),
  status text not null default 'draft' check (status in (
    'draft',
    'pending_payment',
    'paid',
    'published',
    'failed',
    'cancelled'
  )),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index orders_owner_client_request_idx on public.orders(owner_id, client_request_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null,
  provider_payment_link_id text unique,
  payment_url text,
  store_id text not null,
  amount_cents integer not null default 70000 check (amount_cents = 70000),
  currency text not null default 'XOF' check (currency = 'XOF'),
  status text not null default 'creating' check (status in (
    'creating',
    'pending',
    'paid',
    'failed',
    'cancelled'
  )),
  provider_transaction_id text unique,
  failure_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider = 'jeko'),
  provider_event_id text not null,
  event_name text not null,
  payment_link_id text,
  store_id text,
  amount_cents integer,
  currency text,
  transaction_type text,
  transaction_status text,
  payload jsonb not null default '{}'::jsonb,
  attempts integer not null default 1 check (attempts > 0),
  processed_at timestamptz,
  processing_error text,
  received_at timestamptz not null default now(),
  unique (provider, provider_event_id)
);

create index cards_owner_created_idx on public.cards(owner_id, created_at desc);
create index cards_public_expiry_idx on public.cards(public_token, expires_at) where status = 'published';
create index orders_owner_created_idx on public.orders(owner_id, created_at desc);
create index orders_status_idx on public.orders(status, created_at);
create index payments_order_created_idx on public.payments(order_id, created_at desc);
create index webhook_events_unprocessed_idx on public.webhook_events(received_at) where processed_at is null;

alter table public.cards enable row level security;
alter table public.orders enable row level security;
alter table public.payments enable row level security;
alter table public.webhook_events enable row level security;

revoke all on public.cards, public.orders, public.payments, public.webhook_events from anon, authenticated;
grant all on public.cards, public.orders, public.payments, public.webhook_events to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('digicart-card-photos', 'digicart-card-photos', false, 1048576, array['image/jpeg']);

create or replace function public.create_digicart_order(
  p_card_id uuid,
  p_order_id uuid,
  p_owner_id uuid,
  p_client_request_id uuid,
  p_recipient_name text,
  p_sender_name text,
  p_message text,
  p_model_id text,
  p_reveal_mode text,
  p_photo_path text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.cards (
    id, owner_id, recipient_name, sender_name, message,
    model_id, reveal_mode, photo_path
  ) values (
    p_card_id, p_owner_id, btrim(p_recipient_name), btrim(p_sender_name),
    btrim(p_message), p_model_id, p_reveal_mode, p_photo_path
  );

  insert into public.orders (id, card_id, owner_id, client_request_id)
  values (p_order_id, p_card_id, p_owner_id, p_client_request_id);

  return jsonb_build_object(
    'order_id', p_order_id,
    'card_id', p_card_id,
    'status', 'draft',
    'amount_xof', 700
  );
end;
$$;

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
  v_has_active_payment boolean := false;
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

  select * into v_payment
  from public.payments
  where order_id = p_order_id and status in ('creating', 'pending')
  order by created_at desc
  limit 1
  for update;

  if found
    and v_payment.status = 'creating'
    and v_payment.updated_at < now() - interval '2 minutes'
  then
    update public.payments
    set status = 'failed',
        failure_code = 'creation_timeout',
        updated_at = now()
    where id = v_payment.id;
  elsif found
    and v_payment.status = 'pending'
    and (v_payment.provider_payment_link_id is null or v_payment.payment_url is null)
    and v_payment.updated_at < now() - interval '2 minutes'
  then
    update public.payments
    set status = 'failed',
        failure_code = 'link_persistence_timeout',
        updated_at = now()
    where id = v_payment.id;
  elsif found then
    v_has_active_payment := true;
  end if;

  if v_has_active_payment and v_payment.status = 'pending' then
    return jsonb_build_object(
      'state', 'existing',
      'payment_id', v_payment.id,
      'payment_link_id', v_payment.provider_payment_link_id,
      'payment_url', v_payment.payment_url
    );
  end if;

  if v_has_active_payment and v_payment.status = 'creating' then
    return jsonb_build_object('state', 'in_progress');
  end if;

  insert into public.payments (id, order_id, provider, store_id)
  values (p_payment_id, p_order_id, 'jeko', p_store_id);

  update public.orders
  set status = 'pending_payment', updated_at = now()
  where id = p_order_id;

  return jsonb_build_object('state', 'claimed', 'payment_id', p_payment_id);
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
begin
  update public.payments
  set provider_payment_link_id = p_payment_link_id,
      payment_url = p_payment_url,
      status = 'pending',
      failure_code = null,
      updated_at = now()
  where id = p_payment_id and status = 'creating'
  returning order_id into v_order_id;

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
begin
  update public.payments
  set status = 'failed',
      failure_code = left(coalesce(p_failure_code, 'provider_error'), 80),
      updated_at = now()
  where id = p_payment_id and status = 'creating'
  returning order_id into v_order_id;

  if v_order_id is not null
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
  where provider = 'jeko' and provider_payment_link_id = p_payment_link_id
  for update;

  if not found then
    update public.webhook_events
    set processing_error = 'payment_link_not_found'
    where id = v_event_id;
    return jsonb_build_object('state', 'retry', 'reason', 'payment_link_not_found');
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

  select * into v_order
  from public.orders
  where id = v_payment.order_id
  for update;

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

revoke all on function public.create_digicart_order(uuid, uuid, uuid, uuid, text, text, text, text, text, text) from public, anon, authenticated;
revoke all on function public.claim_jeko_payment(uuid, uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.complete_jeko_payment_creation(uuid, text, text) from public, anon, authenticated;
revoke all on function public.fail_jeko_payment_creation(uuid, text) from public, anon, authenticated;
revoke all on function public.process_jeko_transaction(text, text, text, text, integer, text, text, text, jsonb, text) from public, anon, authenticated;

grant execute on function public.create_digicart_order(uuid, uuid, uuid, uuid, text, text, text, text, text, text) to service_role;
grant execute on function public.claim_jeko_payment(uuid, uuid, uuid, text) to service_role;
grant execute on function public.complete_jeko_payment_creation(uuid, text, text) to service_role;
grant execute on function public.fail_jeko_payment_creation(uuid, text) to service_role;
grant execute on function public.process_jeko_transaction(text, text, text, text, integer, text, text, text, jsonb, text) to service_role;
