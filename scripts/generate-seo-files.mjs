import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const rootDir = process.cwd();
const routesPath = resolve(rootDir, "src/config/seo-routes.json");
const brandPath = resolve(rootDir, "src/config/brand.ts");

const seoRoutes = JSON.parse(readFileSync(routesPath, "utf8"));
const brandNames = Object.fromEntries(
  seoRoutes.locales.map((locale) => {
    const messages = JSON.parse(readFileSync(resolve(rootDir, `src/i18n/locales/${locale}.json`), "utf8"));
    return [locale, messages.common.title];
  }),
);

function resolveSiteUrl() {
  const envUrl = process.env.VITE_SITE_URL?.trim();
  if (envUrl) return envUrl.replace(/\/+$/, "");
  const brandSrc = readFileSync(brandPath, "utf8");
  const match = brandSrc.match(/VITE_SITE_URL\s*\?\?\s*"([^"]+)"/);
  return (match?.[1] ?? "https://resume.zijingling.cn").replace(/\/+$/, "");
}

function resolveGithubRepo() {
  const brandSrc = readFileSync(brandPath, "utf8");
  const match = brandSrc.match(/githubRepo:\s*"([^"]*)"/);
  return match?.[1]?.trim() ?? "";
}

function buildSuffixEntries() {
  // Every entry declares the locales it is actually published in. English-only
  // keyword pages list ["en"] so the sitemap and _redirects never advertise a
  // translation that returns 404.
  const bilingual = (suffix, priority, changefreq) => ({
    suffix,
    priority,
    changefreq,
    locales: seoRoutes.locales,
  });
  const entries = [
    bilingual("", "1.0", "daily"),
    bilingual("/templates", "0.9", "weekly"),
    ...seoRoutes.templates.map((slug) =>
      bilingual(`/templates/${slug}`, "0.85", "weekly"),
    ),
    bilingual("/features", "0.85", "weekly"),
    ...seoRoutes.features.map((slug) =>
      bilingual(`/features/${slug}`, "0.85", "weekly"),
    ),
    bilingual("/guides", "0.8", "weekly"),
    ...seoRoutes.guides.map((slug) => bilingual(`/guides/${slug}`, "0.8", "monthly")),
    ...seoRoutes.solutions.map((slug) => bilingual(`/${slug}`, "0.85", "monthly")),
    ...seoRoutes.staticPages.map((slug) => bilingual(`/${slug}`, "0.7", "monthly")),
    ...seoRoutes.enSolutions.map((slug) => ({
      suffix: `/${slug}`,
      priority: "0.85",
      changefreq: "monthly",
      locales: ["en"],
    })),
  ];
  return entries;
}

const siteUrl = resolveSiteUrl();
const githubRepo = resolveGithubRepo();
const today = new Date().toISOString().slice(0, 10);
const suffixEntries = buildSuffixEntries();

if (siteUrl.includes("example.com")) {
  console.warn(
    `[seo] Warning: using placeholder domain "${siteUrl}". Pass VITE_SITE_URL=https://your-domain.com before production builds.`,
  );
}

// 1. Generate public/sitemap.xml
const urlBlocks = [];
for (const entry of suffixEntries) {
  const { suffix, priority, changefreq, locales } = entry;
  const xDefaultLocale = locales.includes("en") ? "en" : locales[0];
  const alternates = locales.map(
    (locale) =>
      `    <xhtml:link rel="alternate" hreflang="${locale}" href="${siteUrl}/${locale}${suffix}" />`,
  );
  alternates.push(
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${siteUrl}/${xDefaultLocale}${suffix}" />`,
  );
  for (const locale of locales) {
    urlBlocks.push(
      `  <url>
    <loc>${siteUrl}/${locale}${suffix}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
${alternates.join("\n")}
  </url>`,
    );
  }
}

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urlBlocks.join("\n")}
</urlset>
`;
writeFileSync(resolve(rootDir, "public/sitemap.xml"), sitemapXml, "utf8");

// 2. Generate public/robots.txt
//
// Public pages are open to search engines and AI answer engines. Every named
// group repeats the private-path rules because robots.txt groups do not inherit
// rules from the wildcard group: a crawler with its own group would otherwise
// be allowed into /app/ and /api/. robots.txt is advisory, not access control;
// these paths must also stay behind authentication.
const privatePaths = ["/app/", "/api/", "/auth/"];
const aiCrawlerGroups = [
  { label: "OpenAI", agents: ["OAI-SearchBot", "ChatGPT-User"] },
  { label: "Anthropic", agents: ["Claude-SearchBot", "Claude-User"] },
  { label: "Perplexity", agents: ["PerplexityBot", "Perplexity-User"] },
  { label: "Kimi", agents: ["Kimi-SearchBot"] },
  { label: "Google", agents: ["Googlebot"] },
  { label: "Microsoft", agents: ["bingbot"] },
  { label: "Baidu", agents: ["Baiduspider"] },
  { label: "ByteDance", agents: ["Bytespider"] },
  { label: "Sogou", agents: ["Sogou web spider"] },
  { label: "Naver", agents: ["Yeti"] },
];

function robotsGroup(userAgent) {
  return [
    `User-agent: ${userAgent}`,
    "Allow: /",
    ...privatePaths.map((path) => `Disallow: ${path}`),
  ].join("\n");
}

const robotsTxt = `# Public pages are open to search engines and AI answer engines. Private
# paths stay disallowed and are additionally protected by authentication.

