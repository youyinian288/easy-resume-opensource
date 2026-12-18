import assert from "node:assert/strict";
import test from "node:test";
import {
  getSampleResumeForTemplateAndLocale,
  initialResumeStateDe,
  initialResumeStateFr,
  initialResumeStateJp,
} from "../src/config/regionalResumeData";
import { initialResumeStateEn } from "../src/config/initialResumeData";
import {
  calculateJapaneseTenure,
  formatJapanesePeriod,
  maskSensitiveJapaneseText,
  runJapaneseResumeAudit,
  unmaskSensitiveText,
} from "../src/lib/jpHelpers";
import { getClassicContacts } from "../src/lib/classicContacts";
import {
  buildApplicationEmailTemplate,
  buildDefaultSofujoFromResume,
} from "../src/utils/sofujo";
import { replacePhotoBackgroundPixels } from "../src/components/shared/IdPhotoCropper";
import type { RegionalComplianceMode, ResumeData } from "../src/types/resume";

test("formatJapanesePeriod passes day to era conversion across Showa/Heisei boundary", () => {
  assert.equal(formatJapanesePeriod("1989-01-08", "wareki"), "平成元年1月");
  assert.equal(formatJapanesePeriod("1989-01-07", "wareki"), "昭和64年1月");
  assert.equal(
    formatJapanesePeriod("1989-01-08 - 2019-05-01", "wareki"),
    "平成元年1月 ～ 令和元年5月"
  );
});

test("runJapaneseResumeAudit catches free-text calendar mismatches against jpCalendarMode", () => {
  const warekiResume: ResumeData = structuredClone(initialResumeStateJp);
  warekiResume.globalSettings.jpCalendarMode = "wareki";
  warekiResume.basic.motivation =
    "2024年より主力プロダクトのアーキテクチャ設計を担当し、品質改善を主導してまいりました。";

  const warekiAudit = runJapaneseResumeAudit(warekiResume);
  const warekiCalendar = warekiAudit.checks.find(
    (c) => c.id === "jpCalendarConsistency"
  );
  assert.equal(warekiCalendar?.status, "fail");

  // Matching wareki text in wareki mode passes
  warekiResume.basic.motivation =
    "令和6年より主力プロダクトのアーキテクチャ設計を担当し、品質改善を主導してまいりました。";
  const warekiPass = runJapaneseResumeAudit(warekiResume).checks.find(
    (c) => c.id === "jpCalendarConsistency"
  );
  assert.equal(warekiPass?.status, "pass");

  // Wareki text in seireki mode fails
  const seirekiResume: ResumeData = structuredClone(initialResumeStateJp);
  seirekiResume.globalSettings.jpCalendarMode = "seireki";
  seirekiResume.basic.motivation =
    "令和6年より主力プロダクトのアーキテクチャ設計を担当し、品質改善を主導してまいりました。";
  const seirekiFail = runJapaneseResumeAudit(seirekiResume).checks.find(
    (c) => c.id === "jpCalendarConsistency"
  );
  assert.equal(seirekiFail?.status, "fail");
});

test("maskSensitiveJapaneseText separates spaced/unspaced names and applies word boundaries to ASCII short companies", () => {
  const resume: Pick<ResumeData, "basic" | "experience"> = {
    basic: {
      ...structuredClone(initialResumeStateJp.basic),
      name: "佐藤 健太",
      targetCompany: "AI",
    },
    experience: [
      {
        id: "e1",
        company: "Go",
        position: "Engineer",
        date: "2022-04 - 現在",
        details: "",
        visible: true,
      },
    ],
  };

  const text =
    "佐藤 健太（ポートフォリオ: https://example.com/佐藤健太）はGoogleとGolangで働き、GoとAIの社内基盤を構築した。MAIN処理は維持。";
  const masked = maskSensitiveJapaneseText(text, resume);

  // Spaced vs unspaced name get distinct tokens
  assert.ok(masked.maskedText.includes("[氏名]"));
  assert.ok(masked.maskedText.includes("[氏名_連結]"));
  assert.ok(!masked.maskedText.includes("佐藤 健太"));
  assert.ok(!masked.maskedText.includes("佐藤健太"));

  // Word boundaries prevent corrupting Google / Golang / MAIN while still masking standalone Go and AI
  assert.ok(masked.maskedText.includes("Google"));
  assert.ok(masked.maskedText.includes("Golang"));
  assert.ok(masked.maskedText.includes("MAIN"));
  assert.ok(masked.maskedText.includes("[企業A]"));
  assert.ok(masked.maskedText.includes("[応募先企業]"));

  // Round-trip unmask restores exact original text without corrupting URL
  const restored = unmaskSensitiveText(masked.maskedText, masked.replacements);
  assert.equal(restored, text);
});

