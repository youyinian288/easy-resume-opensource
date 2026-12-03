import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { Locale } from "@/i18n/localeConfig";

export type TranslationValues = Record<
  string,
  string | number | boolean | null | undefined
>;

export type Translator = ((key: string, values?: TranslationValues) => string) & {
  raw: (key: string) => unknown;
};

type MessageTree = Record<string, unknown>;

interface LocaleContextValue {
  locale: Locale;
  messages: MessageTree;
  timeZone?: string;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

function resolveMessagePath(tree: unknown, path: string): unknown {
  if (!path) return tree;
  let current: unknown = tree;
  for (const segment of path.split(".")) {
    if (current == null || typeof current !== "object") {
      return undefined;
    }
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
}

function formatTemplate(template: string, values?: TranslationValues): string {
  if (!values) return template;
  return template.replace(/\{(\w+)\}/g, (_full, token: string) => {
    const replacement = values[token];
    return replacement == null ? `{${token}}` : String(replacement);
  });
}

export function createTranslator(
  messages: MessageTree,
  namespace?: string
): Translator {
  const scope = (namespace ? resolveMessagePath(messages, namespace) : messages) ?? {};

  const fn = ((key: string, values?: TranslationValues) => {
    const resolved = resolveMessagePath(scope, key);
    if (typeof resolved === "string") {
      return formatTemplate(resolved, values);
    }
    return resolved == null ? key : String(resolved);
  }) as Translator;

  fn.raw = (key: string) => resolveMessagePath(scope, key);
  return fn;
}

export function LocaleProvider({
  locale,
  messages,
  timeZone,
  children,
}: {
  locale: Locale;
  messages: MessageTree;
  timeZone?: string;
  children: ReactNode;
}) {
  const ctxValue = useMemo(
    () => ({ locale, messages, timeZone }),
    [locale, messages, timeZone]
  );

  return (
    <LocaleContext.Provider value={ctxValue}>{children}</LocaleContext.Provider>
  );
}

export const NextIntlClientProvider = LocaleProvider;

function useRequiredLocaleContext(): LocaleContextValue {
  const value = useContext(LocaleContext);
  if (!value) {
    throw new Error("Locale context missing. Wrap components inside LocaleProvider.");
  }
  return value;
}

export function useLocale(): Locale {
  return useRequiredLocaleContext().locale;
}

export function useTranslations(namespace?: string): Translator {
  const { messages } = useRequiredLocaleContext();
  return useMemo(
    () => createTranslator(messages, namespace),
    [messages, namespace]
  );
}
