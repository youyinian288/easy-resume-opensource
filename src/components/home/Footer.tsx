import { ArrowUpRight, Smartphone } from "lucide-react";
import { useLocation } from "@tanstack/react-router";
import { useTranslations } from "@/i18n/compat/client";
import {
  toCoreLocale,
  toPublicLocale,
  toSeoCoreLocale,
} from "@/i18n/config";
import { useLocaleSwitch } from "@/hooks/useLocaleSwitch";
import { replacePathLocale } from "@/i18n/runtime";
import {
  brandName,
  GITHUB_REPO_URL,
  HAS_IOS_APP_STORE,
  IOS_APP_STORE_URL,
  SITE_CONTACT_EMAIL,
  SITE_ICP,
  SITE_OPERATOR,
} from "@/config/brand";
import { resolvePublicLink } from "@/config/seo-route-map";
import {
  FOOTER_FEATURES,
  FOOTER_GUIDES,
  FOOTER_REGIONAL_LABELS,
  FOOTER_SOLUTIONS,
  FOOTER_TEMPLATES,
} from "@/config/seo-nav";
import Link from "@/lib/link";

export default function Footer() {
  const {
    locale: rawLocale,
    publicLocales,
    appLocaleNames,
    switchLocale,
    isLocaleAvailable,
  } = useLocaleSwitch();
  const locale = toPublicLocale(rawLocale);
  const coreLocale = toCoreLocale(locale);
  const seoCoreLocale = toSeoCoreLocale(locale);
  const isFullSeoLocale = locale === "zh" || locale === "en" || locale === "ja";
  const pathname = useLocation({
    select: (location) => location.pathname,
  });
  const t = useTranslations("home.redesign");
  const tFooter = useTranslations("footer");
  const tIosApp = useTranslations("iosApp");

  const featuredTemplates = isFullSeoLocale
    ? FOOTER_TEMPLATES
    : FOOTER_TEMPLATES.filter(
        (item) => item.locales[locale] || item.region === "general",
      ).slice(0, 6);

  const visibleFeatures = isFullSeoLocale
    ? FOOTER_FEATURES
    : FOOTER_FEATURES.filter(
        (item) => item.locales[locale] || item.slug === "free-no-login-resume" || item.slug === "ios-web-sync",
      );

  const visibleGuides = isFullSeoLocale
    ? FOOTER_GUIDES
    : FOOTER_GUIDES.filter(
        (item) => item.locales[locale] || item.slug === "ats-resume-guide" || item.slug === "resume-pdf-export-tips",
      );

  return (
    <footer className="landing-footer">
      <div className="craft-footer-surface">
        <div className="landing-footer-grid">
          <div className="landing-footer-col landing-footer-brand">
            <h3>{brandName(locale).split(/\s*[-–—|·]\s*/)[0]}</h3>
            <p className="landing-footer-note">{t("footer.note")}</p>
            <ul>
              <li><Link href={resolvePublicLink(locale, "/about")}>{tFooter("about")}</Link></li>
              {locale === "ja" && (
                <>
                  <li><Link href="/ja/security">{tFooter("security")}</Link></li>
                  <li><Link href="/ja/tokushoho">{tFooter("tokushoho")}</Link></li>
                </>
              )}
              <li><Link href={`/${locale}/privacy`}>{tFooter("privacy")}</Link></li>
              <li><Link href={`/${locale}/terms`}>{tFooter("terms")}</Link></li>
              {SITE_CONTACT_EMAIL && (
                <li><a href={`mailto:${SITE_CONTACT_EMAIL}`}>{tFooter("contact")}</a></li>
              )}
            </ul>
          </div>

          <nav
            className="landing-footer-col"
            aria-label={tFooter("templatesTitle")}
          >
            <h3>{tFooter("templatesTitle")}</h3>
            <ul>
              <li>
                <Link href={resolvePublicLink(locale, "/templates")}>
                  {tFooter("allTemplates")}
                </Link>
              </li>
              {featuredTemplates.map((item) => {
                const content = item.locales[locale] ?? item.locales[coreLocale];
                if (!content) return null;
                return (
                  <li key={item.id}>
                    <Link href={resolvePublicLink(locale, `/templates/${item.id}`)}>
                      {content.name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <nav
            className="landing-footer-col"
            aria-label={tFooter("featuresTitle")}
          >
            <h3>{tFooter("featuresTitle")}</h3>
            <ul>
              <li>
                <Link href={resolvePublicLink(locale, "/features")}>
                  {tFooter("allFeatures")}
                </Link>
              </li>
              {visibleFeatures.map((item) => {
                const content = item.locales[locale] ?? item.locales[coreLocale];
                if (!content) return null;
                return (
                  <li key={item.slug}>
                    <Link href={resolvePublicLink(locale, `/features/${item.slug}`)}>
                      {content.title}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <nav
            className="landing-footer-col"
            aria-label={tFooter("useCasesTitle")}
          >
            <h3>{tFooter("useCasesTitle")}</h3>
            <ul>
              {FOOTER_SOLUTIONS.filter((item) =>
                isFullSeoLocale
                  ? item.locales.includes(seoCoreLocale)
                  : ["student-resume", "developer-resume", "examples"].includes(item.slug)
              ).map((item) => {
                const regionalLabel =
                  locale === "fr" || locale === "de" || locale === "zh-hant"
                    ? FOOTER_REGIONAL_LABELS[locale]?.solutions[item.slug]
                    : undefined;
                return (
                  <li key={item.slug}>
                    <Link href={resolvePublicLink(locale, `/${item.slug}`)}>
                      {regionalLabel ??
                        item.navLabels[seoCoreLocale] ??
                        item.navLabels[coreLocale] ??
                        item.slug}
                    </Link>
                  </li>
                );
              })}
              {locale === "de" && (
                <>
                  <li>
                    <Link href="/de/lebenslauf-ohne-abo">
                      Lebenslauf ohne Abo
                    </Link>
                  </li>
                  <li>
                    <Link href="/de/alternatives/resume-io">
                      Resume.io Alternative (DACH)
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </nav>

          <nav
            className="landing-footer-col"
            aria-label={tFooter("guidesTitle")}
          >
            <h3>{tFooter("guidesTitle")}</h3>
            <ul>
              <li>
                <Link href={resolvePublicLink(locale, "/guides")}>
                  {tFooter("allGuides")}
                </Link>
              </li>
              {visibleGuides.map((item) => {
                const content = item.locales[locale] ?? item.locales[coreLocale];
                if (!content) return null;
                const label =
                  (locale === "fr" || locale === "de" || locale === "zh-hant"
                    ? FOOTER_REGIONAL_LABELS[locale]?.guides[item.slug]
                    : undefined) ?? content.title;
                return (
                  <li key={item.slug}>
                    <Link href={resolvePublicLink(locale, `/guides/${item.slug}`)}>
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <div className="craft-footer-bottom">
          <div className="craft-footer-copy">
            <span>© {SITE_OPERATOR || brandName(locale)}</span>
            {SITE_ICP && (
              <a href="https://beian.miit.gov.cn/">{SITE_ICP}</a>
            )}
          </div>

          <div className="craft-footer-right">
            <nav aria-label={tFooter("languagesAria")}>
              <ul className="landing-footer-legal landing-footer-languages">
                {publicLocales.map((loc) => {
                  const targetHref = isLocaleAvailable(loc)
                    ? replacePathLocale(pathname, loc)
                    : `/${loc}`;
                  const isActive = locale === loc;
                  return (
                    <li key={loc}>
                      <a
                        href={targetHref}
                        lang={loc === "zh-hant" ? "zh-Hant" : loc}
                        aria-current={isActive ? "page" : undefined}
                        data-active={isActive ? "true" : undefined}
                        className="landing-footer-language"
                        onClick={(event) => {
                          event.preventDefault();
                          if (!isActive) {
                            switchLocale(loc);
                          }
                        }}
                      >
                        {appLocaleNames[loc]}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>

            {(HAS_IOS_APP_STORE || GITHUB_REPO_URL) && (
              <div className="landing-footer-actions">
                {HAS_IOS_APP_STORE && (
                  <a
                    href={IOS_APP_STORE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="landing-footer-source"
                    aria-label={tIosApp("footerLabel")}
                  >
                    <Smartphone size={14} aria-hidden="true" />
                    <span>{tIosApp("footerLabel")}</span>
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </a>
                )}
                {GITHUB_REPO_URL && (
                  <a
                    href={GITHUB_REPO_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="landing-footer-source"
                  >
                    <span>{t("footer.source")}</span>
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
