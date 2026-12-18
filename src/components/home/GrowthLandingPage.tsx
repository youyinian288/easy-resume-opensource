import React, { Suspense } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import LandingHeader from "@/components/home/LandingHeader";
import Footer from "@/components/home/Footer";
import Link from "@/lib/link";
import { toHtmlLang } from "@/lib/utils";
import { getGrowthUiCopy } from "@/config/growth-ui";
import {
  type AlternativePageConfig,
  type GrowthLandingPageConfig,
} from "@/config/seo-growth-pages";

const LazyAtsParserPreviewTool = React.lazy(() =>
  import("@/components/home/AtsParserPreviewTool").then((mod) => ({
    default: mod.AtsParserPreviewTool,
  })),
);

const LazyAnonymizeResumeTool = React.lazy(() =>
  import("@/components/home/AnonymizeResumeTool").then((mod) => ({
    default: mod.AnonymizeResumeTool,
  })),
);

export const GrowthLandingPageView: React.FC<{
  page: GrowthLandingPageConfig;
}> = ({ page }) => {
  const ui = getGrowthUiCopy(page.locale);

  return (
    <div className="landing-page" lang={toHtmlLang(page.locale)}>
      <LandingHeader />
      <main id="main-content" className="landing-shell seo-container seo-article-container">
        <article className="seo-article">
          <header className="seo-article-header">
            <div className="seo-meta-row">
              <span className="seo-badge">{page.badge}</span>
              <span className="seo-updated-at">
                {ui.updated} {page.updatedAt}
              </span>
            </div>

            <h1>{page.title}</h1>

            {/* 40–60 word direct-answer summary optimized for GEO / AI Overviews */}
            <p className="seo-direct-answer">{page.directAnswer}</p>

            <div className="seo-cta-row">
              <Link href={page.ctaHref} className="landing-button">
                <span>{page.ctaLabel}</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              {page.secondaryCtaLabel && page.secondaryCtaHref && (
                <Link
                  href={page.secondaryCtaHref}
                  className="landing-button landing-button-secondary"
                >
                  <span>{page.secondaryCtaLabel}</span>
                </Link>
              )}
            </div>
          </header>

          {page.embeddedTool && (
            <Suspense
              fallback={<div className="seo-tool-loading">{ui.loadingTool}</div>}
            >
              {page.embeddedTool === "ats-parser" && (
                <LazyAtsParserPreviewTool mode="parser" />
              )}
              {page.embeddedTool === "canva-rescue" && (
                <LazyAtsParserPreviewTool mode="canva" />
              )}
              {page.embeddedTool === "anonymizer" && <LazyAnonymizeResumeTool />}
            </Suspense>
          )}

          {page.comparison && (
            <section className="seo-section">
              <h2>{page.comparison.title}</h2>
              <div className="seo-table-wrap">
                <table className="seo-table">
                  <thead>
                    <tr>
                      <th scope="col">{ui.dimension}</th>
                      <th scope="col">EasyResume</th>
                      <th scope="col">{page.comparison.competitorName}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {page.comparison.rows.map((row) => (
                      <tr key={row.feature}>
                        <td>
                          <strong>{row.feature}</strong>
                        </td>
                        <td className="seo-table-cell-accent">
                          {row.easyResume}
                        </td>
                        <td>{row.competitor}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          <div className="seo-article-body">
            {page.sections.map((section) => (
              <section key={section.heading} className="seo-prose">
                <h2>{section.heading}</h2>
                {section.paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
                {section.bullets && (
                  <ul className="seo-check-list">
                    {section.bullets.map((item) => (
                      <li key={item}>
                        <CheckCircle2 size={16} aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          {page.faqs.length > 0 && (
            <section className="seo-section seo-faq-block">
              <h2>{ui.faqTitle}</h2>
              <div className="seo-faq-list">
                {page.faqs.map((faq) => (
                  <details key={faq.question} className="seo-faq-item" open>
                    <summary>{faq.question}</summary>
                    <p>{faq.answer}</p>
                  </details>
                ))}
              </div>
            </section>
          )}
        </article>
      </main>
      <Footer />
    </div>
  );
};

export const AlternativeLandingPageView: React.FC<{
  page: AlternativePageConfig;
}> = ({ page }) => {
  const ui = getGrowthUiCopy(page.locale);
  const adapted: GrowthLandingPageConfig = {
    slug: page.slug,
    locale: page.locale,
    routePath: `/${page.locale}/alternatives/${page.slug}`,
    badge: ui.alternativeBadge(page.competitorName),
    title: page.title,
    seoTitle: page.seoTitle,
    seoDescription: page.seoDescription,
    keywords: [
      `${page.competitorName.toLowerCase()} alternative`,
      `free ${page.competitorName.toLowerCase()} alternative`,
    ],
    directAnswer: page.directAnswer,
    updatedAt: "2026-12-14",
    ctaLabel: ui.altCtaLabel,
    ctaHref: "/app/dashboard/resumes?action=import",
    secondaryCtaLabel: ui.altSecondaryCtaLabel,
    secondaryCtaHref: ui.altSecondaryCtaHref,
    comparison: {
      title: ui.comparisonTitle(page.competitorName),
      competitorName: page.competitorName,
      rows: page.rows,
    },
    sections: [
      {
        heading: ui.whySwitchHeading(page.competitorName),
        paragraphs: [
          ui.costReality(
            page.competitorName,
            page.competitor3MonthCost,
            page.competitorFreeLimit,
          ),
          ui.coreFriction(page.competitorWeakness, page.easyResumeAdvantage),
        ],
      },
    ],
    faqs: page.faqs,
  };

  return <GrowthLandingPageView page={adapted} />;
};
