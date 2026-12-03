export const locales = ["zh", "en"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "zh";

export const localeNames: Record<Locale, string> = {
  zh: "中文",
  en: "English",
};

const SUPPORTED_LOCALES = new Set<string>(locales);

export function isSupportedLocale(value: string): value is Locale {
  return SUPPORTED_LOCALES.has(value);
}

export function getLocaleFromPathname(pathname: string): Locale | null {
  const firstSegment = pathname.split("/").find(Boolean);
  if (!firstSegment) return null;
  return isSupportedLocale(firstSegment) ? firstSegment : null;
}

export function parseCookieLocale(
  cookieHeader: string | null | undefined
): Locale | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const trimmed = part.trim();
    if (!trimmed.startsWith("NEXT_LOCALE=")) continue;
    const candidate = trimmed.slice("NEXT_LOCALE=".length).trim();
    return isSupportedLocale(candidate) ? candidate : null;
  }
  return null;
}

export function detectLocaleFromAcceptLanguage(
  headerValue: string | null | undefined
): Locale {
  if (!headerValue) return "en";

  const entries = headerValue
    .split(",")
    .map((token) => {
      const [rawTag, ...params] = token.trim().split(";");
      const tag = rawTag.trim().toLowerCase();
      const qToken = params.find((item) => item.trim().startsWith("q="));
      const weight = qToken ? Number.parseFloat(qToken.trim().slice(2)) : 1;
      return { tag, weight: Number.isFinite(weight) ? weight : 0 };
    })
    .filter((entry) => entry.tag.length > 0 && entry.weight > 0)
    .sort((a, b) => b.weight - a.weight);

  for (const { tag } of entries) {
    if (tag === "zh" || tag.startsWith("zh-")) return "zh";
    if (tag === "en" || tag.startsWith("en-")) return "en";
  }

  return "en";
}

export function detectLocaleFromHeaders(
  cookieHeader: string | null | undefined,
  acceptLanguage: string | null | undefined
): Locale {
  return (
    parseCookieLocale(cookieHeader) ??
    detectLocaleFromAcceptLanguage(acceptLanguage)
  );
}

export function getPreferredLocale(pathname: string): Locale {
  const pathLocale = getLocaleFromPathname(pathname);
  if (pathLocale) return pathLocale;

  if (typeof document !== "undefined") {
    const cookieLocale = parseCookieLocale(document.cookie);
    if (cookieLocale) return cookieLocale;
  }

  if (typeof navigator !== "undefined") {
    const langs =
      Array.isArray(navigator.languages) && navigator.languages.length > 0
        ? navigator.languages.join(",")
        : navigator.language;
    if (langs) return detectLocaleFromAcceptLanguage(langs);
  }

  return defaultLocale;
}

export function replacePathLocale(pathname: string, nextLocale: Locale): string {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length > 0 && isSupportedLocale(parts[0])) {
    parts[0] = nextLocale;
    return `/${parts.join("/")}`;
  }
  return `/${nextLocale}`;
}
