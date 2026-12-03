import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { Locale } from "@/i18n/localeConfig";
import Link from "@/shared/components/AppLink";
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildSeoHead,
} from "@/config/seo";
import {
  getGuideSeo,
  getTemplateSeo,
  type GuideSeoEntry,
  type TemplateSeoEntry,
} from "@/config/seo-catalog";
import { getSolutionSeo } from "@/config/seo-solutions";
import {
  SeoBreadcrumbs,
  SeoFaqList,
  SeoPageShell,
  getTemplatePlaceholderStyle,
  getTemplatePreviewSrcSet,
  getTemplatePreviewThumb,
} from "./SeoPages";

const CREATE_RESUME_HREF = "/app/dashboard/resumes?action=create";

export function buildSolutionHead(locale: Locale, slug: string) {
  const entry = getSolutionSeo(slug);
  if (!entry) {
    return { meta: [] };
  }

  const data = entry.content[locale];
  if (!data) {
    return { meta: [] };
  }
  const isEn = locale === "en";

  return buildSeoHead({
    locale,
    pathSuffix: `/${entry.slug}`,
    alternateLocales: entry.locales,
    title: data.seoTitle,
    description: data.seoDescription,
    keywords: data.keywords,
    jsonLd: [
      buildBreadcrumbJsonLd([
        { name: isEn ? "Home" : "首页", path: `/${locale}` },
        { name: data.title, path: `/${locale}/${entry.slug}` },
      ]),
      buildFaqJsonLd(data.faq),
    ],
  });
}

export function SolutionPageView({
  locale,
  slug,
}: {
  locale: Locale;
  slug: string;
}) {
  const entry = getSolutionSeo(slug);
  if (!entry) {
    return null;
  }

  const isEn = locale === "en";
  const data = entry.content[locale];
  if (!data) {
    return null;
  }
  const templates = entry.relatedTemplates
    .map((id) => getTemplateSeo(id))
    .filter((item): item is TemplateSeoEntry => Boolean(item));
  const guides = entry.relatedGuides
    .map((id) => getGuideSeo(id))
    .filter((item): item is GuideSeoEntry => Boolean(item));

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
            <Link href={CREATE_RESUME_HREF} className="landing-button">
              {data.ctaLabel}
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
            <Link
              href={`/${locale}/templates`}
              className="landing-button landing-button-secondary"
            >
              {data.secondaryCtaLabel}
            </Link>
          </div>
        </header>

        <section className="seo-section">
          <h2>{isEn ? "What This Page Covers" : "这一页能帮你解决什么"}</h2>
          <div className="seo-feature-grid">
            {data.highlights.map((item) => (
              <article key={item.title} className="seo-feature-card">
                <h3>{item.title}</h3>
                <p>{item.detail}</p>
              </article>
            ))}
          </div>
        </section>

        {data.examples && data.examples.length > 0 && (
          <section className="seo-section">
            <h2>
              {isEn
                ? "Three Structures, Annotated"
                : "三份案例，逐条拆开看"}
            </h2>
            <div className="seo-example-grid">
              {data.examples.map((example) => (
                <article key={example.title} className="seo-example-card">
                  <span className="seo-card-eyebrow">{example.role}</span>
                  <h3>{example.title}</h3>
                  <p>{example.summary}</p>
                  <h4>{isEn ? "Section order" : "模块顺序"}</h4>
                  <ol className="seo-example-structure">
                    {example.structure.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ol>
                  <h4>{isEn ? "Representative bullets" : "要点示例"}</h4>
                  <ul className="seo-bullet-list">
                    {example.bullets.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  <Link
                    href={`/${locale}/templates/${example.templateId}`}
                    className="seo-secondary-inline"
                  >
                    {isEn ? "Open this template" : "打开这套模板"}
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </article>
              ))}
            </div>
          </section>
        )}

        <div className="seo-article-body">
          {data.sections.map((section) => (
            <section key={section.heading} className="seo-prose">
              <h2>{section.heading}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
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

        <section className="seo-section">
          <h2>
            {isEn ? "How to Apply This in 4 Steps" : "4 步落到你自己的简历上"}
          </h2>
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

        <section className="seo-section">
          <div className="seo-section-bar">
            <h2>{isEn ? "Templates to Start From" : "适合从这里开始的模板"}</h2>
            <Link href={`/${locale}/templates`} className="seo-secondary-inline">
              {isEn ? "All 9 templates" : "查看全部 9 套模板"}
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
            <h2>
              {isEn
                ? "Ready to write your own version?"
                : "想直接开始写自己的版本？"}
            </h2>
            <p>
              {isEn
                ? "Open EasyResume with no sign-up, pick a template, and export a watermark-free PDF locally."
                : "打开EasyResume，无需注册登录，选一套模板直接改，本地导出无水印高清 PDF。"}
            </p>
          </div>
          <Link href={CREATE_RESUME_HREF} className="landing-button">
            {isEn ? "Build My Resume Free" : "免费开始制作简历"}
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </aside>

        <SeoFaqList locale={locale} items={data.faq} />

        {guides.length > 0 && (
          <section className="seo-section">
            <h2>{isEn ? "Related Guides" : "相关指南"}</h2>
            <div className="seo-link-cards">
              {guides.map((guide) => (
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
        )}
      </div>
    </SeoPageShell>
  );
}
