import {
  type AppLocale,
  type PublicLocale,
  toCoreLocale,
  toPublicLocale,
} from "@/i18n/config";

/**
 * Single source of truth for the public brand identity.
 * Kept free of static locale JSON imports so all 5 translations stay code-split.
 */
export const BRAND = {
  name: {
    zh: "EasyResume 简历制作专家",
    "zh-hant": "EasyResume 履歷製作專家",
    en: "EasyResume - Resume Builder",
    ja: "EasyResume - 履歴書作成",
    de: "EasyResume - Lebenslauf-Editor",
    fr: "EasyResume - Créateur de CV",
  } satisfies Record<PublicLocale, string>,
  tagline: {
    zh: "让每一次出发，都有好运",
    en: "A little luck with every new beginning",
  } satisfies Record<"zh" | "en", string>,
  /**
   * Public origin used for canonical URLs, sitemap, OG tags and share links.
   * Override at build time with VITE_SITE_URL (e.g. for preview deployments).
   */
  siteUrl:
    (
      import.meta as ImportMeta & { env?: Record<string, string | undefined> }
    ).env?.VITE_SITE_URL ?? "https://cv.oncebench.com",
  /**
   * GitHub repository in "owner/name" form. Leave empty to hide every
   * GitHub link and star counter in the UI.
   */
  githubRepo: "youyinian288/easy-resume-opensource",
  /** Optional contact QR image path in /public. Empty hides the contact entry. */
  contactQr: "",
  /** Official iOS App Store listing URL (region-neutral so Apple routes to each user's local storefront). Leave empty to hide App Store download prompts. */
  iosAppStoreUrl:
    (
      import.meta as ImportMeta & { env?: Record<string, string | undefined> }
    ).env?.VITE_IOS_APP_STORE_URL ??
    "https://apps.apple.com/app/id1517364362",
  /** Brand color used by the PWA manifest and splash surface. */
  themeColor: "#0D9488",
} as const;

export const SITE_OPERATOR = import.meta.env?.VITE_SITE_OPERATOR?.trim();
export const SITE_CONTACT_EMAIL = import.meta.env?.VITE_SITE_CONTACT_EMAIL?.trim();
export const SITE_ICP = import.meta.env?.VITE_SITE_ICP?.trim();
export function normalizeCheckoutUrl(raw?: string | null): string {
  const trimmed = raw?.trim() ?? "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : "";
}

export const WEB_PRO_CHECKOUT_URL = normalizeCheckoutUrl(
  import.meta.env?.VITE_WEB_PRO_CHECKOUT_URL
);
export const HAS_WEB_PRO_CHECKOUT = WEB_PRO_CHECKOUT_URL.length > 0;

export function brandName(locale: AppLocale): string {
  return BRAND.name[toPublicLocale(locale)];
}

export function brandTagline(locale: AppLocale): string {
  return BRAND.tagline[toCoreLocale(locale)];
}

export const GITHUB_REPO_URL = BRAND.githubRepo
  ? `https://github.com/${BRAND.githubRepo}`
  : "";

export const GITHUB_REPO_API_URL = BRAND.githubRepo
  ? `https://api.github.com/repos/${BRAND.githubRepo}`
  : "";

export const HAS_GITHUB_REPO = BRAND.githubRepo.length > 0;

export const IOS_APP_STORE_URL = BRAND.iosAppStoreUrl.trim();

export const IOS_APP_STORE_ID =
  IOS_APP_STORE_URL.match(/\/id(\d+)/)?.[1] ?? "";

export const HAS_IOS_APP_STORE = IOS_APP_STORE_URL.length > 0;
