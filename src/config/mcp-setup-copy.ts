import { BRAND } from "@/config/brand";
import type { SeoCoreLocale } from "@/i18n/config";

const SITE_URL = BRAND.siteUrl.replace(/\/+$/, "");

export interface McpSetupCopy {
  setupHeading: string;
  setupLead: string;
  endpointLabel: string;
  cursorLabel: string;
  cursorBtn: string;
  claudeLabel: string;
  skillLabel: string;
  skillDocLabel: string;
  jsonLabel: string;
  copyBtn: string;
  copiedBtn: string;
  toolsHeading: string;
  toolCol: string;
  descCol: string;
  discoveryHeading: string;
  tools: Array<{ name: string; desc: string }>;
  discovery: Array<{ label: string; href: string; note: string }>;
}

export const MCP_SETUP_COPY: Record<SeoCoreLocale, McpSetupCopy> = {
  zh: {
    setupHeading: "一键接入配置（Remote MCP & Agent Skill）",
    setupLead:
      "免鉴权 Streamable HTTP 端点，开箱兼容 ChatGPT Connectors、Claude Code、Cursor、Codex、Windsurf 与 Antigravity。",
    endpointLabel: "Remote MCP 端点（Streamable HTTP · 免鉴权）",
    cursorLabel: "Cursor 一键安装深链",
    cursorBtn: "在 Cursor 中一键安装",
    claudeLabel: "Claude Code CLI 命令",
    skillLabel: "Agent Skill 安装（SKILL.md）",
    skillDocLabel: "查看 /skill.md 原文",
    jsonLabel: "通用客户端 JSON 配置（Cursor / Antigravity / Codex / Windsurf）",
    copyBtn: "复制",
    copiedBtn: "已复制",
    toolsHeading: "内置 8 个 MCP 工具与 3 组 Prompt",
    toolCol: "工具 / 能力",
    descCol: "用途说明",
    discoveryHeading: "AI 协议与自动发现端点",
    tools: [
      { name: "list_templates", desc: "按地区（general/jp/de/fr）、文档类型或 ATS 友好度列出全部 17 套模板" },
      { name: "get_resume_schema", desc: "返回 ResumeData 字段规范、9 种地区合规模式与可直接调用的示例" },
      { name: "create_resume", desc: "根据结构化信息生成简历 JSON、Markdown 与一键可编辑 editorUrl" },
      { name: "update_resume", desc: "基于 draftToken / editorUrl / JSON 局部修改或追加经历" },
      { name: "import_resume_markdown", desc: "将 Markdown 简历解析为结构化 ResumeData 与 editorUrl" },
      { name: "export_resume", desc: "校验并标准化 Web / iOS 原生简历 JSON，输出 Markdown 与 editorUrl" },
      { name: "audit_resume_ats", desc: "执行 ATS 兼容度审计、De-AI 腔调检测与 JD 关键词缺口分析" },
      { name: "anonymize_resume", desc: "脱敏姓名、联系方式、公司、学校与照片，生成可安全分享的匿名版 editorUrl" },
    ],
    discovery: [
      { label: "MCP Server Card", href: `${SITE_URL}/.well-known/mcp.json`, note: "标准 MCP 能力与端点自动发现 JSON" },
      { label: "Agent Skill (SKILL.md)", href: `${SITE_URL}/skill.md`, note: "兼容 Claude Code / Cursor / Codex 的标准 Skill 指令文件" },
      { label: "Skills Discovery Index", href: `${SITE_URL}/.well-known/skills/index.json`, note: "Agent Skills RFC 自动发现索引" },
      { label: "A2A Agent Card", href: `${SITE_URL}/.well-known/agent-card.json`, note: "Agent2Agent 协议能力声明卡片" },
      { label: "llms.txt & llms-full.txt", href: `${SITE_URL}/llms-full.txt`, note: "面向大模型与 AI 搜索的结构化上下文全集（支持 Accept: text/markdown）" },
      { label: "Glama MCP Connector", href: "https://glama.ai/mcp/connectors/io.github.youyinian288/easy-resume", note: "Glama 远程 MCP 目录收录页（Streamable HTTP · 免鉴权）" },
    ],
  },
  en: {
    setupHeading: "Quick Setup (Remote MCP & Agent Skill)",
    setupLead:
      "Zero-auth Streamable HTTP endpoint compatible with ChatGPT Connectors, Claude Code, Cursor, Codex, Windsurf, and Antigravity.",
    endpointLabel: "Remote MCP Endpoint (Streamable HTTP · No Auth)",
    cursorLabel: "Cursor One-Click Install",
    cursorBtn: "Install in Cursor",
    claudeLabel: "Claude Code CLI",
    skillLabel: "Install Agent Skill (SKILL.md)",
    skillDocLabel: "Read /skill.md",
    jsonLabel: "Universal JSON Config (Cursor / Antigravity / Codex / Windsurf)",
    copyBtn: "Copy",
    copiedBtn: "Copied",
    toolsHeading: "8 MCP Tools & 3 Guided Prompts",
    toolCol: "Tool Name",
    descCol: "Description",
    discoveryHeading: "AI Discovery & Protocol Endpoints",
    tools: [
      { name: "list_templates", desc: "Filter all 17 built-in templates by region (general/jp/de/fr), documentKind, or ATS support" },
      { name: "get_resume_schema", desc: "Return ResumeData schema, 9 regional compliance modes, and runnable create_resume examples" },
      { name: "create_resume", desc: "Build structured ResumeData JSON, Markdown, draftToken, and a clickable editorUrl" },
      { name: "update_resume", desc: "Patch or append sections on an existing draftToken, editorUrl, or ResumeData JSON" },
      { name: "import_resume_markdown", desc: "Parse raw Markdown resumes into structured EasyResume JSON and editorUrl" },
      { name: "export_resume", desc: "Validate and normalize Web or iOS native JSON into Markdown, JSON, and editorUrl" },
      { name: "audit_resume_ats", desc: "Run ATS compatibility audit, De-AI cliché scan, parser health check, and JD keyword gap analysis" },
      { name: "anonymize_resume", desc: "Redact name, contacts, employers, schools, and photo for safe peer review (e.g. r/resumes)" },
    ],
    discovery: [
      { label: "MCP Server Card", href: `${SITE_URL}/.well-known/mcp.json`, note: "Machine-readable MCP endpoint, tools, resources & prompts card" },
      { label: "Agent Skill (SKILL.md)", href: `${SITE_URL}/skill.md`, note: "Standard Agent Skill instructions & zero-hallucination guardrails" },
      { label: "Skills Discovery Index", href: `${SITE_URL}/.well-known/skills/index.json`, note: "RFC-style well-known skills index" },
      { label: "A2A Agent Card", href: `${SITE_URL}/.well-known/agent-card.json`, note: "Agent2Agent capability card with MCP & Skill extensions" },
      { label: "llms.txt & llms-full.txt", href: `${SITE_URL}/llms-full.txt`, note: "Full LLM context bundle (plus Accept: text/markdown & WebMCP)" },
      { label: "Glama MCP Connector", href: "https://glama.ai/mcp/connectors/io.github.youyinian288/easy-resume", note: "Verified Glama remote MCP connector directory listing & health score" },
    ],
  },
  ja: {
    setupHeading: "クイック接続設定（Remote MCP & Agent Skill）",
    setupLead:
      "認証不要の Streamable HTTP エンドポイント。ChatGPT Connectors・Claude Code・Cursor・Codex・Antigravity に対応。",
    endpointLabel: "Remote MCP エンドポイント（Streamable HTTP・認証不要）",
    cursorLabel: "Cursor ワンクリック導入",
    cursorBtn: "Cursor にインストール",
    claudeLabel: "Claude Code CLI",
    skillLabel: "Agent Skill を導入（SKILL.md）",
    skillDocLabel: "/skill.md を開く",
    jsonLabel: "汎用 JSON 設定（Cursor / Antigravity / Codex / Windsurf）",
    copyBtn: "コピー",
    copiedBtn: "コピー済み",
    toolsHeading: "8 つの MCP ツール＆ 3 つのプロンプト",
    toolCol: "ツール名",
    descCol: "機能説明",
    discoveryHeading: "AI ディスカバリ＆プロトコル一覧",
    tools: [
      { name: "list_templates", desc: "全 17 テンプレートを地域（general/jp/de/fr）・種類・ATS 対応で絞り込み" },
      { name: "get_resume_schema", desc: "ResumeData スキーマ・地域コンプライアンスモード・実行例を取得" },
      { name: "create_resume", desc: "構造化データから履歴書 JSON・Markdown・ワンクリック editorUrl を生成" },
      { name: "update_resume", desc: "既存の draftToken / editorUrl / JSON を部分更新または追記" },
      { name: "import_resume_markdown", desc: "Markdown 履歴書を構造化 JSON と editorUrl に変換" },
      { name: "export_resume", desc: "Web / iOS ネイティブ JSON を正規化して Markdown・editorUrl を出力" },
      { name: "audit_resume_ats", desc: "ATS 適合性・De-AI 表現・求人票（JD）キーワード不足を診断" },
      { name: "anonymize_resume", desc: "氏名・連絡先・企業名・学校名・顔写真をマスクして匿名版 editorUrl を生成" },
    ],
    discovery: [
      { label: "MCP Server Card", href: `${SITE_URL}/.well-known/mcp.json`, note: "MCP 機能・エンドポイント自動検出カード" },
      { label: "Agent Skill (SKILL.md)", href: `${SITE_URL}/skill.md`, note: "Claude Code / Cursor / Codex 互換の標準 Skill 指示書" },
      { label: "Skills Discovery Index", href: `${SITE_URL}/.well-known/skills/index.json`, note: "Agent Skills ディスカバリインデックス" },
      { label: "A2A Agent Card", href: `${SITE_URL}/.well-known/agent-card.json`, note: "Agent2Agent プロトコル対応カード" },
      { label: "llms.txt & llms-full.txt", href: `${SITE_URL}/llms-full.txt`, note: "LLM 向け統合コンテキスト（Accept: text/markdown・WebMCP 対応）" },
      { label: "Glama MCP Connector", href: "https://glama.ai/mcp/connectors/io.github.youyinian288/easy-resume", note: "Glama リモート MCP コネクタ掲載ページ" },
    ],
  },
};