test("getClassicContacts hides sensitive contact fields across all English regional compliance modes", () => {
  const basic = {
    ...structuredClone(initialResumeStateEn.basic),
    birthDate: "1995-04-12",
    employementStatus: "Actively Looking",
    workAuthorization: "Authorized to work without sponsorship",
    fieldOrder: [
      { id: "name", key: "name" as const, label: "Name", visible: true },
      { id: "title", key: "title" as const, label: "Title", visible: true },
      { id: "email", key: "email" as const, label: "Email", visible: true },
      { id: "birthDate", key: "birthDate" as const, label: "Birth Date", visible: true },
      {
        id: "employementStatus",
        key: "employementStatus" as const,
        label: "Status",
        visible: true,
      },
    ],
  };

  const englishModes: RegionalComplianceMode[] = [
    "us-ats",
    "sg-resume",
    "ca-resume",
    "uk-cv",
    "au-resume",
  ];

  for (const mode of englishModes) {
    const contacts = getClassicContacts(basic, "en", "short-month", undefined, mode);
    const keys = contacts.map((c) => c.key);
    assert.ok(keys.includes("email"), `${mode} should keep email`);
    assert.ok(
      keys.includes("workAuthorization"),
      `${mode} should include workAuthorization`
    );
    assert.ok(!keys.includes("birthDate"), `${mode} should hide birthDate`);
    assert.ok(
      !keys.includes("employementStatus"),
      `${mode} should hide employementStatus`
    );
  }

  // Standard mode keeps birthDate & employementStatus when visible
  const stdContacts = getClassicContacts(basic, "en", "YYYY/MM", undefined, "standard");
  const stdKeys = stdContacts.map((c) => c.key);
  assert.ok(stdKeys.includes("birthDate"));
  assert.ok(stdKeys.includes("employementStatus"));
});

test("buildDefaultSofujoFromResume avoids SSR Date mismatch on null and consumes coverLetter fields", () => {
  const ssrDefault = buildDefaultSofujoFromResume(null);
  assert.equal(ssrDefault.dateText, "");

  const explicitDate = buildDefaultSofujoFromResume(null, new Date(2026, 11, 14));
  assert.equal(explicitDate.dateText, "2026年12月14日");

  const customized: ResumeData = structuredClone(initialResumeStateJp);
  customized.basic.submissionDate = "2026-12-14";
  customized.basic.coverLetterSubject = "シニアiOSエンジニア職 応募書類の送付";
  customized.basic.coverLetterSalutation = "開発本部 採用ご担当者様";
  customized.basic.coverLetterContent =
    "SwiftUI刷新の経験を活かし、貴社モバイル基盤の品質向上に貢献したく応募いたしました。";

  const sofujo = buildDefaultSofujoFromResume(customized);
  assert.equal(sofujo.dateText, "2026年12月14日");
  assert.equal(sofujo.subject, "シニアiOSエンジニア職 応募書類の送付");
  assert.equal(sofujo.recipientDepartment, "開発本部 採用ご担当者様");
  assert.equal(
    sofujo.bodyHighlight,
    "SwiftUI刷新の経験を活かし、貴社モバイル基盤の品質向上に貢献したく応募いたしました。"
  );

  const email = buildApplicationEmailTemplate(sofujo);
  assert.equal(email.subject, "シニアiOSエンジニア職 応募書類の送付");
  assert.ok(email.body.includes("開発本部 採用ご担当者様"));
  assert.ok(email.body.includes("SwiftUI刷新の経験を活かし"));
});

test("replacePhotoBackgroundPixels flood-fills uniform border without altering contrasting center", () => {
  // 5x5 RGBA image: gray border (#cccccc), dark blue center pixel (2,2) (#1e3a8a)
  const w = 5;
  const h = 5;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    data[i * 4] = 204;
    data[i * 4 + 1] = 204;
    data[i * 4 + 2] = 204;
    data[i * 4 + 3] = 255;
  }
  const centerIdx = (2 * w + 2) * 4;
  data[centerIdx] = 30;
  data[centerIdx + 1] = 58;
  data[centerIdx + 2] = 138;

  replacePhotoBackgroundPixels(data, w, h, "#dbeafe");

  // Border pixel (0,0) replaced with #dbeafe (219, 234, 254)
  assert.equal(data[0], 219);
  assert.equal(data[1], 234);
  assert.equal(data[2], 254);

  // Contrasting center subject pixel preserved
  assert.equal(data[centerIdx], 30);
  assert.equal(data[centerIdx + 1], 58);
  assert.equal(data[centerIdx + 2], 138);
});

test("calculateJapaneseTenure uses provided submission referenceDate for ongoing roles", () => {
  assert.equal(
    calculateJapaneseTenure("2021-04 - 現在", new Date(2024, 2, 15)),
    "3年"
  );
  assert.equal(
    calculateJapaneseTenure("2021-04 - 現在", new Date(2025, 8, 1)),
    "4年6ヶ月"
  );
});

test("getSampleResumeForTemplateAndLocale matches preview and creation across locales for general templates", () => {
  const jaClassic = getSampleResumeForTemplateAndLocale("classic", "ja");
  assert.equal(jaClassic.basic.name, initialResumeStateJp.basic.name);

  const deClassic = getSampleResumeForTemplateAndLocale("classic", "de");
  assert.equal(deClassic.basic.name, initialResumeStateDe.basic.name);

  const frClassic = getSampleResumeForTemplateAndLocale("classic", "fr");
  assert.equal(frClassic.basic.name, initialResumeStateFr.basic.name);

  // Regional templates always win regardless of UI locale
  const jpTemplateUnderEn = getSampleResumeForTemplateAndLocale("jp-rirekisho", "en");
  assert.equal(jpTemplateUnderEn.basic.name, initialResumeStateJp.basic.name);
});
