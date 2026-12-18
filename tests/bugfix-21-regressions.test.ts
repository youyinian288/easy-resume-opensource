import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  createResumePersistence,
  RESUME_DOC_PREFIX,
  RESUME_INDEX_KEY,
  RESUME_STORAGE_KEY,
} from "../src/store/resumePersistence";
import { mergeResumeThreeWay } from "../src/store/multiTabMerge";
import { useResumeStore } from "../src/store/useResumeStore";
import {
  blankResumeStateEn,
  initialResumeStateEn,
} from "../src/config/initialResumeData";
import { initialResumeStateJp } from "../src/config/regionalResumeData";
import { DEFAULT_TEMPLATES } from "../src/components/templates/configs";
import { TEMPLATE_SEO_CATALOG } from "../src/config/seo-catalog";
import {
  hasNonEmptyWebContent,
  parseAndNormalizeResumeJson,
} from "../src/utils/resumeJsonImport";
import {
  buildAllResumesZipBlob,
  inspectAndRestoreResumesFromZipBuffer,
  planZipRestore,
} from "../src/utils/zipBackup";
import { createZipBytes, readZipEntries } from "../src/utils/zip";
import {
  reconstructLinesFromTokens,
  type PositionedToken,
} from "../src/utils/pdfTextExtract";
import { parseRawResumeTextToResume } from "../src/utils/docxImport";
import {
  buildReplaceMismatchedCompaniesPatch,
  findJapaneseTargetCompanyMismatches,
  lookupJapanesePostalCode,
  runJapaneseResumeAudit,
} from "../src/lib/jpHelpers";
import { getCustomFieldHref } from "../src/lib/customField";
import { getClassicContacts } from "../src/lib/classicContacts";
import { computeSpreadSlices } from "../src/pdf/spread";
import { runAtsAudit } from "../src/lib/atsAudit";
import { buildDefaultJapaneseCoverLetterParagraphs } from "../src/lib/coverLetter";
import { formatJapaneseFullDate } from "../src/lib/jpHelpers";
import { formatJapaneseWarekiDate } from "../src/lib/regionalCompliance";
import type { ResumeData } from "../src/types/resume";

