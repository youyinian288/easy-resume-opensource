import assert from "node:assert/strict";
import test from "node:test";
import { initialResumeStateJp } from "../src/config/regionalResumeData";
import {
  buildJapaneseExportFileName,
  calculateJapaneseEducationTimeline,
  calculateJapaneseTenure,
  formatJapaneseFullDate,
  formatJapanesePeriod,
  formatJapaneseYearLabel,
  lookupJapanesePostalCode,
  maskSensitiveJapaneseText,
  runJapaneseResumeAudit,
  unmaskSensitiveText,
} from "../src/lib/jpHelpers";
import {
  buildApplicationEmailTemplate,
  buildDefaultSofujoFromResume,
} from "../src/utils/sofujo";
import type { ResumeData } from "../src/types/resume";

test("Japanese era (Wareki) and Seireki conversion handles imperial era boundaries accurately", () => {
  assert.equal(formatJapaneseYearLabel(2019, 4, "wareki"), "平成31");
  assert.equal(formatJapaneseYearLabel(2019, 5, "wareki"), "令和元");
  assert.equal(formatJapaneseYearLabel(2026, 12, "wareki"), "令和8");
  assert.equal(formatJapaneseYearLabel(1989, 1, "wareki", 7), "昭和64");
  assert.equal(formatJapaneseYearLabel(1989, 1, "wareki", 8), "平成元");
  assert.equal(formatJapaneseFullDate("2026-12-14", "wareki"), "令和8年12月14日");
  assert.equal(formatJapaneseFullDate("2026-12-14", "seireki"), "2026年12月14日");
  assert.equal(
    formatJapanesePeriod("2021-04 - 現在", "wareki"),
    "令和3年4月 ～ 現在"
  );
});

test("Education timeline calculator respects 早生まれ (Jan 1 – Apr 1) and ronin/repeat adjustments", () => {
  // Born Apr 1, 2000 -> 早生まれ: enters elementary in 2006, HS in 2015, University in 2018-04 to 2022-03
  const haya = calculateJapaneseEducationTimeline("2000-04-01", {
    finalLevel: "university4",
    referenceYear: 2026,
  });
  assert.equal(haya.length, 2);
  assert.equal(haya[0].startDate, "2015-04");
  assert.equal(haya[0].endDate, "2018-03");
  assert.equal(haya[1].startDate, "2018-04");
  assert.equal(haya[1].endDate, "2022-03");
  assert.equal(haya[1].exitLabel, "卒業");

  // Born Apr 2, 2000 -> normal year: enters elementary in 2007, HS in 2016, +1 ronin -> Uni 2020-04
  const normal = calculateJapaneseEducationTimeline("2000-04-02", {
    finalLevel: "master2",
    roninYears: 1,
    repeatYears: 1,
    referenceYear: 2026,
  });
  assert.equal(normal.length, 3);
  assert.equal(normal[1].startDate, "2020-04");
  assert.equal(normal[1].endDate, "2025-03");
  assert.equal(normal[2].startDate, "2025-04");
  assert.equal(normal[2].endDate, "2027-03");
  assert.equal(normal[2].exitLabel, "修了見込み");
});

test("Offline Japanese postal code lookup fills address and hiragana furigana", () => {
  const shibuya = lookupJapanesePostalCode("150-0041");
  assert.ok(shibuya);
  assert.equal(shibuya.prefecture, "東京都");
  assert.equal(shibuya.city, "渋谷区");
  assert.equal(shibuya.fullKana, "とうきょうとしぶやく");

  const fallbackPref = lookupJapanesePostalCode("3900811");
  assert.ok(fallbackPref);
  assert.equal(fallbackPref.prefecture, "長野県");
  assert.equal(fallbackPref.prefectureKana, "ながのけん");
});

test("AI PII auto-masking masks name, contacts, and companies and cleanly unmasks them", () => {
  const sampleText =
    "佐藤 健太として株式会社ミライテックで開発を主導。連絡先は kenta.sato@example.jp / 090-1234-5678 です。";
  const masked = maskSensitiveJapaneseText(sampleText, initialResumeStateJp);
  assert.ok(!masked.maskedText.includes("佐藤 健太"));
  assert.ok(!masked.maskedText.includes("株式会社ミライテック"));
  assert.ok(!masked.maskedText.includes("kenta.sato@example.jp"));
  assert.ok(!masked.maskedText.includes("090-1234-5678"));
  assert.ok(masked.replacements.length >= 4);

  const restored = unmaskSensitiveText(masked.maskedText, masked.replacements);
  assert.equal(restored, sampleText);
});

test("Japanese pre-submission self-check flags abbreviations, calendar mixing, company mismatch, and MHLW violations", () => {
  const cleanAudit = runJapaneseResumeAudit(initialResumeStateJp);
  assert.ok(cleanAudit.score >= 90, `Expected high score, got ${cleanAudit.score}`);

  const flawed: ResumeData = structuredClone(initialResumeStateJp);
  flawed.basic.targetCompany = "株式会社アルファ";
  flawed.basic.motivation =
    "株式会社ベータの事業に共感し、2024年4月から令和7年まで勤務した経験を活かして貴社のさらなる発展に貢献し即戦力として貢献します。";
  flawed.experience[0].company = "(株)ミライテック";
  flawed.basic.birthPlace = "Augsburg";

  const flawedAudit = runJapaneseResumeAudit(flawed);
  const byId = Object.fromEntries(flawedAudit.checks.map((c) => [c.id, c]));
  assert.equal(byId.jpNoAbbreviatedCompany.status, "fail");
  assert.equal(byId.jpCalendarConsistency.status, "fail");
  assert.equal(byId.jpTargetCompanyMismatch.status, "fail");
  assert.equal(byId.jpMhlwCompliance.status, "fail");
  assert.equal(byId.jpNaturalWording.status, "warn");
});

test("Japanese export filename, tenure calculator, and Sofujo email builder produce polite business output", () => {
  const date = new Date(2026, 11, 14);
  assert.equal(
    buildJapaneseExportFileName(initialResumeStateJp, "rirekisho", date),
    "履歴書_佐藤健太_20261214"
  );
  assert.equal(
    buildJapaneseExportFileName(initialResumeStateJp, "shokumukeirekisho", date),
    "職務経歴書_佐藤健太_20261214"
  );
  assert.equal(calculateJapaneseTenure("2018-04 - 2021-03"), "3年");

  const sofujo = buildDefaultSofujoFromResume(initialResumeStateJp);
  const email = buildApplicationEmailTemplate(sofujo);
  assert.match(email.subject, /佐藤 健太/);
  assert.match(email.body, /履歴書/);
  assert.match(email.body, /職務経歴書/);
});
