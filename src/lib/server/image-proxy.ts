import { combineAbortSignals } from "@/shared/utils/abortSignal";
import { fetchPublicResource } from "@/server/ai/requestGuard";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_MEM_CACHE_BYTES = 512 * 1024;
const MEM_CACHE_LIMIT = 48;
const MEM_CACHE_TTL_MS = 30 * 60 * 1000;
const SCHOOL_EDGE_TTL_SECONDS = 7 * 24 * 3600;
const PUBLIC_EDGE_TTL_SECONDS = 24 * 3600;
const PUBLIC_BROWSER_TTL_SECONDS = 3600;

const EXTENSION_MIME_MAP: Record<string, string> = {
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, If-None-Match",
  "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
};

const NO_STORE_HEADERS: Record<string, string> = {
  ...CORS_HEADERS,
  "Cache-Control": "no-store",
};

type CachedEntry = {
  bytes: Uint8Array;
  contentType: string;
  etag: string;
  cacheControl: string;
  expires: number;
};

export interface ImageProxyOptions {
  fetcher?: (url: string, options: RequestInit) => Promise<Response>;
  edgeCache?: Cache | null;
  isWorkersRuntime?: boolean;
  now?: () => number;
  timeoutMs?: number;
}

function isLoopbackOrLinkLocalHost(hostname: string): boolean {
  const lower = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  return (
    lower === "localhost" ||
    lower.endsWith(".localhost") ||
    lower === "::1" ||
    lower === "0.0.0.0" ||
    lower.startsWith("127.") ||
    lower.startsWith("169.254.") ||
    lower === "metadata.google.internal"
  );
}

function inferImageContentType(rawHeader: string | null, pathname: string): string | null {
  const normalized = (rawHeader || "").split(";")[0].trim().toLowerCase();
  if (normalized.startsWith("image/")) {
    return normalized;
  }
  if (!normalized || normalized === "application/octet-stream" || normalized === "binary/octet-stream") {
    const dotIdx = pathname.lastIndexOf(".");
    if (dotIdx !== -1) {
      const ext = pathname.slice(dotIdx).toLowerCase();
      if (EXTENSION_MIME_MAP[ext]) {
        return EXTENSION_MIME_MAP[ext];
      }
    }
  }
  return null;
}

function computeWeakEtag(bytes: Uint8Array): string {
  let hash = 2166136261;
  const step = Math.max(1, Math.floor(bytes.byteLength / 256));
  for (let i = 0; i < bytes.byteLength; i += step) {
    hash ^= bytes[i];
    hash = Math.imul(hash, 16777619);
  }
  return `W/"${bytes.byteLength.toString(16)}-${(hash >>> 0).toString(16)}"`;
}

