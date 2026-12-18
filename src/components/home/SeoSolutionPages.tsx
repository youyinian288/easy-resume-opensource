import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { SeoCoreLocale } from "@/i18n/config";
import Link from "@/lib/link";
import {
  getGuideSeo,
  getTemplateSeo,
  type GuideSeoEntry,
  type TemplateSeoEntry,
} from "@/config/seo-catalog";
import { ROLE_EXAMPLE_SEO_CATALOG } from "@/config/seo-examples";
import { getSolutionSeo } from "@/config/seo-solutions";
import { FreeLocalToolsSection } from "./FreeLocalToolsSection";
import {
  SeoBreadcrumbs,
  SeoFaqList,
  SeoPageShell,
  getTemplatePlaceholderStyle,
  getTemplatePreviewSrcSet,
  getTemplatePreviewThumb,
} from "./SeoPages";

const CREATE_RESUME_HREF = "/app/dashboard/resumes?action=create";

const SOLUTION_UI_COPY: Record<
  SeoCoreLocale,
  {
    home: string;
    examplesList: string;
    coversH2: string;
    threeStructuresH2: string;
    sectionOrder: string;
    repBullets: string;
    openTemplate: string;
    browseRolesH2: string;
    stepsH2: string;
    templatesH2: string;
    allTemplates: string;
    ctaH2: string;
    ctaP: string;
    ctaBtn: string;
    relatedGuides: string;
  }
> = {
  zh: {
    home: "首页",
    examplesList: "分职位简历范例列表",
    coversH2: "这一页能帮你解决什么",
    threeStructuresH2: "三份案例，逐条拆开看",
    sectionOrder: "模块顺序",
    repBullets: "要点示例",
    openTemplate: "打开这套模板",
    browseRolesH2: "按职位浏览 10 份完整简历范例",
    stepsH2: "4 步落到你自己的简历上",
    templatesH2: "适合从这里开始的模板",
    allTemplates: "查看全部 17 套模板",
    ctaH2: "想直接开始写自己的版本？",
    ctaP: "打开EasyResume，无需注册登录，选一套模板直接改，本地导出无水印高清 PDF。",
    ctaBtn: "免费开始制作简历",
    relatedGuides: "相关指南",
  },
  en: {
    home: "Home",
    examplesList: "Role-Specific Resume Examples",
    coversH2: "What This Page Covers",
    threeStructuresH2: "Three Structures, Annotated",
    sectionOrder: "Section order",
    repBullets: "Representative bullets",
    openTemplate: "Open this template",
    browseRolesH2: "Browse 10 Role-Specific Resume Examples",
    stepsH2: "How to Apply This in 4 Steps",
    templatesH2: "Templates to Start From",
    allTemplates: "All 17 templates",
    ctaH2: "Ready to write your own version?",
    ctaP: "Open EasyResume with no sign-up, pick a template, and export a watermark-free PDF locally.",
    ctaBtn: "Build My Resume Free",
    relatedGuides: "Related Guides",
  },
  ja: {
    home: "ホーム",
    examplesList: "職種別履歴書・職務経歴書サンプル一覧",
    coversH2: "このページでわかること",
    threeStructuresH2: "3 つの構成パターンを実例で解説",
    sectionOrder: "セクション構成順",
    repBullets: "実績の書き方例",
    openTemplate: "このテンプレートを開く",
    browseRolesH2: "職種別の履歴書・職務経歴書サンプル 10 選",
    stepsH2: "自分の履歴書に落とし込む 4 ステップ",
    templatesH2: "おすすめのスタート用テンプレート",
    allTemplates: "全 17 テンプレートを見る",
    ctaH2: "構成を参考に自分の履歴書を作成しませんか？",
    ctaP: "登録不要で EasyResume を開き、テンプレートを選んで透かしなし PDF をローカル書き出しできます。",
    ctaBtn: "無料で履歴書を作成する",
    relatedGuides: "関連ガイド",
  },
};

