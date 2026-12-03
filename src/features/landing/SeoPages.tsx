import type { ReactNode } from "react";
import { ArrowRight, ArrowUpRight, Check, ChevronRight } from "lucide-react";
import type { Locale } from "@/i18n/localeConfig";
import LandingHeader from "./LandingHeader";
import Footer from "./Footer";
import SeoWalkthrough from "./SeoWalkthrough";
import Link from "@/shared/components/AppLink";
import { TEMPLATE_SNAPSHOT_MANIFEST } from "@/generated/templateSnapshotManifest";
import {
  FEATURE_SEO_CATALOG,
  GUIDE_SEO_CATALOG,
  TEMPLATE_SEO_CATALOG,
  getTemplateSeo,
  type FeatureSeoEntry,
  type GuideSeoEntry,
  type SeoFaqItem,
  type TemplateSeoEntry,
  type TemplateSlug,
} from "@/config/seo-catalog";

export function getTemplatePreviewImage(locale: Locale, id: TemplateSlug): string {
  return `/landing/${locale}-${id}.webp?v=${encodeURIComponent(TEMPLATE_SNAPSHOT_MANIFEST.generatedAt)}`;
}

export function getTemplatePreviewThumb(locale: Locale, id: TemplateSlug): string {
  return `/landing/${locale}-${id}-400w.webp?v=${encodeURIComponent(TEMPLATE_SNAPSHOT_MANIFEST.generatedAt)}`;
}

export function getTemplatePreviewSrcSet(locale: Locale, id: TemplateSlug): string {
  return `${getTemplatePreviewThumb(locale, id)} 400w, ${getTemplatePreviewImage(locale, id)} 800w`;
}

export function getTemplatePlaceholderStyle(locale: Locale, id: TemplateSlug) {
  const placeholders = TEMPLATE_SNAPSHOT_MANIFEST.placeholders[
    locale === "en" ? "en" : "zh"
  ] as Record<string, string | undefined>;
  const placeholder = placeholders?.[id];
  return placeholder
    ? {
        backgroundImage: `url(${placeholder})`,
        backgroundSize: "cover",
        backgroundPosition: "top",
      }
    : undefined;
}

interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function SeoBreadcrumbs({
  locale,
  items,
}: {
  locale: Locale;
  items: BreadcrumbItem[];
}) {
  return (
    <nav
      className="seo-breadcrumbs"
      aria-label={locale === "en" ? "Breadcrumb" : "面包屑导航"}
    >
      <ol>
        {items.map((item, idx) => (
          <li key={`${item.label}-${idx}`}>
            {idx > 0 && <ChevronRight size={14} aria-hidden="true" />}
            {item.href ? (
              <Link href={item.href}>{item.label}</Link>
            ) : (
              <span aria-current="page">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function SeoFaqList({
  locale,
  items,
}: {
  locale: Locale;
  items: SeoFaqItem[];
}) {
  return (
    <section className="seo-section seo-faq-block" aria-labelledby="seo-faq-heading">
      <h2 id="seo-faq-heading">
        {locale === "en" ? "Frequently Asked Questions" : "常见问题"}
      </h2>
      <div className="seo-faq-list">
        {items.map((item) => (
          <details key={item.question} className="seo-faq-item" open>
            <summary>{item.question}</summary>
            <p>{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function SeoPageShell({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}) {
  return (
    <div className="landing-page seo-page" lang={locale}>
      <LandingHeader />
      <main id="main-content" className="seo-main">
        {children}
      </main>
      <Footer />
    </div>
  );
}

const SINGLE_COLUMN_ATS_TEMPLATES = new Set<TemplateSlug>([
  "classic",
  "minimalist",
  "elegant",
  "timeline",
  "swiss",
]);

export function TemplateComparisonTable({ locale }: { locale: Locale }) {
  const isEn = locale === "en";

  return (
    <section className="seo-section">
      <h2>
        {isEn
          ? "9-Template Layout & ATS Parsing Comparison"
          : "9 套模板版式与 ATS 解析对比"}
      </h2>
      <p className="seo-lead seo-table-note">
        {isEn
          ? "Based on EasyResume's local PDF exporters (src/pdf/classic.tsx for Classic; src/pdf/template.tsx for the other 8 layouts), every template writes a real selectable text and hyperlink layer. After exporting, verify with two quick checks: search a keyword (Cmd/Ctrl+F) and copy-paste into plain text to confirm reading order."
          : "基于 EasyResume 本地 PDF 导出引擎的实际实现（经典模板使用原生矢量文本流 src/pdf/classic.tsx，其余 8 套模板通过 src/pdf/template.tsx 叠加真实可选中文本与超链接层），9 套模板均保留可检索文本。导出后建议做两步自检：用 Cmd/Ctrl+F 搜索关键词，以及全选复制文本确认阅读顺序。"}
      </p>
      <div className="seo-table-wrap">
        <table className="seo-table">
          <thead>
            <tr>
              <th scope="col">{isEn ? "Template" : "模板"}</th>
              <th scope="col">{isEn ? "Layout" : "版式结构"}</th>
              <th scope="col">{isEn ? "PDF Export & Text Layer" : "PDF 导出与文本层"}</th>
              <th scope="col">{isEn ? "ATS Reading Order" : "ATS 阅读顺序"}</th>
              <th scope="col">{isEn ? "Best For" : "推荐场景"}</th>
            </tr>
          </thead>
          <tbody>
            {TEMPLATE_SEO_CATALOG.map((entry) => {
              const data = entry.locales[locale];
              const isClassic = entry.id === "classic";
              const isSingleOrder = SINGLE_COLUMN_ATS_TEMPLATES.has(entry.id);
              return (
                <tr key={entry.id}>
                  <td>
                    <Link href={`/${locale}/templates/${entry.id}`}>
                      {data.name}
                    </Link>
                  </td>
                  <td>{data.layoutLabel}</td>
                  <td>
                    {isClassic
                      ? isEn
                        ? "Native vector PDF (linear text stream)"
                        : "原生矢量 PDF（线性文本流）"
                      : isEn
                        ? "Layout PDF + selectable text & link layer"
                        : "版式 PDF + 可选中文本与超链接层"}
                  </td>
                  <td>
                    {isSingleOrder
                      ? isEn
                        ? "Single-column linear"
                        : "单栏线性阅读顺序"
                      : isEn
                        ? "Multi-column / split"
                        : "多栏 / 分区布局"}
                  </td>
                  <td>{data.bestFor.slice(0, 2).join(" / ")}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function TemplatesHubView({ locale }: { locale: Locale }) {
  const isEn = locale === "en";
  return (
    <SeoPageShell locale={locale}>
      <div className="landing-shell seo-container">
        <SeoBreadcrumbs
          locale={locale}
          items={[
            { label: isEn ? "Home" : "首页", href: `/${locale}` },
            { label: isEn ? "Resume Templates" : "简历模板" },
          ]}
        />

        <header className="seo-hero">
          <span className="seo-badge">
            {isEn
              ? "9 Free Templates · No Sign-Up · Watermark-Free PDF"
              : "9 套免费模板 · 免登录 · 无水印 PDF 导出"}
          </span>
          <h1>
            {isEn
              ? "Free Online Resume Templates Built for Modern Hiring"
              : "免费在线简历模板库：9 套专业版式，一键切换导出无水印 PDF"}
          </h1>
          <p className="seo-lead">
            {isEn
              ? "Pick an ATS-friendly single-column layout, a structured two-column design, or an editorial grid. Every template is 100% free, editable in your browser without an account, and exports crisp vector PDF."
              : "涵盖高 ATS 通过率的经典单栏、清爽极简、现代双栏、时间线、画报风与瑞士网格。无需注册登录，数据保存在本地浏览器，写完一键免费导出高清矢量 PDF。"}
          </p>
          <div className="seo-cta-row">
            <Link
              href="/app/dashboard/resumes?action=create"
              className="landing-button"
            >
              {isEn ? "Create Resume Now" : "免登录新建简历"}
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
            <Link
              href="/app/dashboard/resumes?action=import"
              className="landing-button landing-button-secondary"
            >
              {isEn ? "Import PDF / Markdown" : "导入已有 PDF / Markdown"}
            </Link>
          </div>
        </header>

        <section className="seo-section" aria-label={isEn ? "All templates" : "全部模板"}>
          <div className="seo-template-grid">
            {TEMPLATE_SEO_CATALOG.map((entry) => {
              const data = entry.locales[locale];
              return (
                <article key={entry.id} className="seo-template-card">
                  <Link
                    href={`/${locale}/templates/${entry.id}`}
                    className="seo-template-thumb"
                  >
                    <img
                      src={getTemplatePreviewThumb(locale, entry.id)}
                      srcSet={getTemplatePreviewSrcSet(locale, entry.id)}
                      sizes="(max-width: 767px) 92vw, (max-width: 1100px) 46vw, 360px"
                      alt={data.name}
                      width={800}
                      height={1132}
                      loading="lazy"
                      decoding="async"
                      style={getTemplatePlaceholderStyle(locale, entry.id)}
                    />
                  </Link>
                  <div className="seo-template-body">
                    <div className="seo-meta-pills">
                      <span>{data.layoutLabel}</span>
                      <span>{data.atsLabel}</span>
                    </div>
                    <h2>
                      <Link href={`/${locale}/templates/${entry.id}`}>
                        {data.name}
                      </Link>
                    </h2>
                    <p>{data.tagline}</p>
                    <div className="seo-card-actions">
                      <Link
                        href={`/app/dashboard/resumes?action=create&template=${entry.id}`}
                        className="seo-primary-inline"
                      >
                        {isEn ? "Use Template" : "使用此模板"}
                        <ArrowUpRight size={15} aria-hidden="true" />
                      </Link>
                      <Link
                        href={`/${locale}/templates/${entry.id}`}
                        className="seo-secondary-inline"
                      >
                        {isEn ? "View Details" : "查看介绍"}
                        <ArrowRight size={14} aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <TemplateComparisonTable locale={locale} />

        <section className="seo-section seo-cross-links">
          <h2>{isEn ? "Explore Resume Workflows & Guides" : "更多简历工具与写作指南"}</h2>
          <div className="seo-link-cards">
            {FEATURE_SEO_CATALOG.map((feat) => (
              <Link
                key={feat.slug}
                href={`/${locale}/features/${feat.slug}`}
                className="seo-link-card"
              >
                <span className="seo-card-eyebrow">{feat.locales[locale].badge}</span>
                <strong>{feat.locales[locale].title}</strong>
                <span>{feat.locales[locale].lead}</span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </SeoPageShell>
  );
}

export function TemplateDetailView({
  locale,
  entry,
}: {
  locale: Locale;
  entry: TemplateSeoEntry;
}) {
  const isEn = locale === "en";
  const data = entry.locales[locale];
  const otherTemplates = TEMPLATE_SEO_CATALOG.filter((t) => t.id !== entry.id).slice(0, 4);

  return (
    <SeoPageShell locale={locale}>
      <div className="landing-shell seo-container">
        <SeoBreadcrumbs
          locale={locale}
          items={[
            { label: isEn ? "Home" : "首页", href: `/${locale}` },
            {
              label: isEn ? "Resume Templates" : "简历模板",
              href: `/${locale}/templates`,
            },
            { label: data.name },
          ]}
        />

        <div className="seo-detail-split">
          <div className="seo-detail-copy">
            <div className="seo-meta-pills">
              <span>{data.layoutLabel}</span>
              <span>{data.atsLabel}</span>
            </div>
            <h1>{data.name}</h1>
            <p className="seo-lead">{data.tagline}</p>

            <div className="seo-cta-row">
              <Link
                href={`/app/dashboard/resumes?action=create&template=${entry.id}`}
                className="landing-button"
              >
                {isEn ? "Use This Template Free" : "免费使用此模板"}
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
              <Link
                href="/app/dashboard/resumes?action=import"
                className="landing-button landing-button-secondary"
              >
                {isEn ? "Import Existing Resume" : "导入旧简历套用"}
              </Link>
            </div>

            <div className="seo-info-box">
              <h2>{isEn ? "Best For" : "推荐适用岗位与场景"}</h2>
              <div className="seo-tag-list">
                {data.bestFor.map((role) => (
                  <span key={role} className="seo-tag">
                    {role}
                  </span>
                ))}
              </div>
            </div>

            <section className="seo-prose">
              <h2>{isEn ? "About This Layout" : "模板设计特点"}</h2>
              {data.overview.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </section>

            <section className="seo-prose">
              <h2>{isEn ? "Key Highlights" : "核心优势"}</h2>
              <ul className="seo-check-list">
                {data.highlights.map((item) => (
                  <li key={item}>
                    <Check size={16} aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="seo-prose">
              <h2>{isEn ? "Writing & Formatting Tips" : "使用与排版建议"}</h2>
              <ol className="seo-ordered-list">
                {data.writingTips.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ol>
            </section>
          </div>

          <aside className="seo-detail-preview">
            <div className="seo-preview-frame">
              <img
                src={getTemplatePreviewImage(locale, entry.id)}
                srcSet={getTemplatePreviewSrcSet(locale, entry.id)}
                sizes="(max-width: 900px) 92vw, 440px"
                alt={data.name}
                width={800}
                height={1132}
                decoding="async"
                fetchPriority="high"
                style={getTemplatePlaceholderStyle(locale, entry.id)}
              />
            </div>
            <p className="seo-preview-caption">
              {isEn
                ? "Live A4 preview · Customizable font, theme color & margins · Export clean PDF"
                : "标准 A4 实时预览 · 字体/主题色/页边距均可自由微调 · 无水印矢量 PDF 导出"}
            </p>
          </aside>
        </div>

        <SeoFaqList locale={locale} items={data.faq} />

        <section className="seo-section">
          <div className="seo-section-bar">
            <h2>{isEn ? "More Free Resume Templates" : "更多免费简历模板"}</h2>
            <Link href={`/${locale}/templates`} className="seo-secondary-inline">
              {isEn ? "View all 9 templates" : "查看全部 9 套模板"}
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <div className="seo-mini-template-grid">
            {otherTemplates.map((item) => (
              <Link
                key={item.id}
                href={`/${locale}/templates/${item.id}`}
                className="seo-mini-template-card"
              >
                <img
                  src={getTemplatePreviewThumb(locale, item.id)}
                  srcSet={getTemplatePreviewSrcSet(locale, item.id)}
                  sizes="(max-width: 767px) 46vw, 260px"
                  alt={item.locales[locale].name}
                  width={400}
                  height={566}
                  loading="lazy"
                  decoding="async"
                  style={getTemplatePlaceholderStyle(locale, item.id)}
                />
                <strong>{item.locales[locale].name}</strong>
                <span>{item.locales[locale].layoutLabel}</span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </SeoPageShell>
  );
}

export function FeatureDetailView({
  locale,
  entry,
}: {
  locale: Locale;
  entry: FeatureSeoEntry;
}) {
  const isEn = locale === "en";
  const data = entry.locales[locale];
  const templates = entry.relatedTemplates
    .map((id) => getTemplateSeo(id))
    .filter((item): item is TemplateSeoEntry => Boolean(item));

  return (
    <SeoPageShell locale={locale}>
      <div className="landing-shell seo-container">
        <SeoBreadcrumbs
          locale={locale}
          items={[
            { label: isEn ? "Home" : "首页", href: `/${locale}` },
            { label: data.title },
          ]}
        />

        <header className="seo-hero">
          <span className="seo-badge">{data.badge}</span>
          <h1>{data.title}</h1>
          <p className="seo-lead">{data.lead}</p>
          <div className="seo-cta-row">
            <Link href={entry.ctaHref} className="landing-button">
              {data.ctaLabel}
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
            <Link
              href={entry.secondaryCtaHref(locale)}
              className="landing-button landing-button-secondary"
            >
              {data.secondaryCtaLabel}
            </Link>
          </div>
        </header>

        <section className="seo-section">
          <h2>{isEn ? "Why Job Seekers Use This Workflow" : "核心特性与优势"}</h2>
          <div className="seo-feature-grid">
            {data.highlights.map((item) => (
              <article key={item.title} className="seo-feature-card">
                <h3>{item.title}</h3>
                <p>{item.detail}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="seo-section">
          <h2>{isEn ? "How It Works in 4 Simple Steps" : "4 步快速上手流程"}</h2>
          <ol className="seo-step-grid">
            {data.steps.map((step, index) => (
              <li key={step.title} className="seo-step-card">
                <span className="seo-step-num">0{index + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.detail}</p>
              </li>
            ))}
          </ol>
        </section>

        {locale === "zh" && (
          entry.slug === "free-no-login-resume" ||
          entry.slug === "markdown-to-resume" ||
          entry.slug === "pdf-resume-import"
        ) && <SeoWalkthrough slug={entry.slug} />}

        <section className="seo-section">
          <div className="seo-section-bar">
            <h2>{isEn ? "Recommended Resume Templates" : "搭配推荐的免费简历模板"}</h2>
            <Link href={`/${locale}/templates`} className="seo-secondary-inline">
              {isEn ? "Browse all 9 templates" : "浏览全部 9 套模板"}
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <div className="seo-mini-template-grid seo-mini-template-grid-3">
            {templates.map((item) => (
              <Link
                key={item.id}
                href={`/${locale}/templates/${item.id}`}
                className="seo-mini-template-card"
              >
                <img
                  src={getTemplatePreviewThumb(locale, item.id)}
                  srcSet={getTemplatePreviewSrcSet(locale, item.id)}
                  sizes="(max-width: 767px) 46vw, 260px"
                  alt={item.locales[locale].name}
                  width={400}
                  height={566}
                  loading="lazy"
                  decoding="async"
                  style={getTemplatePlaceholderStyle(locale, item.id)}
                />
                <strong>{item.locales[locale].name}</strong>
                <span>{item.locales[locale].tagline}</span>
              </Link>
            ))}
          </div>
        </section>

        <SeoFaqList locale={locale} items={data.faq} />
      </div>
    </SeoPageShell>
  );
}

export function FeaturesHubView({ locale }: { locale: Locale }) {
  const isEn = locale === "en";
  const templates = ["classic", "modern", "minimalist"]
    .map((id) => getTemplateSeo(id))
    .filter((item): item is TemplateSeoEntry => Boolean(item));

  return (
    <SeoPageShell locale={locale}>
      <div className="landing-shell seo-container">
        <SeoBreadcrumbs
          locale={locale}
          items={[
            { label: isEn ? "Home" : "首页", href: `/${locale}` },
            { label: isEn ? "Features" : "特色功能" },
          ]}
        />

        <header className="seo-hero">
          <span className="seo-badge">
            {isEn ? "Product Features" : "功能总览"}
          </span>
          <h1>
            {isEn
              ? "Resume Builder Features: Import, Polish, and Export"
              : "简历制作功能：从导入、AI 润色到无水印导出"}
          </h1>
          <p className="seo-lead">
            {isEn
              ? "Four feature pages, each explaining the problem it solves, how to use it, and where its limits are. All of them work without an account."
              : "四个核心功能，每一个都写清了解决什么问题、怎么用、边界在哪里。全部无需注册登录即可试用。"}
          </p>
          <div className="seo-cta-row">
            <Link
              href="/app/dashboard/resumes?action=create"
              className="landing-button"
            >
              {isEn ? "Try It Free" : "免费试用"}
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
            <Link
              href={`/${locale}/templates`}
              className="landing-button landing-button-secondary"
            >
              {isEn ? "Browse 9 Templates" : "查看 9 套模板"}
            </Link>
          </div>
        </header>

        <section className="seo-section">
          <h2>{isEn ? "Four Features, Explained" : "4 个功能，逐个说明"}</h2>
          <div className="seo-feature-grid">
            {FEATURE_SEO_CATALOG.map((feature) => {
              const data = feature.locales[locale];
              return (
                <article key={feature.slug} className="seo-feature-card">
                  <span className="seo-card-eyebrow">{data.badge}</span>
                  <h3>
                    <Link href={`/${locale}/features/${feature.slug}`}>
                      {data.title}
                    </Link>
                  </h3>
                  <p>{data.lead}</p>
                  <Link
                    href={`/${locale}/features/${feature.slug}`}
                    className="seo-secondary-inline"
                  >
                    {isEn ? "Read the details" : "查看详情"}
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </article>
              );
            })}
          </div>
        </section>

        <section className="seo-section">
          <h2>
            {isEn
              ? "How the Pieces Fit Together"
              : "三个功能串起来的典型流程"}
          </h2>
          <ol className="seo-step-grid">
            {(isEn
              ? [
                  {
                    title: "Import what you already have",
                    detail:
                      "Paste Markdown or upload an existing PDF; the parsed fields are shown for review before anything is saved.",
                  },
                  {
                    title: "Polish the wording",
                    detail:
                      "Rewrite bullets paragraph by paragraph, then run a grammar and typo pass over the whole document.",
                  },
                  {
                    title: "Export and self-check",
                    detail:
                      "Apply a template, confirm the page count, and export a watermark-free PDF whose text stays searchable.",
                  },
                ]
              : [
                  {
                    title: "先把已有的内容导进来",
                    detail:
                      "粘贴 Markdown 或上传已有 PDF，解析出的字段会先列出来供你核对，确认后才建档。",
                  },
                  {
                    title: "再逐段润色表达",
                    detail:
                      "按段落改写工作与项目描述，最后用全文语法检查兜底错别字与标点。",
                  },
                  {
                    title: "最后套模板并自检",
                    detail:
                      "选一套模板、确认页数没有溢出，导出文字可被搜索的无水印 PDF。",
                  },
                ]
            ).map((step, index) => (
              <li key={step.title} className="seo-step-card">
                <span className="seo-step-num">0{index + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.detail}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="seo-section">
          <div className="seo-section-bar">
            <h2>{isEn ? "Start From a Template" : "从一套模板开始"}</h2>
            <Link href={`/${locale}/templates`} className="seo-secondary-inline">
              {isEn ? "All 9 templates" : "全部 9 套模板"}
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <div className="seo-mini-template-grid seo-mini-template-grid-3">
            {templates.map((item) => (
              <Link
                key={item.id}
                href={`/${locale}/templates/${item.id}`}
                className="seo-mini-template-card"
              >
                <img
                  src={getTemplatePreviewThumb(locale, item.id)}
                  srcSet={getTemplatePreviewSrcSet(locale, item.id)}
                  sizes="(max-width: 767px) 46vw, 260px"
                  alt={item.locales[locale].name}
                  width={400}
                  height={566}
                  loading="lazy"
                  decoding="async"
                  style={getTemplatePlaceholderStyle(locale, item.id)}
                />
                <strong>{item.locales[locale].name}</strong>
                <span>{item.locales[locale].layoutLabel}</span>
              </Link>
            ))}
          </div>
        </section>

        <aside className="seo-inline-cta">
          <div>
            <h2>{isEn ? "No account needed" : "不用注册，直接开始"}</h2>
            <p>
              {isEn
                ? "Open the editor, pick a template, and export a watermark-free PDF rendered locally in your browser."
                : "打开编辑器选一套模板，在浏览器里本地渲染并导出无水印 PDF，简历数据不上传服务器。"}
            </p>
          </div>
          <Link
            href="/app/dashboard/resumes?action=create"
            className="landing-button"
          >
            {isEn ? "Build My Resume Free" : "免费开始制作简历"}
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </aside>
      </div>
    </SeoPageShell>
  );
}

export function GuidesHubView({ locale }: { locale: Locale }) {
  const isEn = locale === "en";
  return (
    <SeoPageShell locale={locale}>
      <div className="landing-shell seo-container">
        <SeoBreadcrumbs
          locale={locale}
          items={[
            { label: isEn ? "Home" : "首页", href: `/${locale}` },
            { label: isEn ? "Resume Guides" : "求职与简历写作指南" },
          ]}
        />

        <header className="seo-hero">
          <span className="seo-badge">
            {isEn ? "Practical Resume Handbook" : "实用求职与简历写作指南"}
          </span>
          <h1>
            {isEn
              ? "Resume Writing, ATS & PDF Formatting Guides"
              : "写出一份高面试转化率简历的实战指南"}
          </h1>
          <p className="seo-lead">
            {isEn
              ? "Actionable playbooks covering ATS parsing, STAR method bullet examples, new grad structure, software engineer resumes, and crisp PDF exports."
              : "从 ATS 筛选避坑、STAR 法则项目经历范例，到应届生校招、程序员技术栈排版与 PDF 导出检查，帮你少走弯路。"}
          </p>
        </header>

        <section className="seo-section">
          <div className="seo-guide-grid">
            {GUIDE_SEO_CATALOG.map((guide) => {
              const data = guide.locales[locale];
              return (
                <article key={guide.slug} className="seo-guide-card">
                  <div className="seo-meta-pills">
                    <span>{data.category}</span>
                    <span>
                      {isEn
                        ? `${data.readingMinutes} min read`
                        : `阅读约 ${data.readingMinutes} 分钟`}
                    </span>
                  </div>
                  <h2>
                    <Link href={`/${locale}/guides/${guide.slug}`}>
                      {data.title}
                    </Link>
                  </h2>
                  <p>{data.summary}</p>
                  <Link
                    href={`/${locale}/guides/${guide.slug}`}
                    className="seo-secondary-inline"
                  >
                    {isEn ? "Read guide" : "阅读全文"}
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </SeoPageShell>
  );
}

export function GuideDetailView({
  locale,
  entry,
}: {
  locale: Locale;
  entry: GuideSeoEntry;
}) {
  const isEn = locale === "en";
  const data = entry.locales[locale];
  const templates = entry.recommendedTemplates
    .map((id) => getTemplateSeo(id))
    .filter((item): item is TemplateSeoEntry => Boolean(item));
  const otherGuides = GUIDE_SEO_CATALOG.filter((g) => g.slug !== entry.slug);

  return (
    <SeoPageShell locale={locale}>
      <div className="landing-shell seo-container seo-article-container">
        <SeoBreadcrumbs
          locale={locale}
          items={[
            { label: isEn ? "Home" : "首页", href: `/${locale}` },
            {
              label: isEn ? "Guides" : "求职指南",
              href: `/${locale}/guides`,
            },
            { label: data.category },
          ]}
        />

        <article className="seo-article">
          <header className="seo-article-header">
            <div className="seo-meta-pills">
              <span>{data.category}</span>
              <span>
                {isEn
                  ? `${data.readingMinutes} min read`
                  : `阅读约 ${data.readingMinutes} 分钟`}
              </span>
              <span>
                {isEn ? `Updated ${entry.updatedAt}` : `更新于 ${entry.updatedAt}`}
              </span>
              <Link href={`/${locale}/about`} className="seo-author-link">
                {isEn
                  ? "By EasyResume Editorial Team"
                  : "作者：EasyResume 编辑团队"}
              </Link>
            </div>
            <h1>{data.title}</h1>
            <p className="seo-lead">{data.summary}</p>
          </header>

          <div className="seo-article-body">
            {data.sections.map((section) => (
              <section key={section.heading} className="seo-prose">
                <h2>{section.heading}</h2>
                {section.paragraphs.map((p) => (
                  <p key={p}>{p}</p>
                ))}
                {section.bullets && (
                  <ul className="seo-bullet-list">
                    {section.bullets.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          {locale === "zh" && entry.slug === "resume-pdf-export-tips" && (
            <SeoWalkthrough slug={entry.slug} />
          )}

          {entry.slug === "ats-resume-guide" && (
            <TemplateComparisonTable locale={locale} />
          )}

          <aside className="seo-inline-cta">
            <div>
              <h2>
                {isEn
                  ? "Ready to put this into practice?"
                  : "边看指南边动手改简历？"}
              </h2>
              <p>
                {isEn
                  ? "Open EasyResume with zero sign-up, test 9 free templates, and export a clean watermark-free PDF locally."
                  : "打开EasyResume，无需注册登录，免费套用 9 套专业模板并导出无水印高清 PDF。"}
              </p>
            </div>
            <Link
              href="/app/dashboard/resumes?action=create"
              className="landing-button"
            >
              {isEn ? "Build My Resume Free" : "免费开始制作简历"}
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </aside>
        </article>

        <section className="seo-section">
          <div className="seo-section-bar">
            <h2>{isEn ? "Recommended Templates for This Guide" : "本文推荐的免费模板"}</h2>
            <Link href={`/${locale}/templates`} className="seo-secondary-inline">
              {isEn ? "All 9 templates" : "查看全部模板"}
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <div className="seo-mini-template-grid seo-mini-template-grid-3">
            {templates.map((item) => (
              <Link
                key={item.id}
                href={`/${locale}/templates/${item.id}`}
                className="seo-mini-template-card"
              >
                <img
                  src={getTemplatePreviewThumb(locale, item.id)}
                  srcSet={getTemplatePreviewSrcSet(locale, item.id)}
                  sizes="(max-width: 767px) 46vw, 260px"
                  alt={item.locales[locale].name}
                  width={400}
                  height={566}
                  loading="lazy"
                  decoding="async"
                  style={getTemplatePlaceholderStyle(locale, item.id)}
                />
                <strong>{item.locales[locale].name}</strong>
                <span>{item.locales[locale].layoutLabel}</span>
              </Link>
            ))}
          </div>
        </section>

        <SeoFaqList locale={locale} items={data.faq} />

        <section className="seo-section">
          <h2>{isEn ? "More Resume Guides" : "延伸阅读"}</h2>
          <div className="seo-link-cards">
            {otherGuides.map((guide) => (
              <Link
                key={guide.slug}
                href={`/${locale}/guides/${guide.slug}`}
                className="seo-link-card"
              >
                <span className="seo-card-eyebrow">
                  {guide.locales[locale].category}
                </span>
                <strong>{guide.locales[locale].title}</strong>
                <span>{guide.locales[locale].summary}</span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </SeoPageShell>
  );
}
