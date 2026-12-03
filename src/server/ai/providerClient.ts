import {
  AI_PROVIDERS,
  AI_PROVIDER_DEFINITIONS,
  isValidBaseUrl,
  type AIConnection,
  type AIProtocol,
} from "@/config/ai-models";
import { ResumeImportError } from "@/domain/resume/importSchema";
import { asRecord, readUpstreamError } from "@/server/ai/requestGuard";

export { asRecord };

export interface AIGenerationInput {
  system: string;
  text: string;
  images?: string[];
  json?: boolean;
  stream?: boolean;
  disableThinking?: boolean;
}

export interface BuiltAIRequest {
  url: string;
  headers: Record<string, string>;
  body: Record<string, unknown>;
}

const RETRY_STATUSES = new Set([500, 502, 503, 504]);
const RETRY_BACKOFF_MS = [250, 750] as const;
const PROXY_PROVIDERS = new Set<AIConnection["provider"]>([
  "openai",
  "gemini",
  "anthropic",
]);
const TRUNCATED_REASONS = new Set(["MAX_TOKENS", "max_tokens", "length"]);
const REFUSED_REASONS = new Set([
  "SAFETY",
  "RECITATION",
  "BLOCKLIST",
  "PROHIBITED_CONTENT",
  "refusal",
  "content_filter",
]);

interface CachedProxyTransport {
  dispatcher: unknown;
  fetcher: typeof fetch;
}

let cachedProxy: Promise<CachedProxyTransport> | undefined;

const listItems = (value: unknown): unknown[] =>
  Array.isArray(value) ? value : [];
const strValue = (value: unknown): string =>
  typeof value === "string" ? value : "";

function resolveEnvProxyUrl(): string | undefined {
  return (
    process.env.AI_PROXY_URL ||
    process.env.HTTPS_PROXY ||
    process.env.https_proxy ||
    process.env.HTTP_PROXY ||
    process.env.http_proxy
  );
}

async function resolveProxyTransport(
  provider: AIConnection["provider"],
  fetcher: typeof fetch
): Promise<CachedProxyTransport | undefined> {
  if (
    fetcher !== fetch ||
    !PROXY_PROVIDERS.has(provider) ||
    "WebSocketPair" in globalThis
  ) {
    return undefined;
  }

  const proxyUrl = resolveEnvProxyUrl();
  if (!proxyUrl) {
    return undefined;
  }

  cachedProxy ??= (async () => {
    const pkg = "undici";
    const undici = await import(/* @vite-ignore */ pkg);
    return {
      dispatcher: new undici.ProxyAgent(proxyUrl),
      fetcher: undici.fetch as unknown as typeof fetch,
    };
  })();

  return cachedProxy;
}

export async function fetchAIProvider(
  provider: AIConnection["provider"],
  url: Parameters<typeof fetch>[0],
  options: RequestInit,
  fetcher: typeof fetch = fetch
): Promise<Response> {
  const proxy = await resolveProxyTransport(provider, fetcher);
  return (proxy?.fetcher ?? fetcher)(url, {
    ...options,
    ...(proxy ? { dispatcher: proxy.dispatcher } : {}),
  } as RequestInit);
}

function sleepWithAbort(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason);
      return;
    }
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", handleAbort);
      resolve();
    }, ms);

    function handleAbort() {
      clearTimeout(timer);
      reject(signal.reason);
    }

    signal.addEventListener("abort", handleAbort, { once: true });
  });
}

export function validateAIConnection(value: unknown): AIConnection {
  const input = asRecord(value);
  const provider = AI_PROVIDERS.find((item) => item === input.provider);
  if (!provider) {
    throw new ResumeImportError("invalidProvider");
  }

  const definition = AI_PROVIDER_DEFINITIONS[provider];
  const requestedProtocol = input.protocol ?? definition.protocol;
  const protocol = definition.protocols.find((p) => p === requestedProtocol);
  if (!protocol) {
    throw new ResumeImportError("invalidProvider");
  }

  const apiKey = strValue(input.apiKey).trim();
  const model = strValue(input.model).trim();
  const baseUrl = strValue(input.baseUrl ?? definition.baseUrl)
    .trim()
    .replace(/\/+$/, "");

  if (
    !apiKey ||
    !model ||
    apiKey.length > 4096 ||
    model.length > 256 ||
    /[\r\n]/.test(apiKey)
  ) {
    throw new ResumeImportError("configRequired");
  }
  if (!isValidBaseUrl(baseUrl)) {
    throw new ResumeImportError("invalidEndpoint");
  }

  return { provider, protocol, apiKey, model, baseUrl };
}

