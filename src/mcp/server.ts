import { DEFAULT_TEMPLATES } from "@/config";
import { EASY_RESUME_SKILL_MD } from "@/generated/skillDoc";
import { runAtsAudit } from "@/lib/atsAudit";
import {
  CEFR_LEVELS,
  REGIONAL_COMPLIANCE_MODES,
  RESUME_DATE_FORMATS,
  RESUME_PAGE_SIZES,
  THEME_COLORS,
  type ResumeData,
} from "@/types/resume";
import { anonymizeResumeData } from "@/utils/anonymizeResume";
import { normalizeImportedResumePayload } from "@/utils/resumeJsonImport";
import {
  buildEditorImportUrl,
  decodeResumeDraft,
  encodeResumeDraft,
} from "./draftCodec";
import {
  buildResumeFromInput,
  parseMarkdownToResume,
  patchResume,
  renderResumeToMarkdown,
  type CreateResumeInput,
  type UpdateResumePatch,
} from "./resumeTransform";

export const SUPPORTED_MCP_PROTOCOL_VERSIONS = [
  "2025-11-25",
  "2025-06-18",
  "2025-03-26",
  "2024-11-05",
] as const;

export const DEFAULT_MCP_PROTOCOL_VERSION = "2025-03-26";

export const MCP_SERVER_INFO = {
  name: "lucky-resume-mcp",
  version: "2.0.12",
} as const;

export interface McpRequestContext {
  siteUrl: string;
}

export type JsonRpcId = string | number | null;

export interface JsonRpcError {
  code: number;
  message: string;
  data?: unknown;
}

export interface JsonRpcResponse {
  jsonrpc: "2.0";
  id: JsonRpcId;
  result?: unknown;
  error?: JsonRpcError;
}

interface ToolDefinition {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations: {
    readOnlyHint: boolean;
    destructiveHint: boolean;
    idempotentHint: boolean;
    openWorldHint: boolean;
  };
}

interface ResourceDefinition {
  uri: string;
  name: string;
  description: string;
  mimeType: string;
}

interface PromptDefinition {
  name: string;
  description: string;
  arguments: Array<{
    name: string;
    description: string;
    required: boolean;
  }>;
}

const TOOL_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
} as const;

const BASIC_INPUT_SCHEMA = {
  type: "object",
  description: "Candidate basic/contact information",
  properties: {
    name: { type: "string", description: "Full name" },
    title: { type: "string", description: "Target job title / headline" },
    email: { type: "string" },
    phone: { type: "string" },
    location: { type: "string", description: "City / region" },
    birthDate: { type: "string", description: "e.g. 1996-08 or 1996-08-15" },
    employementStatus: {
      type: "string",
      description: "e.g. Open to opportunities / 在职，考虑机会",
    },
    layout: { type: "string", enum: ["left", "center", "right"] },
    customFields: {
      type: "array",
      description: "Extra links/fields such as GitHub, Portfolio, Blog, LinkedIn",
      items: {
        type: "object",
        properties: {
          label: { type: "string" },
          value: { type: "string" },
          icon: { type: "string" },
          displayLabel: { type: "boolean" },
        },
        required: ["label", "value"],
      },
    },
    furigana: { type: "string", description: "Japanese JIS furigana" },
    nearestStation: { type: "string", description: "Japanese JIS nearest station" },
    workAuthorization: { type: "string", description: "US ATS work authorization" },
  },
} as const;

const GLOBAL_SETTINGS_SCHEMA = {
  type: "object",
  properties: {
    themeColor: { type: "string", description: `Hex color, e.g. ${THEME_COLORS[0]}` },
    pageSize: { type: "string", enum: [...RESUME_PAGE_SIZES] },
    dateFormat: { type: "string", enum: [...RESUME_DATE_FORMATS] },
    complianceMode: { type: "string", enum: [...REGIONAL_COMPLIANCE_MODES] },
    baseFontSize: { type: "number" },
    lineHeight: { type: "number" },
    pagePadding: { type: "number" },
    sectionSpacing: { type: "number" },
    paragraphSpacing: { type: "number" },
    autoOnePage: { type: "boolean" },
    useIconMode: { type: "boolean" },
  },
} as const;

const EDUCATION_ITEM_SCHEMA = {
  type: "object",
  properties: {
    id: { type: "string" },
    school: { type: "string" },
    major: { type: "string" },
    degree: { type: "string" },
    startDate: { type: "string", description: "e.g. 2018-09" },
    endDate: { type: "string", description: "e.g. 2022-06 or Present" },
    gpa: { type: "string" },
    description: {
      oneOf: [
        { type: "string" },
        { type: "array", items: { type: "string" } },
      ],
      description: "Plain text, Markdown, bullet list array, or HTML",
    },
    visible: { type: "boolean" },
  },
  required: ["school"],
} as const;

