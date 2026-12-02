import {
  JEKO_WEBHOOK_MAX_BODY_BYTES,
  readBoundedBody,
  RequestBodyTooLargeError,
  verifyJekoSignature,
} from "./webhook-security.ts";

function requestWithStream(
  stream: ReadableStream<Uint8Array>,
  headers?: HeadersInit,
) {
  return new Request("https://example.test/webhook", {
    method: "POST",
    headers,
    body: stream,
  });
}

Deno.test("bounded reader preserves bodies below and at the exact limit", async () => {
  const belowLimit = new Uint8Array(JEKO_WEBHOOK_MAX_BODY_BYTES - 1).fill(0x63);
  const belowLimitBody = await readBoundedBody(requestWithStream(
    new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(belowLimit);
        controller.close();
      },
    }),
  ));
  if (belowLimitBody.byteLength !== JEKO_WEBHOOK_MAX_BODY_BYTES - 1) {
    throw new Error(`Expected a body below the limit, received ${belowLimitBody.byteLength} bytes.`);
  }

  const first = new Uint8Array(31_000).fill(0x61);
  const second = new Uint8Array(JEKO_WEBHOOK_MAX_BODY_BYTES - first.length).fill(0x62);
  const request = requestWithStream(
    new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(first);
        controller.enqueue(second);
        controller.close();
      },
    }),
  );

  const body = await readBoundedBody(request);
  if (body.byteLength !== JEKO_WEBHOOK_MAX_BODY_BYTES) {
    throw new Error(`Expected exact limit, received ${body.byteLength} bytes.`);
  }
  if (body[0] !== 0x61 || body[30_999] !== 0x61 || body[31_000] !== 0x62) {
    throw new Error("The reader changed the received body bytes.");
  }
});

Deno.test("declared oversize is rejected before reading and cancels the body", async () => {
  let pulled = false;
  let cancelled = false;
  const request = requestWithStream(
    new ReadableStream<Uint8Array>({
      pull() {
        pulled = true;
      },
      cancel() {
        cancelled = true;
      },
    }),
    { "content-length": String(JEKO_WEBHOOK_MAX_BODY_BYTES + 1) },
  );

  try {
    await readBoundedBody(request);
    throw new Error("Expected an oversized-body error.");
  } catch (error) {
    if (!(error instanceof RequestBodyTooLargeError)) throw error;
  }
  if (pulled) throw new Error("The oversized body was read before rejection.");
  if (!cancelled) throw new Error("The oversized request body was not cancelled.");
});

Deno.test("stream oversize is rejected even when Content-Length is absent or inaccurate", async () => {
  for (const headers of [undefined, { "content-length": "1" }]) {
    let cancelled = false;
    const request = requestWithStream(
      new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new Uint8Array(JEKO_WEBHOOK_MAX_BODY_BYTES + 1));
        },
        cancel() {
          cancelled = true;
        },
      }),
      headers,
    );

    try {
      await readBoundedBody(request);
      throw new Error("Expected an oversized-body error.");
    } catch (error) {
      if (!(error instanceof RequestBodyTooLargeError)) throw error;
    }
    if (!cancelled) throw new Error("The oversized request stream was not cancelled.");
  }
});

Deno.test("progressive overflow is rejected before the overflowing chunk is copied", async () => {
  let cancelled = false;
  const request = requestWithStream(
    new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(32_000).fill(0x61));
        controller.enqueue(new Uint8Array(32_000).fill(0x62));
        controller.enqueue(new Uint8Array(1).fill(0x63));
        controller.close();
      },
      cancel() {
        cancelled = true;
      },
    }),
  );

  try {
    await readBoundedBody(request);
    throw new Error("Expected progressive overflow to be rejected.");
  } catch (error) {
    if (!(error instanceof RequestBodyTooLargeError)) throw error;
  }
  if (!cancelled) throw new Error("The progressively oversized stream was not cancelled.");
});

Deno.test("empty chunks do not affect bounded body contents or length", async () => {
  const request = requestWithStream(
    new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(0));
        controller.enqueue(new Uint8Array([0x61, 0x62]));
        controller.enqueue(new Uint8Array(0));
        controller.enqueue(new Uint8Array([0x63]));
        controller.enqueue(new Uint8Array(0));
        controller.close();
      },
    }),
  );

  const body = await readBoundedBody(request);
  if (body.length !== 3 || body[0] !== 0x61 || body[1] !== 0x62 || body[2] !== 0x63) {
    throw new Error("Empty chunks changed the resulting body.");
  }
});

Deno.test("invalid or ambiguous Content-Length never bypasses stream size checks", async () => {
  for (const contentLength of ["-1", "1.5", "not-a-number", "1, 2"]) {
    let cancelled = false;
    const request = requestWithStream(
      new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new Uint8Array(JEKO_WEBHOOK_MAX_BODY_BYTES + 1));
        },
        cancel() {
          cancelled = true;
        },
      }),
      { "content-length": contentLength },
    );

    try {
      await readBoundedBody(request);
      throw new Error(`Expected oversized body rejection for Content-Length "${contentLength}".`);
    } catch (error) {
      if (!(error instanceof RequestBodyTooLargeError)) throw error;
    }
    if (!cancelled) {
      throw new Error(`Stream with Content-Length "${contentLength}" was not cancelled.`);
    }
  }
});

Deno.test("a stream read error propagates and is not converted into a bounded body", async () => {
  const readFailure = new Error("simulated body stream failure");
  const request = requestWithStream(
    new ReadableStream<Uint8Array>({
      start(controller) {
        controller.error(readFailure);
      },
    }),
  );

  try {
    await readBoundedBody(request);
    throw new Error("Expected the stream read error to propagate.");
  } catch (error) {
    if (error !== readFailure) throw error;
    if (error instanceof RequestBodyTooLargeError) {
      throw new Error("A stream read failure was incorrectly treated as a size limit.");
    }
  }
});

Deno.test("empty bodies remain empty", async () => {
  const body = await readBoundedBody(new Request("https://example.test/webhook", {
    method: "POST",
  }));
  if (body.byteLength !== 0) throw new Error("Expected an empty body.");
});

Deno.test("HMAC-SHA256 verifies the exact raw bytes and rejects changed bytes", async () => {
  const secret = "local-test-secret";
  const rawBody = new TextEncoder().encode('{"amount":700,"currency":"XOF"}');
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = Array.from(
    new Uint8Array(await crypto.subtle.sign("HMAC", key, rawBody)),
    (byte) => byte.toString(16).padStart(2, "0"),
  ).join("");

  if (!await verifyJekoSignature(rawBody, signature, secret)) {
    throw new Error("Expected the matching signature to verify.");
  }
  const changedBody = rawBody.slice();
  changedBody[2] ^= 1;
  if (await verifyJekoSignature(changedBody, signature, secret)) {
    throw new Error("A signature for different bytes was accepted.");
  }
  const incorrectSignature = `${signature.slice(0, 63)}${signature[63] === "0" ? "1" : "0"}`;
  if (await verifyJekoSignature(rawBody, incorrectSignature, secret)) {
    throw new Error("An incorrect hexadecimal signature was accepted.");
  }
  if (await verifyJekoSignature(rawBody, `${signature.slice(0, 62)}zz`, secret)) {
    throw new Error("A non-hexadecimal signature was accepted.");
  }
});
