export const JEKO_WEBHOOK_MAX_BODY_BYTES = 64_000;

export class RequestBodyTooLargeError extends Error {
  constructor() {
    super("Webhook request body exceeds the allowed size.");
    this.name = "RequestBodyTooLargeError";
  }
}

async function cancelRequestBody(request: Request) {
  try {
    await request.body?.cancel();
  } catch (error) {
    console.warn("Could not cancel oversized Jèko webhook request body:", error);
  }
}

export async function readBoundedBody(
  request: Request,
  maxBytes = JEKO_WEBHOOK_MAX_BODY_BYTES,
): Promise<Uint8Array> {
  const contentLength = request.headers.get("content-length");
  if (contentLength !== null && /^\d+$/.test(contentLength)) {
    if (BigInt(contentLength) > BigInt(maxBytes)) {
      await cancelRequestBody(request);
      throw new RequestBodyTooLargeError();
    }
  }

  const reader = request.body?.getReader();
  if (!reader) return new Uint8Array(0);

  const body = new Uint8Array(maxBytes);
  let length = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value.byteLength > maxBytes - length) {
        try {
          await reader.cancel();
        } catch (error) {
          console.warn("Could not cancel oversized Jèko webhook request stream:", error);
        }
        throw new RequestBodyTooLargeError();
      }

      body.set(value, length);
      length += value.byteLength;
    }
  } finally {
    reader.releaseLock();
  }

  return body.subarray(0, length);
}

export async function verifyJekoSignature(
  rawBody: Uint8Array,
  suppliedHex: string,
  secret: string,
): Promise<boolean> {
  if (!/^[0-9a-f]{64}$/.test(suppliedHex)) return false;

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const expected = new Uint8Array(await crypto.subtle.sign("HMAC", key, rawBody));
  let mismatch = 0;
  for (let index = 0; index < expected.length; index += 1) {
    const supplied = Number.parseInt(suppliedHex.slice(index * 2, index * 2 + 2), 16);
    mismatch |= expected[index] ^ supplied;
  }
  return mismatch === 0;
}
