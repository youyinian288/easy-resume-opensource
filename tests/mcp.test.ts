import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DEFAULT_TEMPLATES } from "../src/config";
import {
  MAX_DRAFT_JSON_BYTES,
  buildEditorImportUrl,
  decodeResumeDraft,
  encodeResumeDraft,
  extractDraftTokenFromInput,
} from "../src/mcp/draftCodec";
import {
  handleAgentCardRequest,
  handleMcpDiscoveryRequest,
  handleMcpHttpRequest,
  isAgentCardPath,
  isMcpDiscoveryPath,
  tryHandleMarkdownNegotiation,
} from "../src/mcp/http";
import { buildResumeFromInput } from "../src/mcp/resumeTransform";
import { normalizeImportedResumePayload } from "../src/utils/resumeJsonImport";

async function postMcp(
  body: unknown,
  headers: Record<string, string> = {}
): Promise<Response> {
  return handleMcpHttpRequest(
    new Request("https://resume.example.com/mcp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...headers,
      },
      body: typeof body === "string" ? body : JSON.stringify(body),
    })
  );
}

test("draftCodec round-trips multilingual resume and URL hash extraction", async () => {
  const resume = buildResumeFromInput({
    title: "全栈工程师简历 — テスト",
    locale: "zh",
    templateId: "modern",
    basic: {
      name: "张伟",
      title: "Senior Full-Stack Engineer",
      email: "wei.zhang@example.com",
      phone: "13800009999",
      location: "上海 · Tokyo",
      customFields: [{ label: "GitHub", value: "https://github.com/example" }],
    },
    skills: ["TypeScript & React 18", "Cloudflare Workers / Node.js"],
    experience: [
      {
        company: "星云科技",
        position: "技术负责人",
        date: "2022.01 - 至今",
        details: ["主导架构迁移，P99 延迟降低 48%", "负责团队代码评审与工程规范"],
      },
    ],
    education: [
      {
        school: "复旦大学",
        major: "计算机科学",
        degree: "硕士",
        startDate: "2018-09",
        endDate: "2021-06",
      },
    ],
  });

  const token = await encodeResumeDraft(resume);
  assert.ok(token.startsWith("v1.") || token.startsWith("v0."));

  const editorUrl = buildEditorImportUrl("https://resume.example.com/", token);
  assert.equal(
    editorUrl,
    `https://resume.example.com/app/import#draft=${token}`
  );
  assert.equal(extractDraftTokenFromInput(editorUrl), token);

  const decodedFromToken = await decodeResumeDraft(token);
  const decodedFromUrl = await decodeResumeDraft(editorUrl);
  assert.deepEqual(decodedFromToken, resume);
  assert.deepEqual(decodedFromUrl, resume);
});

test("draftCodec rejects invalid tokens and oversized payloads", async () => {
  await assert.rejects(() => decodeResumeDraft(""), /Empty draft token/);
  await assert.rejects(() => decodeResumeDraft("bad.token"), /Unsupported draft token prefix/);
  await assert.rejects(() => decodeResumeDraft("v0.%%%"), /Invalid base64url/);

  const hugeResume = buildResumeFromInput({
    title: "Huge",
    skills: "x".repeat(MAX_DRAFT_JSON_BYTES + 1024),
  });
  await assert.rejects(
    () => encodeResumeDraft(hugeResume),
    /exceeds .* bytes limit/
  );
});

test("HTTP transport handles OPTIONS, DELETE, GET 405, invalid JSON, empty batch, and notifications", async () => {
  const optRes = await handleMcpHttpRequest(
    new Request("https://resume.example.com/mcp", { method: "OPTIONS" })
  );
  assert.equal(optRes.status, 204);
  assert.equal(optRes.headers.get("Access-Control-Allow-Origin"), "*");

  const delRes = await handleMcpHttpRequest(
    new Request("https://resume.example.com/mcp", { method: "DELETE" })
  );
  assert.equal(delRes.status, 204);

  const getRes = await handleMcpHttpRequest(
    new Request("https://resume.example.com/mcp", { method: "GET" })
  );
  assert.equal(getRes.status, 405);
  assert.ok(getRes.headers.get("Allow")?.includes("POST"));

  const parseErrRes = await postMcp("{not-json");
  assert.equal(parseErrRes.status, 400);
  const parseErrJson = (await parseErrRes.json()) as { error: { code: number } };
  assert.equal(parseErrJson.error.code, -32700);

  const emptyBatchRes = await postMcp([]);
  assert.equal(emptyBatchRes.status, 400);

  const notifRes = await postMcp({
    jsonrpc: "2.0",
    method: "notifications/initialized",
  });
  assert.equal(notifRes.status, 202);
});

