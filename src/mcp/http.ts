import { BRAND, GITHUB_REPO_URL } from "@/config/brand";
import { EASY_RESUME_LANDING_MD, EASY_RESUME_SKILL_MD } from "@/generated/skillDoc";
import {
  DEFAULT_MCP_PROTOCOL_VERSION,
  MCP_PROMPTS_SUMMARY,
  MCP_RESOURCES_SUMMARY,
  MCP_SERVER_INFO,
  MCP_TOOLS_SUMMARY,
  SUPPORTED_MCP_PROTOCOL_VERSIONS,
  handleMcpJsonRpcMessage,
  type JsonRpcResponse,
} from "./server";

const MAX_MCP_REQUEST_BYTES = 512 * 1024; // 512 KB
const MAX_MCP_BATCH_SIZE = 20;

function buildCorsHeaders(extra?: Record<string, string>): Headers {
  const headers = new Headers({
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers":
      "Content-Type, Accept, MCP-Protocol-Version, Mcp-Session-Id, Last-Event-ID, Authorization",
    "Access-Control-Expose-Headers": "MCP-Protocol-Version, Mcp-Session-Id",
    "Cache-Control": "no-store",
    ...extra,
  });
  return headers;
}

export function isMcpRequestPath(pathname: string): boolean {
  return pathname === "/mcp" || pathname === "/mcp/";
}

export function isMcpDiscoveryPath(pathname: string): boolean {
  return (
    pathname === "/.well-known/mcp.json" ||
    pathname === "/.well-known/mcp/server-card.json"
  );
}

export function isAgentCardPath(pathname: string): boolean {
  return (
    pathname === "/.well-known/agent-card.json" ||
    pathname === "/.well-known/agent.json"
  );
}

function resolveSiteUrl(request: Request): string {
  const envSiteUrl =
    typeof process !== "undefined" && process.env
      ? process.env.LUCKY_RESUME_SITE_URL?.trim() ||
        process.env.VITE_SITE_URL?.trim()
      : "";
  if (envSiteUrl) {
    return envSiteUrl.replace(/\/+$/, "");
  }
  try {
    const url = new URL(request.url);
    if (
      (url.protocol === "https:" || url.protocol === "http:") &&
      url.host &&
      !url.username &&
      !url.password
    ) {
      return `${url.protocol}//${url.host}`;
    }
  } catch {
    // Fall through to brand default
  }
  return BRAND.siteUrl.replace(/\/+$/, "");
}

function shouldReturnSse(acceptHeader: string | null): boolean {
  if (!acceptHeader) return false;
  const normalized = acceptHeader.toLowerCase();
  return (
    normalized.includes("text/event-stream") &&
    !normalized.includes("application/json") &&
    !normalized.includes("*/*")
  );
}

function isSupportedProtocolVersion(version: string): boolean {
  return (SUPPORTED_MCP_PROTOCOL_VERSIONS as readonly string[]).includes(version);
}

function extractProtocolVersion(
  request: Request,
  responses: JsonRpcResponse[]
): string {
  for (const res of responses) {
    if (
      res.result &&
      typeof res.result === "object" &&
      "protocolVersion" in res.result &&
      typeof (res.result as { protocolVersion?: unknown }).protocolVersion ===
        "string"
    ) {
      return (res.result as { protocolVersion: string }).protocolVersion;
    }
  }
  const headerVersion = request.headers.get("mcp-protocol-version")?.trim();
  if (headerVersion && isSupportedProtocolVersion(headerVersion)) {
    return headerVersion;
  }
  return DEFAULT_MCP_PROTOCOL_VERSION;
}

async function readBodyWithinLimit(
  request: Request,
  maxBytes: number
): Promise<string> {
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const declared = Number(contentLengthHeader);
    if (Number.isFinite(declared) && declared > maxBytes) {
      throw new PayloadTooLargeError(maxBytes);
    }
  }

  if (!request.body) {
    const buffer = await request.arrayBuffer();
    if (buffer.byteLength > maxBytes) {
      throw new PayloadTooLargeError(maxBytes);
    }
    return new TextDecoder().decode(buffer);
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel("Payload too large").catch(() => {});
        throw new PayloadTooLargeError(maxBytes);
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
  return new TextDecoder().decode(combined);
}

