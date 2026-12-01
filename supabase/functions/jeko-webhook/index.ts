import { jsonResponse, randomToken, requiredEnv, serviceClient } from "../_shared/supabase.ts";

function constantTimeHexMatch(expected: Uint8Array, suppliedHex: string) {
  if (!/^[0-9a-f]{64}$/.test(suppliedHex)) return false;
  let mismatch = 0;
  for (let index = 0; index < expected.length; index += 1) {
    const supplied = Number.parseInt(suppliedHex.slice(index * 2, index * 2 + 2), 16);
    mismatch |= expected[index] ^ supplied;
  }
  return mismatch === 0;
}

Deno.serve(async (request: Request) => {
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed." }, 405);

  try {
    const signature = request.headers.get("Jeko-Signature") || "";
    const eventName = request.headers.get("Jeko-Event") || "";
    const rawBody = await request.arrayBuffer();
    if (rawBody.byteLength > 64_000) return jsonResponse({ error: "Payload too large." }, 413);

    const secret = requiredEnv("JEKO_WEBHOOK_SECRET");
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const expected = new Uint8Array(await crypto.subtle.sign("HMAC", key, rawBody));
    if (!constantTimeHexMatch(expected, signature)) {
      return jsonResponse({ error: "Invalid signature." }, 401);
    }

    if (eventName !== "TRANSACTION_COMPLETED") {
      return jsonResponse({ received: true, state: "ignored_event" });
    }

    let transaction: Record<string, unknown>;
    try {
      transaction = JSON.parse(new TextDecoder().decode(rawBody));
    } catch {
      return jsonResponse({ error: "Invalid transaction payload." }, 400);
    }
    const details = transaction.transactionDetails as Record<string, unknown> | undefined;
    const amount = transaction.amount as Record<string, unknown> | undefined;
    const transactionId = typeof transaction.id === "string" ? transaction.id : "";
    const paymentLinkId = typeof details?.paymentLinkId === "string" ? details.paymentLinkId : "";
    const storeId = typeof transaction.storeId === "string" ? transaction.storeId : "";
    const amountCents = typeof amount?.amount === "number" && Number.isInteger(amount.amount)
      ? amount.amount
      : null;
    const currency = typeof amount?.currency === "string" ? amount.currency : null;
    const transactionType = typeof transaction.transactionType === "string" ? transaction.transactionType : "";
    const status = typeof transaction.status === "string" ? transaction.status : "";

    if (transactionType && transactionType !== "payment") {
      return jsonResponse({ received: true, state: "ignored_non_payment" });
    }
    if (!transactionId || !paymentLinkId || !storeId || !transactionType || !status) {
      return jsonResponse({ error: "Transaction payload is missing required fields." }, 400);
    }

    const safePayload = {
      id: transactionId,
      storeId,
      amount: { amount: amountCents, currency },
      transactionType,
      status,
      transactionDetails: {
        paymentLinkId,
        ...(typeof details?.reference === "string" ? { reference: details.reference } : {}),
      },
    };
    const client = serviceClient();
    const { data, error } = await client.rpc("process_jeko_transaction", {
      p_transaction_id: transactionId,
      p_event_name: eventName,
      p_payment_link_id: paymentLinkId,
      p_store_id: storeId,
      p_amount_cents: amountCents,
      p_currency: currency,
      p_transaction_type: transactionType,
      p_transaction_status: status,
      p_payload: safePayload,
      p_public_token: randomToken(),
    });

    if (error) {
      console.error("Jèko transaction processing failed:", error.message);
      return jsonResponse({ error: "Transaction could not be processed." }, 503);
    }
    if (data?.state === "retry") {
      return jsonResponse({ error: "Payment link is not registered yet." }, 503);
    }
    return jsonResponse({ received: true, state: data?.state || "processed" });
  } catch (error) {
    console.error("Unexpected Jèko webhook error:", error);
    return jsonResponse({ error: "Temporary webhook processing failure." }, 503);
  }
});