test("MCP protocol lifecycle: initialize, ping, tools/list, resources, prompts, and SSE accept", async () => {
  const initRes = await postMcp({
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: "2025-11-25",
      clientInfo: { name: "test-client", version: "1.0.0" },
    },
  });
  assert.equal(initRes.status, 200);
  const initJson = (await initRes.json()) as {
    result: {
      protocolVersion: string;
      serverInfo: { name: string };
      capabilities: { tools: unknown; resources: unknown; prompts: unknown };
    };
  };
  assert.equal(initJson.result.protocolVersion, "2025-11-25");
  assert.equal(initJson.result.serverInfo.name, "lucky-resume-mcp");
  assert.ok(initJson.result.capabilities.tools);
  assert.ok(initJson.result.capabilities.resources);
  assert.ok(initJson.result.capabilities.prompts);

  const pingRes = await postMcp({ jsonrpc: "2.0", id: 2, method: "ping" });
  assert.equal(pingRes.status, 200);
  assert.deepEqual((await pingRes.json()).result, {});

  const listToolsRes = await postMcp({
    jsonrpc: "2.0",
    id: 3,
    method: "tools/list",
  });
  const toolsList = (await listToolsRes.json()).result.tools as Array<{ name: string }>;
  assert.deepEqual(
    toolsList.map((t) => t.name),
    [
      "list_templates",
      "get_resume_schema",
      "create_resume",
      "update_resume",
      "import_resume_markdown",
      "export_resume",
      "audit_resume_ats",
      "anonymize_resume",
    ]
  );

  const resList = await (await postMcp({ jsonrpc: "2.0", id: 4, method: "resources/list" })).json();
  assert.equal(resList.result.resources.length, 3);

  const resRead = await (
    await postMcp({
      jsonrpc: "2.0",
      id: 5,
      method: "resources/read",
      params: { uri: "lucky-resume://templates" },
    })
  ).json();
  assert.equal(
    JSON.parse(resRead.result.contents[0].text).length,
    DEFAULT_TEMPLATES.length
  );

  const skillRead = await (
    await postMcp({
      jsonrpc: "2.0",
      id: 55,
      method: "resources/read",
      params: { uri: "lucky-resume://skill" },
    })
  ).json();
  assert.equal(skillRead.result.contents[0].mimeType, "text/markdown");
  assert.ok(skillRead.result.contents[0].text.includes("name: easy-resume"));

  const promptsList = await (await postMcp({ jsonrpc: "2.0", id: 6, method: "prompts/list" })).json();
  assert.equal(promptsList.result.prompts.length, 3);

  const promptGet = await (
    await postMcp({
      jsonrpc: "2.0",
      id: 7,
      method: "prompts/get",
      params: {
        name: "create_resume_from_project",
        arguments: { role: "Backend Engineer", locale: "en", templateId: "minimalist" },
      },
    })
  ).json();
  assert.ok(promptGet.result.messages[0].content.text.includes("Backend Engineer"));

  const auditPromptGet = await (
    await postMcp({
      jsonrpc: "2.0",
      id: 77,
      method: "prompts/get",
      params: {
        name: "audit_and_fix_resume",
        arguments: { jobDescription: "TypeScript Kubernetes", locale: "en" },
      },
    })
  ).json();
  assert.ok(auditPromptGet.result.messages[0].content.text.includes("audit_resume_ats"));
  assert.ok(auditPromptGet.result.messages[0].content.text.includes("TypeScript Kubernetes"));

  const sseRes = await postMcp(
    { jsonrpc: "2.0", id: 8, method: "ping" },
    { Accept: "text/event-stream" }
  );
  assert.equal(sseRes.status, 200);
  assert.ok(sseRes.headers.get("Content-Type")?.includes("text/event-stream"));
  const sseText = await sseRes.text();
  assert.ok(sseText.startsWith("event: message\ndata: "));
});

