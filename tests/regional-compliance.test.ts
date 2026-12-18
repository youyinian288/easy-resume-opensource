import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_TEMPLATES } from "../src/config";
import { DEFAULT_FIELD_ORDER } from "../src/config/constants";
import { initialResumeState } from "../src/config/initialResumeData";
import {
  buildRegionalCompliancePatch,
  calculateAge,
  defaultComplianceModeForLocale,
  defaultRegionFilterForLocale,
  defaultTemplateIdForLocale,
  formatFrenchDate,
  formatGermanDate,
  formatJapaneseWarekiDate,
  formatRegionalPeriod,
  getPrioritizedTemplates,
  getTemplateI18nKey,
  resolveComplianceMode,
  stripHtmlToLines,
} from "../src/lib/regionalCompliance";
import { detectAppLocaleFromAcceptLanguage } from "../src/i18n/runtime";
import { createTranslator } from "../src/i18n/compat/utils";
import zhMessages from "../src/i18n/locales/zh.json";
import zhHantMessages from "../src/i18n/locales/zh-hant.json";
import enMessages from "../src/i18n/locales/en.json";
import jaMessages from "../src/i18n/locales/ja.json";
import deMessages from "../src/i18n/locales/de.json";
import frMessages from "../src/i18n/locales/fr.json";
import { createTemplatePreviewData, getTemplateById } from "../src/lib/templatePreview";
import { parseAndNormalizeResumeJson } from "../src/utils/resumeJsonImport";
import type { ResumeData } from "../src/types/resume";

test("all 5 regional compliance modes patch field visibility, paper size, and 3:4 photo cleanly", () => {
  const base: ResumeData = {
    ...(structuredClone(initialResumeState) as unknown as ResumeData),
    id: "regional-patch-test",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    templateId: "classic",
  };

  for (const mode of ["jp-jis", "de-din", "fr-cv"] as const) {
    const patch = buildRegionalCompliancePatch(base, mode, DEFAULT_FIELD_ORDER);
    assert.equal(patch.globalSettings.complianceMode, mode);
    assert.equal(patch.globalSettings.pageSize, "A4");
    assert.equal(
      patch.globalSettings.dateFormat,
      mode === "jp-jis" ? "YYYY/MM" : "MM/YYYY"
    );
    assert.equal(patch.basic.photoConfig?.visible, true);
    assert.equal(patch.basic.photoConfig?.aspectRatio, "3:4");
    assert.equal(patch.basic.photoConfig?.width, 90);
    assert.equal(patch.basic.photoConfig?.height, 120);
    assert.equal(
      patch.basic.fieldOrder?.find((f) => f.key === "birthDate")?.visible,
      true
    );
    assert.equal(
      patch.basic.fieldOrder?.find((f) => f.key === "employementStatus")?.visible,
      false
    );
  }

  const usPatch = buildRegionalCompliancePatch(base, "us-ats", DEFAULT_FIELD_ORDER);
  assert.equal(usPatch.globalSettings.complianceMode, "us-ats");
  assert.equal(usPatch.globalSettings.pageSize, "LETTER");
  assert.equal(usPatch.globalSettings.dateFormat, "short-month");
  assert.equal(usPatch.basic.photoConfig?.visible, false);

  const stdPatch = buildRegionalCompliancePatch(base, "standard", DEFAULT_FIELD_ORDER);
  assert.equal(stdPatch.globalSettings.complianceMode, "standard");
  assert.equal(stdPatch.globalSettings.pageSize, "A4");
  assert.equal(
    stdPatch.basic.fieldOrder?.find((f) => f.key === "employementStatus")?.visible,
    true
  );

  // resolveComplianceMode respects explicit setting and otherwise infers from template prefix
  assert.equal(
    resolveComplianceMode({
      basic: base.basic,
      globalSettings: {},
      templateId: "fr-cv",
    }),
    "fr-cv"
  );
  assert.equal(
    resolveComplianceMode({
      basic: base.basic,
      globalSettings: { complianceMode: "jp-jis" },
      templateId: "classic",
    }),
    "jp-jis"
  );
});

