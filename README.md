<div align="center">

# ✨ EasyResume - Resume Builder ✨

A bilingual (Chinese / English) online resume editor with live preview, templates, and AI-assisted writing.

**No Sign-Up · Offline PWA · 17 ATS & Regional Templates · Watermark-Free PDF & DOCX · MCP & Agent Skill**

[Live Demo (EN)](https://cv.oncebench.com/en) · [在线体验 (中文)](https://cv.oncebench.com/zh) · [MCP & Agent Skill](https://cv.oncebench.com/en/features/mcp-agent-skill) · English | [简体中文](./README.zh-CN.md)

</div>

## ✨ Features

- **Real-time preview & auto-save**: Local-first persistence with instant layout feedback
- **17 ATS & regional layouts**: 11 general/ATS templates (`classic`, `jakes-latex`, `career-hybrid`, `minimalist`, etc.) + 6 regional standards (Japan JIS, Germany DIN, France CV)
- **AI writing & Agent ecosystem**: Honest AI bullet polish, local ATS/JD checker, PII anonymizer, stateless **MCP Server** (`/mcp`), **Agent Skill** (`SKILL.md`), **A2A Agent Card**, and **WebMCP**
- **Versatile export**: In-browser vector PDF, Word (`.docx`), application packet PDF, browser print, long PNG image, JSON, and Markdown
- **Privacy first**: Stored locally in your browser with optional local directory sync; no account required
- **Offline editing**: After one online visit finishes caching, reopen or refresh offline to create, edit, and preview resumes. AI features require a connection. Vector PDF fonts download on first use.
- **6-language UI**: `zh`, `zh-hant`, `en`, `ja`, `de`, `fr` public & workbench support

## 🤖 AI Agents: MCP Server & Agent Skill

Connect ChatGPT, Claude Code, Cursor, Codex, Windsurf, or Antigravity with zero auth to build, ATS-audit, tailor, and anonymize resumes and get a one-click `editorUrl`:

- **Remote MCP (Streamable HTTP)**: `https://cv.oncebench.com/mcp`
- **Claude Code**: `claude mcp add --transport http easy-resume https://cv.oncebench.com/mcp`
- **Install Agent Skill**: `npx skills add youyinian288/easy-resume-opensource` (or read [`SKILL.md`](./skills/easy-resume/SKILL.md) / `https://cv.oncebench.com/skill.md`)
- **Discovery**: `/.well-known/mcp.json` · `/.well-known/agent-card.json` · `/.well-known/skills/index.json` · `/llms.txt` · `/llms-full.txt`
- **Glama Directory**: [Glama MCP Connector](https://glama.ai/mcp/connectors/io.github.youyinian288/easy-resume) · [Glama MCP Server](https://glama.ai/mcp/servers/youyinian288/easy-resume-opensource)
- **Full Guide**: [`docs/mcp.md`](./docs/mcp.md)

[![EasyResume MCP connector](https://glama.ai/mcp/connectors/io.github.youyinian288/easy-resume/badges/score.svg)](https://glama.ai/mcp/connectors/io.github.youyinian288/easy-resume)

## 🛠️ Tech Stack

TanStack Start · React 18 · TypeScript · Zustand · Tiptap · Tailwind CSS · shadcn/ui · Framer Motion

## 🚀 Quick Start

```bash
pnpm install
pnpm dev          # http://localhost:3000
```

Build and run locally:

```bash
pnpm build
pnpm start
```

Tests:

```bash
pnpm test:ai
pnpm test:resume-import
pnpm test:markdown-import
```

## 🎨 Branding

- `src/config/brand.ts` — product name, tagline, site URL, GitHub repository, theme color
- `src/i18n/locales/zh.json` and `en.json` — user-facing bilingual copy
- `public/` — favicon, app icons, `sitemap.xml`, `robots.txt`

Set `VITE_SITE_URL` at build time (or edit `BRAND.siteUrl`) to your production origin.

Set `VITE_SITE_OPERATOR`, `VITE_SITE_CONTACT_EMAIL`, and `VITE_SITE_ICP` at build time
to publish the operator, contact email, and confirmed ICP number in the footer.
The Cloudflare deployment workflow reads these values from GitHub Actions repository variables.

## 🐳 Docker & Cloudflare Workers

```bash
docker compose up -d
```

The image builds `dist/client` + `dist/server` and serves them through `server.mjs`. Cloudflare Workers deployment uses `wrangler.toml`.
