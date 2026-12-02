import {
  authenticatedUser,
  handleOptions,
  jsonResponse,
  readJson,
  serviceClient,
} from "../_shared/supabase.ts";
import { JekoPaymentLinkCreationError, JekoPaymentProvider } from "../_shared/payment-provider.ts";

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
    if (claim.state === "reconcile_required") {
      return jsonResponse({
        error: "Plusieurs tentatives de paiement sont en attente pour cette commande. Vérifie leur statut avant toute reprise.",
      }, 409);
    }
    if (claim.state === "in_progress") {
      return jsonResponse({ state: "creating", message: "Le lien de paiement est en préparation. Réessaie dans quelques instants." }, 202);
    }

    if (claim.state === "existing" || claim.state === "failed_existing") {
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
        || existingLink.storeId !== storeId
        || existingLink.amount.amount !== fixedAmountCents
        || existingLink.amount.currency !== currency
        || existingLink.allowMultiplePayments !== false
      ) {
        console.error("Stored Jèko payment link failed availability validation.");
        return jsonResponse({ error: "Les détails du lien de paiement ne correspondent plus à la commande." }, 502);
      }
      if (existingLink.canReceivePayments !== true) {
        return jsonResponse({
          state: "unavailable",
          message: "Jèko indique que ce lien ne peut plus recevoir de paiement. Il peut déjà avoir été utilisé; la commande reste en attente de confirmation vérifiée.",
        });
      }
      if (claim.state === "failed_existing") {
        const { data: resumed, error: resumeError } = await client.rpc("resume_jeko_payment", {
          p_payment_id: claim.payment_id,
        });
        if (resumeError) {
          console.error("Failed Jèko payment could not be resumed:", resumeError.message);
          return jsonResponse({ error: "Le paiement a changé d’état. Vérifie la commande avant de réessayer." }, 503);
        }
        if (resumed?.state === "already_paid") return jsonResponse({ state: "paid" }, 409);
        if (resumed?.state === "cancelled") return jsonResponse({ error: "Cette commande a été annulée." }, 409);
        if (resumed?.state !== "resumed") {
          return jsonResponse({
            state: "creating",
            message: "Le statut du paiement a changé pendant sa vérification. Vérifie la commande avant de réessayer.",
          }, 202);
        }
      }
      return jsonResponse({ state: "ready", payment_url: existingLink.link });
    }

    let link;
    try {
      link = await provider.createPaymentLink("Carte digitale personnalisée DigiCart", fixedAmountCents, currency);
    } catch (error) {
      console.error("Jèko payment-link request failed:", error);
      if (error instanceof JekoPaymentLinkCreationError && error.definitivelyRejected) {
        const { error: failError } = await client.rpc("fail_jeko_payment_creation", {
          p_payment_id: claim.payment_id,
          p_failure_code: `jeko_http_${error.status}`,
        });
        if (failError) {
          console.error("Definitive Jèko rejection could not be recorded:", failError.message);
          return jsonResponse({
            state: "creating",
            message: "Jèko a refusé la demande, mais son résultat n’a pas pu être enregistré. Ne relance pas le paiement; réessaie après vérification.",
          }, 503);
        }
        return jsonResponse({
          state: "failed",
          message: "Jèko a refusé la création du lien. Tu peux réessayer sur cette même commande.",
        }, 502);
      }

      return jsonResponse({
        state: "creating",
        message: "La réponse de Jèko est incertaine. Ne relance pas une nouvelle création; le statut sera vérifié avant toute reprise.",
      }, 503);
    }

    const { data: saved, error: saveError } = await client.rpc("complete_jeko_payment_creation", {
      p_payment_id: claim.payment_id,
      p_payment_link_id: link.id,
      p_payment_url: link.link,
    });
    if (saveError || saved !== true) {
      console.error("Jèko payment-link persistence failed:", saveError?.message || "claim no longer active");
      return jsonResponse({
        state: "creating",
        message: "Jèko a peut-être créé le lien, mais son association à la commande doit être vérifiée. Ne paie pas avant cette vérification.",
      }, 503);
    }

    if (
      link.amount.amount !== fixedAmountCents
      || link.amount.currency !== currency
      || link.allowMultiplePayments !== false
    ) {
      console.error("Jèko payment-link response failed validation.");
      return jsonResponse({
        state: "unavailable",
        message: "Les détails du lien Jèko ne correspondent pas à la commande. Aucun lien ne sera affiché; une vérification est nécessaire.",
      }, 502);
    }

    if (link.canReceivePayments !== true) {
      return jsonResponse({
        state: "unavailable",
        message: "Jèko indique que ce lien ne peut pas recevoir de paiement. Il ne sera pas affiché et aucune seconde tentative ne sera créée automatiquement.",
      });
    }

    return jsonResponse({ state: "ready", payment_url: link.link });
  } catch (error) {
    console.error("Unexpected create-jeko-payment error:", error);
    return jsonResponse({ error: "Une erreur temporaire empêche de préparer le paiement." }, 500);
  }
});
