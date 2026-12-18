<div align="center">

# ✨ EasyResume 简历制作专家 ✨

一款双语（中 / 英）在线简历编辑器，支持实时预览、模板切换与 AI 辅助写作。

**免登录 · 离线 PWA 可用 · 17 套 ATS 与多国合规模板 · 无水印 PDF & DOCX · 内置 MCP & Agent Skill**

[在线体验 (中文)](https://cv.oncebench.com/zh) · [Live Demo (EN)](https://cv.oncebench.com/en) · [MCP & Agent Skill 接入](https://cv.oncebench.com/zh/features/mcp-agent-skill) · [English](./README.md) | 简体中文

</div>

## ✨ 核心特性

- **实时预览与自动保存**：所见即所得，毫秒级本地持久化存储
- **17 套专业与多国合规模板**：11 套通用 ATS 排版 + 6 套日/德/法地区标准模板（日本 JIS、德国 DIN、法国 CV），支持自动一页纸缩放
- **AI 简历助手与 Agent 生态**：内置零幻觉 AI 润色、本地 ATS/JD 体检、一键脱敏，以及免鉴权 **MCP Server**（`/mcp`）、**Agent Skill**（`SKILL.md`）、**A2A Agent Card** 与 **WebMCP**
- **多格式无损导出**：支持浏览器本地矢量 PDF、Word（`.docx`）、合并投递套包、高清长图、JSON 与 Markdown 导出
- **本地隐私优先**：数据默认存储在本地浏览器，可选本地文件夹自动同步，无需注册登录
- **离线编辑**：首次联网打开并完成缓存后，断网刷新或重新打开也能新建、编辑和预览简历。AI 功能需要联网，矢量 PDF 导出所用的完整字体会在首次使用时下载。
- **多语支持**：完整支持简体中文、繁體中文、English、日本語、Deutsch、Français

## 🤖 AI Agent 直连：MCP Server & Agent Skill

支持 ChatGPT、Claude Code、Cursor、Codex、Windsurf 与 Antigravity 免鉴权直连，直接生成、ATS 体检与脱敏简历并返回一键打开的 `editorUrl`：

- **Remote MCP（Streamable HTTP）**：`https://cv.oncebench.com/mcp`
- **Claude Code**：`claude mcp add --transport http easy-resume https://cv.oncebench.com/mcp`
- **安装 Agent Skill**：`npx skills add youyinian288/easy-resume-opensource`（或查看 [`SKILL.md`](./skills/easy-resume/SKILL.md) / `https://cv.oncebench.com/skill.md`）
- **自动发现端点**：`/.well-known/mcp.json` · `/.well-known/agent-card.json` · `/.well-known/skills/index.json` · `/llms.txt` · `/llms-full.txt`
- **Glama 目录收录**：[Glama MCP Connector](https://glama.ai/mcp/connectors/io.github.youyinian288/easy-resume) · [Glama MCP Server](https://glama.ai/mcp/servers/youyinian288/easy-resume-opensource)
- **完整文档**：[`docs/mcp.md`](./docs/mcp.md)

[![EasyResume MCP connector](https://glama.ai/mcp/connectors/io.github.youyinian288/easy-resume/badges/score.svg)](https://glama.ai/mcp/connectors/io.github.youyinian288/easy-resume)

## 🛠️ 技术栈

TanStack Start · React 18 · TypeScript · Zustand · Tiptap · Tailwind CSS · shadcn/ui · Framer Motion

## 🚀 本地开发

```bash
pnpm install
pnpm dev          # http://localhost:3000
```

构建并本地运行：

```bash
pnpm build
pnpm start
```

测试：

```bash
pnpm test:ai
pnpm test:resume-import
pnpm test:markdown-import
```

## 🎨 品牌配置

- `src/config/brand.ts` —— 产品名、slogan、站点域名、GitHub 仓库、主题色
- `src/i18n/locales/zh.json`、`en.json` —— 用户可见双语文案
- `public/` —— favicon、应用图标、`sitemap.xml`、`robots.txt`

构建时可通过 `VITE_SITE_URL` 指定正式域名，或直接修改 `BRAND.siteUrl`。

## 🐳 部署

```bash
docker compose up -d
```

镜像会构建 `dist/client` + `dist/server`，由 `server.mjs` 提供服务。Cloudflare Workers 部署使用 `wrangler.toml`。