const EXPERIENCE_ITEM_SCHEMA = {
  type: "object",
  properties: {
    id: { type: "string" },
    company: { type: "string" },
    position: { type: "string" },
    date: { type: "string", description: "e.g. 2022.07 - 至今 or Jul 2022 - Present" },
    details: {
      oneOf: [
        { type: "string" },
        { type: "array", items: { type: "string" } },
      ],
      description: "Responsibilities and measurable achievements (Markdown or bullet array)",
    },
    visible: { type: "boolean" },
  },
  required: ["company"],
} as const;

const PROJECT_ITEM_SCHEMA = {
  type: "object",
  properties: {
    id: { type: "string" },
    name: { type: "string" },
    role: { type: "string" },
    date: { type: "string" },
    link: { type: "string" },
    linkLabel: { type: "string" },
    description: {
      oneOf: [
        { type: "string" },
        { type: "array", items: { type: "string" } },
      ],
    },
    visible: { type: "boolean" },
  },
  required: ["name"],
} as const;

const PUBLICATION_ITEM_SCHEMA = {
  type: "object",
  properties: {
    id: { type: "string" },
    title: { type: "string" },
    authors: { type: "string" },
    highlightedAuthor: { type: "string" },
    venue: { type: "string" },
    date: { type: "string" },
    status: { type: "string", enum: ["", "published", "accepted", "preprint", "submitted"] },
    link: { type: "string" },
    description: {
      oneOf: [
        { type: "string" },
        { type: "array", items: { type: "string" } },
      ],
    },
    visible: { type: "boolean" },
  },
  required: ["title"],
} as const;

const LANGUAGE_ITEM_SCHEMA = {
  type: "object",
  properties: {
    id: { type: "string" },
    name: { type: "string", description: "e.g. English, Japanese" },
    level: {
      type: "string",
      description: `CEFR level (${CEFR_LEVELS.join(", ")})`,
    },
    note: { type: "string", description: "e.g. IELTS 7.5, JLPT N1" },
    visible: { type: "boolean" },
  },
  required: ["name"],
} as const;

const CUSTOM_SECTION_SCHEMA = {
  type: "object",
  properties: {
    id: { type: "string" },
    title: { type: "string" },
    icon: { type: "string" },
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          title: { type: "string" },
          subtitle: { type: "string" },
          dateRange: { type: "string" },
          description: {
            oneOf: [
              { type: "string" },
              { type: "array", items: { type: "string" } },
            ],
          },
          visible: { type: "boolean" },
        },
        required: ["title"],
      },
    },
  },
  required: ["title", "items"],
} as const;

