import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import type { SeoCoreLocale } from "@/i18n/config";
import Link from "@/lib/link";
import {
  getGuideSeo,
  getTemplateSeo,
  type GuideSeoEntry,
  type TemplateSeoEntry,
} from "@/config/seo-catalog";
import {
  getRoleExampleSeo,
  type RoleExampleSeoEntry,
} from "@/config/seo-examples";
import {
  SeoBreadcrumbs,
  SeoFaqList,
  SeoPageShell,
  getTemplatePlaceholderStyle,
  getTemplatePreviewSrcSet,
  getTemplatePreviewThumb,
} from "./SeoPages";

const ROLE_UI_COPY: Record<
  SeoCoreLocale,
  {
    home: string;
    examples: string;
    useTemplateBtn: (name?: string) => string;
    previewTemplateBtn: string;
    keywordsH2: (role: string) => string;
    rewritesH2: string;
    aiPolishLink: string;
    beforeLabel: string;
    afterLabel: string;
    structureH2: (role: string) => string;
    sectionOrder: string;
    sampleExp: string;
    skillsLine: string;
    checklistH2: (role: string) => string;
    bestTemplatesH2: string;
    allTemplates: string;
    ctaH2: (role: string) => string;
    ctaP: string;
    ctaBtn: string;
    relatedRolesH2: string;
    allRoles: string;
    relatedGuidesH2: string;
  }
> = {
  zh: {
    home: "首页",
    examples: "优秀简历案例",
    useTemplateBtn: (name) => `套用${name ?? "推荐模板"}免费开始写`,
    previewTemplateBtn: "查看推荐模板详情",
    keywordsH2: (role) => `${role}高频 ATS 筛选关键词`,
    rewritesH2: "经历要点改写对比（流水账 → 量化成果）",
    aiPolishLink: "用 AI 一键润色",
    beforeLabel: "改写前（平铺职责）",
    afterLabel: "改写后（动作 + 量化结果）",
    structureH2: (role) => `${role}完整匿名简历结构范例`,
    sectionOrder: "推荐模块顺序",
    sampleExp: "工作经历写法示例",
    skillsLine: "技能清单参考写法",
    checklistH2: (role) => `${role}投递前避坑清单`,
    bestTemplatesH2: "最适合该岗位的免费模板",
    allTemplates: "查看全部 17 套模板",
    ctaH2: (role) => `照着结构写一份你自己的${role}简历`,
    ctaP: "无需注册登录，支持离线编辑与 AI 零幻觉精修，浏览器本地免费导出无水印矢量 PDF。",
    ctaBtn: "免费开始制作简历",
    relatedRolesH2: "相近职位简历范例",
    allRoles: "查看全部职位案例",
    relatedGuidesH2: "相关求职指南",
  },
  en: {
    home: "Home",
    examples: "Resume Examples",
    useTemplateBtn: (name) => `Use ${name ?? "Recommended"} Template Free`,
    previewTemplateBtn: "Preview Recommended Template",
    keywordsH2: (role) => `High-Value ATS Keywords for ${role}`,
    rewritesH2: "Before & After Bullet Rewrites (STAR Method)",
    aiPolishLink: "Try AI Bullet Polish",
    beforeLabel: "Before (Vague)",
    afterLabel: "After (Quantified)",
    structureH2: (role) => `Copy-Ready ${role} Resume Structure`,
    sectionOrder: "Recommended Section Order",
    sampleExp: "Sample Work Experience",
    skillsLine: "Skills Summary Line",
    checklistH2: (role) => `${role} Resume Checklist`,
    bestTemplatesH2: "Best Templates for This Role",
    allTemplates: "All 17 templates",
    ctaH2: (role) => `Write your ${role.toLowerCase()} resume in minutes`,
    ctaP: "No sign-up, offline-capable PWA, optional Honest AI bullet polish, and watermark-free vector PDF export.",
    ctaBtn: "Build My Resume Free",
    relatedRolesH2: "Related Role Examples",
    allRoles: "All 10 role examples",
    relatedGuidesH2: "Related Guides",
  },
  ja: {
    home: "ホーム",
    examples: "職種別サンプル",
    useTemplateBtn: (name) => `${name ?? "おすすめテンプレート"}で無料作成`,
    previewTemplateBtn: "おすすめテンプレートの詳細を見る",
    keywordsH2: (role) => `${role}で評価されやすい ATS・採用キーワード`,
    rewritesH2: "職務経歴のビフォー・アフター改善例（STAR 法）",
    aiPolishLink: "AI で実績を添削する",
    beforeLabel: "改善前（業務の羅列）",
    afterLabel: "改善後（施策＋定量成果）",
    structureH2: (role) => `${role}の職務経歴書・履歴書サンプル構成`,
    sectionOrder: "おすすめの構成順",
    sampleExp: "職務経歴の記述サンプル",
    skillsLine: "スキル欄の記載例",
    checklistH2: (role) => `${role}の応募前チェックリスト`,
    bestTemplatesH2: "この職種におすすめの無料テンプレート",
    allTemplates: "全 17 テンプレートを見る",
    ctaH2: (role) => `この構成をもとに自分の${role}用書類を作成`,
    ctaP: "登録不要・オフライン対応・AI 添削対応。ブラウザから透かしなし PDF を無料で書き出せます。",
    ctaBtn: "無料で履歴書を作成する",
    relatedRolesH2: "関連職種のサンプル",
    allRoles: "全 10 職種のサンプルを見る",
    relatedGuidesH2: "関連する書き方ガイド",
  },
};