test("BUG-01: multi-tab persistence detects external edits and 3-way merges non-overlapping fields without losing saved name", () => {
  const disk = new Map<string, string>();
  const local = {
    getItem: (k: string) => disk.get(k) ?? null,
    setItem: (k: string, v: string) => {
      disk.set(k, v);
    },
    removeItem: (k: string) => {
      disk.delete(k);
    },
  };

  const baseResume: ResumeData = {
    ...structuredClone(initialResumeStateEn),
    id: "r-multi",
    basic: {
      ...structuredClone(initialResumeStateEn.basic),
      name: "Original Name",
      title: "Original Title",
    },
  };

  // Seed initial state on disk
  disk.set(
    RESUME_INDEX_KEY,
    JSON.stringify({ ids: ["r-multi"], activeResumeId: "r-multi", version: 0 })
  );
  disk.set(RESUME_DOC_PREFIX + "r-multi", JSON.stringify(baseResume));

  const tabA = createResumePersistence<ResumeData>({
    getStorage: () => local,
    onError: () => {},
    debounceMs: 5,
  });
  let tabBConflicts = 0;
  const tabB = createResumePersistence<ResumeData>({
    getStorage: () => local,
    onError: () => {},
    debounceMs: 5,
    onExternalConflict: ({ base, disk: diskDoc, local: localDoc }) => {
      tabBConflicts += 1;
      const merged = mergeResumeThreeWay(base, diskDoc, localDoc);
      return merged.conflictingFields.length === 0
        ? { action: "write", value: merged.merged }
        : { action: "abort" };
    },
  });

  // Both tabs hydrate the same resume
  tabA.storage.getItem(RESUME_STORAGE_KEY);
  tabB.storage.getItem(RESUME_STORAGE_KEY);

  // Tab A edits name and saves
  const tabAEdited: ResumeData = {
    ...structuredClone(baseResume),
    basic: { ...structuredClone(baseResume.basic), name: "Alice Updated" },
    updatedAt: "2026-12-15T10:00:01.000Z",
  };
  tabA.storage.setItem(RESUME_STORAGE_KEY, {
    state: { resumes: { "r-multi": tabAEdited }, activeResumeId: "r-multi" },
    version: 0,
  });
  assert.equal(tabA.flush(), true);

  // Tab B (without refreshing) edits only title
  const tabBEdited: ResumeData = {
    ...structuredClone(baseResume),
    basic: { ...structuredClone(baseResume.basic), title: "Staff Engineer" },
    updatedAt: "2026-12-15T10:00:02.000Z",
  };
  tabB.storage.setItem(RESUME_STORAGE_KEY, {
    state: { resumes: { "r-multi": tabBEdited }, activeResumeId: "r-multi" },
    version: 0,
  });
  assert.equal(tabB.flush(), true);

  assert.equal(tabBConflicts, 1);
  const finalSaved = JSON.parse(disk.get(RESUME_DOC_PREFIX + "r-multi")!) as ResumeData;
  assert.equal(finalSaved.basic.name, "Alice Updated");
  assert.equal(finalSaved.basic.title, "Staff Engineer");

  // True conflict (both edit basic.name) must abort overwrite and preserve Tab A's saved value
  const tabAConflict: ResumeData = {
    ...structuredClone(finalSaved),
    basic: { ...structuredClone(finalSaved.basic), name: "Tab A Final" },
    updatedAt: "2026-12-15T10:00:03.000Z",
  };
  disk.set(RESUME_DOC_PREFIX + "r-multi", JSON.stringify(tabAConflict));

  const tabBConflictingEdit: ResumeData = {
    ...structuredClone(finalSaved),
    basic: { ...structuredClone(finalSaved.basic), name: "Tab B Stale Name" },
    updatedAt: "2026-12-15T10:00:04.000Z",
  };
  tabB.storage.setItem(RESUME_STORAGE_KEY, {
    state: { resumes: { "r-multi": tabBConflictingEdit }, activeResumeId: "r-multi" },
    version: 0,
  });
  assert.equal(tabB.flush(), true);
  const afterConflict = JSON.parse(disk.get(RESUME_DOC_PREFIX + "r-multi")!) as ResumeData;
  assert.equal(afterConflict.basic.name, "Tab A Final");
});