test("MCP tools end-to-end: templates, schema, create, update, import markdown, export", async () => {
  // 1. list_templates
  const allTemplates = await (
    await postMcp({
      jsonrpc: "2.0",
      id: 10,
      method: "tools/call",
      params: { name: "list_templates", arguments: {} },
    })
  ).json();
  assert.equal(allTemplates.result.structuredContent.count, DEFAULT_TEMPLATES.length);

  const jpTemplates = await (
    await postMcp({
      jsonrpc: "2.0",
      id: 11,
      method: "tools/call",
      params: { name: "list_templates", arguments: { region: "jp" } },
    })
  ).json();
  assert.ok(
    jpTemplates.result.structuredContent.templates.every(
      (t: { region: string }) => t.region === "jp"
    )
  );

  const atsTemplates = await (
    await postMcp({
      jsonrpc: "2.0",
      id: 12,
      method: "tools/call",
      params: { name: "list_templates", arguments: { atsOnly: true } },
    })
  ).json();
  assert.ok(
    atsTemplates.result.structuredContent.templates.every(
      (t: { atsFriendly: boolean }) => t.atsFriendly === true
    )
  );

  // 2. get_resume_schema
  const schemaZh = await (
    await postMcp({
      jsonrpc: "2.0",
      id: 13,
      method: "tools/call",
      params: { name: "get_resume_schema", arguments: { locale: "zh" } },
    })
  ).json();
  assert.equal(schemaZh.result.structuredContent.locale, "zh");
  assert.ok(schemaZh.result.structuredContent.createResumeExample.basic.name);

  // 3. create_resume
  const created = await (
    await postMcp({
      jsonrpc: "2.0",
      id: 14,
      method: "tools/call",
      params: {
        name: "create_resume",
        arguments: {
          title: "高级前端简历",
          locale: "zh",
          templateId: "modern",
          basic: {
            name: "李明",
            title: "高级前端工程师",
            email: "liming@example.com",
            phone: "13912345678",
            location: "北京",
          },
          skills: ["TypeScript / React 18", "Vite / Playwright"],
          experience: [
            {
              company: "未来科技",
              position: "前端负责人",
              date: "2023.01 - 至今",
              details: ["搭建微前端架构", "首屏耗时优化 40%"],
            },
          ],
          projects: [
            {
              name: "Lucky Resume",
              role: "核心作者",
              date: "2024.01 - 至今",
              link: "https://github.com/youyunning/lucky_resume",
              description: ["支持多语言与合规导出"],
            },
          ],
          education: [
            {
              school: "清华大学",
              major: "软件工程",
              degree: "本科",
              startDate: "2017-09",
              endDate: "2021-06",
            },
          ],
        },
      },
    })
  ).json();

  const createdData = created.result.structuredContent;
  assert.ok(createdData.editorUrl.startsWith("https://resume.example.com/app/import#draft="));
  assert.ok(createdData.markdown.includes("李明"));
  assert.ok(createdData.markdown.includes("未来科技"));
  const normalizedCreated = normalizeImportedResumePayload(createdData.resume, {
    preserveId: true,
  });
  assert.equal(normalizedCreated.templateId, "modern");

  const decodedUrlResume = await decodeResumeDraft(createdData.editorUrl);
  assert.equal(decodedUrlResume.id, createdData.resume.id);

  // 4. update_resume via draftToken (partial patch + append)
  const updated = await (
    await postMcp({
      jsonrpc: "2.0",
      id: 15,
      method: "tools/call",
      params: {
        name: "update_resume",
        arguments: {
          draftToken: createdData.draftToken,
          templateId: "minimalist",
          mode: "append",
          basic: { location: "杭州" },
          projects: [
            {
              name: "AI Copilot",
              role: "Tech Lead",
              date: "2025.01 - 至今",
              description: ["接入 MCP 协议"],
            },
          ],
        },
      },
    })
  ).json();
  const updatedData = updated.result.structuredContent;
  assert.equal(updatedData.resume.templateId, "minimalist");
  assert.equal(updatedData.resume.basic.name, "李明");
  assert.equal(updatedData.resume.basic.location, "杭州");
  assert.equal(updatedData.resume.projects.length, 2);
  assert.equal(updatedData.resume.experience.length, 1);

  // 5. import_resume_markdown (EN + CN)
  const enMd = `# Alex Rivera
Senior Platform Engineer
alex@example.com | +1 415 555 0100 | Austin, TX | https://github.com/alex

## Skills
- Go, Rust, Kubernetes, Terraform

## Experience
### CloudScale | Staff Engineer | 2022-03 - Present
- Reduced cluster provisioning time by 60%

## Education
### UT Austin - Computer Science - B.S.
_2014-09 - 2018-05_`;

  const importedEn = await (
    await postMcp({
      jsonrpc: "2.0",
      id: 16,
      method: "tools/call",
      params: {
        name: "import_resume_markdown",
        arguments: { markdown: enMd, templateId: "classic", locale: "en" },
      },
    })
  ).json();
  const importedResume = importedEn.result.structuredContent.resume;
  assert.equal(importedResume.basic.name, "Alex Rivera");
  assert.equal(importedResume.basic.email, "alex@example.com");
  assert.equal(importedResume.experience[0].company, "CloudScale");
  assert.equal(importedResume.education[0].school, "UT Austin");

  // 6. export_resume (iOS native JSON normalization)
  const iosPayload = {
    name: { id: "1", value: "王芳" },
    wantJobTitle: { id: "2", value: "产品经理" },
    email: { id: "3", value: "wangfang@example.com" },
    works: {
      id: "4",
      value: [
        {
          id: "w1",
          company: "晨星网络",
          workTitle: "高级产品经理",
          detail: "负责增长与商业化",
        },
      ],
    },
  };
  const exportedIos = await (
    await postMcp({
      jsonrpc: "2.0",
      id: 17,
      method: "tools/call",
      params: {
        name: "export_resume",
        arguments: { resume: iosPayload, format: "both" },
      },
    })
  ).json();
  assert.equal(exportedIos.result.structuredContent.resume.basic.name, "王芳");
  assert.equal(
    exportedIos.result.structuredContent.resume.experience[0].company,
    "晨星网络"
  );
  assert.ok(exportedIos.result.structuredContent.editorUrl.includes("/app/import#draft="));

  // 7. audit_resume_ats
  const audited = await (
    await postMcp({
      jsonrpc: "2.0",
      id: 18,
      method: "tools/call",
      params: {
        name: "audit_resume_ats",
        arguments: {
          draftToken: createdData.draftToken,
          templateId: "classic",
          jobDescription: "Senior Engineer with TypeScript, React, Kubernetes, and GraphQL experience. Spearheaded web performance.",
        },
      },
    })
  ).json();
  const auditData = audited.result.structuredContent;
  assert.equal(auditData.templateId, "classic");
  assert.equal(typeof auditData.overallScore, "number");
  assert.equal(typeof auditData.structuralScore, "number");
  assert.equal(typeof auditData.keywordScore, "number");
  assert.ok(Array.isArray(auditData.matchedKeywords));
  assert.ok(Array.isArray(auditData.missingKeywords));
  assert.ok(Array.isArray(auditData.aiCliches));

  // 8. anonymize_resume
  const anonymized = await (
    await postMcp({
      jsonrpc: "2.0",
      id: 19,
      method: "tools/call",
      params: {
        name: "anonymize_resume",
        arguments: {
          draftToken: createdData.draftToken,
          locale: "en",
        },
      },
    })
  ).json();
  const anonData = anonymized.result.structuredContent;
  assert.equal(anonData.resume.basic.name, "Candidate Name");
  assert.equal(anonData.resume.experience[0].company, "Company A");
  assert.equal(anonData.resume.education[0].school, "University A");
  assert.ok(anonData.editorUrl.includes("/app/import#draft="));
  const decodedAnon = await decodeResumeDraft(anonData.editorUrl);
  assert.equal(decodedAnon.basic.name, "Candidate Name");
});

