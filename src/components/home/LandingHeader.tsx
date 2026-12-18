import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Menu, Smartphone, X } from "lucide-react";
import { useLocation } from "@tanstack/react-router";
import { useLocale, useTranslations } from "@/i18n/compat/client";
import { toPublicLocale, type PublicLocale } from "@/i18n/config";
import { resolvePublicLink } from "@/config/seo-route-map";
import Link from "@/lib/link";
import Logo from "@/components/shared/Logo";
import {
  BRAND,
  brandName,
  HAS_GITHUB_REPO,
  HAS_IOS_APP_STORE,
  IOS_APP_STORE_URL,
} from "@/config/brand";
import { LandingGitHubStars } from "./LandingGitHubStars";

function LandingContactButton({
  locale,
  label,
}: {
  locale: PublicLocale;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  if (locale !== "zh" || !BRAND.contactQr) {
    return null;
  }

  return (
    <div ref={containerRef} className="landing-contact-popover">
      <button
        type="button"
        className="landing-github-button"
        aria-label={label}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((prev) => !prev)}
      >
        <span>{label}</span>
      </button>
      {open && (
        <div className="landing-contact-panel" role="dialog" aria-label={label}>
          <img
            src={BRAND.contactQr}
            alt={label}
            width={750}
            height={1024}
            loading="lazy"
            decoding="async"
          />
        </div>
      )}
    </div>
  );
}

function buildNavItems(locale: PublicLocale, t: (key: string) => string) {
  if (locale === "ja") {
    return [
      { href: "/ja/templates/jp-rirekisho", label: t("nav.jpRirekisho") },
      { href: "/ja/templates/jp-shokumukeirekisho", label: t("nav.jpShokumukeirekisho") },
      { href: "/ja/guides/jis-rirekisho-guide", label: t("nav.jpGuide") },
    ];
  }
  if (locale === "de") {
    return [
      { href: "/de/templates/de-lebenslauf", label: t("nav.deLebenslauf") },
      { href: "/de/templates/de-anschreiben", label: t("nav.deAnschreiben") },
      { href: "/de/features/regional-application-packet", label: t("nav.dePacket") },
    ];
  }
  if (locale === "fr") {
    return [
      { href: "/fr/templates/fr-cv", label: t("nav.frCv") },
      { href: "/fr/templates/fr-lettre-motivation", label: t("nav.frLettre") },
      { href: "/fr/features/regional-application-packet", label: t("nav.frPacket") },
    ];
  }
  if (locale === "zh-hant") {
    return [
      { href: resolvePublicLink(locale, "/templates/classic"), label: t("nav.templates") },
      { href: resolvePublicLink(locale, "/features/free-no-login-resume"), label: t("nav.features") },
      { href: resolvePublicLink(locale, "/guides/ats-resume-guide"), label: t("nav.guides") },
    ];
  }
  return [
    { href: resolvePublicLink(locale, "/templates"), label: t("nav.templates") },
    { href: resolvePublicLink(locale, "/features"), label: t("nav.features") },
    { href: resolvePublicLink(locale, "/guides"), label: t("nav.guides") },
  ];
}

export default function LandingHeader() {
  const locale = toPublicLocale(useLocale());
  const t = useTranslations("home.redesign");
  const tIosApp = useTranslations("iosApp");
  const pathname = useLocation({
    select: (location) => location.pathname,
  });
  const [open, setOpen] = useState(false);

  const navItems = buildNavItems(locale, t);
  const pricingHref =
    pathname === `/${locale}` ? "#pricing" : `/${locale}#pricing`;

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [open]);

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
          <Logo size={26} priority className="landing-brand-logo" />
          <span>{brandName(locale).split(/\s*[-–—|·]\s*/)[0]}</span>
        </Link>
        <nav className="landing-nav-links" aria-label={t("nav.label")}>
          {navItems.map((item) => (
            <Link key={item.href} href={item.href} className="landing-nav-link">
              {item.label}
            </Link>
          ))}
          <a href={pricingHref} className="landing-nav-link">
            {t("nav.pricing")}
          </a>
        </nav>
        <div className="landing-header-actions">
          {locale === "zh" && BRAND.contactQr && (
            <div className="landing-header-github">
              <LandingContactButton locale={locale} label={t("nav.contact")} />
            </div>
          )}
          {HAS_IOS_APP_STORE && (
            <div className="landing-header-github">
              <a
                href={IOS_APP_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="landing-github-button"
              >
                <Smartphone size={15} aria-hidden="true" />
                <span>{tIosApp("navLabel")}</span>
              </a>
            </div>
          )}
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
            aria-expanded={open}
            aria-controls="landing-menu"
            aria-label={open ? t("nav.close") : t("nav.menu")}
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
      {open && (
        <nav
          className="landing-mobile-nav"
          id="landing-menu"
          aria-label={t("nav.label")}
        >
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="landing-mobile-link"
              onClick={() => setOpen(false)}
            >
              {item.label}
            </Link>
          ))}
          <a
            href={pricingHref}
            className="landing-mobile-link"
            onClick={() => setOpen(false)}
          >
            {t("nav.pricing")}
          </a>
          <LandingContactButton locale={locale} label={t("nav.contact")} />
          {HAS_IOS_APP_STORE && (
            <a
              href={IOS_APP_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="landing-mobile-link landing-inline-flex"
              onClick={() => setOpen(false)}
            >
              <Smartphone size={16} aria-hidden="true" />
              <span>{tIosApp("footerLabel")}</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          )}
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
