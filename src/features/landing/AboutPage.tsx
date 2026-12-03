import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { Locale } from "@/i18n/localeConfig";
import {
  GITHUB_REPO_URL,
  SITE_CONTACT_EMAIL,
  SITE_ICP,
  SITE_OPERATOR,
  brandName,
} from "@/config/brand";
import Link from "@/shared/components/AppLink";
import { SeoBreadcrumbs, SeoPageShell } from "./SeoPages";

const COPY = {
  en: {
    breadcrumb: "About",
    badge: "About EasyResume",
    title: "About EasyResume - CV Builder",
    lead: "EasyResume is a free, no-signup, open-source online resume builder designed for privacy-first editing, 9 ATS-friendly layouts, offline PWA support, and watermark-free local PDF export.",
    primaryCta: "Create Resume Free",
    secondaryCta: "Browse 9 Templates",
    sections: [
      {
        heading: "1. What EasyResume Does",
        paragraphs: [
          "Most online resume builders lock clean PDF downloads behind subscriptions or require phone-number registration before you can export. EasyResume keeps the entire resume drafting, template switching, and export workflow free in the browser.",
          "It includes 9 bilingual templates (Classic, Minimalist, Modern, Left-Right, Timeline, Elegant, Creative, Editorial, and Swiss Grid), live A4 / US Letter preview, Markdown and PDF import, and local PDF, PNG, Markdown, and JSON export.",
        ],
      },
      {
        heading: "2. Local-First Privacy Architecture",
        paragraphs: [
          "By default, your resume drafts and settings stay inside your browser's localStorage—never uploaded to an account database. In browsers supporting the File System Access API, you can also sync backups directly to a local folder.",
          "Optional AI features (paragraph polish, grammar check, and AI-assisted PDF/Markdown parsing) run in bring-your-own-key (BYOK) mode: requests are forwarded through the same-origin API route to the model provider you configure, without server-side resume or API key persistence.",
        ],
      },
      {
        heading: "3. Open-Source Code & Self-Hosting",
        paragraphs: [
          "EasyResume is developed in the open using TanStack Start, React 18, TypeScript, Zustand, Tiptap, and @react-pdf/renderer. You can inspect the source code, audit how local PDF export and AI proxying work, or self-host your own instance with Docker or Cloudflare Workers.",
        ],
      },
      {
        heading: "4. Editorial & Guide Maintenance",
        paragraphs: [
          "Our writing guides—covering ATS parsing, STAR bullet points, new-graduate resumes, software engineering CVs, and PDF troubleshooting—are authored and maintained by the EasyResume Editorial Team against the actual behavior of our export pipeline and mainstream recruiting systems.",
        ],
      },
    ],
    repoHeading: "Official Repository & Legal Information",
    repoLabel: "Source Code on GitHub",
    operatorLabel: "Site Operator",
    contactLabel: "Contact Email",
    icpLabel: "ICP Filing",
    linksHeading: "Explore EasyResume",
    links: [
      { label: "9 Free Templates", href: "/en/templates", desc: "Compare layouts and ATS compatibility." },
      { label: "Core Features", href: "/en/features", desc: "Markdown/PDF import, AI polish, and free export." },
      { label: "Resume Guides", href: "/en/guides", desc: "ATS formatting, STAR method, and PDF tips." },
      { label: "Privacy Policy", href: "/en/privacy", desc: "How local storage and BYOK AI requests work." },
      { label: "Terms of Use", href: "/en/terms", desc: "Usage guidelines for EasyResume." },
    ],
  },
  zh: {
    breadcrumb: "关于我们",
    badge: "关于 EasyResume",
    title: "关于 EasyResume 简历制作专家",
    lead: "EasyResume 简历制作专家是一款免费、免登录、开源的在线简历制作工具，坚持本地优先的隐私架构，提供 9 套 ATS 友好模板、离线 PWA 编辑以及浏览器本地无水印 PDF 导出。",
    primaryCta: "免费开始制作简历",
    secondaryCta: "浏览全部 9 套模板",
    sections: [
      {
        heading: "一、产品定位与核心能力",
        paragraphs: [
          "很多在线简历网站会把无水印 PDF 导出放在付费墙后，或要求先注册手机号才能下载。EasyResume 将完整的简历编辑、版式切换与本地导出能力全部免费开放，打开浏览器即可使用。",
          "产品内置 9 套中英双语简历模板（经典单栏、极简留白、现代两栏、左右结构、时间线、优雅精致、创意个性、画报风与瑞士美学），支持实时 A4 / 美标 Letter 预览、PDF / Markdown 智能导入，以及矢量 PDF、PNG 长图、Markdown 和 JSON 导出。",
        ],
      },
      {
        heading: "二、本地优先的隐私架构",
        paragraphs: [
          "默认情况下，你的所有简历草稿与配置仅保存在当前浏览器的 localStorage 中，服务端不建账号、不存储你的简历数据。在支持 File System Access API 的桌面浏览器中，还可以绑定本机文件夹做本地同步备份。",
          "AI 润色、全文语法检查以及 PDF / Markdown 智能解析采用自备 API Key（BYOK）模式：仅在使用时通过同源接口转发给你自己选择的模型服务商，服务端不持久化保存简历正文或密钥。",
        ],
      },
      {
        heading: "三、开源仓库与自托管支持",
        paragraphs: [
          "本项目基于 TanStack Start、React 18、TypeScript、Zustand、Tiptap 与 @react-pdf/renderer 构建并开源。你可以直接查看源码、核验本地导出与接口转发逻辑，或通过 Docker、Cloudflare Workers 在自己的服务器上自托管部署。",
        ],
      },
      {
        heading: "四、求职指南维护原则",
        paragraphs: [
          "站内的 ATS 简历指南、STAR 法则范例、应届生简历、程序员简历及 PDF 导出排错等文章，均由 EasyResume 编辑团队结合导出引擎实现与主流招聘系统的实际解析规则持续校对更新。",
        ],
      },
    ],
    repoHeading: "官方仓库与站点信息",
    repoLabel: "GitHub 开源仓库",
    operatorLabel: "运营主体",
    contactLabel: "联系邮箱",
    icpLabel: "备案信息",
    linksHeading: "快速导航",
    links: [
      { label: "9 套免费简历模板", href: "/zh/templates", desc: "对比各模板版式结构与 ATS 解析表现。" },
      { label: "功能介绍", href: "/zh/features", desc: "Markdown/PDF 导入、AI 润色与免费导出说明。" },
      { label: "求职与写作指南", href: "/zh/guides", desc: "ATS 排版、STAR 法则与 PDF 导出排错。" },
      { label: "隐私政策", href: "/zh/privacy", desc: "了解本地存储与 AI 请求的数据处理边界。" },
      { label: "使用条款", href: "/zh/terms", desc: "查看 EasyResume 站点使用条款。" },
    ],
  },
} as const;