test("BUG-02: PDF token reconstruction and text parsing avoid email-as-name, preserve multiline name, phone, title, dates, and experience count", () => {
  // Simulate Classic PDF 2-column header where email row has higher Y than 2-line wrapped name
  const tokens: PositionedToken[] = [
    { str: "ethan.lin@example.com", x: 260, y: 745, width: 110, height: 10 },
    { str: "+1 (415) 555-0192", x: 420, y: 745, width: 95, height: 10 },
    { str: "Ethan Alexander", x: 24, y: 738, width: 170, height: 22.5 },
    { str: "San Francisco, CA", x: 260, y: 726, width: 90, height: 10 },
    { str: "linkedin.com/in/ethanlin", x: 420, y: 726, width: 110, height: 10 },
    { str: "Lin-Washington", x: 24, y: 710, width: 155, height: 22.5 },
    { str: "github.com/ethanlin", x: 260, y: 707, width: 95, height: 10 },
    { str: "Senior Software Engineer", x: 24, y: 690, width: 150, height: 13.5 },
    { str: "Work Experience", x: 24, y: 650, width: 110, height: 13.5 },
    { str: "Northstar Software", x: 24, y: 625, width: 100, height: 12 },
    { str: "Senior Backend Engineer", x: 220, y: 625, width: 120, height: 10.5 },
    { str: "Jul 2022 - Present", x: 470, y: 625, width: 95, height: 10.5 },
    { str: "• Built distributed tracing pipeline across 2022-2024 traffic spikes.", x: 30, y: 605, width: 320, height: 10.5 },
    { str: "CloudScale Labs", x: 24, y: 580, width: 90, height: 12 },
    { str: "Software Engineer", x: 220, y: 580, width: 95, height: 10.5 },
    { str: "Jul 2019 - Jun 2022", x: 470, y: 580, width: 95, height: 10.5 },
    { str: "• Improved API p99 latency by 42%.", x: 30, y: 560, width: 200, height: 10.5 },
  ];

  const { lines } = reconstructLinesFromTokens(tokens);
  const parsed = parseRawResumeTextToResume(lines.join("\n"), { locale: "en" });

  assert.equal(parsed.basic.name, "Ethan Alexander Lin-Washington");
  assert.equal(parsed.basic.title, "Senior Software Engineer");
  assert.equal(parsed.basic.email, "ethan.lin@example.com");
  assert.equal(parsed.basic.phone, "+1 (415) 555-0192");
  assert.equal(parsed.basic.location, "San Francisco, CA");
  assert.equal(parsed.experience.length, 2);
  assert.equal(parsed.experience[0].company, "Northstar Software");
  assert.equal(parsed.experience[0].position, "Senior Backend Engineer");
  assert.equal(parsed.experience[0].date, "Jul 2022 - Present");
  assert.equal(parsed.experience[1].company, "CloudScale Labs");
  assert.equal(parsed.experience[1].position, "Software Engineer");
  assert.equal(parsed.experience[1].date, "Jul 2019 - Jun 2022");
});

test("BUG-04: Japanese birthDate preserves month and day in both Seireki and Wareki formatting", () => {
  assert.equal(formatJapaneseFullDate("1996-04-12", "seireki"), "1996年4月12日");
  assert.equal(formatJapaneseFullDate("1996-04-12", "wareki"), "平成8年4月12日");
  assert.equal(formatJapaneseWarekiDate("1996-04-12"), "平成8年4月12日");
});

test("BUG-07: Japanese postal code lookup accepts valid 1500041/150-0041 and rejects invalid 0000000", () => {
  const noDash = lookupJapanesePostalCode("1500041");
  const withDash = lookupJapanesePostalCode("150-0041");
  assert.ok(noDash && withDash);
  assert.equal(noDash.fullAddress, "〒150-0041 東京都渋谷区");
  assert.equal(withDash.fullAddress, "〒150-0041 東京都渋谷区");

  assert.equal(lookupJapanesePostalCode("0000000"), null);
  assert.equal(lookupJapanesePostalCode("000-0000"), null);
  assert.equal(lookupJapanesePostalCode("0081234"), null);
  assert.equal(lookupJapanesePostalCode("0099999"), null);
  assert.equal(lookupJapanesePostalCode("12345"), null);
  assert.equal(lookupJapanesePostalCode("12345678"), null);
});