const TOOLS: ToolDefinition[] = [
  {
    name: "list_templates",
    title: "List Resume Templates",
    description:
      "List available EasyResume templates (classic, modern, minimalist, regional JP/DE/FR, ATS-friendly, etc.) with layout metadata.",
    inputSchema: {
      type: "object",
      properties: {
        region: {
          type: "string",
          enum: ["all", "general", "jp", "de", "fr"],
          description: "Filter by target region (default: all)",
        },
        documentKind: {
          type: "string",
          enum: ["all", "resume", "cover-letter"],
          description: "Filter by document kind (default: all)",
        },
        atsOnly: {
          type: "boolean",
          description: "If true, return only ATS-friendly templates",
        },
      },
    },
    annotations: TOOL_ANNOTATIONS,
  },
  {
    name: "get_resume_schema",
    title: "Get Resume Schema & Example",
    description:
      "Return EasyResume field schema, supported compliance modes, page sizes, date formats, and a ready-to-use create_resume example.",
    inputSchema: {
      type: "object",
      properties: {
        locale: {
          type: "string",
          description: "Target resume language/locale (e.g. zh, en, zh-hant, ja, de, fr)",
        },
      },
    },
    annotations: TOOL_ANNOTATIONS,
  },
  {
    name: "create_resume",
    title: "Create Structured Resume",
    description:
      "Generate a valid EasyResume JSON object, clean Markdown preview, compressed stateless draftToken, and a one-click editorUrl to open, preview, switch templates, export PDF, or sync to the user's cloud account.",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string", description: "Resume document title" },
        locale: {
          type: "string",
          description: "Language/locale: zh, en, zh-hant, ja, de, fr (default: zh)",
        },
        templateId: {
          type: "string",
          description: "Template ID from list_templates (e.g. classic, modern, minimalist)",
        },
        complianceMode: {
          type: "string",
          enum: [...REGIONAL_COMPLIANCE_MODES],
        },
        basic: BASIC_INPUT_SCHEMA,
        education: { type: "array", items: EDUCATION_ITEM_SCHEMA },
        experience: { type: "array", items: EXPERIENCE_ITEM_SCHEMA },
        projects: { type: "array", items: PROJECT_ITEM_SCHEMA },
        skills: {
          oneOf: [
            { type: "string" },
            { type: "array", items: { type: "string" } },
          ],
          description: "Skills as Markdown string or array of bullet items",
        },
        selfEvaluation: {
          oneOf: [
            { type: "string" },
            { type: "array", items: { type: "string" } },
          ],
          description: "Summary / self-evaluation",
        },
        publications: { type: "array", items: PUBLICATION_ITEM_SCHEMA },
        languages: { type: "array", items: LANGUAGE_ITEM_SCHEMA },
        customSections: { type: "array", items: CUSTOM_SECTION_SCHEMA },
        globalSettings: GLOBAL_SETTINGS_SCHEMA,
        sectionOrder: {
          type: "array",
          items: { type: "string" },
          description: "Optional section ID order, e.g. ['basic','skills','experience','projects','education']",
        },
      },
    },
    annotations: TOOL_ANNOTATIONS,
  },
  {
    name: "update_resume",
    title: "Update Existing Resume",
    description:
      "Patch an existing resume (provided via resume JSON, draftToken, or editorUrl) without losing untouched sections, and return updated JSON, Markdown, draftToken, and editorUrl.",
    inputSchema: {
      type: "object",
      properties: {
        resume: {
          type: ["object", "string"],
          description: "Existing ResumeData object or JSON string",
        },
        draftToken: {
          type: "string",
          description: "Existing draftToken (v1.... or v0....) returned by a previous tool call",
        },
        editorUrl: {
          type: "string",
          description: "Existing /app/import#draft=... URL returned by a previous tool call",
        },
        mode: {
          type: "string",
          enum: ["replace", "append"],
          description: "Whether provided array sections replace or append to existing items (default: replace)",
        },
        title: { type: "string" },
        locale: { type: "string" },
        templateId: { type: "string" },
        complianceMode: {
          type: "string",
          enum: [...REGIONAL_COMPLIANCE_MODES],
        },
        basic: BASIC_INPUT_SCHEMA,
        education: { type: "array", items: EDUCATION_ITEM_SCHEMA },
        experience: { type: "array", items: EXPERIENCE_ITEM_SCHEMA },
        projects: { type: "array", items: PROJECT_ITEM_SCHEMA },
        skills: {
          oneOf: [
            { type: "string" },
            { type: "array", items: { type: "string" } },
          ],
        },
        selfEvaluation: {
          oneOf: [
            { type: "string" },
            { type: "array", items: { type: "string" } },
          ],
        },
        publications: { type: "array", items: PUBLICATION_ITEM_SCHEMA },
        languages: { type: "array", items: LANGUAGE_ITEM_SCHEMA },
        customSections: { type: "array", items: CUSTOM_SECTION_SCHEMA },
        globalSettings: GLOBAL_SETTINGS_SCHEMA,
        sectionOrder: { type: "array", items: { type: "string" } },
      },
    },
    annotations: TOOL_ANNOTATIONS,
  },
  {
    name: "import_resume_markdown",
    title: "Import Markdown Resume",
    description:
      "Parse a Markdown resume into structured EasyResume JSON, cleaned Markdown, draftToken, and a clickable editorUrl.",
    inputSchema: {
      type: "object",
      properties: {
        markdown: {
          type: "string",
          description: "Raw Markdown resume content",
        },
        templateId: {
          type: "string",
          description: "Optional template ID to apply",
        },
        locale: {
          type: "string",
          description: "Optional locale (auto-detected if omitted)",
        },
        title: {
          type: "string",
          description: "Optional override for document title",
        },
      },
      required: ["markdown"],
    },
    annotations: TOOL_ANNOTATIONS,
  },
  {
    name: "export_resume",
    title: "Validate & Export Resume",
    description:
      "Validate and normalize a EasyResume JSON (including iOS native JSON), draftToken, or editorUrl, and export JSON, Markdown, and a clickable editorUrl.",
    inputSchema: {
      type: "object",
      properties: {
        resume: {
          type: ["object", "string"],
          description: "ResumeData JSON (Web or iOS format) or JSON string",
        },
        draftToken: { type: "string" },
        editorUrl: { type: "string" },
        format: {
          type: "string",
          enum: ["both", "json", "markdown"],
          description: "Output emphasis (default: both)",
        },
        locale: { type: "string" },
      },
    },
    annotations: TOOL_ANNOTATIONS,
  },
  {
    name: "audit_resume_ats",
    title: "Audit Resume ATS & JD Match",
    description:
      "Run a stateless ATS compatibility audit, De-AI cliché scan, parser diagnostics, and optional Job Description keyword gap analysis on a resume JSON, draftToken, or editorUrl.",
    inputSchema: {
      type: "object",
      properties: {
        resume: {
          type: ["object", "string"],
          description: "ResumeData JSON (Web or iOS format) or JSON string",
        },
        draftToken: { type: "string" },
        editorUrl: { type: "string" },
        jobDescription: {
          type: "string",
          description: "Optional target Job Description text for keyword matching",
        },
        templateId: {
          type: "string",
          description: "Optional template ID override to audit layout compatibility against",
        },
        locale: { type: "string" },
      },
    },
    annotations: TOOL_ANNOTATIONS,
  },
  {
    name: "anonymize_resume",
    title: "Anonymize Resume for Sharing",
    description:
      "Redact personal contact details, companies, schools, and photo from a resume JSON, draftToken, or editorUrl for safe peer review (e.g. r/resumes), returning anonymized JSON, Markdown, draftToken, and editorUrl.",
    inputSchema: {
      type: "object",
      properties: {
        resume: {
          type: ["object", "string"],
          description: "ResumeData JSON (Web or iOS format) or JSON string",
        },
        draftToken: { type: "string" },
        editorUrl: { type: "string" },
        maskPersonalInfo: {
          type: "boolean",
          description: "Redact name, email, phone, location, links (default: true)",
        },
        maskCompanies: {
          type: "boolean",
          description: "Replace employer and project names with aliases (default: true)",
        },
        maskSchools: {
          type: "boolean",
          description: "Replace school names with aliases (default: true)",
        },
        hidePhoto: {
          type: "boolean",
          description: "Hide profile photo (default: true)",
        },
        locale: {
          type: "string",
          description: "Label language for anonymized placeholders (zh, zh-hant, en, ja, de, fr)",
        },
      },
    },
    annotations: TOOL_ANNOTATIONS,
  },
];

