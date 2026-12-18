export type TranslationValues = Record<
  string,
  string | number | boolean | null | undefined
>;

const PLURAL_LOCALE_MAP: Record<string, string> = {
  zh: "zh-CN",
  "zh-hant": "zh-TW",
  en: "en-US",
  ja: "ja-JP",
  de: "de-DE",
  fr: "fr-FR",
};

export function toPluralLocale(locale?: string): string {
  const normalized = locale?.trim().toLowerCase() ?? "";
  return PLURAL_LOCALE_MAP[normalized] ?? "en-US";
}

const pluralRulesCache = new Map<string, Intl.PluralRules>();

function getPluralRules(locale?: string): Intl.PluralRules {
  const bcp47 = toPluralLocale(locale);
  let rules = pluralRulesCache.get(bcp47);
  if (!rules) {
    rules = new Intl.PluralRules(bcp47);
    pluralRulesCache.set(bcp47, rules);
  }
  return rules;
}

function getByPath(source: unknown, path: string) {
  if (!path) return source;
  if (source == null) return undefined;

  return path
    .split(".")
    .reduce<unknown>(
      (acc, segment) =>
        acc != null && typeof acc === "object"
          ? (acc as Record<string, unknown>)[segment]
          : undefined,
      source
    );
}

function findMatchingBrace(text: string, openIndex: number): number {
  let depth = 0;
  for (let i = openIndex; i < text.length; i++) {
    if (text[i] === "{") depth++;
    else if (text[i] === "}") {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function parsePluralForms(body: string): Map<string, string> {
  const forms = new Map<string, string>();
  let i = 0;
  while (i < body.length) {
    while (i < body.length && /\s/.test(body[i])) i++;
    if (i >= body.length) break;

    const keyStart = i;
    while (i < body.length && !/\s|\{/.test(body[i])) i++;
    const formKey = body.slice(keyStart, i);

    while (i < body.length && /\s/.test(body[i])) i++;
    if (i >= body.length || body[i] !== "{") break;

    const closeIdx = findMatchingBrace(body, i);
    if (closeIdx === -1) break;

    forms.set(formKey, body.slice(i + 1, closeIdx));
    i = closeIdx + 1;
  }
  return forms;
}

function resolvePluralBlock(
  varName: string,
  pluralBody: string,
  values: TranslationValues,
  locale?: string
): string | null {
  const raw = values[varName];
  if (raw == null) return null;
  const num = Number(raw);
  if (!Number.isFinite(num)) return null;

  const forms = parsePluralForms(pluralBody);
  const exactKey = `=${num}`;
  const category = getPluralRules(locale).select(num);
  const template =
    forms.get(exactKey) ?? forms.get(category) ?? forms.get("other");

  if (template == null) return null;
  return interpolate(template.replace(/#/g, String(num)), values, locale);
}

function interpolate(
  message: string,
  values?: TranslationValues,
  locale?: string
): string {
  if (!values) return message;

  let result = "";
  let i = 0;
  while (i < message.length) {
    const openIdx = message.indexOf("{", i);
    if (openIdx === -1) {
      result += message.slice(i);
      break;
    }

    result += message.slice(i, openIdx);
    const closeIdx = findMatchingBrace(message, openIdx);
    if (closeIdx === -1) {
      result += message.slice(openIdx);
      break;
    }

    const inner = message.slice(openIdx + 1, closeIdx);
    const pluralMatch = inner.match(/^(\w+)\s*,\s*plural\s*,([\s\S]*)$/);
    if (pluralMatch) {
      const resolved = resolvePluralBlock(
        pluralMatch[1],
        pluralMatch[2],
        values,
        locale
      );
      result += resolved ?? message.slice(openIdx, closeIdx + 1);
    } else if (/^\w+$/.test(inner)) {
      const value = values[inner];
      result += value == null ? `{${inner}}` : String(value);
    } else {
      result += message.slice(openIdx, closeIdx + 1);
    }

    i = closeIdx + 1;
  }

  return result;
}

export type Translator = ((key: string, values?: TranslationValues) => string) & {
  raw: (key: string) => unknown;
};

export function createTranslator(
  messages: Record<string, unknown>,
  namespace?: string,
  fallbackMessages?: Record<string, unknown>,
  locale?: string
): Translator {
  const scopedSource =
    (namespace ? getByPath(messages, namespace) : messages) ?? {};
  const fallbackSource = fallbackMessages
    ? (namespace ? getByPath(fallbackMessages, namespace) : fallbackMessages) ?? {}
    : undefined;

  const translate = ((key: string, values?: TranslationValues) => {
    let value = getByPath(scopedSource, key);
    if (value == null && fallbackSource) {
      value = getByPath(fallbackSource, key);
    }

    if (typeof value === "string") {
      return interpolate(value, values, locale);
    }

    if (value == null) {
      return key;
    }

    return String(value);
  }) as Translator;

  translate.raw = (key: string) => {
    const value = getByPath(scopedSource, key);
    if (value != null) return value;
    return fallbackSource ? getByPath(fallbackSource, key) : undefined;
  };

  return translate;
}

