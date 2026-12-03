<div align="center">

# ✨ EasyResume - CV Builder ✨

A bilingual (Chinese / English) online resume editor with live preview, templates, and AI-assisted writing.

**No Sign-Up · Offline PWA · 9 ATS Templates · Watermark-Free PDF · Open Source**

[Live Demo (EN)](https://resume.zijingling.cn/en) · [在线体验 (中文)](https://resume.zijingling.cn/zh) · English | [简体中文](./README.zh-CN.md)

</div>

## ✨ Features

- **Real-time preview & auto-save**: Local-first persistence with instant layout feedback
- **Nine professional layouts**: Live template switching and automatic one-page fitting
- **AI writing assistant**: AI polish, grammar checking, and resume import (PDF / Markdown)
- **Versatile export**: In-browser vector PDF, browser print, long PNG image, JSON, and Markdown
- **Privacy first**: Stored locally in your browser with optional local directory sync; no account required
- **Offline editing**: After one online visit finishes caching, reopen or refresh offline to create, edit, and preview resumes. AI features require a connection. Vector PDF fonts download on first use.
- **Bilingual & responsive**: Chinese / English UI, light / dark themes, desktop & mobile workbench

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
