import { useEffect, useState } from "react";
import { useLocation } from "@tanstack/react-router";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { brandName, HAS_GITHUB_REPO } from "@/config/brand";
import BrandMark from "@/features/common/BrandMark";
import { ContactTrigger } from "@/features/common/ContactTrigger";
import { useLocaleSwitch } from "@/features/i18n/useLocaleSwitch";
import { LandingGitHubStars } from "@/features/landing/LandingGitHubStars";
import { useTranslations } from "@/i18n/LocaleProvider";
import { replacePathLocale } from "@/i18n/localeConfig";
import Link from "@/shared/components/AppLink";

export default function LandingHeader() {
  const { locale, switchLocale, isLocaleAvailable } = useLocaleSwitch();
  const t = useTranslations("home.redesign");
  const pathname = useLocation({ select: (loc) => loc.pathname });
  const [menuOpen, setMenuOpen] = useState(false);

  const otherLocale = locale === "zh" ? "en" : "zh";
  const alternateUrl = isLocaleAvailable(otherLocale)
    ? replacePathLocale(pathname, otherLocale)
    : `/${otherLocale}`;
  const pricingHref =
    pathname === `/${locale}` ? "#pricing" : `/${locale}#pricing`;
  const guidesLabel = locale === "en" ? "Guides" : "求职指南";

  useEffect(() => {
    if (!menuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  const navItems = [
    { href: `/${locale}/templates`, label: t("nav.templates"), externalHash: false },
    {
      href: `/${locale}/features/markdown-to-resume`,
      label: locale === "en" ? "Markdown" : "Markdown 转简历",
      mobileLabel: locale === "en" ? "Markdown to Resume" : "Markdown 转简历",
      externalHash: false,
    },
    { href: `/${locale}/guides`, label: guidesLabel, externalHash: false },
    { href: pricingHref, label: t("nav.pricing"), externalHash: true },
  ];

  return (
    <header className="landing-header">
      <a className="landing-skip" href="#main-content">
        {t("nav.skip")}
      </a>

      <div className="landing-nav-shell">
        <Link
          href={`/${locale}`}
          className="landing-brand"
          aria-label={t("nav.home")}
        >
          <BrandMark size={40} className="landing-brand-logo" />
          <span>{brandName(locale)}</span>
        </Link>

        <nav className="landing-nav-links" aria-label={t("nav.label")}>
          {navItems.map((item) =>
            item.externalHash ? (
              <a key={item.href} href={item.href} className="landing-nav-link">
                {item.label}
              </a>
            ) : (
              <Link
                key={item.href}
                href={item.href}
                className="landing-nav-link"
              >
                {item.label}
              </Link>
            )
          )}
        </nav>

        <div className="landing-header-actions">
          <Link
            href={alternateUrl}
            onClick={() => switchLocale(otherLocale)}
            className="landing-icon-button landing-language cursor-pointer"
            aria-label={t("nav.language")}
          >
            {locale === "zh" ? "EN" : "中"}
          </Link>

          <ContactTrigger
            renderWrapper={(node) => (
              <div className="landing-header-github">{node}</div>
            )}
          />

          {HAS_GITHUB_REPO && (
            <div className="landing-header-github">
              <LandingGitHubStars />
            </div>
          )}

          <Link
            href="/app/dashboard/resumes"
            className="landing-button landing-nav-cta"
          >
            {t("start")}
          </Link>

          <button
            type="button"
            className="landing-icon-button landing-menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="landing-menu"
            aria-label={menuOpen ? t("nav.close") : t("nav.menu")}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="landing-menu"
          className="landing-mobile-nav"
          aria-label={t("nav.label")}
        >
          {navItems.map((item) =>
            item.externalHash ? (
              <a
                key={item.href}
                href={item.href}
                className="landing-mobile-link"
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.href}
                href={item.href}
                className="landing-mobile-link"
                onClick={() => setMenuOpen(false)}
              >
                {item.mobileLabel ?? item.label}
              </Link>
            )
          )}
          <ContactTrigger />
          {HAS_GITHUB_REPO && <LandingGitHubStars />}
          <Link href="/app/dashboard/resumes" className="landing-button">
            {t("start")}
            <ArrowUpRight size={16} />
          </Link>
        </nav>
      )}
    </header>
  );
}