${robotsGroup("*")}

${aiCrawlerGroups
  .map(({ label, agents }) => `# ${label}\n${agents.map(robotsGroup).join("\n\n")}`)
  .join("\n\n")}

# GPTBot and ClaudeBot are model-training crawlers, not required for ChatGPT or
# Claude search. They are allowed through the wildcard group above.

Sitemap: ${siteUrl}/sitemap.xml
`;
writeFileSync(resolve(rootDir, "public/robots.txt"), robotsTxt, "utf8");

// 3. Generate public/_redirects for Cloudflare Workers static prerendered pages
const redirectLines = [
  "# Auto-generated by scripts/generate-seo-files.mjs.",
  "# Serve prerendered public SEO documents without running Worker SSR,",
  "# while keeping search-engine verification .html URLs untouched.",
];
for (const entry of suffixEntries) {
  for (const locale of entry.locales) {
    const cleanPath = `/${locale}${entry.suffix}`;
    redirectLines.push(`${cleanPath} ${cleanPath}.html 200`);
    redirectLines.push(`${cleanPath}/ ${cleanPath} 307`);
    redirectLines.push(`${cleanPath}.html ${cleanPath} 301`);
  }
}
writeFileSync(
  resolve(rootDir, "public/_redirects"),
  `${redirectLines.join("\n")}\n`,
  "utf8",
);

// 4. Generate the localized PWA manifests.
const manifest = {
  short_name: "EasyResume",
  start_url: "/",
  display: "standalone",
  background_color: "#ffffff",
  theme_color: "#14C7FF",
  icons: [
    {
      src: "/icon-192.png",
      sizes: "192x192",
      type: "image/png",
    },
    {
      src: "/icon.png",
      sizes: "512x512",
      type: "image/png",
    },
  ],
};
const localizedManifests = {
  en: {
    file: "manifest.webmanifest",
    lang: "en",
    description: "Free, no sign-up, privacy-first online resume builder with 9 ATS-friendly templates & AI polish.",
  },
  zh: {
    file: "manifest-zh.webmanifest",
    lang: "zh-Hans",
    description: "免费免登录的在线简历制作工具，提供 9 套 ATS 友好模板、AI 润色和无水印 PDF 导出。",
  },
};
for (const [locale, { file, lang, description }] of Object.entries(localizedManifests)) {
  writeFileSync(
    resolve(rootDir, "public", file),
    `${JSON.stringify({ name: brandNames[locale], lang, ...manifest, description }, null, 2)}\n`,
    "utf8",
  );
}

// 5. Generate public/llms.txt
//
// A curated Markdown map for AI answer engines, following the llmstxt.org
// proposal (https://llmstxt.org). This is a low-priority supplement: robots.txt,
// sitemap.xml and the pages themselves remain the primary discovery paths.
// Keep it limited to public URLs — /app/, /api/ and /auth/ must stay out.
const llmsTemplateCopy = {
  classic: {
    name: "经典单栏简历模板（Classic Single-Column）",
    summary:
      "传统严谨的单栏结构，阅读动线自然，ATS 解析友好，适合通用社招、金融、国企与校招。",
  },
  modern: {
    name: "现代两栏简历模板（Modern Two-Column）",
    summary:
      "左侧个人信息与技能、右侧工作与项目经历的高密度双栏版式，适合运营、市场与复合型岗位。",
  },
  "left-right": {
    name: "左右分栏简历模板（Left-Right Split）",
    summary:
      "左右均衡的结构化布局，兼顾高管履历的清晰度与招聘官的快速扫读。",
  },
  timeline: {
    name: "时间线简历模板（Timeline）",
    summary:
      "纵向时间线突出职业成长轨迹与关键节点，适合经历连贯、晋升路径清晰的候选人。",
  },
  minimalist: {
    name: "极简留白简历模板（Minimalist）",
    summary:
      "宽裕留白与克制排版，突出内容质感，适合产品、设计、前端与外企岗位。",
  },
  elegant: {
    name: "优雅简历模板（Elegant）",
    summary: "精致衬线排版与低调层级，适合管理、咨询与学术方向。",
  },
  creative: {
    name: "创意简历模板（Creative）",
    summary: "更具表现力的构图与色彩，适合设计、品牌与创意岗位。",
  },
  editorial: {
    name: "画报简历模板（Editorial）",
    summary: "衬线大标题配侧边时间线，杂志编辑风格，适合内容、品牌与市场岗位。",
  },
  swiss: {
    name: "瑞士网格简历模板（Swiss Grid）",
    summary:
      "国际主义排版风格，强字重对比与理性网格，适合技术、设计与建筑方向。",
  },
};

const llmsFeatureCopy = {
  "markdown-to-resume": {
    name: "Markdown 转简历",
    summary:
      "导入 .md 文件或粘贴 Markdown，AI 映射为结构化简历，套用 9 套模板后导出 PDF；也支持导回 Markdown 与 JSON。",
  },
  "pdf-resume-import": {
    name: "PDF 简历导入",
    summary:
      "上传已有 PDF 简历（≤10 页、20 MB），解析教育、工作与项目经历，核对后重新排版并导出。",
  },
  "ai-resume-optimizer": {
    name: "AI 简历润色与语法检查",
    summary:
      "逐段润色工作与项目描述，全文检查错别字、标点与时态；支持 OpenAI 兼容接口、Gemini、Anthropic，建议需逐条确认。",
  },
  "free-no-login-resume": {
    name: "免费、免登录、无水印",
    summary:
      "无需注册或绑定手机号，9 套模板均可免费导出 PDF，简历数据本地优先存储。",
  },
};

const llmsGuideCopy = {
  "ats-resume-guide": {
    name: "ATS 简历指南",
    summary:
      "解析 ATS 如何读取 PDF、哪些排版会破坏文本提取，以及如何自然植入关键词。",
  },
  "star-method-resume": {
    name: "STAR 法则简历范例",
    summary: "用具体的前后对比示例，把职责改写成可量化的成果要点。",
  },
  "fresh-graduate-resume": {
    name: "应届生简历指南",
    summary:
      "没有正式工作经历时，如何用课程项目、实验室与校园领导力构建一页简历。",
  },
  "tech-developer-resume": {
    name: "软件工程师简历指南",
    summary:
      "前端、后端与全栈工程师如何组织技术栈、表达工程权衡与量化指标。",
  },
  "resume-pdf-export-tips": {
    name: "简历 PDF 导出排错",
    summary:
      "修复文字模糊、分页断裂、链接失效与文件过大等常见 PDF 导出问题。",
  },
};

const llmsSolutionCopy = {
  "student-resume": {
    name: "应届生简历制作",
    summary:
      "没有大厂实习也能写满一页：校招模块顺序、课程项目写法与 3 个常见扣分点，配 3 套免费模板。",
  },
  "developer-resume": {
    name: "程序员简历制作",
    summary:
      "技术栈分层、项目五要素与可量化指标，覆盖前端、后端与全栈工程师的简历写法。",
  },
  examples: {
    name: "优秀简历案例",
    summary:
      "应届生、后端工程师、跨行业转岗 3 份匿名案例，含模块顺序、要点句式与自检方法。",
  },
};

const llmsEnglishSolutionCopy = {
  "resume-builder": {
    name: "Online Resume Builder (English only)",
    summary:
      "英文关键词专属页：免费、免登录的在线简历制作，9 套 ATS 友好模板、实时 A4 预览与浏览器本地无水印 PDF 导出。",
  },
  "cv-maker": {
    name: "CV Maker (English only)",
    summary:
      "英文关键词专属页：面向英国、欧洲与学术申请的 CV 制作，含两页版式、论文与基金模块、可被解析的文本层。",
  },
};

function llmsItem(copyMap, slug, href) {
  const entry = copyMap[slug];
  if (!entry) {
    throw new Error(`[seo] Missing llms.txt copy for "${slug}"`);
  }
  return `- [${entry.name}](${href}): ${entry.summary}`;
}

const llmsTxt = `# ${brandNames.zh} · ${brandNames.en}