test("BUG-08: Japanese target company mismatch detects stale company in cover letter & motivation and provides clean one-click replacement", () => {
  const resume: ResumeData = structuredClone(initialResumeStateJp);
  resume.basic.targetCompany = "株式会社テスト甲";
  resume.basic.coverLetterContent = buildDefaultJapaneseCoverLetterParagraphs(resume).join("\n\n");
  resume.basic.motivation = "株式会社テスト甲のプロダクト開発に強く惹かれ志望いたしました。";

  // Switch target company to 株式会社テスト乙 without updating cover letter / motivation
  resume.basic.targetCompany = "株式会社テスト乙";

  const report = findJapaneseTargetCompanyMismatches(resume);
  assert.deepEqual(report.uniqueWrongCompanies, ["株式会社テスト甲"]);
  assert.ok(report.mismatches.some((m) => m.field === "motivation"));
  assert.ok(report.mismatches.some((m) => m.field === "coverLetterContent"));

  const audit = runJapaneseResumeAudit(resume);
  const mismatchCheck = audit.checks.find((c) => c.id === "jpTargetCompanyMismatch");
  assert.equal(mismatchCheck?.status, "fail");
  assert.equal(mismatchCheck?.detail, "株式会社テスト甲");

  const patch = buildReplaceMismatchedCompaniesPatch(resume);
  assert.ok(patch);
  resume.basic = { ...resume.basic, ...patch.basic };
  assert.ok(!resume.basic.motivation?.includes("株式会社テスト甲"));
  assert.ok(!resume.basic.coverLetterContent?.includes("株式会社テスト甲"));
  assert.ok(resume.basic.motivation?.includes("株式会社テスト乙"));
  assert.ok(resume.basic.coverLetterContent?.includes("株式会社テスト乙"));
  assert.equal(findJapaneseTargetCompanyMismatches(resume).uniqueWrongCompanies.length, 0);
});

test("BUG-10: JSON export -> import -> export preserves customFields.displayLabel, complianceMode, pageSize, and logoConfig", () => {
  const original: ResumeData = {
    ...structuredClone(initialResumeStateEn),
    globalSettings: {
      ...structuredClone(initialResumeStateEn.globalSettings),
      pageSize: "A4",
    },
  };
  delete original.globalSettings.complianceMode;
  original.education[0].logoConfig = {
    width: 24,
    height: 24,
    borderRadius: "medium",
    visible: true,
  };

  const exported1 = JSON.stringify(original, null, 2);
  const imported = parseAndNormalizeResumeJson(exported1, {
    locale: "en",
    preserveId: false,
    preserveOriginalFormat: true,
  });

  assert.equal(imported.globalSettings.complianceMode, undefined);
  assert.equal(imported.globalSettings.pageSize, "A4");
  assert.equal(imported.basic.customFields[0].displayLabel, undefined);
  assert.equal(imported.basic.customFields[1].displayLabel, undefined);
  assert.deepEqual(imported.education[0].logoConfig, original.education[0].logoConfig);

  // Strip id/createdAt/updatedAt and compare second round-trip
  const stripMeta = (r: ResumeData) => {
    const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = r;
    return rest;
  };
  const imported2 = parseAndNormalizeResumeJson(JSON.stringify(imported), {
    locale: "en",
    preserveId: false,
    preserveOriginalFormat: true,
  });
  assert.deepEqual(stripMeta(imported2), stripMeta(imported));
});

test("BUG-11: ZIP restore verifies CRC-32 checksums, detects duplicates cleanly, and preserves display config", async () => {
  const r1: ResumeData = {
    ...structuredClone(initialResumeStateEn),
    id: "zip-r1",
    title: "Ethan Resume",
  };
  const blob = buildAllResumesZipBlob({ [r1.id]: r1 }, "en");
  const bytes = new Uint8Array(await blob.arrayBuffer());

  const inspection = await inspectAndRestoreResumesFromZipBuffer(bytes, "en");
  assert.equal(inspection.integrityWarnings.length, 0);
  assert.equal(inspection.resumes.length, 1);
  assert.equal(inspection.resumes[0].basic.customFields[0].displayLabel, undefined);

  const skipPlan = planZipRestore(inspection, { [r1.id]: r1 }, "skip");
  assert.equal(skipPlan.duplicateCount, 1);
  assert.equal(skipPlan.skippedCount, 1);
  assert.equal(skipPlan.toAdd.length, 0);

  const overwritePlan = planZipRestore(inspection, { [r1.id]: r1 }, "overwrite");
  assert.equal(overwritePlan.toOverwrite.length, 1);
  assert.equal(overwritePlan.toOverwrite[0].id, "zip-r1");
  assert.equal(overwritePlan.toAdd.length, 0);

  // Corrupted byte inside ZIP entry payload (offset 30 + nameLen = 44) must fail CRC-32 verification
  const tampered = createZipBytes([{ name: "json/test.json", data: '{"hello":"world"}' }]);
  tampered[30 + "json/test.json".length + 2] ^= 0xff;
  await assert.rejects(() => readZipEntries(tampered), /CRC-32|Invalid ZIP/);
});

