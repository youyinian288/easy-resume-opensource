export const locales = ["zh", "en"] as const;
export type Locale = (typeof locales)[number];

export const seoCoreLocales = ["zh", "en", "ja"] as const;
export type SeoCoreLocale = (typeof seoCoreLocales)[number];

export const appLocales = ["zh", "zh-hant", "en", "ja", "de", "fr"] as const;
export type AppLocale = (typeof appLocales)[number];

export const publicLocales = appLocales;
export type PublicLocale = AppLocale;

export const defaultLocale: Locale = "zh";
export const fallbackLocale: Locale = "en";

export const localeNames: Record<Locale, string> = {
  zh: "中文",
  en: "English",
};

export const appLocaleNames: Record<AppLocale, string> = {
  zh: "简体中文",
  "zh-hant": "繁體中文",
  en: "English",
  ja: "日本語",
  de: "Deutsch",
  fr: "Français",
};

export function toCoreLocale(locale: AppLocale | string): Locale {
  return locale === "zh" || locale === "zh-hant" ? "zh" : "en";
}

export function toSeoCoreLocale(locale: AppLocale | string): SeoCoreLocale {
  if (locale === "ja") return "ja";
  return locale === "zh" || locale === "zh-hant" ? "zh" : "en";
}

export function toPublicLocale(locale: AppLocale | string): PublicLocale {
  return (publicLocales as readonly string[]).includes(locale)
    ? (locale as PublicLocale)
    : "en";
}