const RESOURCES: ResourceDefinition[] = [
  {
    uri: "lucky-resume://templates",
    name: "EasyResume Templates",
    description: "Catalog of all 17 built-in resume & cover-letter templates.",
    mimeType: "application/json",
  },
  {
    uri: "lucky-resume://schema",
    name: "EasyResume Schema & Guide",
    description: "ResumeData field guide, compliance modes, and create_resume example.",
    mimeType: "application/json",
  },
  {
    uri: "lucky-resume://skill",
    name: "EasyResume Agent Skill (SKILL.md)",
    description: "Standard Agent Skill instructions, workflows, and zero-hallucination guardrails.",
    mimeType: "text/markdown",
  },
];

const PROMPTS: PromptDefinition[] = [
  {
    name: "create_resume_from_project",
    description:
      "Analyze the current workspace repository and git history, extract impactful engineering accomplishments, and create a EasyResume via create_resume.",
    arguments: [
      {
        name: "role",
        description: "Target job title (e.g. Senior Frontend Engineer)",
        required: false,
      },
      {
        name: "locale",
        description: "Resume language (zh, en, etc.)",
        required: false,
      },
      {
        name: "templateId",
        description: "Preferred template ID (e.g. classic, modern)",
        required: false,
      },
    ],
  },
  {
    name: "tailor_resume_for_jd",
    description:
      "Tailor an existing resume to match a target job description using update_resume or create_resume.",
    arguments: [
      {
        name: "jobDescription",
        description: "Target job description text",
        required: true,
      },
      {
        name: "locale",
        description: "Output language (zh, en, etc.)",
        required: false,
      },
    ],
  },
  {
    name: "audit_and_fix_resume",
    description:
      "Audit an existing resume with audit_resume_ats, fix ATS/De-AI/keyword issues via update_resume without fabricating facts, re-verify score, and return editorUrl.",
    arguments: [
      {
        name: "jobDescription",
        description: "Optional target job description text for keyword matching",
        required: false,
      },
      {
        name: "locale",
        description: "Output language (zh, en, ja, de, fr)",
        required: false,
      },
    ],
  },
];

export const MCP_TOOLS_SUMMARY = TOOLS.map((tool) => ({
  name: tool.name,
  title: tool.title,
  description: tool.description,
}));

export const MCP_RESOURCES_SUMMARY = RESOURCES.map((resource) => ({
  uri: resource.uri,
  name: resource.name,
  mimeType: resource.mimeType,
}));

