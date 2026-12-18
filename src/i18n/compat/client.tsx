import { createContext, ReactNode, useContext, useMemo } from "react";
import type { AppLocale } from "@/i18n/config";
import { createTranslator, Translator } from "./utils";

type Messages = Record<string, unknown>;

type I18nContextValue = {
  locale: AppLocale;
  messages: Messages;
  fallbackMessages?: Messages;
  timeZone?: string;
};

const I18nContext = createContext<I18nContextValue | null>(null);

type ProviderProps = {
  locale: AppLocale;
  messages: Messages;
  fallbackMessages?: Messages;
  timeZone?: string;
  children: ReactNode;
};

export function NextIntlClientProvider({
  locale,
  messages,
  fallbackMessages,
  timeZone,
  children
}: ProviderProps) {
  const value = useMemo(
    () => ({ locale, messages, fallbackMessages, timeZone }),
    [locale, messages, fallbackMessages, timeZone]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

function useI18nContext() {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error("I18n context is not available. Wrap with NextIntlClientProvider.");
  }
  return context;
}

export function useLocale(): AppLocale {
  return useI18nContext().locale;
}

export function useTranslations(namespace?: string): Translator {
  const { locale, messages, fallbackMessages } = useI18nContext();
  return useMemo(
    () => createTranslator(messages, namespace, fallbackMessages, locale),
    [locale, messages, fallbackMessages, namespace]
  );
}

