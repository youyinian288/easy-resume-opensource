import {
  AI_PROVIDER_DEFINITIONS,
  AI_PROVIDERS,
  isValidBaseUrl,
} from "@/config/ai-models";
import { ResumeImportError } from "@/domain/resume/importSchema";
import {
  asRecord,
  fetchAIProvider,
  upstreamErrorCode,
} from "@/server/ai/providerClient";
import { readLimitedJson } from "@/server/ai/requestGuard";
import { combineAbortSignals } from "@/shared/utils/abortSignal";

export interface FetchedModel {
  id: string;
  description?: string;
  name?: string;
  contextLength?: number;
  supportsImages?: boolean;
}

const MAX_PAGES = 10;
const MAX_MODELS = 500;
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;
const MAX_MODEL_ID_LEN = 256;
const MAX_DESC_LEN = 512;

const asString = (value: unknown): string =>
  typeof value === "string" ? value : "";

function boundedText(value: unknown, maxLen: number): string {
  const trimmed = asString(value).trim();
  return trimmed.length <= maxLen ? trimmed : "";
}

function makeUpstreamFailure() {
  return new ResumeImportError("upstreamError", 502);
}

async function readBoundedJsonResponse(response: Response): Promise<unknown> {
  if (!response.body) {
    throw makeUpstreamFailure();
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let accumulated = "";
  let totalBytes = 0;

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_RESPONSE_BYTES) {
        await reader.cancel().catch(() => {});
        throw makeUpstreamFailure();
      }
      accumulated += decoder.decode(value, { stream: true });
    }
    accumulated += decoder.decode();

    try {
      return JSON.parse(accumulated);
    } catch {
      throw makeUpstreamFailure();
    }
  } finally {
    reader.releaseLock();
  }
}

function deduplicateModels(models: FetchedModel[], sort = false): FetchedModel[] {
  const map = new Map<string, FetchedModel>();
  for (const model of models) {
    if (!map.has(model.id)) {
      map.set(model.id, model);
    }
  }
  const result = Array.from(map.values());
  if (sort) {
    result.sort((a, b) => a.id.localeCompare(b.id));
  }
  return result.slice(0, MAX_MODELS);
}

export function modelsBaseUrl(raw: string): string {
  return raw
    .trim()
    .replace(/\/+$/, "")
    .replace(/\/(chat\/completions|responses|messages)$/, "");
}

async function requestCatalogPage(
  url: string,
  headers: Record<string, string>,
  signal: AbortSignal,
  fetcher: typeof fetch
): Promise<Response> {
  const response = await fetcher(url, {
    method: "GET",
    headers,
    signal,
    redirect: "manual",
  });

  if (!response.ok) {
    console.error("[ai-models] Upstream request failed", {
      url: new URL(url).origin,
      upstreamStatus: response.status,
    });
    if (response.body) {
      await response.body.cancel().catch(() => {});
    }
    if (response.status >= 300 && response.status < 400) {
      throw new ResumeImportError("modelOrEndpointError", 502);
    }
    throw new ResumeImportError(
      upstreamErrorCode(response.status),
      response.status >= 500 ? 502 : response.status
    );
  }

  return response;
}

async function fetchOpenAIStyleCatalog(
  baseUrl: string,
  apiKey: string,
  signal: AbortSignal,
  fetcher: typeof fetch
): Promise<FetchedModel[]> {
  const response = await requestCatalogPage(
    `${baseUrl}/models`,
    { Authorization: `Bearer ${apiKey}` },
    signal,
    fetcher
  );
  const payload = asRecord(await readBoundedJsonResponse(response));
  if (!Array.isArray(payload.data)) {
    throw makeUpstreamFailure();
  }

  const parsed = payload.data
    .map(asRecord)
    .map((item) => ({
      id: boundedText(item.id, MAX_MODEL_ID_LEN),
      description: boundedText(item.owned_by, MAX_DESC_LEN) || undefined,
    }))
    .filter((item) => Boolean(item.id));

  return deduplicateModels(parsed, true);
}