test("DEFAULT_TEMPLATES registers all 17 templates and prioritizes matching regional templates", () => {
  assert.equal(DEFAULT_TEMPLATES.length, 17);
  assert.equal(getTemplateI18nKey("left-right"), "leftRight");
  assert.equal(getTemplateI18nKey("jp-rirekisho"), "jpRirekisho");
  assert.equal(getTemplateI18nKey("de-lebenslauf"), "deLebenslauf");
  assert.equal(getTemplateI18nKey("fr-lettre-motivation"), "frLettreMotivation");

  const jpOrdered = getPrioritizedTemplates(DEFAULT_TEMPLATES, "jp-jis");
  assert.deepEqual(
    jpOrdered.slice(0, 2).map((t) => t.id),
    ["jp-rirekisho", "jp-shokumukeirekisho"]
  );
  assert.equal(DEFAULT_TEMPLATES[0].id, "classic", "original order stays untouched");

  const deOrdered = getPrioritizedTemplates(DEFAULT_TEMPLATES, "de-din");
  assert.deepEqual(
    deOrdered.slice(0, 2).map((t) => t.id),
    ["de-lebenslauf", "de-anschreiben"]
  );

  const frOrdered = getPrioritizedTemplates(DEFAULT_TEMPLATES, "fr-cv");
  assert.deepEqual(
    frOrdered.slice(0, 2).map((t) => t.id),
    ["fr-cv", "fr-lettre-motivation"]
  );
});

test("regional date formatters, periods, and preview samples render authentic content", () => {
  assert.equal(formatJapaneseWarekiDate("1995-04-12"), "平成7年4月12日");
  assert.equal(formatJapaneseWarekiDate("2019-05-01"), "令和元年5月1日");
  assert.equal(
    calculateAge("1995-04-12", new Date(2026, 11, 5)),
    31
  );
  assert.equal(formatGermanDate("1993-08-21"), "21.08.1993");
  assert.equal(formatFrenchDate("1998-05-14"), "14/05/1998");
  assert.equal(formatRegionalPeriod("2022-07 - Present", "de"), "07/2022 – heute");
  assert.equal(formatRegionalPeriod("2020-09 - Present", "fr"), "09/2020 – Présent");
  assert.equal(formatRegionalPeriod("2021-04 - 現在", "jp"), "2021年4月 – 現在");

  assert.deepEqual(
    stripHtmlToLines("<ul><li>• First point</li><li>Second point</li></ul>"),
    ["First point", "Second point"]
  );

  const jpPreview = createTemplatePreviewData(getTemplateById("jp-rirekisho"), "en");
  assert.equal(jpPreview.basic.name, "佐藤 健太");
  assert.equal(jpPreview.basic.furigana, "さとう けんた");
  assert.equal(jpPreview.globalSettings.pageSize, "A4");

  const dePreview = createTemplatePreviewData(getTemplateById("de-lebenslauf"), "zh");
  assert.equal(dePreview.basic.name, "Lukas Weber");
  assert.equal(dePreview.basic.birthPlace, "Augsburg");

  const frPreview = createTemplatePreviewData(getTemplateById("fr-cv"), "zh");
  assert.equal(frPreview.basic.name, "Camille Laurent");
  assert.equal(frPreview.basic.drivingLicense, "Permis B");
});

test("iOS native and Web JSON import preserves JP/DE/FR regional fields and complianceMode", () => {
  const iosJpRaw = JSON.stringify({
    name: { id: "name", value: "佐藤 健太" },
    furigana: { id: "furigana", value: "サトウ ケンタ" },
    nearestStation: { id: "nearestStation", value: "渋谷駅" },
    commuteTime: { id: "commuteTime", value: "30分" },
    dependentsCount: { id: "dependentsCount", value: 1 },
    hasSpouse: { id: "hasSpouse", value: false },
  });
  const jpImported = parseAndNormalizeResumeJson(iosJpRaw, { locale: "zh" });
  assert.equal(jpImported.basic.furigana, "サトウ ケンタ");
  assert.equal(jpImported.basic.nearestStation, "渋谷駅");
  assert.equal(jpImported.basic.dependentsCount, "1");
  assert.equal(jpImported.basic.hasSpouse, "無");
  assert.equal(jpImported.globalSettings.complianceMode, "jp-jis");
  assert.equal(jpImported.globalSettings.pageSize, "A4");

  const iosFrRaw = JSON.stringify({
    name: { id: "name", value: "Camille Laurent" },
    drivingLicense: { id: "drivingLicense", value: "Permis B" },
    alternanceRhythm: { id: "alternanceRhythm", value: "3 sem. / 1 sem." },
  });
  const frImported = parseAndNormalizeResumeJson(iosFrRaw, { locale: "en" });
  assert.equal(frImported.basic.drivingLicense, "Permis B");
  assert.equal(frImported.basic.alternanceRhythm, "3 sem. / 1 sem.");
  assert.equal(frImported.globalSettings.complianceMode, "fr-cv");
  assert.equal(frImported.globalSettings.dateFormat, "MM/YYYY");

  const roundTripped = parseAndNormalizeResumeJson(JSON.stringify(frImported), {
    locale: "en",
    preserveId: true,
  });
  assert.equal(roundTripped.basic.drivingLicense, "Permis B");
  assert.equal(roundTripped.basic.alternanceRhythm, "3 sem. / 1 sem.");
  assert.equal(roundTripped.globalSettings.complianceMode, "fr-cv");
});

