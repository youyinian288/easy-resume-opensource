import type { CloudApiConfig } from "./config";

export interface CloudUser {
  id: string;
  email?: string;
}

export interface CloudSession {
  accessToken: string;
  refreshToken: string;
  expiresAt: number; // Unix seconds
  user: CloudUser;
}

export interface UserEntitlement {
  tier: "free" | "pro_lifetime";
  isPro: boolean;
  productId: string | null;
  purchaseDate: string | null;
  creditsTotal: number;
  creditsRemaining: number;
}

export interface CloudResumeRow {
  id: string;
  user_id: string;
  client_resume_id: string;
  title: string;
  payload: unknown;
  source_platform: "web" | "ios";
  updated_at: string;
  deleted_at: string | null;
}

export const DEFAULT_ENTITLEMENT: UserEntitlement = {
  tier: "free",
  isPro: false,
  productId: null,
  purchaseDate: null,
  creditsTotal: 0,
  creditsRemaining: 0,
};

export class CloudApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "CloudApiError";
    this.status = status;
    this.code = code;
  }
}

function endpoint(config: CloudApiConfig, path: string): string {
  const base = config.baseUrl.replace(/\/+$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return base ? `${base}${normalizedPath}` : normalizedPath;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function generatePkceVerifier(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return bytesToBase64Url(bytes);
}

export async function computePkceChallenge(verifier: string): Promise<string> {
  const data = new TextEncoder().encode(verifier);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
  return bytesToBase64Url(digest);
}

export function buildAppleAuthorizeUrl(
  config: CloudApiConfig,
  redirectTo: string,
  codeChallenge: string
): string {
  const raw = endpoint(config, "/api/auth/apple/authorize");
  const url =
    raw.startsWith("http://") || raw.startsWith("https://")
      ? new URL(raw)
      : new URL(
          raw,
          typeof window !== "undefined"
            ? window.location.origin
            : "http://localhost"
        );
  url.searchParams.set("provider", "apple");
  url.searchParams.set("redirect_to", redirectTo);
  url.searchParams.set("code_challenge", codeChallenge);
  url.searchParams.set("code_challenge_method", "s256");
  url.searchParams.set("response_type", "code");
  return raw.startsWith("http://") || raw.startsWith("https://")
    ? url.toString()
    : `${url.pathname}${url.search}`;
}

function parseSessionPayload(data: Record<string, unknown>): CloudSession {
  const accessToken =
    typeof data.access_token === "string" ? data.access_token : "";
  const refreshToken =
    typeof data.refresh_token === "string" ? data.refresh_token : "";
  const expiresIn =
    typeof data.expires_in === "number" ? data.expires_in : 3600;
  const expiresAt =
    typeof data.expires_at === "number"
      ? data.expires_at
      : Math.floor(Date.now() / 1000) + expiresIn;
  const rawUser =
    data.user && typeof data.user === "object"
      ? (data.user as Record<string, unknown>)
      : {};
  const userId = typeof rawUser.id === "string" ? rawUser.id : "";
  const email = typeof rawUser.email === "string" ? rawUser.email : undefined;

  if (!accessToken || !userId) {
    throw new CloudApiError(
      502,
      "invalidSession",
      "Cloud server returned an incomplete session"
    );
  }

  return {
    accessToken,
    refreshToken,
    expiresAt,
    user: { id: userId, email },
  };
}

async function parseErrorResponse(res: Response): Promise<CloudApiError> {
  const text = await res.text().catch(() => "");
  try {
    const json = JSON.parse(text) as {
      code?: string;
      error?: string | { code?: string; message?: string };
      error_description?: string;
      msg?: string;
      message?: string;
    };
    const nestedCode =
      json.error && typeof json.error === "object" ? json.error.code : undefined;
    const nestedMsg =
      json.error && typeof json.error === "object"
        ? json.error.message
        : undefined;
    const code =
      json.code ||
      (typeof json.error === "string" ? json.error : nestedCode) ||
      `http_${res.status}`;
    const message =
      json.error_description ||
      nestedMsg ||
      json.msg ||
      json.message ||
      text ||
      res.statusText;
    return new CloudApiError(res.status, code, message);
  } catch {
    return new CloudApiError(
      res.status,
      `http_${res.status}`,
      text || res.statusText
    );
  }
}

export async function exchangeAuthCodeForSession(
  config: CloudApiConfig,
  authCode: string,
  codeVerifier: string,
  fetcher: typeof fetch = fetch
): Promise<CloudSession> {
  const res = await fetcher(endpoint(config, "/api/auth/token"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      grant_type: "pkce",
      auth_code: authCode,
      code_verifier: codeVerifier,
    }),
  });
  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
  return parseSessionPayload((await res.json()) as Record<string, unknown>);
}

