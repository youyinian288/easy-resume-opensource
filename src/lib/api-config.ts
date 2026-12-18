const PROXY_PATH = "/api/proxy/image";

function readViteApiBaseUrl(): string {
  try {
    const meta = import.meta as unknown as { env?: Record<string, unknown> };
    const val = meta?.env?.VITE_API_BASE_URL;
    if (typeof val === "string" && val.trim()) {
      return val.trim();
    }
  } catch {
    // Ignore when executed in pure Node test context
  }
  if (typeof process !== "undefined" && process.env) {
    const val = process.env.VITE_API_BASE_URL;
    if (typeof val === "string" && val.trim()) {
      return val.trim();
    }
  }
  return "";
}

export function getApiBaseUrl(): string {
  return readViteApiBaseUrl().replace(/\/+$/, "");
}

export function buildApiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const base = getApiBaseUrl();
  return base ? `${base}${normalizedPath}` : normalizedPath;
}

export function buildImageProxyUrl(src: string): string {
  const base = getApiBaseUrl();
  const proxyPrefix = `${PROXY_PATH}?`;
  const fullPrefix = base ? `${base}${proxyPrefix}` : "";
  if (
    src.startsWith(proxyPrefix) ||
    (fullPrefix && src.startsWith(fullPrefix))
  ) {
    return src;
  }
  if (!/^https?:\/\//i.test(src)) {
    return src;
  }
  return `${buildApiUrl(PROXY_PATH)}?url=${encodeURIComponent(src)}`;
}
