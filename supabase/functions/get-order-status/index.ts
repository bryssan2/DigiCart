import { authenticatedUser, handleOptions, jsonResponse, readJson, serviceClient } from "../_shared/supabase.ts";

Deno.serve(async (request: Request) => {
  const options = handleOptions(request);
  if (options) return options;
  if (request.method !== "POST") return jsonResponse({ error: "Méthode non autorisée." }, 405);

  try {
    const user = await authenticatedUser(request);
    if (!user) return jsonResponse({ error: "Session invalide." }, 401);
    let body: Record<string, unknown>;
    try {
      body = await readJson(request, 16_000);
    } catch {
      return jsonResponse({ error: "La demande est invalide." }, 400);
    }
    const orderId = typeof body.order_id === "string" ? body.order_id : "";
    if (!/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(orderId)) {
      return jsonResponse({ error: "La commande n’est pas reconnue." }, 400);
    }

    const client = serviceClient();
    const { data: order, error } = await client
      .from("orders")
      .select("id, owner_id, amount_xof, status, card_id")
      .eq("id", orderId)
      .eq("owner_id", user.id)
      .maybeSingle();
    if (error) {
      console.error("Order status lookup failed:", error.message);
      return jsonResponse({ error: "Le statut de la commande est temporairement indisponible." }, 500);
    }
    if (!order) return jsonResponse({ error: "Cette commande n’existe pas." }, 404);

    const [{ data: card, error: cardError }, { data: payment, error: paymentError }] = await Promise.all([
      client.from("cards")
        .select("status, public_token, expires_at, recipient_name, sender_name, message, model_id, reveal_mode, photo_path")
        .eq("id", order.card_id)
        .maybeSingle(),
      client.from("payments")
        .select("status, payment_url, provider_payment_link_id")
        .eq("order_id", order.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);
    if (cardError || paymentError) {
      console.error("Order details lookup failed:", cardError?.message || paymentError?.message);
      return jsonResponse({ error: "Le statut de la commande est temporairement indisponible." }, 500);
    }

    const expired = card?.status === "published"
      && (!card.expires_at || new Date(card.expires_at).getTime() <= Date.now());
    return jsonResponse({
      order_id: order.id,
      status: expired ? "expired" : order.status,
      payment_status: payment?.status || "not_started",
      amount_xof: order.amount_xof,
      payment_url: payment?.status === "pending" ? payment.payment_url : null,
      share_token: card?.status === "published" && !expired ? card.public_token : null,
      expires_at: card?.expires_at || null,
      card: card ? {
        recipient: card.recipient_name,
        sender: card.sender_name,
        message: card.message,
        model: card.model_id,
        reveal: card.reveal_mode,
        has_photo: Boolean(card.photo_path),
      } : null,
    });
  } catch (error) {
    console.error("Unexpected get-order-status error:", error);
    return jsonResponse({ error: "Une erreur temporaire empêche de vérifier la commande." }, 500);
  }
});