> EasyResume 是一款免费、免登录的中英双语在线简历制作工具：9 套 ATS 友好模板、实时 A4 预览、AI 润色与语法检查、Markdown / PDF 简历导入，以及在浏览器本地导出无水印 PDF、PNG、Markdown 与 JSON。
>
> EasyResume is a free, no-signup bilingual resume builder with nine ATS-friendly templates, live A4 preview, AI writing polish, Markdown/PDF import, and watermark-free PDF, PNG, Markdown and JSON export from the browser.

- 网站：${siteUrl}/${githubRepo ? `\n- 开源仓库：https://github.com/${githubRepo}` : ""}
- 应用类型：纯前端 Web 应用（TanStack Start + React 18）；简历保存在浏览器 localStorage，AI 请求通过同源 API 路由转发，服务端不持久化简历或 API Key。
- 费用：编辑与导出完全免费，无需注册、无水印；AI 功能需自备模型 API Key，费用由所选服务商收取。
- 隐私：简历默认只保存在当前浏览器；使用 AI 润色、语法检查或智能导入时，相关文本会发送给用户配置的模型服务商。清除站点数据会丢失，建议定期导出 JSON 备份。
- 离线可用：支持 PWA Service Worker；首次联网访问完成资源缓存后，断网刷新或重新打开页面也能创建、编辑与预览简历（AI 功能需联网，完整矢量 PDF 字体在首次导出时缓存）。
- 语言：简体中文（/zh）与英文（/en），公共页面均提供双语版本。
- 格式规范：本文件遵循 llms.txt 提案（https://llmstxt.org/）。

