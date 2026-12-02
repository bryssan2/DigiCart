# Supabase, Jèko et publication

## Architecture

- The static pages use Supabase Anonymous Auth in the background. The browser only receives the project URL and publishable/anon key; never put the service-role key or Jèko secrets in browser code.
- `create-card-order` stores the card and the fixed-price order for the authenticated anonymous user.
- `create-jeko-payment` claims one active payment attempt per order and uses the `PaymentProvider` interface with its Jèko adapter. The amount is fixed to 70,000 XOF minor units (700 FCFA).
- `jeko-webhook` is the only code path that marks an order paid and publishes its card. It verifies the lowercase-hex HMAC-SHA256 signature against the exact raw request body.
- `get-order-status` only returns a command to its owning anonymous session. `get-card` returns a minimal public card payload only while the card is published and within its 30-day access window.
- Photos are kept in a private `digicart-card-photos` bucket. Public card reads use short-lived signed photo URLs.
- Browser access to application tables is revoked. Edge Functions use the service-role key server-side; never expose that key.

## Order and payment states

Order progression:

`draft -> pending_payment -> paid -> published`

Failure paths:

`pending_payment -> failed`

`draft | pending_payment -> cancelled`

Payment progression:

`creating -> pending -> paid`

Failure paths:

`creating | pending -> failed | cancelled`

After a signed failed transaction, a `failed` attempt that already has a Jèko link may return to `pending` only after that same link is revalidated as payable; it is not replaced with a second active link.

Only a signed, matched `TRANSACTION_COMPLETED` webhook with `transactionType=payment`, `status=success`, the expected store, payment link, 70,000 amount and XOF currency can publish a card. Duplicate transaction IDs are idempotent. An error or absent webhook is never interpreted as a successful payment. Jèko documents that failed payments do not emit `TRANSACTION_COMPLETED`; such attempts may remain pending and require reconciliation.

`get-order-status` never returns a stored payment URL. The sender must request the payment action, and `create-jeko-payment` rechecks the link with Jèko before returning its current URL. The browser hides the URL while checking and revalidates it when returning to the tab.

An expired/closed single-use link cannot yet be safely distinguished from a link already used for payment: the documented `GET /partner_api/payment_links/{id}` response exposes `canReceivePayments`, but no reason/status field, while a completed single-use payment also makes the link unavailable. DigiCart therefore hides an unavailable link and waits for verified reconciliation; it must not automatically create a replacement based only on `canReceivePayments=false`. After a confirmed failed transaction, DigiCart reuses that same link only if Jèko still reports it payable. A fresh link is allowed after a definitive Jèko creation rejection, when the failed attempt has no external link.

Network errors, timeouts, 5xx responses, and malformed successful responses do not prove that link creation failed. The payment attempt remains `creating` and blocks another creation until reconciled, avoiding concurrent duplicate links. The additive recovery migration also uses a consistent order-then-payment row-locking sequence across creation and webhook processing. If Jèko provides a payment-link status endpoint that distinguishes expired from completed, this recovery path can be extended safely.

The public token is 256 random bits and contains no customer details. Expiry is set once to 30 days after the first valid payment. Photo objects are not automatically deleted at expiry.

## Local configuration

1. Enable **Anonymous Sign-Ins** in the Supabase project's Auth settings.
2. Put the project's publishable/anon key in `scripts/supabase-config.js`, replacing the explicit `REPLACE_...` placeholder. This key is intended for browser use; do not put a service-role key there.
3. Keep `JEKO_API_KEY`, `JEKO_API_KEY_ID`, `JEKO_STORE_ID` and `JEKO_WEBHOOK_SECRET` in Supabase Edge Function secrets. Do not copy their values into the repository.
4. Keep the Supabase service-role and anonymous/public keys in their intended server/browser configuration respectively.

## Database deployment

The user-reported read-only table inventory returned zero application tables. The migration creates the initial DigiCart schema and a private photo bucket. Review the migration before applying it:

```powershell
supabase link --project-ref hoypzbwhgpoqutmxeopa
supabase db push --dry-run
supabase db push
```