export const MCP_PROMPTS_SUMMARY = PROMPTS.map((prompt) => ({
  name: prompt.name,
  description: prompt.description,
}));

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function getSchemaOverview(locale = "zh") {
  const isZh = locale.toLowerCase().startsWith("zh");
  return {
    locale,
    supportedComplianceModes: [...REGIONAL_COMPLIANCE_MODES],
    supportedPageSizes: [...RESUME_PAGE_SIZES],
    supportedDateFormats: [...RESUME_DATE_FORMATS],
    supportedCefrLevels: [...CEFR_LEVELS],
    recommendedThemeColors: [...THEME_COLORS],
    templatesCount: DEFAULT_TEMPLATES.length,
    workflow: isZh
      ? [
          "1. 调用 list_templates 查看可用模板（可选）",
          "2. 调用 create_resume 或 import_resume_markdown 生成结构化简历 JSON 与一键导入链接",
          "3. 将返回的 editorUrl 直接提供给用户，点击即可在 EasyResume 工作台预览、换模板、导出高清 PDF；若用户已登录 Pro 账号将自动云端同步",
        ]
      : [
          "1. Optionally call list_templates to inspect available templates",
          "2. Call create_resume or import_resume_markdown to generate ResumeData JSON and a one-click editorUrl",
          "3. Share the editorUrl so the user can preview, switch templates, export PDF, and auto-sync if signed into Pro",
        ],
    createResumeExample: isZh
      ? {
          title: "前端开发工程师简历",
          locale: "zh",
          templateId: "modern",
          basic: {
            name: "陈思远",
            title: "高级前端开发工程师",
            email: "chen.siyuan@example.com",
            phone: "13800001234",
            location: "上海",
            customFields: [{ label: "GitHub", value: "https://github.com/example" }],
          },
          skills: [
            "**前端框架**：精通 React 18、TypeScript、Next.js 与 TanStack Router",
            "**工程化与性能**：熟悉 Vite、Core Web Vitals 优化与前端可观测性",
          ],
          experience: [
            {
              company: "星云科技有限公司",
              position: "高级前端开发工程师",
              date: "2022.06 - 至今",
              details: [
                "主导在线协作编辑器架构升级，首屏加载时间降低 42%",
                "搭建组件库与自动化回归测试体系，线上界面故障率下降 60%",
              ],
            },
          ],
          education: [
            {
              school: "浙江大学",
              major: "软件工程",
              degree: "本科",
              startDate: "2018-09",
              endDate: "2022-06",
            },
          ],
        }
      : {
          title: "Senior Frontend Engineer Resume",
          locale: "en",
          templateId: "classic",
          basic: {
            name: "Alex Morgan",
            title: "Senior Frontend Engineer",
            email: "alex.morgan@example.com",
            phone: "+1 415 555 0199",
            location: "San Francisco, CA",
            customFields: [{ label: "GitHub", value: "https://github.com/example" }],
          },
          skills: [
            "**Languages & Frameworks**: TypeScript, React, Next.js, Node.js",
            "**Performance & Tooling**: Vite, Playwright, Core Web Vitals optimization",
          ],
          experience: [
            {
              company: "Acme Cloud Inc.",
              position: "Senior Frontend Engineer",
              date: "Jun 2022 - Present",
              details: [
                "Led editor performance overhaul, cutting initial bundle load time by 42%",
                "Built shared design system adopted across 6 product teams",
              ],
            },
          ],
          education: [
            {
              school: "University of Washington",
              major: "Computer Science",
              degree: "B.S.",
              startDate: "2018-09",
              endDate: "2022-06",
            },
          ],
        },
  };
}

function summarizeResume(resume: ResumeData) {
  return {
    id: resume.id,
    title: resume.title,
    templateId: resume.templateId ?? "classic",
    name: resume.basic.name,
    jobTitle: resume.basic.title,
    counts: {
      experience: resume.experience.length,
      projects: resume.projects.length,
      education: resume.education.length,
      publications: resume.publications?.length ?? 0,
      languages: resume.languages?.length ?? 0,
      customSections: Object.keys(resume.customData ?? {}).length,
    },
  };
}

async function resolveIncomingResume(
  args: Record<string, unknown>,
  locale: string
): Promise<ResumeData> {
  if (args.resume !== undefined && args.resume !== null) {
    let raw: unknown = args.resume;
    if (typeof raw === "string") {
      try {
        raw = JSON.parse(raw);
      } catch {
        throw new Error("`resume` string is not valid JSON");
      }
    }
    return normalizeImportedResumePayload(raw, {
      locale,
      preserveId: true,
      allowEmpty: true,
    });
  }

  const tokenSource =
    typeof args.draftToken === "string" && args.draftToken.trim()
      ? args.draftToken
      : typeof args.editorUrl === "string" && args.editorUrl.trim()
        ? args.editorUrl
        : "";

  if (!tokenSource) {
    throw new Error(
      "Provide one of `resume`, `draftToken`, or `editorUrl`"
    );
  }

  const decoded = await decodeResumeDraft(tokenSource);
  return normalizeImportedResumePayload(decoded, {
    locale,
    preserveId: true,
    allowEmpty: true,
  });
}

async function buildBundleResult(
  resume: ResumeData,
  ctx: McpRequestContext,
  options: { locale?: string; format?: "both" | "json" | "markdown" } = {}
) {
  const locale = options.locale ?? "zh";
  const format = options.format ?? "both";
  const markdown = renderResumeToMarkdown(resume, locale);
  const draftToken = await encodeResumeDraft(resume);
  const editorUrl = buildEditorImportUrl(ctx.siteUrl, draftToken);
  const summary = summarizeResume(resume);

  const structuredContent: Record<string, unknown> = {
    summary,
    editorUrl,
    draftToken,
  };
  if (format === "both" || format === "json") {
    structuredContent.resume = resume;
  }
  if (format === "both" || format === "markdown") {
    structuredContent.markdown = markdown;
  }

  const parts: string[] = [
    `## 一键打开 / 预览 / 导出 PDF`,
    `- **工作台导入链接**：[在 EasyResume 中打开并编辑](${editorUrl})`,
    `- **模板**：\`${summary.templateId}\` | **标题**：${summary.title}`,
    `- 如已在网页端登录 Pro 账号，打开链接后将自动同步至云端简历库。`,
    "",
    `> **Draft Token**（后续调用 \`update_resume\` 时可直接传入）：\`${draftToken}\``,
  ];

  if (format === "both" || format === "markdown") {
    parts.push("", "---", "", "## Markdown 预览", "", markdown);
  }

  if (format === "both" || format === "json") {
    parts.push(
      "",
      "---",
      "",
      "## EasyResume JSON",
      "",
      "```json",
      JSON.stringify(resume, null, 2),
      "```"
    );
  }

  return {
    content: [{ type: "text", text: parts.join("\n") }],
    structuredContent,
  };
}

