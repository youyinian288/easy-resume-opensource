import { getApiBaseUrl } from "@/lib/api-config";

export interface CloudApiConfig {
  baseUrl: string;
}

function readViteCloudEnabled(): string {
  try {
    const meta = import.meta as unknown as { env?: Record<string, unknown> };
    const val = meta?.env?.VITE_CLOUD_SYNC_ENABLED;
    if (typeof val === "string" && val.trim()) {
      return val.trim();
    }
  } catch {
    // Ignore when executed in pure Node test context
  }
  if (typeof process !== "undefined" && process.env) {
    const val = process.env.VITE_CLOUD_SYNC_ENABLED;
    if (typeof val === "string" && val.trim()) {
      return val.trim();
    }
  }
  return "";
}

export function isCloudSyncConfigured(): boolean {
  if (getApiBaseUrl()) return true;
  return readViteCloudEnabled().toLowerCase() === "true";
}

export function getCloudApiConfig(): CloudApiConfig | null {
  if (!isCloudSyncConfigured()) return null;
  return { baseUrl: getApiBaseUrl() };
}
