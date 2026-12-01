import { authenticatedUser, handleOptions, jsonResponse, readJson, serviceClient } from "../_shared/supabase.ts";

const allowedModels = new Set([
  "pop-party",
  "type-explosion",
  "birthday-magazine",
  "retro-mixtape",
  "memory-book",
  "doodle-love",
]);
const allowedReveals = new Set(["gift", "cake", "magical-card"]);
const photoPattern = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/;

Deno.serve(async (request: Request) => {
  const options = handleOptions(request);
  if (options) return options;
  if (request.method !== "POST") return jsonResponse({ error: "Méthode non autorisée." }, 405);

  try {
    const user = await authenticatedUser(request);
    if (!user) return jsonResponse({ error: "Session invalide. Recharge la page et réessaie." }, 401);

    let body: Record<string, unknown>;
    try {
      body = await readJson(request);
    } catch (error) {
      return jsonResponse({ error: error instanceof Error ? error.message : "La demande est invalide." }, 400);
    }

    const recipient = typeof body.recipient === "string" ? body.recipient.trim() : "";
    const sender = typeof body.sender === "string" ? body.sender.trim() : "";
    const message = typeof body.message === "string" ? body.message.trim() : "";
    const model = typeof body.model === "string" ? body.model : "";
    const reveal = typeof body.reveal === "string" ? body.reveal : "";
    const clientRequestId = typeof body.client_request_id === "string" ? body.client_request_id : "";
    const photo = body.photo === null || body.photo === undefined ? null : body.photo;

    if (!/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(clientRequestId)) {
      return jsonResponse({ error: "La demande de création n’est pas reconnue." }, 400);
    }
    if (!recipient || [...recipient].length > 32) return jsonResponse({ error: "Le prénom de la personne est manquant ou trop long." }, 400);
    if (!sender || [...sender].length > 32) return jsonResponse({ error: "Ton prénom est manquant ou trop long." }, 400);
    if (!message || [...message].length > 500) return jsonResponse({ error: "Le message est manquant ou trop long." }, 400);
    if (!allowedModels.has(model)) return jsonResponse({ error: "Le modèle choisi n’est pas reconnu." }, 400);
    if (!allowedReveals.has(reveal)) return jsonResponse({ error: "Le mode de découverte n’est pas reconnu." }, 400);
    if (photo !== null && (typeof photo !== "string" || photo.length > 1_500_000 || !photoPattern.test(photo))) {
      return jsonResponse({ error: "La photo doit être une image JPEG compressée de 1 Mo maximum." }, 400);
    }

    const client = serviceClient();
    const { data: existingOrder, error: existingOrderError } = await client
      .from("orders")
      .select("id, card_id, status, amount_xof")
      .eq("owner_id", user.id)
      .eq("client_request_id", clientRequestId)
      .maybeSingle();
    if (existingOrderError) {
      console.error("Existing card order lookup failed:", existingOrderError.message);
      return jsonResponse({ error: "La commande ne peut pas être vérifiée pour le moment." }, 500);
    }
    if (existingOrder) return jsonResponse({
      order_id: existingOrder.id,
      card_id: existingOrder.card_id,
      status: existingOrder.status,
      amount_xof: existingOrder.amount_xof,
    });

    const cardId = crypto.randomUUID();
    const orderId = crypto.randomUUID();
    let photoPath: string | null = null;

    if (typeof photo === "string") {
      const base64 = photo.match(photoPattern)?.[1];
      if (!base64) return jsonResponse({ error: "Le fichier photo n’est pas une image JPEG valide." }, 400);
      let binary: string;
      try {
        binary = atob(base64);
      } catch {
        return jsonResponse({ error: "Le fichier photo n’est pas encodé correctement." }, 400);
      }
      if (!binary.length || binary.length > 1_048_576) {
        return jsonResponse({ error: "La photo compressée dépasse la limite de 1 Mo." }, 400);
      }

      const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
      photoPath = `${user.id}/${cardId}.jpg`;
      const { error } = await client.storage
        .from("digicart-card-photos")
        .upload(photoPath, bytes, { contentType: "image/jpeg", upsert: false });
      if (error) {
        console.error("Card photo upload failed:", error.message);
        return jsonResponse({ error: "La photo n’a pas pu être enregistrée. Réessaie ou continue sans photo." }, 502);
      }
    }

    const { data, error } = await client.rpc("create_digicart_order", {
      p_card_id: cardId,
      p_order_id: orderId,
      p_owner_id: user.id,
      p_client_request_id: clientRequestId,
      p_recipient_name: recipient,
      p_sender_name: sender,
      p_message: message,
      p_model_id: model,
      p_reveal_mode: reveal,
      p_photo_path: photoPath,
    });

    if (error) {
      if (photoPath) {
        const { error: removeError } = await client.storage.from("digicart-card-photos").remove([photoPath]);
        if (removeError) console.error("Orphaned card photo cleanup failed:", removeError.message);
      }
      if (error.code === "23505") {
        const { data: retryOrder, error: retryError } = await client
          .from("orders")
          .select("id, card_id, status, amount_xof")
          .eq("owner_id", user.id)
          .eq("client_request_id", clientRequestId)
          .maybeSingle();
        if (!retryError && retryOrder) {
          return jsonResponse({
            order_id: retryOrder.id,
            card_id: retryOrder.card_id,
            status: retryOrder.status,
            amount_xof: retryOrder.amount_xof,
          });
        }
      }
      console.error("Card order creation failed:", error.message);
      return jsonResponse({ error: "La commande n’a pas pu être enregistrée. Vérifie ta connexion et réessaie." }, 500);
    }

    return jsonResponse(data, 201);
  } catch (error) {
    console.error("Unexpected create-card-order error:", error);
    return jsonResponse({ error: "Une erreur temporaire empêche d’enregistrer la carte." }, 500);
  }
});