class PayloadTooLargeError extends Error {
  constructor(maxBytes: number) {
    super(`Request body exceeds ${maxBytes} bytes limit`);
    this.name = "PayloadTooLargeError";
  }
}

export async function handleMcpDiscoveryRequest(
  request: Request
): Promise<Response> {
  const method = request.method.toUpperCase();

  if (method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: buildCorsHeaders(),
    });
  }

  if (method !== "GET" && method !== "HEAD") {
    return new Response(
      JSON.stringify({ error: `Method ${method} not allowed` }),
      {
        status: 405,
        headers: buildCorsHeaders({
          Allow: "GET, HEAD, OPTIONS",
          "Content-Type": "application/json; charset=utf-8",
        }),
      }
    );
  }

  const siteUrl = resolveSiteUrl(request);
  const endpoint = `${siteUrl}/mcp`;
  const card = {
    name: "io.github.youyinian288/easy-resume",
    title: "EasyResume",
    description:
      "Build, edit, audit ATS/JD match, anonymize, import & export multilingual resumes across 17 templates with one-click editor links.",
    version: MCP_SERVER_INFO.version,
    protocolVersion: DEFAULT_MCP_PROTOCOL_VERSION,
    protocolVersions: [...SUPPORTED_MCP_PROTOCOL_VERSIONS],
    websiteUrl: siteUrl,
    documentationUrl: `${siteUrl}/en/features/mcp-agent-skill`,
    privacyPolicyUrl: `${siteUrl}/en/privacy`,
    termsOfServiceUrl: `${siteUrl}/en/terms`,
    repository: GITHUB_REPO_URL,
    llmsTxt: `${siteUrl}/llms.txt`,
    llmsFullTxt: `${siteUrl}/llms-full.txt`,
    skillUrl: `${siteUrl}/skill.md`,
    skillsIndexUrl: `${siteUrl}/.well-known/skills/index.json`,
    agentCardUrl: `${siteUrl}/.well-known/agent-card.json`,
    transport: {
      type: "streamable-http",
      endpoint,
    },
    remotes: [
      {
        type: "streamable-http",
        url: endpoint,
      },
    ],
    authentication: {
      type: "none",
      required: false,
    },
    capabilities: {
      tools: true,
      resources: true,
      prompts: true,
    },
    tools: MCP_TOOLS_SUMMARY,
    resources: MCP_RESOURCES_SUMMARY,
    prompts: MCP_PROMPTS_SUMMARY,
  };

  const headers = buildCorsHeaders({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "public, max-age=3600",
    Vary: "Host, X-Forwarded-Proto",
  });

  if (method === "HEAD") {
    return new Response(null, { status: 200, headers });
  }

  return new Response(JSON.stringify(card, null, 2), {
    status: 200,
    headers,
  });
}