test("BUG-14: hasNonEmptyWebContent returns false for blank resume and empty Tiptap HTML", () => {
  assert.equal(hasNonEmptyWebContent(blankResumeStateEn), false);
  const withEmptyHtml: ResumeData = {
    ...structuredClone(blankResumeStateEn),
    skillContent: "<p></p><p><br></p>",
  };
  assert.equal(hasNonEmptyWebContent(withEmptyHtml), false);
  assert.equal(hasNonEmptyWebContent(initialResumeStateEn), true);
});

test("BUG-15: LinkedIn, GitHub, website, email, and phone all produce valid hrefs regardless of displayLabel", () => {
  const contacts = getClassicContacts(initialResumeStateEn.basic, "en", "short-month", undefined, "us-ats");
  const email = contacts.find((c) => c.key === "email");
  const phone = contacts.find((c) => c.key === "phone");
  const linkedin = contacts.find((c) => c.key === "linkedin");
  const github = contacts.find((c) => c.key === "github");

  assert.equal(email?.href, "mailto:ethan.lin@example.com");
  assert.equal(phone?.href, "tel:2065550142");
  assert.equal(linkedin?.href, "https://linkedin.com/in/ethanlin");
  assert.equal(github?.href, "https://github.com/ethanlin");
  assert.equal(getCustomFieldHref({ value: "https://blog.example.com" }), "https://blog.example.com");
  assert.equal(getCustomFieldHref({ value: "US Citizen" }), null);
});

test("BUG-17: switching from English Classic + US ATS to Japanese JIS Rirekisho syncs region, photo, dateFormat, and A4", () => {
  const id = "bug17-test";
  const enUsAts: ResumeData = {
    ...structuredClone(initialResumeStateEn),
    id,
    templateId: "classic",
    basic: {
      ...structuredClone(initialResumeStateEn.basic),
      photoConfig: {
        ...structuredClone(initialResumeStateEn.basic.photoConfig),
        visible: false,
      },
    },
    globalSettings: {
      ...structuredClone(initialResumeStateEn.globalSettings),
      complianceMode: "us-ats",
      pageSize: "LETTER",
      dateFormat: "short-month",
    },
  };

  useResumeStore.setState({
    resumes: { [id]: enUsAts },
    activeResumeId: id,
    activeResume: enUsAts,
  });

  useResumeStore.getState().setTemplate("jp-rirekisho");
  const updated = useResumeStore.getState().activeResume!;
  assert.equal(updated.templateId, "jp-rirekisho");
  assert.equal(updated.globalSettings.complianceMode, "jp-jis");
  assert.equal(updated.globalSettings.pageSize, "A4");
  assert.equal(updated.globalSettings.dateFormat, "YYYY/MM");
  assert.equal(updated.basic.photoConfig.visible, true);
  assert.equal(updated.basic.photoConfig.aspectRatio, "3:4");
  const birthField = updated.basic.fieldOrder?.find((f) => f.key === "birthDate");
  assert.equal(birthField?.visible, true);
});

test("BUG-18: computeSpreadSlices balances short Rirekisho across fold and supports >4 pages without truncation", () => {
  // Short single-half-page Rirekisho with semantic 免許・資格 boundary at y=460
  const shortBalanced = computeSpreadSlices(820, 24, 960, [], 12, [460, 620]);
  assert.equal(shortBalanced.length, 2);
  assert.equal(shortBalanced[0].start, 24);
  assert.equal(shortBalanced[0].start + shortBalanced[0].height, 460);
  assert.equal(shortBalanced[1].start, 460);

  // 6-page resume must NOT be truncated at 4 slices
  const multiPage = computeSpreadSlices(24 + 900 * 6, 24, 900);
  assert.equal(multiPage.length, 6);
});