async function executeToolCall(
  name: string,
  rawArgs: unknown,
  ctx: McpRequestContext
) {
  const args = isPlainObject(rawArgs) ? rawArgs : {};

  switch (name) {
    case "list_templates": {
      const region =
        typeof args.region === "string" ? args.region : "all";
      const documentKind =
        typeof args.documentKind === "string" ? args.documentKind : "all";
      const atsOnly = args.atsOnly === true;

      const filtered = DEFAULT_TEMPLATES.filter((t) => {
        if (region === "general" && t.region) return false;
        if (
          (region === "jp" || region === "de" || region === "fr") &&
          t.region !== region
        ) {
          return false;
        }
        const kind = t.documentKind ?? "resume";
        if (documentKind !== "all" && kind !== documentKind) return false;
        if (atsOnly && !t.atsFriendly) return false;
        return true;
      }).map((t) => ({
        id: t.id,
        name: t.name,
        description: t.description,
        layout: t.layout,
        layoutColumns: t.layoutColumns ?? 1,
        atsFriendly: Boolean(t.atsFriendly),
        region: t.region ?? "general",
        documentKind: t.documentKind ?? "resume",
        primaryColor: t.colorScheme.primary,
        availableSections: t.availableSections ?? [],
      }));

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ count: filtered.length, templates: filtered }, null, 2),
          },
        ],
        structuredContent: { count: filtered.length, templates: filtered },
      };
    }

    case "get_resume_schema": {
      const locale = typeof args.locale === "string" && args.locale.trim()
        ? args.locale.trim()
        : "zh";
      const schemaInfo = getSchemaOverview(locale);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(schemaInfo, null, 2),
          },
        ],
        structuredContent: schemaInfo,
      };
    }

    case "create_resume": {
      const input = args as unknown as CreateResumeInput;
      const resume = buildResumeFromInput(input);
      return buildBundleResult(resume, ctx, {
        locale: typeof input.locale === "string" ? input.locale : "zh",
        format: "both",
      });
    }

    case "update_resume": {
      const locale =
        typeof args.locale === "string" && args.locale.trim()
          ? args.locale.trim()
          : "zh";
      const existing = await resolveIncomingResume(args, locale);
      const patch = args as unknown as UpdateResumePatch;
      const updated = patchResume(existing, patch, locale);
      return buildBundleResult(updated, ctx, { locale, format: "both" });
    }

    case "import_resume_markdown": {
      const markdown =
        typeof args.markdown === "string" ? args.markdown : "";
      if (!markdown.trim()) {
        throw new Error("`markdown` is required and cannot be empty");
      }
      const locale =
        typeof args.locale === "string" && args.locale.trim()
          ? args.locale.trim()
          : undefined;
      const templateId =
        typeof args.templateId === "string" && args.templateId.trim()
          ? args.templateId.trim()
          : undefined;
      const title =
        typeof args.title === "string" && args.title.trim()
          ? args.title.trim()
          : undefined;

      const resume = parseMarkdownToResume(markdown, {
        locale,
        templateId,
        title,
      });
      return buildBundleResult(resume, ctx, {
        locale: locale ?? (/[\u4e00-\u9fff]/.test(markdown) ? "zh" : "en"),
        format: "both",
      });
    }

    case "export_resume": {
      const locale =
        typeof args.locale === "string" && args.locale.trim()
          ? args.locale.trim()
          : "zh";
      const format =
        args.format === "json" || args.format === "markdown"
          ? args.format
          : "both";
      const resume = await resolveIncomingResume(args, locale);
      return buildBundleResult(resume, ctx, { locale, format });
    }

    case "audit_resume_ats": {
      const locale =
        typeof args.locale === "string" && args.locale.trim()
          ? args.locale.trim()
          : "en";
      const existing = await resolveIncomingResume(args, locale);
      const requestedTemplateId =
        typeof args.templateId === "string" && args.templateId.trim()
          ? args.templateId.trim()
          : existing.templateId ?? "classic";
      const template =
        DEFAULT_TEMPLATES.find((t) => t.id === requestedTemplateId) ??
        DEFAULT_TEMPLATES.find((t) => t.id === "classic");
      const jobDescription =
        typeof args.jobDescription === "string" ? args.jobDescription : undefined;
      const audit = runAtsAudit(existing, template, jobDescription);
      const resolvedTemplateId = template?.id ?? requestedTemplateId;

      const summaryLines = [
        `## EasyResume ATS Audit`,
        `- **Template**: \`${resolvedTemplateId}\``,
        `- **Overall Score**: ${audit.overallScore}/100 (Structural: ${audit.structuralScore}/100${audit.keywordScore !== null ? `, JD Keyword Match: ${audit.keywordScore}/100` : ""})`,
        `- **Matched Keywords (${audit.matchedKeywords.length})**: ${audit.matchedKeywords.slice(0, 15).join(", ") || "—"}`,
        `- **Missing Keywords (${audit.missingKeywords.length})**: ${audit.missingKeywords.slice(0, 15).join(", ") || "—"}`,
        `- **De-AI Clichés Detected**: ${audit.aiCliches.length}`,
        `- **Parser Health**: estimatedTenureYears=${audit.parserDiagnostics.estimatedTenureYears ?? "N/A"}, unparseableDates=${audit.parserDiagnostics.unparseableDatesCount}, emDashCount=${audit.parserDiagnostics.emDashCount}`,
      ];

      const structured = {
        templateId: resolvedTemplateId,
        overallScore: audit.overallScore,
        structuralScore: audit.structuralScore,
        keywordScore: audit.keywordScore,
        checks: audit.checks,
        matchedKeywords: audit.matchedKeywords,
        missingKeywords: audit.missingKeywords,
        synonymAlerts: audit.synonymAlerts,
        aiCliches: audit.aiCliches,
        recruiterScan: audit.recruiterScan,
        parserDiagnostics: audit.parserDiagnostics,
      };

      return {
        content: [{ type: "text", text: summaryLines.join("\n") }],
        structuredContent: structured,
      };
    }

    case "anonymize_resume": {
      const locale =
        typeof args.locale === "string" && args.locale.trim()
          ? args.locale.trim()
          : "en";
      const existing = await resolveIncomingResume(args, locale);
      const anonymized = anonymizeResumeData(existing, {
        maskPersonalInfo: args.maskPersonalInfo !== false,
        maskCompanies: args.maskCompanies !== false,
        maskSchools: args.maskSchools !== false,
        hidePhoto: args.hidePhoto !== false,
        locale,
      });
      return buildBundleResult(anonymized, ctx, { locale, format: "both" });
    }

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