export async function refreshCloudSession(
  config: CloudApiConfig,
  refreshToken: string,
  fetcher: typeof fetch = fetch
): Promise<CloudSession> {
  const res = await fetcher(endpoint(config, "/api/auth/refresh"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: refreshToken }),
  });
  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
  return parseSessionPayload((await res.json()) as Record<string, unknown>);
}

export async function signOutCloud(
  config: CloudApiConfig,
  accessToken: string,
  refreshToken?: string,
  fetcher: typeof fetch = fetch
): Promise<void> {
  try {
    await fetcher(endpoint(config, "/api/auth/logout"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(
        refreshToken ? { refresh_token: refreshToken } : {}
      ),
    });
  } catch {
    // Best-effort server logout
  }
}

export async function fetchUserEntitlement(
  config: CloudApiConfig,
  accessToken: string,
  fetcher: typeof fetch = fetch
): Promise<UserEntitlement> {
  const res = await fetcher(endpoint(config, "/api/entitlement"), {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
  const row = (await res.json()) as {
    tier?: string;
    isPro?: boolean;
    productId?: string | null;
    product_id?: string | null;
    purchaseDate?: string | null;
    purchase_date?: string | null;
    revoked_at?: string | null;
    creditsTotal?: number;
    credits_total?: number;
    creditsRemaining?: number;
    credits_remaining?: number;
  };
  if (!row) {
    return { ...DEFAULT_ENTITLEMENT };
  }
  const isPro =
    typeof row.isPro === "boolean"
      ? row.isPro
      : row.tier === "pro_lifetime" && !row.revoked_at;
  const creditsTotal =
    typeof row.creditsTotal === "number"
      ? row.creditsTotal
      : typeof row.credits_total === "number"
        ? row.credits_total
        : 0;
  const creditsRemaining =
    typeof row.creditsRemaining === "number"
      ? row.creditsRemaining
      : typeof row.credits_remaining === "number"
        ? row.credits_remaining
        : 0;
  return {
    tier: isPro ? "pro_lifetime" : "free",
    isPro,
    productId: row.productId ?? row.product_id ?? null,
    purchaseDate: row.purchaseDate ?? row.purchase_date ?? null,
    creditsTotal,
    creditsRemaining,
  };
}

export async function listCloudResumes(
  config: CloudApiConfig,
  accessToken: string,
  fetcher: typeof fetch = fetch
): Promise<CloudResumeRow[]> {
  const res = await fetcher(endpoint(config, "/api/resumes?include_deleted=1"), {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
  const data = (await res.json()) as
    | { resumes?: CloudResumeRow[] }
    | CloudResumeRow[];
  return Array.isArray(data) ? data : (data.resumes ?? []);
}

export async function upsertCloudResume(
  config: CloudApiConfig,
  accessToken: string,
  row: {
    client_resume_id: string;
    title: string;
    payload: unknown;
    updated_at: string;
    base_updated_at?: string;
  },
  fetcher: typeof fetch = fetch
): Promise<{ updated_at?: string; stale?: boolean }> {
  const body: Record<string, unknown> = {
    title: row.title,
    payload: row.payload,
    source_platform: "web",
    updated_at: row.updated_at,
  };
  if (row.base_updated_at) {
    body.base_updated_at = row.base_updated_at;
  }

  const res = await fetcher(
    endpoint(
      config,
      `/api/resumes/${encodeURIComponent(row.client_resume_id)}`
    ),
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(body),
    }
  );
  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
  const text = await res.text().catch(() => "");
  if (!text) {
    return {};
  }
  try {
    const json = JSON.parse(text) as {
      updated_at?: unknown;
      stale?: unknown;
      resume?: { updated_at?: unknown };
    };
    const updatedAt =
      typeof json?.updated_at === "string"
        ? json.updated_at
        : typeof json?.resume?.updated_at === "string"
          ? json.resume.updated_at
          : undefined;
    const stale = json?.stale === true;
    return {
      ...(updatedAt ? { updated_at: updatedAt } : {}),
      ...(stale ? { stale: true } : {}),
    };
  } catch {
    return {};
  }
}

export async function softDeleteCloudResume(
  config: CloudApiConfig,
  accessToken: string,
  clientResumeId: string,
  deletedAtIso: string,
  fetcher: typeof fetch = fetch
): Promise<void> {
  const res = await fetcher(
    endpoint(config, `/api/resumes/${encodeURIComponent(clientResumeId)}`),
    {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        deleted_at: deletedAtIso,
        source_platform: "web",
      }),
    }
  );
  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
}