## 主要功能

- 9 套 ATS 友好模板：经典单栏、现代两栏、左右分栏、时间线、极简留白、优雅、创意、画报与瑞士网格；支持实时 A4 预览和一键切换，已有内容自动适配新排版。
- AI 辅助写作：针对选中段落逐条润色，并提供全文语法与错别字检查；支持 OpenAI 兼容接口、Gemini、Anthropic 等服务商，所有建议需逐条确认。
- Markdown 与 PDF 导入：支持 .md / .markdown（最高 128 KB）和已有 PDF 简历（最高 10 页、20 MB），AI 解析后先核对再建档；Markdown 也可反向导出。
- 无水印导出：在浏览器本地生成矢量 PDF、PNG 长图、Markdown 与 JSON，也支持浏览器打印；全部 9 套模板均免费且无需注册。
- 隐私与备份：简历默认保存在浏览器 localStorage，支持 JSON 导出/导入；支持 File System Access API 的浏览器可将数据同步到本地文件夹。
- 中英双语界面：简体中文（/zh）与英文（/en）。

## 主要页面

- [首页（简体中文）](${siteUrl}/zh): 产品介绍、模板展示、常见问题与开始入口。
- [English Home](${siteUrl}/en): English product overview, template gallery, FAQ and entry points.
- [简历模板总览](${siteUrl}/zh/templates): 9 套模板的预览、适用岗位与 ATS 说明。
- [简历制作功能](${siteUrl}/zh/features): Markdown / PDF 导入、AI 润色与免登录免费导出的功能总览。
- [简历写作指南](${siteUrl}/zh/guides): ATS、STAR、应届生、技术岗与 PDF 导出问题的系统指南。
- [关于 EasyResume](${siteUrl}/zh/about): 产品介绍、隐私架构、开源仓库与内容维护说明。

所有公共页面均提供英文版：将链接中的 /zh/ 替换为 /en/ 即可（例如 /en/templates/classic）。英文专属关键词页（/en/resume-builder、/en/cv-maker）没有中文版本。

## 功能专题

${seoRoutes.features
  .map((slug) => llmsItem(llmsFeatureCopy, slug, `${siteUrl}/zh/features/${slug}`))
  .join("\n")}

## 简历模板专题

${seoRoutes.templates
  .map((slug) => llmsItem(llmsTemplateCopy, slug, `${siteUrl}/zh/templates/${slug}`))
  .join("\n")}

## 写作指南

${seoRoutes.guides
  .map((slug) => llmsItem(llmsGuideCopy, slug, `${siteUrl}/zh/guides/${slug}`))
  .join("\n")}

## 场景方案

${seoRoutes.solutions
  .map((slug) => llmsItem(llmsSolutionCopy, slug, `${siteUrl}/zh/${slug}`))
  .join("\n")}

## English Keyword Pages

${seoRoutes.enSolutions
  .map((slug) => llmsItem(llmsEnglishSolutionCopy, slug, `${siteUrl}/en/${slug}`))
  .join("\n")}

## 可选

- [Sitemap](${siteUrl}/sitemap.xml): 全部可索引的双语公共页面。
- [robots.txt](${siteUrl}/robots.txt): 抓取规则；/app/、/api/、/auth/ 不对搜索引擎与 AI 爬虫开放。
- [llms.txt 规范](https://llmstxt.org/): 本文件采用的标准与格式说明。
`;
writeFileSync(resolve(rootDir, "public/llms.txt"), llmsTxt, "utf8");

console.log(
  `[seo] Generated sitemap.xml (${urlBlocks.length} URLs), robots.txt, _redirects, manifest.webmanifest, and llms.txt for ${siteUrl}`,
);