function ok(id: JsonRpcId, result: unknown): JsonRpcResponse {
  return { jsonrpc: "2.0", id, result };
}

function err(
  id: JsonRpcId,
  code: number,
  message: string,
  data?: unknown
): JsonRpcResponse {
  return {
    jsonrpc: "2.0",
    id,
    error: data !== undefined ? { code, message, data } : { code, message },
  };
}

export async function handleMcpJsonRpcMessage(
  payload: unknown,
  ctx: McpRequestContext
): Promise<JsonRpcResponse | null> {
  if (!isPlainObject(payload) || payload.jsonrpc !== "2.0") {
    return err(null, -32600, "Invalid Request: expected JSON-RPC 2.0 object");
  }

  const hasId = Object.prototype.hasOwnProperty.call(payload, "id");
  const id: JsonRpcId = hasId
    ? typeof payload.id === "string" ||
      typeof payload.id === "number" ||
      payload.id === null
      ? payload.id
      : null
    : null;

  if (typeof payload.method !== "string" || !payload.method) {
    const isJsonRpcResponse =
      hasId &&
      (Object.prototype.hasOwnProperty.call(payload, "result") ||
        Object.prototype.hasOwnProperty.call(payload, "error"));
    if (isJsonRpcResponse) {
      return null;
    }
    return err(id, -32600, "Invalid Request: missing method");
  }

  const method = payload.method;
  if (payload.params !== undefined && !isPlainObject(payload.params)) {
    return hasId
      ? err(id, -32602, "Invalid params: expected JSON object")
      : null;
  }
  const params = isPlainObject(payload.params) ? payload.params : {};

  // JSON-RPC Notifications carry no `id` and expect no response.
  if (!hasId) {
    return null;
  }

  switch (method) {
    case "initialize": {
      const requestedVersion =
        typeof params.protocolVersion === "string"
          ? params.protocolVersion
          : DEFAULT_MCP_PROTOCOL_VERSION;
      const protocolVersion = (
        SUPPORTED_MCP_PROTOCOL_VERSIONS as readonly string[]
      ).includes(requestedVersion)
        ? requestedVersion
        : DEFAULT_MCP_PROTOCOL_VERSION;

      return ok(id, {
        protocolVersion,
        capabilities: {
          tools: { listChanged: false },
          resources: { listChanged: false },
          prompts: { listChanged: false },
        },
        serverInfo: MCP_SERVER_INFO,
        instructions:
          "Use EasyResume MCP to build, patch, import, and export structured resumes. Always return the clickable `editorUrl` to the user so they can preview, switch templates, and export PDF in the EasyResume Workbench.",
      });
    }

    case "ping":
      return ok(id, {});

    case "tools/list":
      return ok(id, { tools: TOOLS });

    case "tools/call": {
      const toolName =
        typeof params.name === "string" ? params.name.trim() : "";
      if (!toolName) {
        return err(id, -32602, "Invalid params: `name` is required");
      }
      const known = TOOLS.some((t) => t.name === toolName);
      if (!known) {
        return err(id, -32602, `Unknown tool: ${toolName}`);
      }
      try {
        const result = await executeToolCall(toolName, params.arguments, ctx);
        return ok(id, result);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Tool execution failed";
        return ok(id, {
          content: [{ type: "text", text: `Error: ${message}` }],
          isError: true,
        });
      }
    }

    case "resources/list":
      return ok(id, { resources: RESOURCES });

    case "resources/read": {
      const uri = typeof params.uri === "string" ? params.uri.trim() : "";
      if (!uri) {
        return err(id, -32602, "Invalid params: `uri` is required");
      }
      if (uri === "lucky-resume://templates") {
        return ok(id, {
          contents: [
            {
              uri,
              mimeType: "application/json",
              text: JSON.stringify(DEFAULT_TEMPLATES, null, 2),
            },
          ],
        });
      }
      if (uri === "lucky-resume://schema") {
        return ok(id, {
          contents: [
            {
              uri,
              mimeType: "application/json",
              text: JSON.stringify(getSchemaOverview("zh"), null, 2),
            },
          ],
        });
      }
      if (uri === "lucky-resume://skill") {
        return ok(id, {
          contents: [
            {
              uri,
              mimeType: "text/markdown",
              text: EASY_RESUME_SKILL_MD,
            },
          ],
        });
      }
      return err(id, -32002, `Resource not found: ${uri}`);
    }

    case "prompts/list":
      return ok(id, { prompts: PROMPTS });

    case "prompts/get": {
      const promptName =
        typeof params.name === "string" ? params.name.trim() : "";
      const promptArgs = isPlainObject(params.arguments) ? params.arguments : {};

      if (promptName === "create_resume_from_project") {
        const role =
          typeof promptArgs.role === "string" && promptArgs.role.trim()
            ? promptArgs.role.trim()
            : "Software Engineer";
        const locale =
          typeof promptArgs.locale === "string" && promptArgs.locale.trim()
            ? promptArgs.locale.trim()
            : "zh";
        const templateId =
          typeof promptArgs.templateId === "string" && promptArgs.templateId.trim()
            ? promptArgs.templateId.trim()
            : "classic";

        return ok(id, {
          description: "Generate a tailored resume from the current codebase",
          messages: [
            {
              role: "user",
              content: {
                type: "text",
                text: [
                  `Inspect the current repository (README, package/manifest files, architecture, and recent git commits if available) and summarize my key engineering achievements for a **${role}** resume.`,
                  `Then call EasyResume MCP \`create_resume\` with \`locale: "${locale}"\` and \`templateId: "${templateId}"\`, turning each project into concise, impact-oriented bullet points.`,
                  `Finally, share the returned \`editorUrl\` so I can preview, tweak templates, and export PDF.`,
                ].join("\n"),
              },
            },
          ],
        });
      }

      if (promptName === "tailor_resume_for_jd") {
        const jd =
          typeof promptArgs.jobDescription === "string"
            ? promptArgs.jobDescription.trim()
            : "";
        if (!jd) {
          return err(
            id,
            -32602,
            "Invalid params: `arguments.jobDescription` is required"
          );
        }
        const locale =
          typeof promptArgs.locale === "string" && promptArgs.locale.trim()
            ? promptArgs.locale.trim()
            : "zh";

        return ok(id, {
          description: "Tailor an existing resume for a specific job description",
          messages: [
            {
              role: "user",
              content: {
                type: "text",
                text: [
                  `Tailor my resume (in \`${locale}\`) to align strongly with the following Job Description, highlighting matching skills and measurable impact without fabricating facts:`,
                  "",
                  jd,
                  "",
                  `If I already provided a \`draftToken\`, \`editorUrl\`, or resume JSON, call \`update_resume\`; otherwise call \`create_resume\`. Share the resulting \`editorUrl\`.`,
                ].join("\n"),
              },
            },
          ],
        });
      }

      if (promptName === "audit_and_fix_resume") {
        const jd =
          typeof promptArgs.jobDescription === "string"
            ? promptArgs.jobDescription.trim()
            : "";
        const locale =
          typeof promptArgs.locale === "string" && promptArgs.locale.trim()
            ? promptArgs.locale.trim()
            : "en";

        return ok(id, {
          description:
            "Audit a resume with audit_resume_ats, fix ATS/De-AI/keyword issues truthfully, and re-verify.",
          messages: [
            {
              role: "user",
              content: {
                type: "text",
                text: [
                  `Run \`audit_resume_ats\` on my provided resume (\`draftToken\`, \`editorUrl\`, or JSON)${jd ? " against the Job Description below" : ""}.`,
                  ...(jd ? ["", jd, ""] : []),
                  `Then call \`update_resume\` (in \`${locale}\`) to resolve genuine structural ATS issues, replace flagged De-AI clichés, and surface authentic matching skills without fabricating metrics, employers, or dates.`,
                  `Re-run \`audit_resume_ats\` to verify the improved score, and return the clickable \`editorUrl\` alongside a concise before/after summary.`,
                ].join("\n"),
              },
            },
          ],
        });
      }

      return err(id, -32602, `Unknown prompt: ${promptName}`);
    }

    default:
      return err(id, -32601, `Method not found: ${method}`);
  }
}
