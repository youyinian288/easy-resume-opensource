<div align="center">

# ✨ EasyResume 简历制作专家 ✨

一款双语（中 / 英）在线简历编辑器，支持实时预览、模板切换与 AI 辅助写作。

**免登录 · 离线 PWA 可用 · 9 套 ATS 模板 · 无水印 PDF 导出 · 开源可自托管**

[在线体验 (中文)](https://resume.zijingling.cn/zh) · [Live Demo (EN)](https://resume.zijingling.cn/en) · [English](./README.md) | 简体中文

</div>

## ✨ 核心特性

- **实时预览与自动保存**：所见即所得，毫秒级本地持久化存储
- **九套专业简历版式**：支持随时切换模板与自动一页纸排版
- **AI 简历助手**：内置 AI 润色、语法检查、PDF / Markdown 简历智能解析导入
- **多格式无损导出**：支持浏览器本地矢量 PDF、系统打印、高清长图、JSON 与 Markdown 导出
- **本地隐私优先**：数据默认存储在本地浏览器，可选本地文件夹自动同步，无需注册登录
- **离线编辑**：首次联网打开并完成缓存后，断网刷新或重新打开也能新建、编辑和预览简历。AI 功能需要联网，矢量 PDF 导出所用的完整字体会在首次使用时下载。
- **双语与响应式**：中英文界面切换、明暗主题、桌面与移动端自适应工作台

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
