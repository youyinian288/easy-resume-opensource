import type { ResumeData } from "@/types/resume";

export const DRAFT_TOKEN_PREFIX_DEFLATE = "v1.";
export const DRAFT_TOKEN_PREFIX_RAW = "v0.";
export const MAX_DRAFT_JSON_BYTES = 262_144; // 256 KB

const BASE64_CHUNK_SIZE = 8192;

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += BASE64_CHUNK_SIZE) {
    const chunk = bytes.subarray(offset, offset + BASE64_CHUNK_SIZE);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function base64UrlToBytes(encoded: string): Uint8Array {
  const normalized = encoded.replace(/-/g, "+").replace(/_/g, "/");
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(normalized)) {
    throw new Error("Invalid base64url draft token encoding");
  }
  const padLength = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + "=".repeat(padLength);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function readStreamWithLimit(
  readable: ReadableStream<Uint8Array>,
  maxBytes: number
): Promise<Uint8Array> {
  const reader = readable.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;

      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel("Draft payload exceeds maximum allowed size").catch(() => {});
        throw new Error(
          `Decoded draft payload exceeds ${maxBytes} bytes limit`
        );
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const combined = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return combined;
}

async function deflateRawBytes(input: Uint8Array): Promise<Uint8Array> {
  const stream = new CompressionStream("deflate-raw");
  const writer = stream.writable.getWriter();
  const writePromise = writer
    .write(input as unknown as BufferSource)
    .then(() => writer.close());
  const readPromise = readStreamWithLimit(
    stream.readable as ReadableStream<Uint8Array>,
    MAX_DRAFT_JSON_BYTES + 1024
  );
  const [, output] = await Promise.all([writePromise, readPromise]);
  return output;
}

async function inflateRawBytes(input: Uint8Array): Promise<Uint8Array> {
  const stream = new DecompressionStream("deflate-raw");
  const writer = stream.writable.getWriter();
  const writePromise = writer
    .write(input as unknown as BufferSource)
    .then(() => writer.close())
    .catch(() => {
      // Ignore write error when reader cancels or stream errors
    });
  const output = await readStreamWithLimit(
    stream.readable as ReadableStream<Uint8Array>,
    MAX_DRAFT_JSON_BYTES
  );
  await writePromise;
  return output;
}

export function extractDraftTokenFromInput(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (
    trimmed.startsWith(DRAFT_TOKEN_PREFIX_DEFLATE) ||
    trimmed.startsWith(DRAFT_TOKEN_PREFIX_RAW)
  ) {
    return trimmed;
  }

  if (trimmed.includes("://") || trimmed.startsWith("/") || trimmed.includes("draft=")) {
    try {
      const url = new URL(
        trimmed,
        trimmed.startsWith("/") ? "https://lucky-resume.local" : undefined
      );
      if (url.hash) {
        const hashParams = new URLSearchParams(url.hash.replace(/^#/, ""));
        const hashDraft = hashParams.get("draft")?.trim();
        if (hashDraft) return hashDraft;
      }
      const queryDraft = url.searchParams.get("draft")?.trim();
      if (queryDraft) return queryDraft;
    } catch {
      const match = /(?:^|[#?&])draft=([^&#\s]+)/.exec(trimmed);
      if (match?.[1]) {
        try {
          return decodeURIComponent(match[1]).trim();
        } catch {
          return null;
        }
      }
    }
  }

  return null;
}

export async function encodeResumeDraft(resume: ResumeData): Promise<string> {
  const json = JSON.stringify(resume);
  const bytes = new TextEncoder().encode(json);
  if (bytes.byteLength > MAX_DRAFT_JSON_BYTES) {
    throw new Error(
      `Resume JSON size (${bytes.byteLength} bytes) exceeds ${MAX_DRAFT_JSON_BYTES} bytes limit`
    );
  }

  if (typeof CompressionStream !== "undefined") {
    const compressed = await deflateRawBytes(bytes);
    return `${DRAFT_TOKEN_PREFIX_DEFLATE}${bytesToBase64Url(compressed)}`;
  }

  return `${DRAFT_TOKEN_PREFIX_RAW}${bytesToBase64Url(bytes)}`;
}

export async function decodeResumeDraft(
  tokenOrUrl: string
): Promise<Record<string, unknown>> {
  const extracted = extractDraftTokenFromInput(tokenOrUrl);
  const token = extracted ?? tokenOrUrl.trim();
  if (!token) {
    throw new Error("Empty draft token");
  }

  let jsonBytes: Uint8Array;

  if (token.startsWith(DRAFT_TOKEN_PREFIX_DEFLATE)) {
    const body = token.slice(DRAFT_TOKEN_PREFIX_DEFLATE.length);
    if (!body) {
      throw new Error("Draft token payload is empty");
    }
    const maxEncodedLength = Math.ceil(((MAX_DRAFT_JSON_BYTES + 1024) * 4) / 3) + 4;
    if (body.length > maxEncodedLength) {
      throw new Error(
        `Compressed draft payload exceeds ${MAX_DRAFT_JSON_BYTES} bytes limit`
      );
    }
    if (typeof DecompressionStream === "undefined") {
      throw new Error(
        "DecompressionStream is unavailable in this runtime to decode v1 draft token"
      );
    }
    const compressedBytes = base64UrlToBytes(body);
    if (compressedBytes.byteLength > MAX_DRAFT_JSON_BYTES + 1024) {
      throw new Error(
        `Compressed draft payload exceeds ${MAX_DRAFT_JSON_BYTES} bytes limit`
      );
    }
    jsonBytes = await inflateRawBytes(compressedBytes);
  } else if (token.startsWith(DRAFT_TOKEN_PREFIX_RAW)) {
    const body = token.slice(DRAFT_TOKEN_PREFIX_RAW.length);
    if (!body) {
      throw new Error("Draft token payload is empty");
    }
    const maxEncodedLength = Math.ceil((MAX_DRAFT_JSON_BYTES * 4) / 3) + 4;
    if (body.length > maxEncodedLength) {
      throw new Error(
        `Decoded draft payload exceeds ${MAX_DRAFT_JSON_BYTES} bytes limit`
      );
    }
    jsonBytes = base64UrlToBytes(body);
    if (jsonBytes.byteLength > MAX_DRAFT_JSON_BYTES) {
      throw new Error(
        `Decoded draft payload exceeds ${MAX_DRAFT_JSON_BYTES} bytes limit`
      );
    }
  } else {
    throw new Error(
      `Unsupported draft token prefix (expected "${DRAFT_TOKEN_PREFIX_DEFLATE}" or "${DRAFT_TOKEN_PREFIX_RAW}")`
    );
  }

  const jsonText = new TextDecoder().decode(jsonBytes);
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error("Decoded draft payload is not valid JSON");
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Decoded draft payload must be a JSON object");
  }

  return parsed as Record<string, unknown>;
}

export function buildEditorImportUrl(siteUrl: string, draftToken: string): string {
  const normalizedBase = siteUrl.trim().replace(/\/+$/, "");
  return `${normalizedBase}/app/import#draft=${draftToken}`;
}
