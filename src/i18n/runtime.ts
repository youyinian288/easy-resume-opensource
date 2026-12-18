import {
  appLocales,
  type AppLocale,
  fallbackLocale,
  locales,
  type Locale,
  publicLocales,
  type PublicLocale,
} from "./config";

const localeSet = new Set(locales);
const appLocaleSet = new Set<string>(appLocales);
const publicLocaleSet = new Set<string>(publicLocales);

export function isSupportedLocale(value: string): value is Locale {
  return localeSet.has(value as Locale);
}

export function isSupportedAppLocale(value: string): value is AppLocale {
  return appLocaleSet.has(value);
}

export function isSupportedPublicLocale(value: string): value is PublicLocale {
  return publicLocaleSet.has(value);
}

export function getLocaleFromPathname(pathname: string): PublicLocale | null {
  const firstSegment = pathname.split("/").filter(Boolean)[0];
  if (!firstSegment) {
    return null;
  }
  return isSupportedPublicLocale(firstSegment) ? firstSegment : null;
}

export function parseCookieLocale(cookieHeader: string | null | undefined): PublicLocale | null {
  if (!cookieHeader) return null;
  const cookieLocale = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((row) => row.startsWith("NEXT_LOCALE="))
    ?.split("=")[1];

  return cookieLocale && isSupportedPublicLocale(cookieLocale) ? cookieLocale : null;
}

export function parseCookieAppLocale(
  cookieHeader: string | null | undefined,
): AppLocale | null {
  if (!cookieHeader) return null;
  const cookieLocale = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((row) => row.startsWith("NEXT_LOCALE="))
    ?.split("=")[1];

  return cookieLocale && isSupportedAppLocale(cookieLocale)
    ? cookieLocale
    : null;
}

export function detectAppLocaleFromAcceptLanguage(
  acceptLanguage: string | null | undefined,
): AppLocale {
  if (!acceptLanguage) return fallbackLocale;

  const weighted = acceptLanguage
    .split(",")
    .map((part) => {
      const [rawTag, ...params] = part.trim().split(";");
      const tag = rawTag.trim().toLowerCase();
      const qParam = params.find((p) => p.trim().startsWith("q="));
      const q = qParam ? Number.parseFloat(qParam.trim().slice(2)) : 1;
      return { tag, q: Number.isFinite(q) ? q : 0 };
    })
    .filter((entry) => entry.tag.length > 0 && entry.q > 0)
    .sort((a, b) => b.q - a.q);

  for (const { tag } of weighted) {
    if (
      tag === "zh-tw" ||
      tag === "zh-hk" ||
      tag === "zh-mo" ||
      tag === "zh-hant" ||
      tag.startsWith("zh-hant-")
    ) {
      return "zh-hant";
    }
    if (tag === "zh" || tag.startsWith("zh-")) return "zh";
    if (tag === "ja" || tag.startsWith("ja-")) return "ja";
    if (tag === "de" || tag.startsWith("de-")) return "de";
    if (tag === "fr" || tag.startsWith("fr-")) return "fr";
    if (tag === "en" || tag.startsWith("en-")) return "en";
  }

  return fallbackLocale;
}

export function detectLocaleFromAcceptLanguage(
  acceptLanguage: string | null | undefined,
): PublicLocale {
  return detectAppLocaleFromAcceptLanguage(acceptLanguage);
}

export function detectLocaleFromHeaders(
  cookieHeader: string | null | undefined,
  acceptLanguage: string | null | undefined,
): PublicLocale {
  return (
    parseCookieLocale(cookieHeader) ??
    detectLocaleFromAcceptLanguage(acceptLanguage)
  );
}

export function getPreferredLocale(pathname: string): PublicLocale {
  const localeFromPath = getLocaleFromPathname(pathname);
  if (localeFromPath) {
    return localeFromPath;
  }

  if (typeof document !== "undefined") {
    const cookieLocale = parseCookieLocale(document.cookie);
    if (cookieLocale) {
      return cookieLocale;
    }
  }

  if (typeof navigator !== "undefined") {
    const browserLanguages =
      Array.isArray(navigator.languages) && navigator.languages.length > 0
        ? navigator.languages.join(",")
        : navigator.language;
    if (browserLanguages) {
      return detectLocaleFromAcceptLanguage(browserLanguages);
    }
  }

  return fallbackLocale;
}

export function getPreferredAppLocale(pathname: string): AppLocale {
  const localeFromPath = getLocaleFromPathname(pathname);
  if (localeFromPath) {
    return localeFromPath;
  }

  if (typeof document !== "undefined") {
    const cookieLocale = parseCookieAppLocale(document.cookie);
    if (cookieLocale) {
      return cookieLocale;
    }
  }

  if (typeof navigator !== "undefined") {
    const browserLanguages =
      Array.isArray(navigator.languages) && navigator.languages.length > 0
        ? navigator.languages.join(",")
        : navigator.language;
    if (browserLanguages) {
      return detectAppLocaleFromAcceptLanguage(browserLanguages);
    }
  }

  return fallbackLocale;
}

export function replacePathLocale(pathname: string, locale: PublicLocale): string {
  const segments = pathname.split("/").filter(Boolean);

  if (segments.length > 0 && isSupportedPublicLocale(segments[0])) {
    segments[0] = locale;
    return `/${segments.join("/")}`;
  }

  return `/${locale}`;
}