For the payment-retry correction, review the additive migration `20261202135500_jeko_payment_retry_safety.sql`. It replaces payment RPC function bodies and does not drop tables or delete existing rows. The user reports it has been applied remotely; confirm its status with `supabase migration list --linked` before applying pending migrations.

For the permissions correction, review `20261202145700_supabase_permissions_hardening.sql`. It depends on the retry migration because it grants/revokes the `resume_jeko_payment` RPC. It revokes direct access to DigiCart tables and RPCs from `PUBLIC`, `anon`, and `authenticated`; Edge Functions continue using `service_role`. It does not alter `storage.objects`, `storage.buckets`, or any Storage policy: the migration role is not the owner of `storage.objects`, and the initial migration created `digicart-card-photos` with `public = false`. The failed migration attempt did not complete; verify the bucket remains private and inspect the existing Storage RLS/policies separately. Do not retry SQL that alters Storage RLS or drops/replaces existing Storage policies under this migration role.

The initial migration creates no sequences or views. Its four application tables have RLS enabled and no table policies, and it explicitly revokes table grants from `anon` and `authenticated`; the additive permissions migration also revokes `PUBLIC`. Its five `SECURITY DEFINER` RPCs pin `search_path` to `public, pg_temp`, explicitly revoke execution from `PUBLIC`, `anon`, and `authenticated`, and grant execution to `service_role`. The retry migration applies the same function ACL pattern to its replacement RPCs and the new resume RPC. Function owners and effective remote ACLs cannot be established from local migration text; inspect them with the read-only queries below after connecting to the project.

Read-only remote permission checks:

```sql
select role_name, object_name, privilege_name, has_privilege
from (
  select roles.role_name, objects.object_name, privileges.privilege_name,
    has_table_privilege(roles.role_name, objects.object_name, privileges.privilege_name) as has_privilege
  from (values ('anon'), ('authenticated'), ('service_role')) as roles(role_name)
  cross join (values
    ('public.cards'), ('public.orders'), ('public.payments'), ('public.webhook_events')
  ) as objects(object_name)
  cross join (values
    ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE'),
    ('TRUNCATE'), ('REFERENCES'), ('TRIGGER')
  ) as privileges(privilege_name)
) as effective_table_privileges
order by role_name, object_name, privilege_name;

select c.relname as table_name,
  c.relrowsecurity as rls_enabled,
  c.relforcerowsecurity as rls_forced,
  has_table_privilege('anon', c.oid, 'SELECT') as anon_has_select,
  has_table_privilege('authenticated', c.oid, 'SELECT') as authenticated_has_select,
  has_table_privilege('service_role', c.oid, 'SELECT') as service_role_has_select
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in ('cards', 'orders', 'payments', 'webhook_events')
  and c.relkind in ('r', 'p')
order by c.relname;

select schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename in ('cards', 'orders', 'payments', 'webhook_events')
order by tablename, policyname;

select p.oid::regprocedure as function_name,
  pg_get_userbyid(p.proowner) as function_owner,
  p.prosecdef as security_definer,
  p.proconfig as function_settings,
  has_function_privilege('anon', p.oid, 'EXECUTE') as anon_can_execute,
  has_function_privilege('authenticated', p.oid, 'EXECUTE') as authenticated_can_execute,
  has_function_privilege('service_role', p.oid, 'EXECUTE') as service_role_can_execute
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in (
    'create_digicart_order', 'claim_jeko_payment', 'resume_jeko_payment',
    'complete_jeko_payment_creation', 'fail_jeko_payment_creation',
    'process_jeko_transaction'
  )
order by function_name;

select id, name, public, file_size_limit, allowed_mime_types
from storage.buckets
where id = 'digicart-card-photos';

select policyname, permissive, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'storage'
  and tablename = 'objects'
order by policyname;

select c.relname as table_name,
  c.relrowsecurity as rls_enabled,
  has_table_privilege('anon', c.oid, 'SELECT') as anon_has_select,
  has_table_privilege('authenticated', c.oid, 'SELECT') as authenticated_has_select,
  has_table_privilege('service_role', c.oid, 'SELECT') as service_role_has_select
from pg_class c
where c.oid in ('storage.objects'::regclass, 'storage.buckets'::regclass);

select schemaname, sequencename
from pg_sequences
where schemaname = 'public';

select table_schema, table_name
from information_schema.views
where table_schema = 'public';
```