export function SolutionPageView({
  locale,
  slug,
}: {
  locale: SeoCoreLocale;
  slug: string;
}) {
  const entry = getSolutionSeo(slug);
  if (!entry) {
    return null;
  }

  const ui = SOLUTION_UI_COPY[locale];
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
            { label: ui.home, href: `/${locale}` },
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

        {(slug === "free-ats-tools" || slug === "canva-resume-ats") && (
          <FreeLocalToolsSection
            defaultTool={slug === "canva-resume-ats" ? "xray" : "metadata"}
          />
        )}

        <section className="seo-section">
          <h2>{ui.coversH2}</h2>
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
            <h2>{ui.threeStructuresH2}</h2>
            <div className="seo-example-grid">
              {data.examples.map((example) => (
                <article key={example.title} className="seo-example-card">
                  <span className="seo-card-eyebrow">{example.role}</span>
                  <h3>{example.title}</h3>
                  <p>{example.summary}</p>
                  <h4>{ui.sectionOrder}</h4>
                  <ol className="seo-example-structure">
                    {example.structure.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ol>
                  <h4>{ui.repBullets}</h4>
                  <ul className="seo-bullet-list">
                    {example.bullets.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  <Link
                    href={`/${locale}/templates/${example.templateId}`}
                    className="seo-secondary-inline"
                  >
                    {ui.openTemplate}
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </article>
              ))}
            </div>
          </section>
        )}

        {entry.slug === "examples" && (
          <section className="seo-section">
            <h2>{ui.browseRolesH2}</h2>
            <div className="seo-link-cards">
              {ROLE_EXAMPLE_SEO_CATALOG.map((role) => (
                <Link
                  key={role.slug}
                  href={`/${locale}/examples/${role.slug}`}
                  className="seo-link-card"
                >
                  <span className="seo-card-eyebrow">
                    {role.locales[locale].badge}
                  </span>
                  <strong>{role.locales[locale].roleName}</strong>
                  <span>{role.locales[locale].title}</span>
                </Link>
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
          <h2>{ui.stepsH2}</h2>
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
            <h2>{ui.templatesH2}</h2>
            <Link href={`/${locale}/templates`} className="seo-secondary-inline">
              {ui.allTemplates}
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <div className="seo-mini-template-grid seo-mini-template-grid-3">
            {templates.map((item) => {
              const tData = item.locales[locale] ?? item.locales.en;
              return (
                <Link
                  key={item.id}
                  href={`/${locale}/templates/${item.id}`}
                  className="seo-mini-template-card"
                >
                  <img
                    src={getTemplatePreviewThumb(locale, item.id)}
                    srcSet={getTemplatePreviewSrcSet(locale, item.id)}
                    sizes="(max-width: 767px) 46vw, 260px"
                    alt={tData.name}
                    width={400}
                    height={566}
                    loading="lazy"
                    decoding="async"
                    style={getTemplatePlaceholderStyle(locale, item.id)}
                  />
                  <strong>{tData.name}</strong>
                  <span>{tData.layoutLabel}</span>
                </Link>
              );
            })}
          </div>
        </section>

        <aside className="seo-inline-cta">
          <div>
            <h2>{ui.ctaH2}</h2>
            <p>{ui.ctaP}</p>
          </div>
          <Link href={CREATE_RESUME_HREF} className="landing-button">
            {ui.ctaBtn}
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </aside>

        <SeoFaqList locale={locale} items={data.faq} />

        {guides.length > 0 && (
          <section className="seo-section">
            <h2>{ui.relatedGuides}</h2>
            <div className="seo-link-cards">
              {guides.map((guide) => {
                const gData = guide.locales[locale] ?? guide.locales.en;
                return (
                  <Link
                    key={guide.slug}
                    href={`/${locale}/guides/${guide.slug}`}
                    className="seo-link-card"
                  >
                    <span className="seo-card-eyebrow">{gData.category}</span>
                    <strong>{gData.title}</strong>
                    <span>{gData.summary}</span>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </SeoPageShell>
  );
}
