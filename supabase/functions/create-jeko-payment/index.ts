import {
  authenticatedUser,
  handleOptions,
  jsonResponse,
  readJson,
  serviceClient,
} from "../_shared/supabase.ts";
import { JekoPaymentProvider } from "../_shared/payment-provider.ts";

const fixedAmountCents = 70000;
const currency = "XOF";

Deno.serve(async (request: Request) => {
  const options = handleOptions(request);
  if (options) return options;
  if (request.method !== "POST") return jsonResponse({ error: "Méthode non autorisée." }, 405);

  try {
    const user = await authenticatedUser(request);
    if (!user) return jsonResponse({ error: "Session invalide. Recharge la page et réessaie." }, 401);

    let body: Record<string, unknown>;
    try {
      body = await readJson(request, 16_000);
    } catch {
      return jsonResponse({ error: "La demande de paiement est invalide." }, 400);
    }
    const orderId = typeof body.order_id === "string" ? body.order_id : "";
    if (!/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(orderId)) {
      return jsonResponse({ error: "La commande n’est pas reconnue." }, 400);
    }

    const client = serviceClient();
    const provider = new JekoPaymentProvider();
    const storeId = provider.storeId;
    const claimId = crypto.randomUUID();
    const { data: claim, error: claimError } = await client.rpc("claim_jeko_payment", {
      p_order_id: orderId,
      p_owner_id: user.id,
      p_payment_id: claimId,
      p_store_id: storeId,
    });

    if (claimError) {
      console.error("Jèko payment claim failed:", claimError.message);
      return jsonResponse({ error: "Le paiement ne peut pas être préparé pour le moment." }, 500);
    }
    if (claim.state === "not_found") return jsonResponse({ error: "Cette commande n’existe pas." }, 404);
    if (claim.state === "already_paid") return jsonResponse({ state: "paid" }, 409);
    if (claim.state === "cancelled") return jsonResponse({ error: "Cette commande a été annulée." }, 409);
    if (claim.state === "in_progress") {
      return jsonResponse({ state: "creating", message: "Le lien de paiement est en préparation. Réessaie dans quelques instants." }, 202);
    }

    if (claim.state === "existing") {
      if (!claim.payment_link_id || !claim.payment_url) {
        return jsonResponse({ state: "pending", message: "Le paiement est en cours de vérification." }, 202);
      }
      let existingLink;
      try {
        existingLink = await provider.getPaymentLink(claim.payment_link_id);
      } catch (error) {
        console.error("Jèko payment-link status request failed:", error);
        return jsonResponse({ error: "Le statut du lien de paiement ne peut pas être vérifié. Réessaie plus tard." }, 503);
      }
      if (
        existingLink.id !== claim.payment_link_id
        || existingLink.amount.amount !== fixedAmountCents
        || existingLink.amount.currency !== currency
        || existingLink.allowMultiplePayments !== false
      ) {
        console.error("Stored Jèko payment link failed availability validation.");
        return jsonResponse({ error: "Les détails du lien de paiement ne correspondent plus à la commande." }, 502);
      }
      if (existingLink.canReceivePayments !== true) {
        return jsonResponse({ state: "pending", message: "Nous vérifions la réception du paiement. Cette page sera mise à jour automatiquement." }, 202);
      }
      return jsonResponse({ state: "ready", payment_url: claim.payment_url });
    }

    let link;
    try {
      link = await provider.createPaymentLink("Carte digitale personnalisée DigiCart", fixedAmountCents, currency);
    } catch (error) {
      await client.rpc("fail_jeko_payment_creation", {
        p_payment_id: claim.payment_id,
        p_failure_code: error instanceof Error ? error.message : "provider_error",
      });
      console.error("Jèko payment-link request failed:", error);
      return jsonResponse({ error: "Jèko n’a pas pu confirmer le lien de paiement. Aucun paiement n’a été déclaré réussi." }, 502);
    }

    if (
      link.amount.amount !== fixedAmountCents
      || link.amount.currency !== currency
      || link.allowMultiplePayments !== false
      || link.canReceivePayments !== true
    ) {
      await client.rpc("fail_jeko_payment_creation", {
        p_payment_id: claim.payment_id,
        p_failure_code: "provider_response_mismatch",
      });
      console.error("Jèko payment-link response failed validation.");
      return jsonResponse({ error: "Les détails du lien de paiement ne correspondent pas aux paramètres attendus." }, 502);
    }

    const { data: saved, error: saveError } = await client.rpc("complete_jeko_payment_creation", {
      p_payment_id: claim.payment_id,
      p_payment_link_id: link.id,
      p_payment_url: link.link,
    });
    if (saveError || saved !== true) {
      console.error("Jèko payment-link persistence failed:", saveError?.message || "claim no longer active");
      return jsonResponse({ error: "Le lien a été créé mais ne peut pas être associé à la commande. Contacte l’assistance avant de payer." }, 500);
    }

    return jsonResponse({ state: "ready", payment_url: link.link });
  } catch (error) {
    console.error("Unexpected create-jeko-payment error:", error);
    return jsonResponse({ error: "Une erreur temporaire empêche de préparer le paiement." }, 500);
  }
});