export async function handleAgentCardRequest(
  request: Request
): Promise<Response> {
  const method = request.method.toUpperCase();

  if (method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: buildCorsHeaders(),
    });
  }

  if (method !== "GET" && method !== "HEAD") {
    return new Response(
      JSON.stringify({ error: `Method ${method} not allowed` }),
      {
        status: 405,
        headers: buildCorsHeaders({
          Allow: "GET, HEAD, OPTIONS",
          "Content-Type": "application/json; charset=utf-8",
        }),
      }
    );
  }

  const siteUrl = resolveSiteUrl(request);
  const agentCard = {
    name: "EasyResume",
    description:
      "Stateless multilingual ATS resume builder, JD keyword auditor, PII anonymizer, and Markdown/iOS JSON converter returning clickable EasyResume Workbench editor links.",
    url: `${siteUrl}/mcp`,
    version: MCP_SERVER_INFO.version,
    protocolVersion: "0.3.0",
    provider: {
      organization: "EasyResume",
      url: siteUrl,
    },
    documentationUrl: `${siteUrl}/en/features/mcp-agent-skill`,
    capabilities: {
      streaming: true,
      pushNotifications: false,
      stateTransitionHistory: false,
    },
    authentication: {
      schemes: ["none"],
    },
    defaultInputModes: ["text/plain", "text/markdown", "application/json"],
    defaultOutputModes: ["text/plain", "text/markdown", "application/json"],
    skills: [
      {
        id: "create-resume",
        name: "Create & Edit Multilingual Resumes",
        description:
          "Build or patch structured resumes across 17 ATS and regional templates (US-ATS, JP JIS, DE DIN, FR CV) and return a clickable editorUrl.",
        tags: ["resume", "cv", "ats", "rirekisho", "lebenslauf", "mcp"],
      },
      {
        id: "audit-resume-ats",
        name: "Audit ATS Compatibility & JD Keyword Match",
        description:
          "Evaluate single-column parsing, De-AI clichés, parser tenure/date health, and missing Job Description keywords.",
        tags: ["ats", "keyword-match", "de-ai", "audit"],
      },
      {
        id: "anonymize-resume",
        name: "Anonymize Resume for Peer Review",
        description:
          "Redact candidate name, contacts, employers, schools, and photo for safe forum sharing.",
        tags: ["privacy", "pii", "redaction", "anonymize"],
      },
    ],
    extensions: {
      mcp: {
        transport: "streamable-http",
        endpoint: `${siteUrl}/mcp`,
        serverCard: `${siteUrl}/.well-known/mcp.json`,
      },
      agentSkills: {
        index: `${siteUrl}/.well-known/skills/index.json`,
        skillMd: `${siteUrl}/skill.md`,
      },
      llmsTxt: `${siteUrl}/llms.txt`,
      llmsFullTxt: `${siteUrl}/llms-full.txt`,
    },
  };

  const headers = buildCorsHeaders({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "public, max-age=3600",
    Vary: "Host, X-Forwarded-Proto",
  });

  if (method === "HEAD") {
    return new Response(null, { status: 200, headers });
  }

  return new Response(JSON.stringify(agentCard, null, 2), {
    status: 200,
    headers,
  });
}

export function tryHandleMarkdownNegotiation(
  request: Request
): Response | null {
  const method = request.method.toUpperCase();
  if (method !== "GET" && method !== "HEAD") return null;

  const accept = (request.headers.get("accept") || "").toLowerCase();
  if (!accept.includes("text/markdown") || accept.includes("text/html")) {
    return null;
  }

  const pathname = new URL(request.url).pathname.replace(/\/+$/, "") || "/";
  let markdown: string | null = null;

  if (pathname === "/" || pathname === "/en") {
    markdown = EASY_RESUME_LANDING_MD.en;
  } else if (pathname === "/zh") {
    markdown = EASY_RESUME_LANDING_MD.zh;
  } else if (pathname === "/ja") {
    markdown = EASY_RESUME_LANDING_MD.ja;
  } else if (
    pathname === "/en/features/mcp-agent-skill" ||
    pathname === "/zh/features/mcp-agent-skill" ||
    pathname === "/ja/features/mcp-agent-skill"
  ) {
    markdown = EASY_RESUME_SKILL_MD;
  }

  if (!markdown) return null;

  const headers = new Headers({
    "Content-Type": "text/markdown; charset=utf-8",
    "Cache-Control": "public, max-age=3600",
    Vary: "Accept",
    "X-Content-Type-Options": "nosniff",
  });

  if (method === "HEAD") {
    return new Response(null, { status: 200, headers });
  }

  return new Response(markdown, { status: 200, headers });
}

