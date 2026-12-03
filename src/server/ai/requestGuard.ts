import { MAX_PDF_REQUEST_BYTES } from "@/config/pdf-import";
import { ResumeImportError } from "@/domain/resume/importSchema";
import {
  upstreamErrorMessage,
  type UpstreamErrorDetails,
} from "@/shared/types/upstreamError";

export function asRecord(value: unknown): Record<string, unknown> {
  if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

export async function readLimitedJson(
  request: Request,
  maxBytes = MAX_PDF_REQUEST_BYTES
): Promise<unknown> {
  if (!request.body) {
    throw new ResumeImportError("invalidRequest");
  }

  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let bytesRead = 0;
  let rawBody = "";

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      bytesRead += value.byteLength;
      if (bytesRead > maxBytes) {
        await reader.cancel();
        throw new ResumeImportError("requestTooLarge", 413);
      }
      rawBody += decoder.decode(value, { stream: true });
    }
    rawBody += decoder.decode();

    try {
      return JSON.parse(rawBody);
    } catch {
      throw new ResumeImportError("invalidRequest");
    }
  } finally {
    reader.releaseLock();
  }
}

let cachedPublicTransport:
  | Promise<{ fetcher: typeof fetch; dispatcher: unknown }>
  | undefined;

export async function fetchPublicResource(
  url: string,
  options: RequestInit
): Promise<Response> {
  const proxy =
    typeof process !== "undefined" &&
    (process.env.HTTPS_PROXY ||
      process.env.https_proxy ||
      process.env.HTTP_PROXY ||
      process.env.http_proxy);

  if (!proxy || "WebSocketPair" in globalThis) {
    return fetch(url, options);
  }

  cachedPublicTransport ??= (async () => {
    const pkg = "undici";
    const undici = await import(/* @vite-ignore */ pkg);
    return {
      fetcher: undici.fetch as unknown as typeof fetch,
      dispatcher: new undici.ProxyAgent(proxy),
    };
  })();

  const transport = await cachedPublicTransport;
  return transport.fetcher(url, {
    ...options,
    dispatcher: transport.dispatcher,
  } as RequestInit);
}

function sanitizeLogText(
  value: unknown,
  secrets: string[],
  maxLength: number
): string | undefined {
  if (typeof value !== "string" || !value.trim()) {
    return undefined;
  }

  let masked = value;
  for (const secret of secrets) {
    if (secret) {
      masked = masked.replaceAll(secret, "[REDACTED]");
    }
  }

  return masked
    .replace(/Bearer\s+[^\s"'<>]+/gi, "Bearer [REDACTED]")
    .replace(/\b(?:sk-|AIza)[A-Za-z0-9_-]+/g, "[REDACTED]")
    .replace(/https?:\/\/[^\s"'<>]+/gi, "[URL]")
    .replace(
      /(?:[A-Za-z]:\\|\/(?:Users|home|var|tmp|etc|app)\/)[^\s"'<>]+/g,
      "[PATH]"
    )
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .trim()
    .slice(0, maxLength);
}

export async function readUpstreamError(
  response: Response,
  secrets: string[]
): Promise<UpstreamErrorDetails> {
  const details: UpstreamErrorDetails = {
    status: response.status,
    requestId: sanitizeLogText(
      response.headers.get("x-request-id") ??
        response.headers.get("x-goog-request-id"),
      secrets,
      128
    ),
  };

  if (!response.body) {
    return details;
  }

  const reader = response.body.getReader();
  const segments: Uint8Array[] = [];
  let totalBytes = 0;
  let payload: unknown;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > 32_768) {
        return details;
      }
      segments.push(value);
    }

    const combined = new Uint8Array(totalBytes);
    let offset = 0;
    for (const seg of segments) {
      combined.set(seg, offset);
      offset += seg.length;
    }

    try {
      payload = JSON.parse(new TextDecoder().decode(combined));
    } catch {
      return details;
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }

  const envelope = asRecord(payload);
  const errorObj = asRecord(envelope.error);
  const rawMessage =
    typeof envelope.error === "string"
      ? envelope.error
      : errorObj.message ?? envelope.message;
  const rawCode =
    typeof errorObj.code === "number" ? String(errorObj.code) : errorObj.code;

  details.message = sanitizeLogText(rawMessage, secrets, 1200);
  details.code = sanitizeLogText(rawCode, secrets, 128);
  details.type = sanitizeLogText(errorObj.type, secrets, 128);
  return details;
}

export function upstreamErrorResponse(error: ResumeImportError): Response {
  if (!error.upstream) {
    throw new Error("Missing upstream error details");
  }

  return Response.json(
    {
      code: error.code,
      error: {
        code: error.upstream.code,
        message: upstreamErrorMessage(error.upstream),
        type: error.upstream.type,
      },
      upstream: error.upstream,
    },
    {
      status: error.status,
      headers: { "Cache-Control": "no-store" },
    }
  );
}