export function RoleExamplePageView({
  locale,
  slug,
}: {
  locale: SeoCoreLocale;
  slug: string;
}) {
  const entry = getRoleExampleSeo(slug);
  if (!entry) {
    return null;
  }

  const ui = ROLE_UI_COPY[locale];
  const data = entry.locales[locale];
  const primaryTemplate = getTemplateSeo(entry.recommendedTemplate);
  const primaryTemplateName =
    primaryTemplate?.locales[locale]?.name ?? primaryTemplate?.locales.en.name;
  const templates = entry.relatedTemplates
    .map((id) => getTemplateSeo(id))
    .filter((item): item is TemplateSeoEntry => Boolean(item));
  const guides = entry.relatedGuides
    .map((id) => getGuideSeo(id))
    .filter((item): item is GuideSeoEntry => Boolean(item));
  const relatedRoles = entry.relatedRoles
    .map((roleSlug) => getRoleExampleSeo(roleSlug))
    .filter((item): item is RoleExampleSeoEntry => Boolean(item));

  const createWithTemplateHref = `/app/dashboard/resumes?action=create&template=${entry.recommendedTemplate}`;

  return (
    <SeoPageShell locale={locale}>
      <div className="landing-shell seo-container">
        <SeoBreadcrumbs
          locale={locale}
          items={[
            { label: ui.home, href: `/${locale}` },
            {
              label: ui.examples,
              href: `/${locale}/examples`,
            },
            { label: data.roleName },
          ]}
        />

        <header className="seo-hero">
          <span className="seo-badge">{data.badge}</span>
          <h1>{data.title}</h1>
          <p className="seo-lead">{data.lead}</p>
          <div className="seo-cta-row">
            <Link href={createWithTemplateHref} className="landing-button">
              {ui.useTemplateBtn(primaryTemplateName)}
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
            <Link
              href={`/${locale}/templates/${entry.recommendedTemplate}`}
              className="landing-button landing-button-secondary"
            >
              {ui.previewTemplateBtn}
            </Link>
          </div>
        </header>

        <section className="seo-section">
          <h2>{ui.keywordsH2(data.roleName)}</h2>
          <div className="seo-keyword-groups">
            {data.atsKeywords.map((group) => (
              <div key={group.category} className="seo-info-box">
                <h3>{group.category}</h3>
                <div className="seo-tag-list">
                  {group.items.map((item) => (
                    <span key={item} className="seo-tag">
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="seo-section">
          <div className="seo-section-bar">
            <h2>{ui.rewritesH2}</h2>
            <Link
              href={`/${locale}/features/ai-resume-optimizer`}
              className="seo-secondary-inline"
            >
              {ui.aiPolishLink}
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <div className="seo-rewrite-list">
            {data.bulletRewrites.map((item) => (
              <article key={item.context} className="seo-rewrite-card">
                <span className="seo-card-eyebrow">{item.context}</span>
                <div className="seo-rewrite-columns">
                  <div className="seo-rewrite-before">
                    <strong>{ui.beforeLabel}</strong>
                    <p>{item.before}</p>
                  </div>
                  <div className="seo-rewrite-after">
                    <strong>{ui.afterLabel}</strong>
                    <p>{item.after}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="seo-section">
          <h2>{ui.structureH2(data.roleName)}</h2>
          <div className="seo-sample-paper">
            <div className="seo-sample-head">
              <h3>{data.sampleProfile.headline}</h3>
              <p>{data.sampleProfile.summary}</p>
            </div>

            <div className="seo-sample-block">
              <h4>{ui.sectionOrder}</h4>
              <ol className="seo-example-structure">
                {data.sampleProfile.sectionOrder.map((sec) => (
                  <li key={sec}>{sec}</li>
                ))}
              </ol>
            </div>

            <div className="seo-sample-block">
              <h4>{ui.sampleExp}</h4>
              <div className="seo-sample-experiences">
                {data.sampleProfile.experiences.map((exp) => (
                  <div key={`${exp.companyOrContext}-${exp.period}`} className="seo-sample-exp">
                    <div className="seo-sample-exp-header">
                      <strong>
                        {exp.roleTitle} · {exp.companyOrContext}
                      </strong>
                      <span>{exp.period}</span>
                    </div>
                    <ul className="seo-bullet-list">
                      {exp.bullets.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            <div className="seo-sample-block">
              <h4>{ui.skillsLine}</h4>
              <p className="seo-sample-skills">{data.sampleProfile.skillsLine}</p>
            </div>
          </div>
        </section>

        <section className="seo-section">
          <h2>{ui.checklistH2(data.roleName)}</h2>
          <ul className="seo-check-list">
            {data.writingChecklist.map((tip) => (
              <li key={tip}>
                <Check size={16} aria-hidden="true" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="seo-section">
          <div className="seo-section-bar">
            <h2>{ui.bestTemplatesH2}</h2>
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
            <h2>{ui.ctaH2(data.roleName)}</h2>
            <p>{ui.ctaP}</p>
          </div>
          <Link href={createWithTemplateHref} className="landing-button">
            {ui.ctaBtn}
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </aside>

        <SeoFaqList locale={locale} items={data.faq} />

        {relatedRoles.length > 0 && (
          <section className="seo-section">
            <div className="seo-section-bar">
              <h2>{ui.relatedRolesH2}</h2>
              <Link href={`/${locale}/examples`} className="seo-secondary-inline">
                {ui.allRoles}
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
            <div className="seo-mini-template-grid seo-mini-template-grid-3">
              {relatedRoles.map((role) => (
                <Link
                  key={role.slug}
                  href={`/${locale}/examples/${role.slug}`}
                  className="seo-link-card"
                >
                  <span className="seo-card-eyebrow">{role.locales[locale].badge}</span>
                  <strong>{role.locales[locale].roleName}</strong>
                  <span>{role.locales[locale].title}</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {guides.length > 0 && (
          <section className="seo-section">
            <h2>{ui.relatedGuidesH2}</h2>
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
