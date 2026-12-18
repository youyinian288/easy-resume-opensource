# EasyResume MCP, Agent Skill & AI 发现接入指南

`lucky-resume` 内置了免鉴权、无状态的 **MCP (Model Context Protocol)** 服务、标准 **Agent Skill (`SKILL.md`)**、**A2A Agent Card** 与浏览器原生 **WebMCP (`navigator.modelContext`)**，直接复用项目的 17 套模板、ATS 体检、脱敏与结构化导入能力：

- **Remote MCP（Streamable HTTP）**：`https://cv.oncebench.com/mcp`（或本地 `http://localhost:3000/mcp`）
- **MCP 自动发现（Server Card）**：`/.well-known/mcp.json` 与 `/.well-known/mcp/server-card.json`
- **Agent Skill（`SKILL.md`）**：`/skill.md`、`/.well-known/skills/index.json` 与仓库内 [`skills/easy-resume/SKILL.md`](../skills/easy-resume/SKILL.md)
- **A2A Agent Card**：`/.well-known/agent-card.json` 与 `/.well-known/agent.json`
- **LLM 上下文与 Markdown 协商**：`/llms.txt`、`/llms-full.txt`、`/en.md` `/zh.md` `/ja.md`（支持 `Accept: text/markdown`）
- **浏览器原生 WebMCP**：支持的浏览器访问站点时自动注册 `navigator.modelContext` 工具
- **Local MCP（`stdio`）**：通过 `pnpm mcp:stdio` 启动，适合本地 Coding Agent
- **一键导入工作台**：所有生成/修改/导入/脱敏工具都会返回 `editorUrl`（`.../app/import#draft=...`），用户点击即可直接打开 EasyResume 工作台预览、切换模板、导出高清 PDF / DOCX；若已登录 Pro 账号，导入后会自动同步至云端简历库。
- **官网接入页**：[中文指南](https://cv.oncebench.com/zh/features/mcp-agent-skill) · [English Guide](https://cv.oncebench.com/en/features/mcp-agent-skill) · [日本語ガイド](https://cv.oncebench.com/ja/features/mcp-agent-skill)

---

## 1. 安装 Agent Skill / Claude Plugin

### 一键安装 Agent Skill（Claude Code / Cursor / Codex / Antigravity / Windsurf）
```bash
npx skills add youyinian288/easy-resume-opensource
```

### Claude Code Plugin Marketplace
仓库根目录已内置 [`.claude-plugin/plugin.json`](../.claude-plugin/plugin.json)、[`.claude-plugin/marketplace.json`](../.claude-plugin/marketplace.json) 与 [`.mcp.json`](../.mcp.json)，安装插件即可同时启用 `easy-resume` Skill 与 Remote MCP。

### 直接拉取线上 `SKILL.md`
```bash
curl -fsSL https://cv.oncebench.com/skill.md
```

---

## 2. 各客户端 MCP 接入配置

### ChatGPT（仅支持 Remote MCP）
1. 部署本项目（或通过内网穿透工具暴露本地 `http://localhost:3000` 为 HTTPS）。
2. 在 ChatGPT **Settings → Connectors / Apps → Developer mode** 中新建自定义 MCP：
   - **Server URL**：`https://cv.oncebench.com/mcp`
   - **Authentication**：`None`（免鉴权）

### Claude Code
**方式 A：Remote HTTP（推荐）**
```bash
claude mcp add --transport http easy-resume https://cv.oncebench.com/mcp
```

**方式 B：Local stdio**
```bash
claude mcp add easy-resume -- pnpm --dir /path/to/easy-resume-opensource mcp:stdio
```

### Cursor
**一键安装深链**：
```text
cursor://anysphere.cursor-deeplink/mcp/install?name=easy-resume&config=eyJ1cmwiOiJodHRwczovL2N2Lm9uY2ViZW5jaC5jb20vbWNwIn0=
```

或手动在 `~/.cursor/mcp.json` / 项目 `.cursor/mcp.json` 中添加：
```json
{
  "mcpServers": {
    "easy-resume": {
      "url": "https://cv.oncebench.com/mcp"
    }
  }
}
```
或使用本地 `stdio`：
```json
{
  "mcpServers": {
    "easy-resume-local": {
      "command": "pnpm",
      "args": ["--dir", "/path/to/easy-resume-opensource", "mcp:stdio"],
      "env": {
        "LUCKY_RESUME_SITE_URL": "https://cv.oncebench.com"
      }
    }
  }
}
```

### Antigravity / Codex / Windsurf / DeepSeek Harness (DSH)
- **Remote HTTP**：`url: "https://cv.oncebench.com/mcp"`（免鉴权）
- **Local stdio**：`command: "pnpm"`, `args: ["--dir", "/path/to/easy-resume-opensource", "mcp:stdio"]`

---

## 3. 登记与公开发布（Registry & Directory）

### A. 官方 MCP Registry（`registry.modelcontextprotocol.io`）
项目根目录已包含符合官方 Schema 的 [`server.json`](../server.json)（Remote Streamable HTTP 模式）：

```bash
npx @modelcontextprotocol/publisher login github
npx @modelcontextprotocol/publisher publish
curl -s "https://registry.modelcontextprotocol.io/v0/servers?search=easy-resume"
```

### B. ChatGPT App Directory
- **MCP Endpoint**：`https://cv.oncebench.com/mcp`（协议：`streamable-http`，支持 `2025-11-25` / `2025-06-18` / `2025-03-26` / `2024-11-05`）
- **Authentication**：`None`（各 Tool 的 `title` 与注解已在 `src/mcp/server.ts` 中配齐）
- **隐私政策 / 条款**：`https://cv.oncebench.com/en/privacy`、`https://cv.oncebench.com/en/terms`

### C. 社区目录
可直接提交 GitHub 仓库（`https://github.com/youyinian288/easy-resume-opensource`）或 Remote URL（`https://cv.oncebench.com/mcp`）：
- **Smithery** / **Glama** / **PulseMCP** / **Cursor Directory** / **Skills.sh**
- **GitHub `modelcontextprotocol/servers` & `awesome-mcp-servers`**

---

## 4. 提供的 AI 能力清单

### MCP Tools（8 个）
| Tool | 说明 |
| --- | --- |
| `list_templates` | 列出 17 套内置模板（支持按 `region`、`documentKind`、`atsOnly` 过滤） |
| `get_resume_schema` | 返回字段说明、9 种地区合规模式、`CEFR_LEVELS` 与可直接调用的 `create_resume` 示例 |
| `create_resume` | 根据结构化内容生成标准 `ResumeData` JSON、Markdown、`draftToken` 与一键 `editorUrl` |
| `update_resume` | 基于现有 `resume` JSON、`draftToken` 或 `editorUrl` 做局部更新/追加并生成新链接 |
| `import_resume_markdown` | 将 Markdown 简历解析为结构化 `ResumeData` JSON 与 `editorUrl` |
| `export_resume` | 校验并规范化 Web 或 iOS 版简历 JSON、`draftToken` 或 `editorUrl`，导出 JSON / Markdown |
| `audit_resume_ats` | 执行 ATS 兼容度评分、De-AI 腔调检测、解析器健康诊断与可选 JD 关键词缺口分析 |
| `anonymize_resume` | 脱敏姓名、联系方式、公司、学校与头像，生成可安全发到论坛评审的匿名 `editorUrl` |

### Discovery / Resources / Prompts
- `/.well-known/mcp.json`、`/.well-known/mcp/server-card.json` — MCP Server Card（含工具、资源、Prompt 清单）
- `/.well-known/agent-card.json`、`/.well-known/agent.json` — A2A Agent Card
- `/skill.md`、`/.well-known/skills/index.json` — Agent Skill 托管与自动发现索引
- `/llms.txt`、`/llms-full.txt`、`/en.md` `/zh.md` `/ja.md`（支持 `Accept: text/markdown`）
- `lucky-resume://templates` — 全量 17 套模板配置 JSON
- `lucky-resume://schema` — 简历 Schema 与工作流说明
- `lucky-resume://skill` — 标准 `SKILL.md` 指令内容
- `create_resume_from_project` — 引导 Coding Agent 从当前代码仓库提炼项目经历生成简历
- `tailor_resume_for_jd` — 引导 Agent 根据目标 JD 改写并更新简历
- `audit_and_fix_resume` — 引导 Agent 先体检、零幻觉修复问题再复测分数

### WebMCP（`navigator.modelContext`）
在支持 WebMCP 的浏览器访问任意公开/应用页面时，自动注册：
- `easyresume_list_templates`
- `easyresume_create_resume`
- `easyresume_import_markdown`
- `easyresume_audit_ats`

---

## 5. 本地开发、测试与部署

```bash
pnpm generate:seo
pnpm typecheck
pnpm test:mcp
pnpm test:ai
pnpm build
pnpm test:seo
```
