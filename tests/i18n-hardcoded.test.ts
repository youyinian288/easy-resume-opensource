import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { createTranslator } from "../src/i18n/compat/utils";
import { getPdfFontSources, normalizeFontFamily, resolveResumeLang } from "../src/utils/fonts";
import type { AppLocale } from "../src/i18n/config";

const ROOT = process.cwd();

function loadBundle(locale: AppLocale): Record<string, unknown> {
  return JSON.parse(
    readFileSync(resolve(ROOT, `src/i18n/locales/${locale}.json`), "utf8")
  ) as Record<string, unknown>;
}

test("ICU pluralization resolves singular/plural forms across all 6 locales", () => {
  const enT = createTranslator(loadBundle("en"), undefined, undefined, "en");
  assert.equal(enT("dashboard.settings.ai.workspace.modelCount", { count: 0 }), "0 models");
  assert.equal(enT("dashboard.settings.ai.workspace.modelCount", { count: 1 }), "1 model");
  assert.equal(enT("dashboard.settings.ai.workspace.modelCount", { count: 3 }), "3 models");
  assert.equal(enT("grammarCheck.found_issues", { count: 1 }), "Found 1 issue");
  assert.equal(enT("grammarCheck.found_issues", { count: 2 }), "Found 2 issues");
  assert.equal(
    enT("dashboard.pro.syncSuccess", { pulled: 1, pushed: 2 }),
    "Cloud sync complete: pulled 1 update, pushed 2 resumes"
  );

  const deT = createTranslator(loadBundle("de"), undefined, undefined, "de");
  assert.equal(deT("dashboard.settings.ai.workspace.modelCount", { count: 1 }), "1 Modell");
  assert.equal(deT("dashboard.settings.ai.workspace.modelCount", { count: 2 }), "2 Modelle");
  assert.equal(deT("grammarCheck.found_issues", { count: 1 }), "1 Problem gefunden");
  assert.equal(deT("grammarCheck.found_issues", { count: 4 }), "4 Probleme gefunden");

  // French CLDR treats 0 and 1 as "one"
  const frT = createTranslator(loadBundle("fr"), undefined, undefined, "fr");
  assert.equal(frT("dashboard.settings.ai.workspace.modelCount", { count: 1 }), "1 modèle");
  assert.equal(frT("dashboard.settings.ai.workspace.modelCount", { count: 2 }), "2 modèles");
  assert.equal(frT("grammarCheck.found_issues", { count: 1 }), "1 problème trouvé");
  assert.equal(frT("grammarCheck.found_issues", { count: 3 }), "3 problèmes trouvés");

  const zhT = createTranslator(loadBundle("zh"), undefined, undefined, "zh");
  assert.equal(zhT("dashboard.settings.ai.workspace.modelCount", { count: 1 }), "1 个模型");

  const zhHantT = createTranslator(loadBundle("zh-hant"), undefined, undefined, "zh-hant");
  assert.equal(zhHantT("dashboard.settings.ai.workspace.modelCount", { count: 1 }), "1 個模型");

  const jaT = createTranslator(loadBundle("ja"), undefined, undefined, "ja");
  assert.equal(jaT("dashboard.settings.ai.workspace.modelCount", { count: 1 }), "1 モデル");
});

test("resolveResumeLang and normalizeFontFamily apply TC/JP typography and preserve serif round-trip", () => {
  assert.equal(resolveResumeLang({ templateId: "jp-rirekisho", locale: "en" }), "ja");
  assert.equal(resolveResumeLang({ complianceMode: "jp-jis", locale: "zh" }), "ja");
  assert.equal(resolveResumeLang({ templateId: "de-lebenslauf", locale: "en" }), "de");
  assert.equal(resolveResumeLang({ templateId: "fr-cv", locale: "en" }), "fr");
  assert.equal(resolveResumeLang({ locale: "zh-hant" }), "zh-Hant");
  assert.equal(resolveResumeLang({ locale: "zh" }), "zh-Hans");

  const jaSans = normalizeFontFamily(undefined, "ja");
  assert.match(jaSans, /Hiragino Kaku Gothic ProN/);
  assert.match(jaSans, /Noto Sans JP/);

  const serifBase = '"Source Han Serif SC", "Noto Serif SC", serif';
  const jaSerif = normalizeFontFamily(serifBase, "ja");
  assert.match(jaSerif, /Hiragino Mincho ProN/);
  assert.match(jaSerif, /Noto Serif JP/);

  const tcSans = normalizeFontFamily(undefined, "zh-Hant");
  assert.match(tcSans, /PingFang TC/);
  assert.match(tcSans, /Noto Sans TC/);

  const tcSerif = normalizeFontFamily(serifBase, "zh-Hant");
  assert.match(tcSerif, /Noto Serif TC/);

  // Round-trip: passing localized stack back into getPdfFontSources must keep Source Han Serif SC
  const roundTrippedSources = getPdfFontSources(jaSerif);
  assert.equal(roundTrippedSources[0]?.family, "Source Han Serif SC");
});

function walkTsFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkTsFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function stripNonUiNoise(source: string): string {
  return source
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|\s)\/\/.*$/gm, "")
    .replace(/\bconsole\.(?:log|warn|error|info|debug)\([\s\S]*?\);/g, "");
}

const ALLOWED_CJK_FILES = new Set([
  // Fixed Japanese JIS specification headings/labels
  "src/components/templates/jp-rirekisho/index.tsx",
  "src/components/templates/jp-rirekisho/config.ts",
  "src/components/templates/jp-shokumukeirekisho/index.tsx",
  "src/components/templates/jp-shokumukeirekisho/config.ts",
  // Legacy template config labels
  "src/components/templates/classic/config.ts",
  "src/components/templates/creative/config.ts",
  "src/components/templates/editorial/config.ts",
  "src/components/templates/elegant/config.ts",
  "src/components/templates/left-right/config.ts",
  "src/components/templates/minimalist/config.ts",
  "src/components/templates/modern/config.ts",
  "src/components/templates/swiss/config.ts",
  "src/components/templates/timeline/config.ts",
  // Bilingual (zh/en) SEO hub views, walkthroughs, and route metadata
  "src/components/home/SeoPages.tsx",
  "src/components/home/SeoRoleExamplePage.tsx",
  "src/components/home/SeoSolutionPages.tsx",
  "src/components/home/SeoWalkthrough.tsx",
  "src/routes/$locale.index.tsx",
  "src/routes/$locale.about.tsx",
  "src/routes/$locale.templates.index.tsx",
  "src/routes/$locale.templates.$slug.tsx",
  "src/routes/$locale.features.index.tsx",
  "src/routes/$locale.features.$slug.tsx",
  "src/routes/$locale.guides.index.tsx",
  "src/routes/$locale.guides.$slug.tsx",
]);

test("UI components and app routes contain no unexpected hardcoded CJK strings", () => {
  const offenders: string[] = [];

  for (const dir of ["src/components", "src/routes"]) {
    for (const filePath of walkTsFiles(resolve(ROOT, dir))) {
      const rel = relative(ROOT, filePath).replace(/\\/g, "/");
      if (ALLOWED_CJK_FILES.has(rel)) continue;

      const cleaned = stripNonUiNoise(readFileSync(filePath, "utf8"));
      if (/[\u4e00-\u9fff]/.test(cleaned)) {
        offenders.push(rel);
      }
    }
  }

  assert.deepEqual(
    offenders,
    [],
    `Unexpected hardcoded CJK characters found in: ${offenders.join(", ")}`
  );
});
