import type { Locale } from "@/i18n/localeConfig";
import enMessages from "@/i18n/locales/en.json";
import zhMessages from "@/i18n/locales/zh.json";

/**
 * Single source of truth for the public brand identity.
 *
 * Localized names come from common.title in the translation files.
 */
export const BRAND = {
  name: {
    zh: zhMessages.common.title,
    en: enMessages.common.title,
  } satisfies Record<Locale, string>,
  tagline: {
    zh: "让每一次出发，都有好运",
    en: "A little luck with every new beginning",
  } satisfies Record<Locale, string>,
  /**
   * Public origin used for canonical URLs, sitemap, OG tags and share links.
   * Override at build time with VITE_SITE_URL (e.g. for preview deployments).
   */
  siteUrl:
    (
      import.meta as ImportMeta & { env?: Record<string, string | undefined> }
    ).env?.VITE_SITE_URL ?? "https://resume.zijingling.cn",
  /**
   * GitHub repository in "owner/name" form. Leave empty to hide every
   * GitHub link and star counter in the UI.
   */
  githubRepo: "youyinian288/easy-resume",
  /** Optional contact QR image path in /public. Empty hides the contact entry. */
  contactQr: "",
  /** Brand color used by the PWA manifest and splash surface. */
  themeColor: "#0D9488",
} as const;

export const SITE_OPERATOR = import.meta.env?.VITE_SITE_OPERATOR?.trim();
export const SITE_CONTACT_EMAIL = import.meta.env?.VITE_SITE_CONTACT_EMAIL?.trim();
export const SITE_ICP = import.meta.env?.VITE_SITE_ICP?.trim();

export function brandName(locale: Locale): string {
  return BRAND.name[locale];
}

export function brandTagline(locale: Locale): string {
  return BRAND.tagline[locale];
}

export const GITHUB_REPO_URL = BRAND.githubRepo
  ? `https://github.com/${BRAND.githubRepo}`
  : "";

export const GITHUB_REPO_API_URL = BRAND.githubRepo
  ? `https://api.github.com/repos/${BRAND.githubRepo}`
  : "";

export const HAS_GITHUB_REPO = BRAND.githubRepo.length > 0;
