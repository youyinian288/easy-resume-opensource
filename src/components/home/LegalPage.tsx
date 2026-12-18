import { useLocale, useTranslations } from "@/i18n/compat/client";
import { toPublicLocale } from "@/i18n/config";
import { brandName, SITE_CONTACT_EMAIL, SITE_OPERATOR } from "@/config/brand";
import { toHtmlLang } from "@/lib/utils";
import LandingHeader from "@/components/home/LandingHeader";
import Footer from "@/components/home/Footer";

export { legalTitle } from "@/config/legal-titles";

export default function LegalPage({ kind }: { kind: "privacy" | "terms" }) {
  const locale = toPublicLocale(useLocale());
  const t = useTranslations("legal");
  const title = t(`${kind}.title`);
  const rawParagraphs = t.raw(`${kind}.paragraphs`);
  const paragraphs = Array.isArray(rawParagraphs)
    ? rawParagraphs.filter((item): item is string => typeof item === "string")
    : [];

  return (
    <div className="landing-page" lang={toHtmlLang(locale)}>
      <LandingHeader />
      <main id="main-content" className="landing-shell landing-legal-main">
        <article className="landing-legal-article">
          <h1>{title} · {brandName(locale)}</h1>
          {SITE_OPERATOR && <p>{t("operator")} {SITE_OPERATOR}</p>}
          {paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          {SITE_CONTACT_EMAIL && <a className="landing-underline" href={`mailto:${SITE_CONTACT_EMAIL}`}>{t("contact")}</a>}
        </article>
      </main>
      <Footer />
    </div>
  );
}
