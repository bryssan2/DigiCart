import { jsonResponse, readJson, serviceClient } from "../_shared/supabase.ts";

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", {
      headers: {
        "access-control-allow-origin": "*",
        "access-control-allow-headers": "authorization, apikey, x-client-info, content-type",
        "access-control-allow-methods": "POST, OPTIONS",
      },
    });
  }
  if (request.method !== "POST") return jsonResponse({ error: "Méthode non autorisée." }, 405);

  try {
    let body: Record<string, unknown>;
    try {
      body = await readJson(request, 4_000);
    } catch {
      return jsonResponse({ error: "Le lien est invalide." }, 400);
    }
    const token = typeof body.token === "string" ? body.token : "";
    if (!/^[0-9a-f]{64}$/.test(token)) return jsonResponse({ error: "Lien invalide ou expiré." }, 404);

    const client = serviceClient();
    const { data: card, error } = await client
      .from("cards")
      .select("id, recipient_name, sender_name, message, model_id, reveal_mode, photo_path, status, expires_at")
      .eq("public_token", token)
      .maybeSingle();
    if (error) {
      console.error("Public card lookup failed:", error.message);
      return jsonResponse({ error: "La carte est momentanément inaccessible." }, 500);
    }
    if (!card || card.status !== "published") return jsonResponse({ error: "Lien invalide." }, 404);
    if (!card.expires_at || new Date(card.expires_at).getTime() <= Date.now()) {
      return jsonResponse({ error: "Cette carte n’est plus disponible : son accès de 30 jours est terminé." }, 410);
    }

    let photoUrl: string | null = null;
    if (card.photo_path) {
      const { data: signedPhoto, error: photoError } = await client.storage
        .from("digicart-card-photos")
        .createSignedUrl(card.photo_path, 3600);
      if (photoError) {
        console.error("Public card photo signing failed:", photoError.message);
        return jsonResponse({ error: "L’image de cette carte est momentanément inaccessible." }, 503);
      }
      photoUrl = signedPhoto.signedUrl;
    }

    return jsonResponse({
      recipient: card.recipient_name,
      sender: card.sender_name,
      message: card.message,
      model: card.model_id,
      reveal: card.reveal_mode,
      photo: photoUrl,
      expires_at: card.expires_at,
    });
  } catch (error) {
    console.error("Unexpected get-card error:", error);
    return jsonResponse({ error: "Une erreur temporaire empêche d’ouvrir cette carte." }, 500);
  }
});