function splitDataUrl(dataUrl: string) {
  const [header, payload] = dataUrl.split(",");
  return {
    mimeType: header.slice(5, -7),
    data: payload,
  };
}

function normalizeEndpointRoot(rawUrl: string): string {
  return rawUrl
    .replace(/\/+$/, "")
    .replace(/\/(chat\/completions|responses|messages)$/, "");
}

function assertFinishStatus(reason: unknown): void {
  const text = strValue(reason);
  if (TRUNCATED_REASONS.has(text)) {
    throw new ResumeImportError("truncatedOutput", 502);
  }
  if (REFUSED_REASONS.has(text)) {
    throw new ResumeImportError("refused", 422);
  }
}

interface ProtocolAdapter {
  buildRequest: (
    conn: AIConnection,
    input: AIGenerationInput,
    baseRoot: string
  ) => BuiltAIRequest;
  extractCompleteText: (payload: Record<string, unknown>) => string;
  extractStreamDelta: (event: Record<string, unknown>) => string;
}

const PROTOCOL_ADAPTERS: Record<AIProtocol, ProtocolAdapter> = {
  gemini: {
    buildRequest: (conn, input, baseRoot) => {
      const action = input.stream
        ? "streamGenerateContent?alt=sse"
        : "generateContent";
      const cleanModel = encodeURIComponent(conn.model.replace(/^models\//, ""));
      const root = baseRoot.replace(/\/v1(beta)?$/, "");
      return {
        url: `${root}/v1beta/models/${cleanModel}:${action}`,
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": conn.apiKey,
        },
        body: {
          systemInstruction: { parts: [{ text: input.system }] },
          contents: [
            {
              role: "user",
              parts: [
                { text: input.text },
                ...(input.images ?? []).map((img) => ({
                  inlineData: splitDataUrl(img),
                })),
              ],
            },
          ],
          ...(input.json
            ? { generationConfig: { responseMimeType: "application/json" } }
            : {}),
        },
      };
    },
    extractCompleteText: (payload) => {
      const firstCandidate = asRecord(listItems(payload.candidates)[0]);
      assertFinishStatus(firstCandidate.finishReason);
      if (asRecord(payload.promptFeedback).blockReason) {
        throw new ResumeImportError("refused", 422);
      }
      return listItems(asRecord(firstCandidate.content).parts)
        .map(asRecord)
        .filter((part) => !part.thought)
        .map((part) => strValue(part.text))
        .join("");
    },
    extractStreamDelta: (event) => {
      const firstCandidate = asRecord(listItems(event.candidates)[0]);
      assertFinishStatus(firstCandidate.finishReason);
      if (asRecord(event.promptFeedback).blockReason) {
        throw new ResumeImportError("refused", 422);
      }
      return listItems(asRecord(firstCandidate.content).parts)
        .map(asRecord)
        .filter((part) => !part.thought)
        .map((part) => strValue(part.text))
        .join("");
    },
  },

  anthropic: {
    buildRequest: (conn, input, baseRoot) => ({
      url: `${baseRoot}/messages`,
      headers: {
        "Content-Type": "application/json",
        "x-api-key": conn.apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: {
        model: conn.model,
        max_tokens: 8192,
        system: input.system,
        stream: Boolean(input.stream),
        messages: [
          {
            role: "user",
            content: [
              ...(input.images ?? []).map((img) => {
                const { mimeType, data } = splitDataUrl(img);
                return {
                  type: "image",
                  source: { type: "base64", media_type: mimeType, data },
                };
              }),
              { type: "text", text: input.text },
            ],
          },
        ],
      },
    }),
    extractCompleteText: (payload) => {
      assertFinishStatus(payload.stop_reason);
      return listItems(payload.content)
        .map(asRecord)
        .filter((block) => block.type === "text")
        .map((block) => strValue(block.text))
        .join("");
    },
    extractStreamDelta: (event) => {
      const delta = asRecord(event.delta);
      assertFinishStatus(delta.stop_reason);
      return delta.type === "text_delta" ? strValue(delta.text) : "";
    },
  },

  responses: {
    buildRequest: (conn, input, baseRoot) => ({
      url: `${baseRoot}/responses`,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${conn.apiKey}`,
      },
      body: {
        model: conn.model,
        instructions: input.system,
        store: false,
        stream: Boolean(input.stream),
        input: [
          {
            role: "user",
            content: [
              { type: "input_text", text: input.text },
              ...(input.images ?? []).map((img) => ({
                type: "input_image",
                image_url: img,
              })),
            ],
          },
        ],
      },
    }),
    extractCompleteText: (payload) => {
      if (payload.status === "incomplete") {
        throw new ResumeImportError("truncatedOutput", 502);
      }
      if (payload.status === "failed" || payload.error) {
        throw new ResumeImportError("upstreamError", 502);
      }
      const blocks = listItems(payload.output)
        .map(asRecord)
        .filter((item) => item.type === "message")
        .flatMap((item) => listItems(item.content))
        .map(asRecord);
      if (blocks.some((part) => part.type === "refusal")) {
        throw new ResumeImportError("refused", 422);
      }
      return blocks
        .filter((part) => part.type === "output_text")
        .map((part) => strValue(part.text))
        .join("");
    },
    extractStreamDelta: (event) => {
      if (event.type === "response.failed") {
        throw new ResumeImportError("upstreamError", 502);
      }
      if (event.type === "response.incomplete") {
        throw new ResumeImportError("truncatedOutput", 502);
      }
      return event.type === "response.output_text.delta"
        ? strValue(event.delta)
        : "";
    },
  },

  "chat-completions": {
    buildRequest: (conn, input, baseRoot) => {
      const images = input.images ?? [];
      return {
        url: `${baseRoot}/chat/completions`,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${conn.apiKey}`,
        },
        body: {
          model: conn.model,
          stream: Boolean(input.stream),
          ...(conn.provider === "deepseek" && input.disableThinking
            ? { thinking: { type: "disabled" } }
            : {}),
          messages: [
            { role: "system", content: input.system },
            {
              role: "user",
              content:
                images.length > 0
                  ? [
                      { type: "text", text: input.text },
                      ...images.map((img) => ({
                        type: "image_url",
                        image_url: { url: img },
                      })),
                    ]
                  : input.text,
            },
          ],
        },
      };
    },
    extractCompleteText: (payload) => {
      const choice = asRecord(listItems(payload.choices)[0]);
      assertFinishStatus(choice.finish_reason);
      const message = asRecord(choice.message);
      if (message.refusal) {
        throw new ResumeImportError("refused", 422);
      }
      return strValue(message.content);
    },
    extractStreamDelta: (event) => {
      const choice = asRecord(listItems(event.choices)[0]);
      assertFinishStatus(choice.finish_reason);
      return strValue(asRecord(choice.delta).content);
    },
  },
};

export function buildAIRequest(
  connection: AIConnection,
  input: AIGenerationInput
): BuiltAIRequest {
  const root = normalizeEndpointRoot(connection.baseUrl);
  return PROTOCOL_ADAPTERS[connection.protocol].buildRequest(
    connection,
    input,
    root
  );
}

export function upstreamErrorCode(status: number): string {
  if (status === 401) return "authenticationFailed";
  if (status === 403) return "modelAccessDenied";
  if (status === 429) return "rateLimited";
  if (status === 413) return "requestTooLarge";
  if (status === 400 || status === 404 || status === 422) {
    return "modelOrEndpointError";
  }
  return "upstreamError";
}

export function readAIOutput(protocol: AIProtocol, value: unknown): string {
  const payload = asRecord(value);
  const text = PROTOCOL_ADAPTERS[protocol].extractCompleteText(payload);
  if (!text.trim()) {
    throw new ResumeImportError("emptyOutput", 502);
  }
  return text;
}

export function readStreamDelta(protocol: AIProtocol, value: unknown): string {
  const event = asRecord(value);
  if (event.error || event.type === "error") {
    throw new ResumeImportError("upstreamError", 502);
  }
  return PROTOCOL_ADAPTERS[protocol].extractStreamDelta(event);
}

export async function fetchAI(
  connection: AIConnection,
  input: AIGenerationInput,
  signal: AbortSignal,
  fetcher: typeof fetch = fetch,
  includeUpstreamError = false
): Promise<Response> {
  const req = buildAIRequest(connection, input);
  const serializedBody = JSON.stringify(req.body);
  let lastResponse: Response | undefined;

  for (let attempt = 0; attempt <= RETRY_BACKOFF_MS.length; attempt += 1) {
    try {
      lastResponse = await fetchAIProvider(
        connection.provider,
        req.url,
        {
          method: "POST",
          headers: req.headers,
          body: serializedBody,
          signal,
          redirect: "manual",
        },
        fetcher
      );
    } catch (err) {
      console.error("[ai-provider] Network request failed", {
        provider: connection.provider,
        model: connection.model,
        error:
          err instanceof Error ? `${err.name}: ${err.message}` : "Unknown error",
      });
      if (
        err instanceof Error &&
        (err.name === "TimeoutError" || err.name === "AbortError")
      ) {
        throw err;
      }
      throw new ResumeImportError("networkError", 502);
    }

    if (
      lastResponse.ok ||
      !RETRY_STATUSES.has(lastResponse.status) ||
      attempt === RETRY_BACKOFF_MS.length
    ) {
      break;
    }

    console.warn("[ai-provider] Retrying a transient upstream failure", {
      provider: connection.provider,
      model: connection.model,
      upstreamStatus: lastResponse.status,
      attempt: attempt + 1,
    });
    await lastResponse.body?.cancel();
    await sleepWithAbort(RETRY_BACKOFF_MS[attempt], signal);
  }

  if (!lastResponse) {
    throw new ResumeImportError("networkError", 502);
  }

  if (!lastResponse.ok) {
    const code = upstreamErrorCode(lastResponse.status);
    console.error("[ai-provider] Upstream request failed", {
      provider: connection.provider,
      model: connection.model,
      upstreamStatus: lastResponse.status,
      requestId:
        lastResponse.headers.get("x-request-id") ??
        lastResponse.headers.get("x-goog-request-id") ??
        undefined,
    });

    if (includeUpstreamError) {
      const upstream = await readUpstreamError(lastResponse, [
        connection.apiKey,
        input.system,
        input.text,
      ]);
      throw new ResumeImportError(
        code,
        lastResponse.status >= 400 ? lastResponse.status : 502,
        upstream
      );
    }

    await lastResponse.body?.cancel();
    throw new ResumeImportError(
      code,
      lastResponse.status >= 500 ? 502 : lastResponse.status
    );
  }

  return lastResponse;
}

export async function* textDeltas(
  body: ReadableStream<Uint8Array>,
  protocol: AIProtocol
): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let remainder = "";
  let eventLines: string[] = [];

  const emitBufferedEvent = () => {
    const joined = eventLines.join("\n");
    eventLines = [];
    if (!joined || joined === "[DONE]") return "";
    return readStreamDelta(protocol, JSON.parse(joined));
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      remainder += done
        ? decoder.decode()
        : decoder.decode(value, { stream: true });
      if (done && remainder && !remainder.endsWith("\n")) {
        remainder += "\n";
      }

      let nlIndex = remainder.indexOf("\n");
      while (nlIndex >= 0) {
        const line = remainder.slice(0, nlIndex).replace(/\r$/, "");
        remainder = remainder.slice(nlIndex + 1);
        if (!line) {
          const chunk = emitBufferedEvent();
          if (chunk) yield chunk;
        } else if (line.startsWith("data:")) {
          eventLines.push(line.slice(5).replace(/^ /, ""));
        }
        nlIndex = remainder.indexOf("\n");
      }

      if (done) break;
    }

    const trailing = emitBufferedEvent();
    if (trailing) yield trailing;
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

export function createTextStream(
  body: ReadableStream<Uint8Array>,
  protocol: AIProtocol,
  abort: AbortController
): ReadableStream<Uint8Array> {
  const generator = textDeltas(body, protocol);
  const encoder = new TextEncoder();

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const step = await generator.next();
        if (step.done) {
          controller.close();
        } else {
          controller.enqueue(encoder.encode(step.value));
        }
      } catch (err) {
        controller.error(err);
        abort.abort();
      }
    },
    async cancel() {
      abort.abort();
      await generator.return(undefined);
    },
  });
}
