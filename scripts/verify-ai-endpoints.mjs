#!/usr/bin/env node

const args = process.argv.slice(2);
const urlFlagIndex = args.indexOf("--url");
const rawBaseUrl =
  (urlFlagIndex !== -1 ? args[urlFlagIndex + 1] : undefined) ||
  process.env.SITE_URL ||
  process.env.VITE_SITE_URL ||
  "https://cv.oncebench.com";

const baseUrl = rawBaseUrl.trim().replace(/\/+$/, "");
const EXPECTED_MCP_NAME = "io.github.youyinian288/easy-resume";

let passed = 0;
let failed = 0;

function ok(label, detail = "") {
  passed += 1;
  console.log(`PASS  ${label}${detail ? ` — ${detail}` : ""}`);
}

function fail(label, detail = "") {
  failed += 1;
  console.error(`FAIL  ${label}${detail ? ` — ${detail}` : ""}`);
}

async function postJsonRpc(method, params = {}, id = 1) {
  const res = await fetch(`${baseUrl}/mcp`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`HTTP ${res.status} non-JSON body: ${text.slice(0, 120)}`);
  }
  if (!res.ok || json.error) {
    throw new Error(`HTTP ${res.status}: ${JSON.stringify(json.error ?? json)}`);
  }
  return json.result;
}

async function checkJsonEndpoint(path, validate) {
  const url = `${baseUrl}${path}`;
  try {
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (res.status !== 200) {
      fail(`GET ${path}`, `expected 200, got ${res.status}`);
      return;
    }
    const data = await res.json();
    const detail = validate(data);
    ok(`GET ${path}`, detail);
  } catch (error) {
    fail(`GET ${path}`, error instanceof Error ? error.message : String(error));
  }
}

async function checkTextEndpoint(path, validate, extraHeaders = {}) {
  const url = `${baseUrl}${path}`;
  try {
    const res = await fetch(url, { headers: extraHeaders });
    if (res.status !== 200) {
      fail(`GET ${path}`, `expected 200, got ${res.status}`);
      return;
    }
    const text = await res.text();
    const detail = validate(text, res);
    ok(`GET ${path}`, detail);
  } catch (error) {
    fail(`GET ${path}`, error instanceof Error ? error.message : String(error));
  }
}

console.log(`Verifying EasyResume AI & MCP endpoints against ${baseUrl}...\n`);

// 1. MCP JSON-RPC lifecycle
try {
  const init = await postJsonRpc("initialize", {
    protocolVersion: "2025-11-25",
    clientInfo: { name: "verify-ai-endpoints", version: "1.0.0" },
  });
  if (init.protocolVersion !== "2025-11-25") {
    throw new Error(`unexpected protocolVersion: ${init.protocolVersion}`);
  }
  ok("POST /mcp (initialize)", `protocolVersion=${init.protocolVersion}`);
} catch (error) {
  fail("POST /mcp (initialize)", error instanceof Error ? error.message : String(error));
}

try {
  const toolsRes = await postJsonRpc("tools/list", {}, 2);
  const names = (toolsRes.tools || []).map((t) => t.name);
  if (names.length !== 8 || !names.includes("audit_resume_ats") || !names.includes("anonymize_resume")) {
    throw new Error(`expected 8 tools, got ${names.length}: ${names.join(", ")}`);
  }
  ok("POST /mcp (tools/list)", `${names.length} tools`);
} catch (error) {
  fail("POST /mcp (tools/list)", error instanceof Error ? error.message : String(error));
}

try {
  const resourcesRes = await postJsonRpc("resources/list", {}, 3);
  const uris = (resourcesRes.resources || []).map((r) => r.uri);
  if (uris.length !== 3 || !uris.includes("lucky-resume://skill")) {
    throw new Error(`expected 3 resources incl. lucky-resume://skill, got ${uris.join(", ")}`);
  }
  ok("POST /mcp (resources/list)", `${uris.length} resources`);
} catch (error) {
  fail("POST /mcp (resources/list)", error instanceof Error ? error.message : String(error));
}

