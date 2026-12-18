import seoRoutes from "./seo-routes.json";
import { publicLocales, type PublicLocale } from "@/i18n/config";

export interface PublicSuffixEntry {
  suffix: string;
  priority: string;
  changefreq: string;
  locales: PublicLocale[];
}

const LOCALE_ORDER = new Map<PublicLocale, number>(
  publicLocales.map((locale, index) => [locale, index]),
);

function sortLocales(items: Iterable<PublicLocale>): PublicLocale[] {
  return Array.from(new Set(items)).sort(
    (a, b) => (LOCALE_ORDER.get(a) ?? 99) - (LOCALE_ORDER.get(b) ?? 99),
  );
}

function buildMap(): PublicSuffixEntry[] {
  const baseLocales = seoRoutes.locales as PublicLocale[];
  const bySuffix = new Map<string, PublicSuffixEntry>();

  const register = (
    suffix: string,
    priority: string,
    changefreq: string,
    locales: PublicLocale[],
  ) => {
    const existing = bySuffix.get(suffix);
    if (existing) {
      existing.locales = sortLocales([...existing.locales, ...locales]);
      return;
    }
    bySuffix.set(suffix, {
      suffix,
      priority,
      changefreq,
      locales: sortLocales(locales),
    });
  };

  register("", "1.0", "daily", baseLocales);
  register("/templates", "0.9", "weekly", baseLocales);
  for (const slug of seoRoutes.templates) {
    register(`/templates/${slug}`, "0.85", "weekly", baseLocales);
  }
  register("/features", "0.85", "weekly", baseLocales);
  for (const slug of seoRoutes.features) {
    register(`/features/${slug}`, "0.85", "weekly", baseLocales);
  }
  register("/guides", "0.8", "weekly", baseLocales);
  for (const slug of seoRoutes.guides) {
    register(`/guides/${slug}`, "0.8", "monthly", baseLocales);
  }
  for (const slug of seoRoutes.solutions) {
    register(`/${slug}`, "0.85", "monthly", baseLocales);
  }
  for (const slug of seoRoutes.examples) {
    register(`/examples/${slug}`, "0.85", "monthly", baseLocales);
  }
  for (const slug of seoRoutes.staticPages) {
    register(`/${slug}`, "0.7", "monthly", baseLocales);
  }
  for (const slug of seoRoutes.enSolutions) {
    register(`/${slug}`, "0.85", "monthly", ["en"]);
  }

  for (const [locale, suffixes] of Object.entries(seoRoutes.regionalPages)) {
    const typedLocale = locale as PublicLocale;
    for (const suffix of suffixes) {
      const priority = suffix === "" ? "1.0" : "0.85";
      const changefreq = suffix === "" ? "daily" : "weekly";
      register(suffix, priority, changefreq, [typedLocale]);
    }
  }

  return Array.from(bySuffix.values());
}

const PUBLIC_SUFFIX_ENTRIES = buildMap();
const SUFFIX_LOCALE_MAP = new Map<string, PublicLocale[]>(
  PUBLIC_SUFFIX_ENTRIES.map((entry) => [entry.suffix, entry.locales]),
);

export function buildPublicSuffixEntries(): PublicSuffixEntry[] {
  return PUBLIC_SUFFIX_ENTRIES;
}

export function normalizePublicSuffix(suffix: string): string {
  if (!suffix || suffix === "/") return "";
  return suffix.startsWith("/") ? suffix.replace(/\/+$/, "") : `/${suffix.replace(/\/+$/, "")}`;
}

export function getPublishedLocalesForSuffix(suffix: string): PublicLocale[] {
  const normalized = normalizePublicSuffix(suffix);
  return SUFFIX_LOCALE_MAP.get(normalized) ?? ["zh", "en"];
}

export function isSuffixPublishedInLocale(suffix: string, locale: string): boolean {
  const normalized = normalizePublicSuffix(suffix);
  const locales = SUFFIX_LOCALE_MAP.get(normalized);
  if (!locales) return false;
  return locales.includes(locale as PublicLocale);
}

export function resolvePublicLink(locale: PublicLocale, suffix: string): string {
  const normalized = normalizePublicSuffix(suffix);
  if (isSuffixPublishedInLocale(normalized, locale)) {
    return `/${locale}${normalized}`;
  }
  const published = getPublishedLocalesForSuffix(normalized);
  if (locale === "zh-hant" && published.includes("zh")) {
    return `/zh${normalized}`;
  }
  const fallback = published.includes("en") ? "en" : published[0];
  return `/${fallback}${normalized}`;
}