export async function handleMcpHttpRequest(
  request: Request
): Promise<Response> {
  const method = request.method.toUpperCase();

  if (method === "OPTIONS" || method === "DELETE") {
    return new Response(null, {
      status: 204,
      headers: buildCorsHeaders(),
    });
  }

  if (method === "GET") {
    return new Response(
      JSON.stringify({
        error: "Method Not Allowed",
        message:
          "EasyResume MCP is a stateless Streamable HTTP endpoint. Send JSON-RPC 2.0 requests via POST /mcp.",
      }),
      {
        status: 405,
        headers: buildCorsHeaders({
          Allow: "POST, DELETE, OPTIONS",
          "Content-Type": "application/json; charset=utf-8",
        }),
      }
    );
  }

  if (method !== "POST") {
    return new Response(
      JSON.stringify({ error: `Method ${method} not allowed` }),
      {
        status: 405,
        headers: buildCorsHeaders({
          Allow: "POST, DELETE, OPTIONS",
          "Content-Type": "application/json; charset=utf-8",
        }),
      }
    );
  }

  const requestedHeaderVersion = request.headers.get("mcp-protocol-version")?.trim();
  if (requestedHeaderVersion && !isSupportedProtocolVersion(requestedHeaderVersion)) {
    return new Response(
      JSON.stringify({
        jsonrpc: "2.0",
        id: null,
        error: {
          code: -32600,
          message: `Unsupported MCP-Protocol-Version: ${requestedHeaderVersion}`,
        },
      }),
      {
        status: 400,
        headers: buildCorsHeaders({
          "Content-Type": "application/json; charset=utf-8",
        }),
      }
    );
  }

  let rawBody: string;
  try {
    rawBody = await readBodyWithinLimit(request, MAX_MCP_REQUEST_BYTES);
  } catch (error) {
    if (error instanceof PayloadTooLargeError) {
      return new Response(
        JSON.stringify({
          jsonrpc: "2.0",
          id: null,
          error: { code: -32600, message: error.message },
        }),
        {
          status: 413,
          headers: buildCorsHeaders({
            "Content-Type": "application/json; charset=utf-8",
          }),
        }
      );
    }
    return new Response(
      JSON.stringify({
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: "Failed to read request body" },
      }),
      {
        status: 400,
        headers: buildCorsHeaders({
          "Content-Type": "application/json; charset=utf-8",
        }),
      }
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return new Response(
      JSON.stringify({
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: "Parse error: invalid JSON" },
      }),
      {
        status: 400,
        headers: buildCorsHeaders({
          "Content-Type": "application/json; charset=utf-8",
        }),
      }
    );
  }

  const siteUrl = resolveSiteUrl(request);
  const ctx = { siteUrl };

  if (Array.isArray(parsed)) {
    if (parsed.length === 0) {
      return new Response(
        JSON.stringify({
          jsonrpc: "2.0",
          id: null,
          error: { code: -32600, message: "Invalid Request: empty batch" },
        }),
        {
          status: 400,
          headers: buildCorsHeaders({
            "Content-Type": "application/json; charset=utf-8",
          }),
        }
      );
    }
    if (parsed.length > MAX_MCP_BATCH_SIZE) {
      return new Response(
        JSON.stringify({
          jsonrpc: "2.0",
          id: null,
          error: {
            code: -32600,
            message: `Invalid Request: batch size exceeds ${MAX_MCP_BATCH_SIZE}`,
          },
        }),
        {
          status: 400,
          headers: buildCorsHeaders({
            "Content-Type": "application/json; charset=utf-8",
          }),
        }
      );
    }

    const maybeResponses = await Promise.all(
      parsed.map((item) => handleMcpJsonRpcMessage(item, ctx))
    );
    const responses = maybeResponses.filter(
      (item): item is JsonRpcResponse => item !== null
    );

    if (responses.length === 0) {
      return new Response(null, {
        status: 202,
        headers: buildCorsHeaders(),
      });
    }

    const protocolVersion = extractProtocolVersion(request, responses);
    if (shouldReturnSse(request.headers.get("accept"))) {
      const sseBody = responses
        .map((r) => `event: message\ndata: ${JSON.stringify(r)}\n\n`)
        .join("");
      return new Response(sseBody, {
        status: 200,
        headers: buildCorsHeaders({
          "Content-Type": "text/event-stream; charset=utf-8",
          "MCP-Protocol-Version": protocolVersion,
        }),
      });
    }

    return new Response(JSON.stringify(responses), {
      status: 200,
      headers: buildCorsHeaders({
        "Content-Type": "application/json; charset=utf-8",
        "MCP-Protocol-Version": protocolVersion,
      }),
    });
  }

  const response = await handleMcpJsonRpcMessage(parsed, ctx);
  if (response === null) {
    return new Response(null, {
      status: 202,
      headers: buildCorsHeaders(),
    });
  }

  const protocolVersion = extractProtocolVersion(request, [response]);
  if (shouldReturnSse(request.headers.get("accept"))) {
    const sseBody = `event: message\ndata: ${JSON.stringify(response)}\n\n`;
    return new Response(sseBody, {
      status: 200,
      headers: buildCorsHeaders({
        "Content-Type": "text/event-stream; charset=utf-8",
        "MCP-Protocol-Version": protocolVersion,
      }),
    });
  }

  return new Response(JSON.stringify(response), {
    status: 200,
    headers: buildCorsHeaders({
      "Content-Type": "application/json; charset=utf-8",
      "MCP-Protocol-Version": protocolVersion,
    }),
  });
}
