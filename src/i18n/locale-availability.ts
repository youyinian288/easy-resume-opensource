import seoRoutes from "@/config/seo-routes.json";
import { isSupportedLocale, locales, type Locale } from "@/i18n/localeConfig";

const ALL_LOCALES: Locale[] = [...locales];

/**
 * English-only routes, derived from the same `seo-routes.json` that generates
 * the sitemap and `_redirects`. Those loaders call `notFound()` for other
 * locales, so the language switcher must not rewrite their prefix — it would
 * link to a 404.
 *
 * When publishing a new page in a subset of locales, add its suffix here (and
 * to the matching list in `seo-routes.json`) so the switcher and the sitemap
 * stay in agreement.
 */
const EN_ONLY_SUFFIXES = new Set<string>(
  (seoRoutes.enSolutions as string[]).map((slug) => `/${slug}`),
);

/**
 * Locales in which `pathname` is actually rendered. Returns every locale when
 * the path carries no locale prefix, is a locale root, or belongs to a route
 * that is published in all locales.
 */
export function getAvailableLocales(pathname: string): Locale[] {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return ALL_LOCALES;

  const rest = isSupportedLocale(segments[0]) ? segments.slice(1) : segments;
  if (rest.length === 0) return ALL_LOCALES;

  return EN_ONLY_SUFFIXES.has(`/${rest.join("/")}`) ? ["en"] : ALL_LOCALES;
}

export function isLocaleAvailable(pathname: string, locale: Locale): boolean {
  return getAvailableLocales(pathname).includes(locale);
}
