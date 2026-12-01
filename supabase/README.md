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

Only a signed, matched `TRANSACTION_COMPLETED` webhook with `transactionType=payment`, `status=success`, the expected store, payment link, 70,000 amount and XOF currency can publish a card. Duplicate transaction IDs are idempotent. An error or absent webhook is never interpreted as a successful payment. Jèko documents that failed payments do not emit `TRANSACTION_COMPLETED`; such attempts may remain pending and require reconciliation.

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

These are local implementation files only. No migration, function, secret, Auth setting, or Jèko webhook has been changed remotely. The current environment does not have the Supabase CLI, Deno, Node.js, npm, or a PostgreSQL client, so deploy, database, TypeScript, integration, and real-payment checks have not been run here.
