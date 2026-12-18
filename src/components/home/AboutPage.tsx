import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { SeoCoreLocale } from "@/i18n/config";
import { useTranslations } from "@/i18n/compat/client";
import { ABOUT_COPY } from "@/config/about-content";
import {
  GITHUB_REPO_URL,
  SITE_CONTACT_EMAIL,
  SITE_ICP,
  SITE_OPERATOR,
  brandName,
} from "@/config/brand";
import Link from "@/lib/link";
import { SeoBreadcrumbs, SeoPageShell } from "./SeoPages";

export default function AboutPage({ locale }: { locale: SeoCoreLocale }) {
  const copy = ABOUT_COPY[locale];
  const t = useTranslations("aboutUi");

  return (
    <SeoPageShell locale={locale}>
      <div className="landing-shell seo-container seo-article-container">
        <SeoBreadcrumbs
          locale={locale}
          items={[
            { label: t("home"), href: `/${locale}` },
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
                <strong>{t("brandLabel")}: </strong>
                {brandName(locale)}
              </li>
              {GITHUB_REPO_URL && (
                <li>
                  <strong>{copy.repoLabel}: </strong>
                  <a
                    href={GITHUB_REPO_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="landing-underline"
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
                  <a href={`mailto:${SITE_CONTACT_EMAIL}`} className="landing-underline">
                    {SITE_CONTACT_EMAIL}
                  </a>
                </li>
              )}
              {SITE_ICP && (
                <li>
                  <strong>{copy.icpLabel}: </strong>
                  <a href="https://beian.miit.gov.cn/" className="landing-underline">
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
                  {t("openLabel")}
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