async function fetchGeminiCatalog(
  baseUrl: string,
  apiKey: string,
  signal: AbortSignal,
  fetcher: typeof fetch
): Promise<FetchedModel[]> {
  const collected: FetchedModel[] = [];
  const visitedTokens = new Set<string>();
  const apiRoot = baseUrl.replace(/\/v1(beta)?$/, "");
  let pageToken: string | undefined;

  for (
    let page = 0;
    page < MAX_PAGES && collected.length < MAX_MODELS;
    page += 1
  ) {
    if (pageToken) {
      if (visitedTokens.has(pageToken)) break;
      visitedTokens.add(pageToken);
    }

    const endpoint = new URL(`${apiRoot}/v1beta/models`);
    endpoint.searchParams.set("pageSize", "100");
    if (pageToken) {
      endpoint.searchParams.set("pageToken", pageToken);
    }

    const response = await requestCatalogPage(
      endpoint.toString(),
      { "x-goog-api-key": apiKey },
      signal,
      fetcher
    );
    const payload = asRecord(await readBoundedJsonResponse(response));
    if (!Array.isArray(payload.models)) {
      throw makeUpstreamFailure();
    }

    for (const rawModel of payload.models) {
      const model = asRecord(rawModel);
      const methods = Array.isArray(model.supportedGenerationMethods)
        ? model.supportedGenerationMethods
        : [];
      if (!methods.includes("generateContent")) continue;

      const id = boundedText(
        asString(model.name).replace(/^models\//, ""),
        MAX_MODEL_ID_LEN
      );
      if (id) {
        collected.push({
          id,
          description: boundedText(model.displayName, MAX_DESC_LEN) || undefined,
        });
      }
    }

    pageToken = asString(payload.nextPageToken).trim() || undefined;
    if (!pageToken) break;
  }

  return deduplicateModels(collected);
}

async function fetchAnthropicCatalog(
  baseUrl: string,
  apiKey: string,
  signal: AbortSignal,
  fetcher: typeof fetch
): Promise<FetchedModel[]> {
  const collected: FetchedModel[] = [];
  const visitedCursors = new Set<string>();
  let cursor: string | undefined;

  for (
    let page = 0;
    page < MAX_PAGES && collected.length < MAX_MODELS;
    page += 1
  ) {
    if (cursor) {
      if (visitedCursors.has(cursor)) break;
      visitedCursors.add(cursor);
    }

    const endpoint = new URL(`${baseUrl}/models`);
    endpoint.searchParams.set("limit", "100");
    if (cursor) {
      endpoint.searchParams.set("after_id", cursor);
    }

    const response = await requestCatalogPage(
      endpoint.toString(),
      { "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
      signal,
      fetcher
    );
    const payload = asRecord(await readBoundedJsonResponse(response));
    if (!Array.isArray(payload.data)) {
      throw makeUpstreamFailure();
    }

    for (const rawEntry of payload.data) {
      const item = asRecord(rawEntry);
      const id = boundedText(item.id, MAX_MODEL_ID_LEN);
      if (id) {
        collected.push({
          id,
          description: boundedText(item.display_name, MAX_DESC_LEN) || undefined,
        });
      }
    }

    const tail = asRecord(payload.data.at(-1));
    cursor =
      payload.has_more === true
        ? boundedText(payload.last_id, MAX_MODEL_ID_LEN) ||
          boundedText(tail.id, MAX_MODEL_ID_LEN) ||
          undefined
        : undefined;
    if (!cursor) break;
  }

  return deduplicateModels(collected);
}

export async function handleModelsRequest(
  request: Request,
  fetcher: typeof fetch = fetch
): Promise<Response> {
  try {
    const body = asRecord(await readLimitedJson(request));
    const provider = AI_PROVIDERS.find((item) => item === body.provider);
    if (!provider) {
      throw new ResumeImportError("invalidProvider");
    }

    const preset = AI_PROVIDER_DEFINITIONS[provider];
    const apiKey = asString(body.apiKey).trim();
    const baseUrl = modelsBaseUrl(
      asString(body.baseUrl).trim() || preset.baseUrl
    );

    if (!apiKey || apiKey.length > 4096 || /[\r\n]/.test(apiKey)) {
      throw new ResumeImportError("configRequired");
    }
    if (!isValidBaseUrl(baseUrl)) {
      throw new ResumeImportError("invalidEndpoint");
    }

    const signal = combineAbortSignals([
      request.signal,
      AbortSignal.timeout(30_000),
    ]);
    const proxiedFetch: typeof fetch = (url, opts) =>
      fetchAIProvider(provider, url, opts ?? {}, fetcher);

    const models =
      provider === "gemini"
        ? await fetchGeminiCatalog(baseUrl, apiKey, signal, proxiedFetch)
        : provider === "anthropic"
          ? await fetchAnthropicCatalog(baseUrl, apiKey, signal, proxiedFetch)
          : await fetchOpenAIStyleCatalog(baseUrl, apiKey, signal, proxiedFetch);

    return Response.json({ models });
  } catch (err) {
    const isKnown = err instanceof ResumeImportError;
    const isTimeout =
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError");
    const code = isKnown ? err.code : isTimeout ? "timeout" : "networkError";

    return Response.json(
      { code, error: { code, message: `AI request failed (${code})` } },
      { status: isKnown ? err.status : isTimeout ? 504 : 502 }
    );
  }
}
