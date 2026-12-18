import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { appLocales } from "../src/i18n/config";
import { getDefaultFieldOrder } from "../src/config/constants";
import { formatDateString } from "../src/lib/utils";
import { getPublicationPaperLabels, getPublicationStatusLabel } from "../src/lib/publication";

function flatten(obj: unknown, prefix = ""): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (Array.isArray(obj)) {
    obj.forEach((item, index) => {
      Object.assign(out, flatten(item, `${prefix}[${index}]`));
    });
  } else if (obj && typeof obj === "object") {
    for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
      const next = prefix ? `${prefix}.${key}` : key;
      Object.assign(out, flatten(value, next));
    }
  } else if (prefix) {
    out[prefix] = obj;
  }
  return out;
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

function extractPlaceholders(text: string): string[] {
  const vars = new Set<string>();
  const collect = (input: string) => {
    let i = 0;
    while (i < input.length) {
      const openIdx = input.indexOf("{", i);
      if (openIdx === -1) break;
      const closeIdx = findMatchingBrace(input, openIdx);
      if (closeIdx === -1) break;
      const inner = input.slice(openIdx + 1, closeIdx);
      const pluralMatch = inner.match(/^(\w+)\s*,\s*plural\s*,([\s\S]*)$/);
      if (pluralMatch) {
        vars.add(pluralMatch[1]);
        const body = pluralMatch[2];
        let j = 0;
        while (j < body.length) {
          const bOpen = body.indexOf("{", j);
          if (bOpen === -1) break;
          const bClose = findMatchingBrace(body, bOpen);
          if (bClose === -1) break;
          collect(body.slice(bOpen + 1, bClose));
          j = bClose + 1;
        }
      } else if (/^\w+$/.test(inner)) {
        vars.add(inner);
      }
      i = closeIdx + 1;
    }
  };
  collect(text);
  return Array.from(vars).sort();
}

test("all 6 locale JSON bundles have identical leaf keys, non-empty values, and matching placeholders", () => {
  const bundles = Object.fromEntries(
    appLocales.map((locale) => {
      const raw = readFileSync(
        resolve(process.cwd(), `src/i18n/locales/${locale}.json`),
        "utf8",
      );
      return [locale, flatten(JSON.parse(raw))];
    }),
  ) as Record<(typeof appLocales)[number], Record<string, unknown>>;

  const enKeys = Object.keys(bundles.en).sort();
  assert.ok(enKeys.length > 1200, `Unexpected small en bundle: ${enKeys.length}`);

  for (const locale of appLocales) {
    const locMap = bundles[locale];
    const locKeys = Object.keys(locMap).sort();
    assert.deepEqual(locKeys, enKeys, `Key mismatch for locale ${locale}`);

    assert.ok(
      typeof locMap["photoConfig.upload.error"] === "string" &&
        (locMap["photoConfig.upload.error"] as string).length > 0,
      `${locale}: missing photoConfig.upload.error`,
    );

    for (const key of enKeys) {
      const value = locMap[key];
      assert.equal(typeof value, "string", `${locale}.${key} must be a string`);
      assert.ok((value as string).trim().length > 0, `${locale}.${key} must not be empty`);

      const enPlaceholders = extractPlaceholders(bundles.en[key] as string);
      const locPlaceholders = extractPlaceholders(value as string);
      assert.deepEqual(
        locPlaceholders,
        enPlaceholders,
        `${locale}.${key} placeholder mismatch`,
      );
    }
  }
});

test("formatDateString('short-month') formats cleanly across all 6 locales", () => {
  assert.equal(formatDateString("2024-06", "zh", "short-month"), "2024年06月");
  assert.equal(formatDateString("2024-06", "zh-hant", "short-month"), "2024年06月");
  assert.equal(formatDateString("2024-06", "ja", "short-month"), "2024年6月");
  assert.equal(formatDateString("2024-06", "en", "short-month"), "Jun 2024");

  const deFormatted = formatDateString("2024-06", "de", "short-month");
  assert.match(deFormatted, /2024/);
  assert.doesNotMatch(deFormatted, /^Jun 2024$/);

  const frFormatted = formatDateString("2024-06", "fr", "short-month");
  assert.match(frFormatted, /2024/);
  assert.match(frFormatted.toLowerCase(), /juin/);
});

test("getDefaultFieldOrder and publication labels adapt cleanly to all 6 locales", () => {
  const nameLabels = new Set(appLocales.map((locale) => getDefaultFieldOrder(locale)[0]?.label));
  assert.ok(nameLabels.has("姓名"));
  assert.ok(nameLabels.has("Name"));
  assert.ok(nameLabels.has("氏名"));
  assert.ok(nameLabels.has("Nom"));

  const enOrder = getDefaultFieldOrder("en");
  assert.equal(enOrder.find((f) => f.key === "birthDate")?.visible, false);
  assert.equal(enOrder.find((f) => f.key === "employementStatus")?.visible, false);

  assert.equal(getPublicationStatusLabel("published", "ja"), "発表済み");
  assert.equal(getPublicationStatusLabel("published", "de"), "Veröffentlicht");
  assert.equal(getPublicationStatusLabel("published", "fr"), "Publié");
  assert.equal(getPublicationStatusLabel("published", "zh-hant"), "已發表");

  assert.equal(getPublicationPaperLabels("ja").paper, "論文リンク");
  assert.equal(getPublicationPaperLabels("de").paper, "Publikation");
  assert.equal(getPublicationPaperLabels("fr").paper, "Article");
});
