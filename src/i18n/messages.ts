import { fallbackLocale, toCoreLocale, type AppLocale } from "./config";

export type LocaleMessages = Record<string, any>;

const MESSAGE_CACHE = new Map<AppLocale, LocaleMessages>();

const LOCALE_LOADERS: Record<
  AppLocale,
  () => Promise<{ default: LocaleMessages }>
> = {
  zh: () => import("./locales/zh.json"),
  "zh-hant": () => import("./locales/zh-hant.json"),
  en: () => import("./locales/en.json"),
  ja: () => import("./locales/ja.json"),
  de: () => import("./locales/de.json"),
  fr: () => import("./locales/fr.json"),
};

export async function ensureLocaleMessages(
  locale: AppLocale,
): Promise<LocaleMessages> {
  const cached = MESSAGE_CACHE.get(locale);
  if (cached) return cached;
  const mod = await LOCALE_LOADERS[locale]();
  MESSAGE_CACHE.set(locale, mod.default);
  return mod.default;
}

export async function ensureLocaleWithFallback(
  locale: AppLocale,
): Promise<void> {
  if (locale === "zh-hant") {
    await Promise.all([
      ensureLocaleMessages("zh-hant"),
      ensureLocaleMessages("zh"),
    ]);
    return;
  }
  if (locale !== "zh" && locale !== "en") {
    await Promise.all([
      ensureLocaleMessages(locale),
      ensureLocaleMessages("en"),
    ]);
    return;
  }
  await ensureLocaleMessages(locale);
}

export async function loadAvailableLocale(preferredLocale: AppLocale): Promise<AppLocale> {
  try {
    await ensureLocaleWithFallback(preferredLocale);
    return preferredLocale;
  } catch {
    const coreLocale = toCoreLocale(preferredLocale);
    const availableLocale = coreLocale === preferredLocale
      ? (coreLocale === fallbackLocale ? "zh" : fallbackLocale)
      : coreLocale;
    await ensureLocaleMessages(availableLocale);
    return availableLocale;
  }
}

export function getCachedLocaleMessages(
  locale: AppLocale,
): LocaleMessages | undefined {
  return MESSAGE_CACHE.get(locale);
}