test("BUG-19: ATS recognizes JS <-> JavaScript equivalence and does NOT count JS as missing", () => {
  const resume: ResumeData = {
    ...structuredClone(blankResumeStateEn),
    basic: {
      ...structuredClone(blankResumeStateEn.basic),
      name: "Alex Rivera",
      title: "Frontend Engineer",
      email: "alex@example.com",
    },
    skillContent: "<p>JavaScript, TypeScript, React, PostgreSQL</p>",
    menuSections: [
      { id: "basic", title: "Basic", icon: "👤", enabled: true, order: 0 },
      { id: "skills", title: "Skills", icon: "🛠", enabled: true, order: 1 },
    ],
  };
  const audit = runAtsAudit(
    resume,
    undefined,
    "JS, TypeScript, React"
  );

  assert.ok(audit.synonymAlerts.some((a) => a.jdTerm.toLowerCase() === "js"));
  assert.ok(!audit.missingKeywords.some((k) => k.toLowerCase() === "js"));
  assert.ok(audit.matchedKeywords.some((k) => k.toLowerCase() === "js"));
  assert.equal(audit.keywordScore, 100);
});

test("BUG-20 & BUG-21: template count is 17 across app & SEO catalog, and ja.json has natural JP copy", () => {
  assert.equal(DEFAULT_TEMPLATES.length, 17);
  assert.equal(TEMPLATE_SEO_CATALOG.length, 17);

  const jaJson = fs.readFileSync(
    path.resolve(process.cwd(), "src/i18n/locales/ja.json"),
    "utf8"
  );
  assert.ok(!jaJson.includes("脱敏"));
  assert.ok(!jaJson.includes("応募提出用"));
  assert.ok(!jaJson.includes("和暦西暦自動統一"));
  assert.ok(!jaJson.includes("Betreff / Objet"));

  const zhJson = fs.readFileSync(
    path.resolve(process.cwd(), "src/i18n/locales/zh.json"),
    "utf8"
  );
  assert.ok(!zhJson.includes("在设置里中配置"));
});

test("BUG-18 (B4): computeSpreadSlices prefers midpoint semantic boundary over bottom-most section", () => {
  // B5 capacity = 920px, total height = 1050px (> 1 page, <= 2 pages).
  // Semantic breaks at y=580 (免許・資格) and y=910 (本人希望記入欄).
  // Must split at 580 for balanced left/right B4 halves instead of 910.
  const b4Balanced = computeSpreadSlices(1050, 24, 920, [], 12, [580, 910]);
  assert.equal(b4Balanced.length, 2);
  assert.equal(b4Balanced[0].start, 24);
  assert.equal(b4Balanced[0].start + b4Balanced[0].height, 580);
  assert.equal(b4Balanced[1].start, 580);
  assert.equal(b4Balanced[1].height, 470);
});

test("BUG-28: switching between general templates preserves US Letter paper size and us-ats compliance", () => {
  const id = "bug28-letter-preserve";
  const enUsAts: ResumeData = {
    ...structuredClone(initialResumeStateEn),
    id,
    templateId: "classic",
    globalSettings: {
      ...structuredClone(initialResumeStateEn.globalSettings),
      complianceMode: "us-ats",
      pageSize: "LETTER",
      dateFormat: "short-month",
    },
  };

  useResumeStore.setState({
    resumes: { [id]: enUsAts },
    activeResumeId: id,
    activeResume: enUsAts,
  });

  for (const nextTemplate of ["jakes-latex", "career-hybrid", "minimalist", "modern", "editorial"]) {
    useResumeStore.getState().setTemplate(nextTemplate);
    const updated = useResumeStore.getState().activeResume!;
    assert.equal(updated.templateId, nextTemplate);
    assert.equal(updated.globalSettings.pageSize, "LETTER");
    assert.equal(updated.globalSettings.complianceMode, "us-ats");
  }
});

