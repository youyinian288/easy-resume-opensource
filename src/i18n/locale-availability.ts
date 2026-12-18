import { publicLocales, type PublicLocale } from "./config";
import { isSupportedPublicLocale } from "./runtime";
import { getPublishedLocalesForSuffix } from "@/config/seo-route-map";

const ALL_PUBLIC_LOCALES: PublicLocale[] = [...publicLocales];

/**
 * Public locales in which `pathname` is actually rendered. Derived directly
 * from `seo-routes.json` via `seo-route-map.ts` so language switchers,
 * sitemaps, and hreflang annotations stay in agreement and never link to 404.
 */
export function getAvailableLocales(pathname: string): PublicLocale[] {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0 || !isSupportedPublicLocale(segments[0])) {
    return ALL_PUBLIC_LOCALES;
  }

  const rest = segments.slice(1);
  if (rest.length === 0) return getPublishedLocalesForSuffix("");

  return getPublishedLocalesForSuffix(`/${rest.join("/")}`);
}

export function isLocaleAvailable(
  pathname: string,
  locale: PublicLocale,
): boolean {
  return getAvailableLocales(pathname).includes(locale);
}