async function readBoundedImageBytes(response: Response, maxBytes: number): Promise<Uint8Array> {
  const contentLength = response.headers.get("content-length");
  if (contentLength) {
    const parsedLength = Number.parseInt(contentLength, 10);
    if (Number.isFinite(parsedLength) && parsedLength > maxBytes) {
      await response.body?.cancel();
      const err = new Error("图片体积超出限制");
      err.name = "PayloadTooLargeError";
      throw err;
    }
  }

  if (!response.body) {
    return new Uint8Array(0);
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        const err = new Error("图片体积超出限制");
        err.name = "PayloadTooLargeError";
        throw err;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged;
}

function buildImageResponse(
  request: Request,
  entry: Omit<CachedEntry, "expires">,
  cacheStatus: "HIT" | "EDGE-HIT" | "MISS"
): Response {
  const ifNoneMatch = request.headers.get("if-none-match");
  const headers: Record<string, string> = {
    ...CORS_HEADERS,
    "Content-Type": entry.contentType,
    "Content-Length": String(entry.bytes.byteLength),
    "Cache-Control": entry.cacheControl,
    ETag: entry.etag,
    "X-Proxy-Cache": cacheStatus,
  };

  if (ifNoneMatch && ifNoneMatch === entry.etag) {
    return new Response(null, { status: 304, headers });
  }

  if (request.method === "HEAD") {
    return new Response(null, { status: 200, headers });
  }

  return new Response(entry.bytes, { status: 200, headers });
}

function getDefaultEdgeCache(): Cache | null {
  const cachesObj = (globalThis as unknown as { caches?: { default?: Cache } }).caches;
  return cachesObj?.default ?? null;
}

export function createImageProxyHandler(options: ImageProxyOptions = {}) {
  const fetcher = options.fetcher ?? fetchPublicResource;
  const isWorkers = options.isWorkersRuntime ?? "WebSocketPair" in globalThis;
  const now = options.now ?? Date.now;
  const timeoutMs = options.timeoutMs ?? 10_000;
  const memCache = new Map<string, CachedEntry>();

  return async (request: Request): Promise<Response> => {
    const method = request.method.toUpperCase();
    if (method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    if (method !== "GET" && method !== "HEAD") {
      return Response.json(
        { error: "Method Not Allowed" },
        { status: 405, headers: NO_STORE_HEADERS }
      );
    }

    const requestUrl = new URL(request.url);
    const imageUrl = requestUrl.searchParams.get("url")?.trim();
    if (!imageUrl || imageUrl.length > 2048) {
      return Response.json(
        { error: "缺少图片URL参数" },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(imageUrl);
    } catch {
      return Response.json(
        { error: "图片URL格式不正确" },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
      return Response.json(
        { error: "只支持HTTP和HTTPS协议" },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    if (parsedUrl.username || parsedUrl.password) {
      return Response.json(
        { error: "不支持包含凭据的图片URL" },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const isLoopback = isLoopbackOrLinkLocalHost(parsedUrl.hostname);
    if (isWorkers && isLoopback) {
      return Response.json(
        { error: "不支持访问内网地址" },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const rawWidth = requestUrl.searchParams.get("w");
    const parsedWidth = rawWidth ? Number.parseInt(rawWidth, 10) : undefined;
    const resizeWidth =
      parsedWidth && Number.isSafeInteger(parsedWidth) && parsedWidth >= 16 && parsedWidth <= 1600
        ? parsedWidth
        : undefined;

    const memKey = resizeWidth ? `${parsedUrl.href}#w=${resizeWidth}` : parsedUrl.href;
    const cached = memCache.get(memKey);
    if (cached && cached.expires > now()) {
      memCache.delete(memKey);
      memCache.set(memKey, cached);
      return buildImageResponse(request, cached, "HIT");
    }
    memCache.delete(memKey);

    const edgeCache = options.edgeCache !== undefined ? options.edgeCache : getDefaultEdgeCache();
    const edgeCacheUrl = new URL("/api/proxy/image", requestUrl.origin);
    edgeCacheUrl.searchParams.set("url", parsedUrl.href);
    if (resizeWidth) edgeCacheUrl.searchParams.set("w", String(resizeWidth));
    const edgeCacheRequest = new Request(edgeCacheUrl.toString(), { method: "GET" });

    if (edgeCache && !isLoopback) {
      try {
        const edgeHit = await edgeCache.match(edgeCacheRequest);
        if (edgeHit) {
          const hitBytes = new Uint8Array(await edgeHit.arrayBuffer());
          const hitEntry: Omit<CachedEntry, "expires"> = {
            bytes: hitBytes,
            contentType: edgeHit.headers.get("content-type") || "image/jpeg",
            etag: edgeHit.headers.get("etag") || computeWeakEtag(hitBytes),
            cacheControl:
              edgeHit.headers.get("cache-control") ||
              `public, max-age=${PUBLIC_BROWSER_TTL_SECONDS}, s-maxage=${PUBLIC_EDGE_TTL_SECONDS}`,
          };
          if (hitBytes.byteLength <= MAX_MEM_CACHE_BYTES) {
            memCache.set(memKey, { ...hitEntry, expires: now() + MEM_CACHE_TTL_MS });
            if (memCache.size > MEM_CACHE_LIMIT) {
              memCache.delete(memCache.keys().next().value!);
            }
          }
          return buildImageResponse(request, hitEntry, "EDGE-HIT");
        }
      } catch {
        // Proceed to upstream fetch if edge cache lookup fails.
      }
    }

    const isSchoolLogo =
      parsedUrl.protocol === "https:" &&
      parsedUrl.host === "universitylogos.top" &&
      parsedUrl.pathname.startsWith("/uni_logo/") &&
      !parsedUrl.search;

    const edgeTtl = isSchoolLogo ? SCHOOL_EDGE_TTL_SECONDS : PUBLIC_EDGE_TTL_SECONDS;
    const signal = combineAbortSignals([request.signal, AbortSignal.timeout(timeoutMs)]);

    let upstreamResponse: Response;
    try {
      const cfOptions = isWorkers
        ? {
            cf: {
              cacheEverything: true,
              cacheTtlByStatus: { "200-299": edgeTtl, "300-599": -1 },
              ...(resizeWidth
                ? {
                    image: {
                      width: resizeWidth,
                      fit: "scale-down",
                      quality: 84,
                      format: "auto",
                    },
                  }
                : {}),
            },
          }
        : {};

      upstreamResponse = await fetcher(parsedUrl.href, {
        method: "GET",
        redirect: "manual",
        signal,
        ...cfOptions,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          Accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
          "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
          Referer: `${parsedUrl.origin}/`,
        },
      } as RequestInit);
    } catch (error: unknown) {
      if (request.signal.aborted) {
        return new Response(null, { status: 499, headers: NO_STORE_HEADERS });
      }
      const isTimeout = error instanceof Error && error.name === "TimeoutError";
      const message = error instanceof Error ? error.message : "未知错误";
      return Response.json(
        { error: `获取图片失败: ${message}` },
        { status: isTimeout ? 504 : 502, headers: NO_STORE_HEADERS }
      );
    }

    if (!upstreamResponse.ok) {
      await upstreamResponse.body?.cancel();
      return Response.json(
        { error: `获取图片失败: ${upstreamResponse.status} ${upstreamResponse.statusText}` },
        { status: upstreamResponse.status, headers: NO_STORE_HEADERS }
      );
    }

    const contentType = inferImageContentType(
      upstreamResponse.headers.get("content-type"),
      parsedUrl.pathname
    );
    if (!contentType) {
      await upstreamResponse.body?.cancel();
      return Response.json(
        { error: "上游响应不是有效的图片格式" },
        { status: 502, headers: NO_STORE_HEADERS }
      );
    }

    let imageBytes: Uint8Array;
    try {
      imageBytes = await readBoundedImageBytes(upstreamResponse, MAX_IMAGE_BYTES);
    } catch (error: unknown) {
      if (error instanceof Error && error.name === "PayloadTooLargeError") {
        return Response.json(
          { error: error.message },
          { status: 413, headers: NO_STORE_HEADERS }
        );
      }
      const message = error instanceof Error ? error.message : "未知错误";
      return Response.json(
        { error: `读取图片内容失败: ${message}` },
        { status: 502, headers: NO_STORE_HEADERS }
      );
    }

    if (imageBytes.byteLength === 0) {
      return Response.json(
        { error: "图片内容为空" },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const cacheControl = isLoopback
      ? "private, max-age=60"
      : isSchoolLogo
        ? `public, max-age=${SCHOOL_EDGE_TTL_SECONDS}, s-maxage=${SCHOOL_EDGE_TTL_SECONDS}, stale-while-revalidate=86400, immutable`
        : `public, max-age=${PUBLIC_BROWSER_TTL_SECONDS}, s-maxage=${PUBLIC_EDGE_TTL_SECONDS}, stale-while-revalidate=86400`;

    const etag = computeWeakEtag(imageBytes);
    const entry: CachedEntry = {
      bytes: imageBytes,
      contentType,
      etag,
      cacheControl,
      expires: now() + MEM_CACHE_TTL_MS,
    };

    if (!isLoopback && imageBytes.byteLength <= MAX_MEM_CACHE_BYTES) {
      memCache.set(memKey, entry);
      if (memCache.size > MEM_CACHE_LIMIT) {
        memCache.delete(memCache.keys().next().value!);
      }
    }

    if (edgeCache && !isLoopback) {
      const cacheableResponse = new Response(imageBytes, {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          "Content-Type": contentType,
          "Content-Length": String(imageBytes.byteLength),
          "Cache-Control": cacheControl,
          ETag: etag,
        },
      });
      try {
        await edgeCache.put(edgeCacheRequest, cacheableResponse);
      } catch {
        // Ignore edge cache write errors cleanly.
      }
    }

    return buildImageResponse(request, entry, "MISS");
  };
}

export const handleImageProxy = createImageProxyHandler();