export default function AboutPage({ locale }: { locale: Locale }) {
  const copy = COPY[locale];
  const isEn = locale === "en";

  return (
    <SeoPageShell locale={locale}>
      <div className="landing-shell seo-container seo-article-container">
        <SeoBreadcrumbs
          locale={locale}
          items={[
            { label: isEn ? "Home" : "首页", href: `/${locale}` },
            { label: copy.breadcrumb },
          ]}
        />

        <header className="seo-hero">
          <span className="seo-badge">{copy.badge}</span>
          <h1>{copy.title}</h1>
          <p className="seo-lead">{copy.lead}</p>
          <div className="seo-cta-row">
            <Link
              href="/app/dashboard/resumes?action=create"
              className="landing-button"
            >
              {copy.primaryCta}
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
            <Link
              href={`/${locale}/templates`}
              className="landing-button landing-button-secondary"
            >
              {copy.secondaryCta}
            </Link>
          </div>
        </header>

        <div className="seo-article-body">
          {copy.sections.map((section) => (
            <section key={section.heading} className="seo-prose">
              <h2>{section.heading}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </section>
          ))}

          <section className="seo-prose">
            <h2>{copy.repoHeading}</h2>
            <ul className="seo-bullet-list">
              <li>
                <strong>{isEn ? "Brand" : "产品名称"}: </strong>
                {brandName(locale)}
              </li>
              {GITHUB_REPO_URL && (
                <li>
                  <strong>{copy.repoLabel}: </strong>
                  <a
                    href={GITHUB_REPO_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                  >
                    {GITHUB_REPO_URL}
                  </a>
                </li>
              )}
              {SITE_OPERATOR && (
                <li>
                  <strong>{copy.operatorLabel}: </strong>
                  {SITE_OPERATOR}
                </li>
              )}
              {SITE_CONTACT_EMAIL && (
                <li>
                  <strong>{copy.contactLabel}: </strong>
                  <a href={`mailto:${SITE_CONTACT_EMAIL}`} className="underline">
                    {SITE_CONTACT_EMAIL}
                  </a>
                </li>
              )}
              {SITE_ICP && (
                <li>
                  <strong>{copy.icpLabel}: </strong>
                  <a href="https://beian.miit.gov.cn/" className="underline">
                    {SITE_ICP}
                  </a>
                </li>
              )}
            </ul>
          </section>
        </div>

        <section className="seo-section">
          <h2>{copy.linksHeading}</h2>
          <div className="seo-link-cards">
            {copy.links.map((item) => (
              <Link key={item.href} href={item.href} className="seo-link-card">
                <strong>{item.label}</strong>
                <span>{item.desc}</span>
                <span className="seo-secondary-inline">
                  {isEn ? "Open" : "前往查看"}
                  <ArrowRight size={14} aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </SeoPageShell>
  );
}