try {
  const promptsRes = await postJsonRpc("prompts/list", {}, 4);
  const promptNames = (promptsRes.prompts || []).map((p) => p.name);
  if (promptNames.length !== 3 || !promptNames.includes("audit_and_fix_resume")) {
    throw new Error(`expected 3 prompts incl. audit_and_fix_resume, got ${promptNames.join(", ")}`);
  }
  ok("POST /mcp (prompts/list)", `${promptNames.length} prompts`);
} catch (error) {
  fail("POST /mcp (prompts/list)", error instanceof Error ? error.message : String(error));
}

// 2. Discovery cards
for (const path of ["/.well-known/mcp.json", "/.well-known/mcp/server-card.json"]) {
  await checkJsonEndpoint(path, (data) => {
    if (data.name !== EXPECTED_MCP_NAME) {
      throw new Error(`expected name=${EXPECTED_MCP_NAME}, got ${data.name}`);
    }
    if (data.authentication?.required !== false) {
      throw new Error("expected authentication.required=false");
    }
    if (!Array.isArray(data.tools) || data.tools.length !== 8) {
      throw new Error(`expected 8 tools in server card, got ${data.tools?.length}`);
    }
    return `name=${data.name}, tools=${data.tools.length}`;
  });
}

await checkJsonEndpoint("/.well-known/agent-card.json", (data) => {
  if (data.name !== "EasyResume" || !Array.isArray(data.skills) || data.skills.length < 3) {
    throw new Error("invalid A2A agent-card payload");
  }
  return `protocolVersion=${data.protocolVersion}, skills=${data.skills.length}`;
});

await checkJsonEndpoint("/.well-known/skills/index.json", (data) => {
  if (data.skills?.[0]?.name !== "easy-resume") {
    throw new Error(`unexpected skills index payload: ${JSON.stringify(data)}`);
  }
  return `skills=${data.skills.length}`;
});

// 3. Skill, LLM context & Markdown docs
await checkTextEndpoint("/skill.md", (text) => {
  if (!text.includes("name: easy-resume") || !text.includes("audit_resume_ats")) {
    throw new Error("missing expected SKILL.md frontmatter or tool reference");
  }
  return `${text.length} chars`;
});

await checkTextEndpoint("/llms.txt", (text) => {
  if (!text.includes("AI Agent, MCP & Skill Integration")) {
    throw new Error("missing AI Agent, MCP & Skill Integration section");
  }
  return `${text.length} chars`;
});

await checkTextEndpoint("/llms-full.txt", (text) => {
  if (!text.includes("name: easy-resume")) {
    throw new Error("llms-full.txt missing embedded SKILL.md");
  }
  return `${text.length} chars`;
});

for (const mdPath of ["/en.md", "/zh.md", "/ja.md"]) {
  await checkTextEndpoint(mdPath, (text) => {
    if (!text.includes("/mcp")) {
      throw new Error(`${mdPath} missing /mcp`);
    }
    return `${text.length} chars`;
  });
}

await checkTextEndpoint("/robots.txt", (text) => {
  if (!text.includes("Content-Signal: ai-train=yes, search=yes, ai-input=yes")) {
    throw new Error("robots.txt missing Content-Signal directive");
  }
  return "Content-Signal verified";
});

for (const pagePath of ["/en/features/mcp-agent-skill", "/zh/features/mcp-agent-skill"]) {
  await checkTextEndpoint(pagePath, (text, res) => {
    if (!text.includes("https://cv.oncebench.com/mcp") && !text.includes("/mcp")) {
      throw new Error(`${pagePath} missing MCP setup content`);
    }
    const linkHeader = res.headers.get("link") || "";
    return `HTTP 200${linkHeader ? `, Link header present` : ""}`;
  });
}

console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
if (failed > 0) {
  process.exit(1);
}
