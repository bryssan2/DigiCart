revoke all privileges on table
  public.cards,
  public.orders,
  public.payments,
  public.webhook_events
from public, anon, authenticated;

grant all privileges on table
  public.cards,
  public.orders,
  public.payments,
  public.webhook_events
to service_role;

revoke all privileges on function public.create_digicart_order(
  uuid, uuid, uuid, uuid, text, text, text, text, text, text
) from public, anon, authenticated;
revoke all privileges on function public.claim_jeko_payment(
  uuid, uuid, uuid, text
) from public, anon, authenticated;
revoke all privileges on function public.resume_jeko_payment(uuid)
  from public, anon, authenticated;
revoke all privileges on function public.complete_jeko_payment_creation(
  uuid, text, text
) from public, anon, authenticated;
revoke all privileges on function public.fail_jeko_payment_creation(
  uuid, text
) from public, anon, authenticated;
revoke all privileges on function public.process_jeko_transaction(
  text, text, text, text, integer, text, text, text, jsonb, text
) from public, anon, authenticated;

grant execute on function public.create_digicart_order(
  uuid, uuid, uuid, uuid, text, text, text, text, text, text
) to service_role;
grant execute on function public.claim_jeko_payment(
  uuid, uuid, uuid, text
) to service_role;
grant execute on function public.resume_jeko_payment(uuid) to service_role;
grant execute on function public.complete_jeko_payment_creation(
  uuid, text, text
) to service_role;
grant execute on function public.fail_jeko_payment_creation(
  uuid, text
) to service_role;
grant execute on function public.process_jeko_transaction(
  text, text, text, text, integer, text, text, text, jsonb, text
) to service_role;

revoke create on schema public from public, anon, authenticated;
grant usage on schema public to anon, authenticated, service_role;