test("BUG-23: Japanese multi-slice PDF deduplicates CIDFontType0C streams via per-slice postscriptName", async () => {
  const React = await import("react");
  const { Document, Page, Text, pdf } = await import("@react-pdf/renderer");
  const { prepareResumeFontAsync } = await import("../src/pdf/font");

  const origWindow = (globalThis as any).window;
  const origFetch = (globalThis as any).fetch;
  try {
    (globalThis as any).window = {};
    (globalThis as any).fetch = async (url: string) => {
      const rel = url.replace(/^\//, "");
      const buf = fs.readFileSync(path.resolve(process.cwd(), "public", rel));
      return {
        ok: true,
        status: 200,
        arrayBuffer: async () =>
          buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
      };
    };

    const jpLines = [
      "職務経歴書 シニアiOSエンジニア 令和8年12月15日 現在 氏名：山田 テスト",
      "■ 職務要約 モバイルアプリ領域で7年以上の設計・開発経験を持ち、要件定義から実装、自動テスト、リリース運用まで一貫して推進しています。",
      "株式会社ミライテック 令和3年4月 ～ 現在 （5年9ヶ月） 雇用形態：正社員 ／ 事業内容：予約・決済プラットフォーム開発 ／ 従業員数：180名",
      "Swift / SwiftUIを用いた予約・決済機能の新規設計および開発をリードし、予約完了率を18%向上。MVVMモジュール分割とXCTest自動化を導入。",
      "株式会社さくらデジタル 平成30年4月 ～ 令和3年3月 （3年） UIKitベースの大規模ECアプリにおける検索・カート・購入履歴機能を開発。",
      "統合予約プラットフォーム刷新（テックリード） 空き状況検索、日程変更、プッシュ通知および決済同期を一貫して設計・実装。",
      "応用情報技術者試験 合格 / IPA （令和元年10月） TOEIC L&R 860点取得 / 英語ビジネス実務レベル （令和4年5月）",
      "東京都渋谷区神南一丁目二十三番十四号 テストレジデンス渋谷パークサイドタワー 1205号室 090-1234-5678",
    ];
    const lines = Array.from({ length: 40 }, (_, i) => jpLines[i % jpLines.length]);
    const families = await prepareResumeFontAsync(undefined, lines.join(" "));
    assert.ok(families.length >= 2, `Expected multiple CJK slices, got ${families.join(", ")}`);

    const doc = React.createElement(
      Document,
      null,
      React.createElement(
        Page,
        {
          size: "A4",
          style: {
            padding: 24,
            fontFamily: families as unknown as string,
            fontSize: 10,
          },
        },
        ...lines.map((line, i) => React.createElement(Text, { key: i }, line))
      )
    );
    const blob = await pdf(doc).toBlob();
    const bytes = Buffer.from(await blob.arrayBuffer());
    const cidCount = (bytes.toString("latin1").match(/\/CIDFontType0C/g) ?? []).length;

    // Before the fix, 40 Japanese lines embedded 400+ duplicate CIDFontType0C streams (>4 MB).
    // With per-slice postscriptName tagging, each slice is embedded at most once (<150 KB total).
    assert.ok(
      cidCount <= 8,
      `Expected <= 8 embedded CIDFontType0C streams, got ${cidCount} (${bytes.length} bytes)`
    );
    assert.ok(
      bytes.length < 300_000,
      `Expected Japanese text PDF < 300 KB, got ${bytes.length} bytes`
    );
  } finally {
    if (origWindow === undefined) delete (globalThis as any).window;
    else (globalThis as any).window = origWindow;
    (globalThis as any).fetch = origFetch;
  }
});