The four DigiCart tables should report no policies and RLS enabled. In the first query, `anon` and `authenticated` should have no table privileges; `service_role` must retain the privileges needed by the Edge Functions. The function query should show no anon/authenticated execution and service-role execution for each RPC. The bucket must report `public = false`. Check the reported `storage.objects` RLS state and review every existing Storage policy. The platform normally manages RLS on `storage.objects`; if it is unexpectedly disabled or direct bucket access is too broad, use an authorized Supabase owner/admin workflow after review rather than adding an `ALTER TABLE` or policy operation to this migration. Test upload, compensation delete, and a signed photo URL after the permissions migration. `has_*_privilege` reports effective SQL grants including grants inherited through `PUBLIC`, but it does not simulate row-level security.

To apply pending migrations later, inspect the linked migration history and dry-run first. The user reports that `20261202135500_jeko_payment_retry_safety.sql` has been applied and that the permissions migration failed. Verify the remote migration history shows the retry migration applied and the permissions migration pending before proceeding:

```powershell
supabase migration list --linked
supabase db push --dry-run
supabase db push
```

Proceed with `db push` only after confirming the dry-run includes only the expected pending permissions migration and no unexpected changes. `db push` applies all pending migrations; it is not a command to selectively apply one migration. No Edge Function deployment is included in these commands.

The migration intentionally fails rather than overwriting a bucket with the same name if that bucket already exists. Inspect the Storage bucket configuration before retrying in that case.

## Edge Function deployment

The webhook and public card lookup disable JWT verification in `config.toml`; both verify their own access requirements (signature or unguessable published-card token). The order and payment functions require a valid Supabase access token.

```powershell
supabase functions deploy create-card-order
supabase functions deploy create-jeko-payment
supabase functions deploy get-order-status
supabase functions deploy get-card --no-verify-jwt
supabase functions deploy jeko-webhook --no-verify-jwt
```

The expected webhook endpoint after deployment is:

`https://hoypzbwhgpoqutmxeopa.supabase.co/functions/v1/jeko-webhook`

Only after deploying and verifying this endpoint, update the webhook URL in the Jèko `DigiCart test` store. Retain the old webhook until the new endpoint is ready. If Jèko rotates the webhook secret, update `JEKO_WEBHOOK_SECRET` in Supabase Edge Function secrets without disclosing it.

## Validation and release gate

- Before production, run SQL migration checks and Edge Function checks in a linked Supabase project.
- Test valid/invalid webhook signatures, duplicate delivery, wrong store, wrong payment-link ID, wrong amount/currency, pending/error/success payloads, and card expiry.
- Verify that Anonymous Sign-Ins are enabled, the webhook reaches the deployed function, and the function logs contain no secrets or full personal payloads.
- The `card.html` image download currently loads `html-to-image` from jsDelivr at download time and renders in the recipient's browser. The browser does not upload the image to that CDN; verify font, SVG, photo CORS, and model fidelity on real devices before treating export as fully validated.
- A fresh anonymous session cannot see an order owned by an earlier anonymous session. If the browser loses its stored refresh token, the sender may lose access to that order; public links already issued remain independent. Evaluate an explicit recovery mechanism before production.
- Do not perform a real payment without separate explicit approval.

## Current status

The retry-safety and permissions corrections in this worktree are local only; no remote migration, function, secret, Auth setting, webhook, or payment was changed for this task. The user previously reported that the initial migration and five Edge Functions were deployed and that the Jèko secrets/webhook were configured. The current environment does not have the Supabase CLI, Deno, Node.js, npm, or a PostgreSQL client, so database, effective-ACL, Storage, Edge Function, integration, signed-photo-URL, and real-payment checks have not been run here.