test("5-locale browser detection, language-driven defaults, and i18n bundles with English fallback", () => {
  assert.equal(detectAppLocaleFromAcceptLanguage("ja-JP,ja;q=0.9,en;q=0.8"), "ja");
  assert.equal(detectAppLocaleFromAcceptLanguage("de-AT,de;q=0.9"), "de");
  assert.equal(detectAppLocaleFromAcceptLanguage("fr-FR,fr;q=0.9,en;q=0.8"), "fr");
  assert.equal(detectAppLocaleFromAcceptLanguage("zh-TW,zh-Hant;q=0.9,en;q=0.8"), "zh-hant");
  assert.equal(detectAppLocaleFromAcceptLanguage("zh-HK,zh;q=0.9"), "zh-hant");
  assert.equal(detectAppLocaleFromAcceptLanguage("zh-CN,zh;q=0.9"), "zh");
  assert.equal(detectAppLocaleFromAcceptLanguage("en-US,en;q=0.9"), "en");

  assert.equal(defaultComplianceModeForLocale("ja"), "jp-jis");
  assert.equal(defaultComplianceModeForLocale("de"), "de-din");
  assert.equal(defaultComplianceModeForLocale("fr"), "fr-cv");
  assert.equal(defaultComplianceModeForLocale("en"), "us-ats");
  assert.equal(defaultComplianceModeForLocale("zh"), "standard");

  assert.equal(defaultTemplateIdForLocale("ja"), "jp-rirekisho");
  assert.equal(defaultTemplateIdForLocale("de"), "de-lebenslauf");
  assert.equal(defaultTemplateIdForLocale("fr"), "fr-cv");
  assert.equal(defaultTemplateIdForLocale("en"), "classic");

  assert.equal(defaultRegionFilterForLocale("ja"), "jp");
  assert.equal(defaultRegionFilterForLocale("de"), "de");
  assert.equal(defaultRegionFilterForLocale("fr"), "fr");
  assert.equal(defaultRegionFilterForLocale("zh"), "all");

  // Unset resume falls back to language default compliance mode
  const genericResume: ResumeData = {
    ...(structuredClone(initialResumeState) as unknown as ResumeData),
    id: "locale-fallback",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    templateId: "classic",
    globalSettings: {},
  };
  assert.equal(resolveComplianceMode(genericResume, "fr"), "fr-cv");
  assert.equal(resolveComplianceMode(genericResume, "de"), "de-din");
  assert.equal(resolveComplianceMode(genericResume, "ja"), "jp-jis");

  // Fallback translator resolves local keys and falls back cleanly to English when omitted
  const jaT = createTranslator(jaMessages, "workbench.basicPanel", enMessages);
  assert.equal(jaT("complianceMode.options.jp-jis"), "日本 JIS（履歴書・3:4 写真 / A4）");
  const partialT = createTranslator({ common: { edit: "Modifier" } }, "common", enMessages);
  assert.equal(partialT("edit"), "Modifier");
  assert.equal(partialT("dashboard"), "Dashboard");

  for (const [code, bundle] of [
    ["zh", zhMessages],
    ["zh-hant", zhHantMessages],
    ["en", enMessages],
    ["ja", jaMessages],
    ["de", deMessages],
    ["fr", frMessages],
  ] as const) {
    assert.ok(bundle.dashboard?.settings?.language?.ja, `${code}: missing ja lang label`);
    assert.ok(bundle.dashboard?.settings?.language?.de, `${code}: missing de lang label`);
    assert.ok(bundle.dashboard?.settings?.language?.fr, `${code}: missing fr lang label`);
    assert.ok(bundle.workbench?.basicPanel?.complianceMode?.options?.["jp-jis"], `${code}: missing jp-jis option`);
    assert.ok(bundle.workbench?.basicPanel?.regionalFields?.fields?.drivingLicense?.label, `${code}: missing drivingLicense`);
    assert.ok(bundle.pdfExport?.button?.exportPacket, `${code}: missing exportPacket`);
    assert.ok(bundle.dashboard?.templates?.jpRirekisho?.name, `${code}: missing jpRirekisho`);
    assert.ok(bundle.dashboard?.templates?.deLebenslauf?.name, `${code}: missing deLebenslauf`);
    assert.ok(bundle.dashboard?.templates?.frCv?.name, `${code}: missing frCv`);
  }
});
