import { type AppLocale, defaultLocale, type Locale } from "@/i18n/config";
import zhMessages from "@/i18n/locales/zh.json";
import zhHantMessages from "@/i18n/locales/zh-hant.json";
import enMessages from "@/i18n/locales/en.json";
import jaMessages from "@/i18n/locales/ja.json";
import deMessages from "@/i18n/locales/de.json";
import frMessages from "@/i18n/locales/fr.json";
import { createTranslator } from "./utils";

type Messages = Record<string, unknown>;

const MESSAGES: Record<AppLocale, Messages> = {
  zh: zhMessages as Messages,
  "zh-hant": zhHantMessages as Messages,
  en: enMessages as Messages,
  ja: jaMessages as Messages,
  de: deMessages as Messages,
  fr: frMessages as Messages,
};

export function setRequestLocale(_locale: AppLocale) {
  // No-op: avoid shared mutable module-level locale across concurrent SSR requests.
}

export async function getLocale(): Promise<AppLocale> {
  return defaultLocale;
}

export async function getMessages({ locale }: { locale?: AppLocale } = {}) {
  return MESSAGES[locale ?? defaultLocale] ?? MESSAGES[defaultLocale];
}

export async function getTranslations({
  locale,
  namespace
}: {
  locale?: AppLocale;
  namespace?: string;
} = {}) {
  const resolvedLocale = locale ?? defaultLocale;
  const messages = await getMessages({ locale: resolvedLocale });
  const fallback = resolvedLocale === "zh-hant" ? MESSAGES.zh : MESSAGES.en;
  return createTranslator(messages, namespace, fallback, resolvedLocale);
}

export function getRequestConfig<TArgs, TResult>(
  callback: (args: TArgs) => TResult | Promise<TResult>
) {
  return callback;
}

