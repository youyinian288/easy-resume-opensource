import type { CreateResumeInput } from "@/mcp/resumeTransform";

interface WebMcpToolConfig {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations?: {
    readOnlyHint?: boolean;
  };
  execute: (input: Record<string, unknown>) => Promise<unknown>;
}

interface NavigatorModelContext {
  registerTool: (tool: WebMcpToolConfig) => void;
  unregisterTool?: (name: string) => void;
}

type NavigatorWithModelContext = Navigator & {
  modelContext?: NavigatorModelContext;
};

const REGISTERED_TOOL_NAMES = [
  "easyresume_list_templates",
  "easyresume_create_resume",
  "easyresume_import_markdown",
  "easyresume_audit_ats",
] as const;

let registered = false;

/**
 * Registers imperative WebMCP tools on browsers supporting `navigator.modelContext`.
 * Heavy dependencies (templates, transform, draft codec, ATS audit) are loaded lazily
 * only when a tool is actually invoked.
 */
export function registerEasyResumeWebMcpTools(): () => void {
  if (typeof navigator === "undefined") return () => {};
  const modelContext = (navigator as NavigatorWithModelContext).modelContext;
  if (!modelContext || typeof modelContext.registerTool !== "function") {
    return () => {};
  }
  if (registered) {
    return () => {};
  }

  const tools: WebMcpToolConfig[] = [
    {
      name: "easyresume_list_templates",
      description:
        "List EasyResume's 17 built-in ATS and regional resume/cover-letter templates (US-ATS, JP JIS, DE DIN, FR CV).",
      inputSchema: {
        type: "object",
        properties: {
          region: {
            type: "string",
            enum: ["all", "general", "jp", "de", "fr"],
          },
          atsOnly: { type: "boolean" },
        },
      },
      annotations: { readOnlyHint: true },
      execute: async (input) => {
        const { DEFAULT_TEMPLATES } = await import("@/config");
        const region = typeof input.region === "string" ? input.region : "all";
        const atsOnly = input.atsOnly === true;
        const templates = DEFAULT_TEMPLATES.filter((t) => {
          if (region === "general" && t.region) return false;
          if (
            (region === "jp" || region === "de" || region === "fr") &&
            t.region !== region
          ) {
            return false;
          }
          if (atsOnly && !t.atsFriendly) return false;
          return true;
        }).map((t) => ({
          id: t.id,
          name: t.name,
          region: t.region ?? "general",
          documentKind: t.documentKind ?? "resume",
          atsFriendly: Boolean(t.atsFriendly),
        }));
        return { count: templates.length, templates };
      },
    },
    {
      name: "easyresume_create_resume",
      description:
        "Create a structured EasyResume draft from JSON fields and return a one-click editorUrl (optionally opening it in the Workbench).",
      inputSchema: {
        type: "object",
        properties: {
          title: { type: "string" },
          locale: { type: "string" },
          templateId: { type: "string" },
          basic: { type: "object" },
          skills: { type: "array", items: { type: "string" } },
          experience: { type: "array", items: { type: "object" } },
          projects: { type: "array", items: { type: "object" } },
          education: { type: "array", items: { type: "object" } },
          openInEditor: {
            type: "boolean",
            description: "If true, navigate current tab to the generated editorUrl",
          },
        },
      },
      annotations: { readOnlyHint: true },
      execute: async (input) => {
        const [{ buildResumeFromInput, renderResumeToMarkdown }, { buildEditorImportUrl, encodeResumeDraft }] =
          await Promise.all([
            import("@/mcp/resumeTransform"),
            import("@/mcp/draftCodec"),
          ]);
        const resume = buildResumeFromInput(input as unknown as CreateResumeInput);
        const locale = typeof input.locale === "string" ? input.locale : "en";
        const draftToken = await encodeResumeDraft(resume);
        const origin =
          typeof window !== "undefined" ? window.location.origin : "https://cv.oncebench.com";
        const editorUrl = buildEditorImportUrl(origin, draftToken);
        const markdown = renderResumeToMarkdown(resume, locale);
        if (input.openInEditor === true && typeof window !== "undefined") {
          window.location.assign(editorUrl);
        }
        return {
          editorUrl,
          draftToken,
          markdown,
          summary: {
            id: resume.id,
            title: resume.title,
            templateId: resume.templateId ?? "classic",
            name: resume.basic.name,
          },
        };
      },
    },
    {
      name: "easyresume_import_markdown",
      description:
        "Parse a Markdown resume into structured EasyResume JSON and return a clickable editorUrl.",
      inputSchema: {
        type: "object",
        properties: {
          markdown: { type: "string" },
          templateId: { type: "string" },
          locale: { type: "string" },
        },
        required: ["markdown"],
      },
      annotations: { readOnlyHint: true },
      execute: async (input) => {
        const markdown = typeof input.markdown === "string" ? input.markdown : "";
        if (!markdown.trim()) {
          throw new Error("`markdown` is required");
        }
        const [{ parseMarkdownToResume }, { buildEditorImportUrl, encodeResumeDraft }] =
          await Promise.all([
            import("@/mcp/resumeTransform"),
            import("@/mcp/draftCodec"),
          ]);
        const resume = parseMarkdownToResume(markdown, {
          locale: typeof input.locale === "string" ? input.locale : undefined,
          templateId:
            typeof input.templateId === "string" ? input.templateId : undefined,
        });
        const draftToken = await encodeResumeDraft(resume);
        const origin =
          typeof window !== "undefined" ? window.location.origin : "https://cv.oncebench.com";
        const editorUrl = buildEditorImportUrl(origin, draftToken);
        return {
          editorUrl,
          draftToken,
          summary: {
            id: resume.id,
            title: resume.title,
            templateId: resume.templateId ?? "classic",
            name: resume.basic.name,
          },
        };
      },
    },
    {
      name: "easyresume_audit_ats",
      description:
        "Audit a resume JSON, draftToken, or editorUrl for ATS parsing compatibility, De-AI clichés, and JD keyword gaps.",
      inputSchema: {
        type: "object",
        properties: {
          resume: { type: ["object", "string"] },
          draftToken: { type: "string" },
          editorUrl: { type: "string" },
          jobDescription: { type: "string" },
          templateId: { type: "string" },
        },
      },
      annotations: { readOnlyHint: true },
      execute: async (input) => {
        const [
          { DEFAULT_TEMPLATES },
          { runAtsAudit },
          { decodeResumeDraft },
          { normalizeImportedResumePayload },
        ] = await Promise.all([
          import("@/config"),
          import("@/lib/atsAudit"),
          import("@/mcp/draftCodec"),
          import("@/utils/resumeJsonImport"),
        ]);

        let raw: unknown = input.resume;
        if (typeof raw === "string") {
          raw = JSON.parse(raw);
        }
        if (raw === undefined || raw === null) {
          const tokenSource =
            typeof input.draftToken === "string" && input.draftToken.trim()
              ? input.draftToken
              : typeof input.editorUrl === "string" && input.editorUrl.trim()
                ? input.editorUrl
                : "";
          if (!tokenSource) {
            throw new Error("Provide `resume`, `draftToken`, or `editorUrl`");
          }
          raw = await decodeResumeDraft(tokenSource);
        }

        const resume = normalizeImportedResumePayload(raw, {
          preserveId: true,
          allowEmpty: true,
        });
        const tplId =
          typeof input.templateId === "string" && input.templateId.trim()
            ? input.templateId.trim()
            : resume.templateId ?? "classic";
        const template =
          DEFAULT_TEMPLATES.find((t) => t.id === tplId) ??
          DEFAULT_TEMPLATES.find((t) => t.id === "classic");
        const jd =
          typeof input.jobDescription === "string"
            ? input.jobDescription
            : undefined;
        return runAtsAudit(resume, template, jd);
      },
    },
  ];

  for (const tool of tools) {
    try {
      modelContext.registerTool(tool);
    } catch {
      // Ignore duplicate registration or browser origin-trial quirks
    }
  }
  registered = true;

  return () => {
    if (!registered) return;
    for (const name of REGISTERED_TOOL_NAMES) {
      try {
        modelContext.unregisterTool?.(name);
      } catch {
        // Ignore cleanup errors
      }
    }
    registered = false;
  };
}