test("well-known discovery endpoints, A2A agent card, Markdown negotiation, and server.json", async () => {
  assert.equal(isMcpDiscoveryPath("/.well-known/mcp.json"), true);
  assert.equal(isMcpDiscoveryPath("/.well-known/mcp/server-card.json"), true);
  assert.equal(isMcpDiscoveryPath("/mcp"), false);
  assert.equal(isAgentCardPath("/.well-known/agent-card.json"), true);
  assert.equal(isAgentCardPath("/.well-known/agent.json"), true);

  const getCardRes = await handleMcpDiscoveryRequest(
    new Request("https://resume.example.com/.well-known/mcp.json", {
      method: "GET",
    })
  );
  assert.equal(getCardRes.status, 200);
  assert.equal(getCardRes.headers.get("Access-Control-Allow-Origin"), "*");
  assert.ok(getCardRes.headers.get("Content-Type")?.includes("application/json"));

  const card = (await getCardRes.json()) as {
    name: string;
    repository: string;
    skillUrl: string;
    skillsIndexUrl: string;
    agentCardUrl: string;
    llmsTxt: string;
    tools: Array<{ name: string }>;
    transport: { type: string; endpoint: string };
    remotes: Array<{ type: string; url: string }>;
    authentication: { type: string; required: boolean };
  };
  assert.equal(card.name, "io.github.youyinian288/easy-resume");
  assert.equal(card.repository, "https://github.com/youyinian288/easy-resume-opensource");
  assert.equal(card.transport.type, "streamable-http");
  assert.equal(card.transport.endpoint, "https://resume.example.com/mcp");
  assert.equal(card.remotes[0]?.url, "https://resume.example.com/mcp");
  assert.equal(card.authentication.required, false);
  assert.equal(card.skillUrl, "https://resume.example.com/skill.md");
  assert.equal(card.skillsIndexUrl, "https://resume.example.com/.well-known/skills/index.json");
  assert.equal(card.agentCardUrl, "https://resume.example.com/.well-known/agent-card.json");
  assert.equal(card.llmsTxt, "https://resume.example.com/llms.txt");
  assert.equal(card.tools.length, 8);

  const agentCardRes = await handleAgentCardRequest(
    new Request("https://resume.example.com/.well-known/agent-card.json", {
      method: "GET",
    })
  );
  assert.equal(agentCardRes.status, 200);
  const agentCard = (await agentCardRes.json()) as {
    name: string;
    url: string;
    skills: Array<{ id: string }>;
    extensions: { mcp: { endpoint: string } };
  };
  assert.equal(agentCard.name, "EasyResume");
  assert.equal(agentCard.url, "https://resume.example.com/mcp");
  assert.ok(agentCard.skills.some((s) => s.id === "audit-resume-ats"));
  assert.equal(agentCard.extensions.mcp.endpoint, "https://resume.example.com/mcp");

  const agentHeadRes = await handleAgentCardRequest(
    new Request("https://resume.example.com/.well-known/agent.json", {
      method: "HEAD",
    })
  );
  assert.equal(agentHeadRes.status, 200);
  assert.equal(await agentHeadRes.text(), "");

  const mdNegotiated = tryHandleMarkdownNegotiation(
    new Request("https://resume.example.com/en", {
      method: "GET",
      headers: { Accept: "text/markdown" },
    })
  );
  assert.ok(mdNegotiated);
  assert.equal(mdNegotiated.status, 200);
  assert.ok(mdNegotiated.headers.get("Content-Type")?.includes("text/markdown"));
  assert.equal(mdNegotiated.headers.get("Vary"), "Accept");
  assert.ok((await mdNegotiated.text()).includes("EasyResume"));

  const htmlBrowserNotHijacked = tryHandleMarkdownNegotiation(
    new Request("https://resume.example.com/en", {
      method: "GET",
      headers: { Accept: "text/html,text/markdown" },
    })
  );
  assert.equal(htmlBrowserNotHijacked, null);

  const headRes = await handleMcpDiscoveryRequest(
    new Request("https://resume.example.com/.well-known/mcp/server-card.json", {
      method: "HEAD",
    })
  );
  assert.equal(headRes.status, 200);
  assert.equal(await headRes.text(), "");

  const optRes = await handleMcpDiscoveryRequest(
    new Request("https://resume.example.com/.well-known/mcp.json", {
      method: "OPTIONS",
    })
  );
  assert.equal(optRes.status, 204);

  const postRes = await handleMcpDiscoveryRequest(
    new Request("https://resume.example.com/.well-known/mcp.json", {
      method: "POST",
    })
  );
  assert.equal(postRes.status, 405);

  const serverJson = JSON.parse(
    readFileSync(new URL("../server.json", import.meta.url), "utf8")
  ) as {
    name: string;
    description: string;
    version: string;
    repository: { url: string; source: string };
    remotes: Array<{ type: string; url: string }>;
  };
  assert.equal(serverJson.name, "io.github.youyinian288/easy-resume");
  assert.equal(
    serverJson.repository.url,
    "https://github.com/youyinian288/easy-resume-opensource"
  );
  assert.ok(serverJson.description.length > 0 && serverJson.description.length <= 100);
  assert.equal(serverJson.remotes[0]?.type, "streamable-http");
  assert.equal(serverJson.remotes[0]?.url, "https://cv.oncebench.com/mcp");
});
