import assert from "node:assert/strict";
import test from "node:test";

import { getInitialSampleForLocale } from "../src/config/regionalResumeData";
import { blankResumeStateZhHant } from "../src/config/initialResumeData";
import { isSuffixPublishedInLocale } from "../src/config/seo-route-map";
import { reconstructLinesFromTokens, normalizePdfCjkCompatChars } from "../src/utils/pdfTextExtract";
import { parseRawResumeTextToResume, rawLinesToStructuredMarkdown } from "../src/utils/docxImport";
import { computeDocumentDiff, computeWordDiff } from "../src/utils/aiDiff";
import { splitCjkSyllablesWithoutHyphen } from "../src/pdf/font";
import { shouldRemoveLocalStorageKey } from "../src/utils/wipeLocalData";

test("EXT-01: /zh-hant/templates is published in seo-route-map", () => {
  assert.equal(isSuffixPublishedInLocale("/templates", "zh-hant"), true);
});

test("EXT-02: zh-hant locale initializes with Traditional Chinese sample & blank resumes", () => {
  const sample = getInitialSampleForLocale("zh-hant");
  assert.equal(sample.basic.name, "林知遠");
  assert.equal(sample.basic.title, "後端開發工程師");
  assert.equal(sample.basic.location, "臺北市信義區");
  assert.equal(sample.education[0]?.school, "國立臺灣大學");
  assert.deepEqual(
    sample.menuSections.map((s) => s.title),
    ["基本資訊", "專業技能", "工作經歷", "專案經驗", "學歷背景"]
  );
  assert.equal(blankResumeStateZhHant.title, "新建履歷");
  assert.equal(blankResumeStateZhHant.menuSections[0]?.title, "基本資訊");
});

test("EXT-03: 2-column Canva PDF tokens linearize cleanly without interleaving sidebar and experience", () => {
  const tokens = [
    // Left sidebar
    { str: "CONTACT", x: 24, y: 782, width: 59, height: 12 },
    { str: "morgan.chen@example.com", x: 24, y: 760, width: 122, height: 10 },
    { str: "+1 (415) 555-0188", x: 24, y: 744, width: 78, height: 10 },
    { str: "San Francisco, CA", x: 24, y: 728, width: 79, height: 10 },
    { str: "SKILLS", x: 24, y: 652, width: 43, height: 12 },
    { str: "• Figma & Design Systems", x: 24, y: 630, width: 113, height: 10 },
    { str: "EDUCATION", x: 24, y: 502, width: 71, height: 12 },
    { str: "UC Berkeley", x: 24, y: 480, width: 59, height: 10 },
    { str: "B.A. Cognitive Science", x: 24, y: 466, width: 97, height: 10 },
    { str: "Sep 2015 - May 2019", x: 24, y: 452, width: 91, height: 10 },
    // Right main column
    { str: "Morgan Chen", x: 220, y: 780, width: 141, height: 22 },
    { str: "Senior Product Designer", x: 220, y: 760, width: 142, height: 13 },
    { str: "EXPERIENCE", x: 220, y: 652, width: 77, height: 12 },
    { str: "Apex Cloud Inc. - Staff Product Designer", x: 220, y: 630, width: 202, height: 11 },
    { str: "Mar 2022 - Present", x: 220, y: 616, width: 81, height: 10 },
    { str: "- Led design system unification across 14 squads.", x: 220, y: 598, width: 320, height: 10 },
    { str: "Beacon Analytics - Product Designer", x: 220, y: 532, width: 184, height: 11 },
    { str: "Jun 2019 - Feb 2022", x: 220, y: 518, width: 88, height: 10 },
    { str: "- Designed self-serve BI dashboard builder.", x: 220, y: 500, width: 300, height: 10 },
  ];

  const { lines, multiColumnRows } = reconstructLinesFromTokens(tokens);
  assert.ok(multiColumnRows >= 3, "multiColumnRows should still report 2-column ATS risk");
  assert.equal(lines[0], "Morgan Chen");

  const resume = parseRawResumeTextToResume(lines.join("\n"), { locale: "en" });
  assert.equal(resume.basic.name, "Morgan Chen");
  assert.equal(resume.basic.title, "Senior Product Designer");
  assert.equal(resume.basic.email, "morgan.chen@example.com");
  assert.equal(resume.basic.phone, "+1 (415) 555-0188");
  assert.equal(resume.basic.location, "San Francisco, CA");
  assert.equal(resume.experience.length, 2);
  assert.equal(resume.experience[0]?.company, "Apex Cloud Inc.");
  assert.equal(resume.experience[0]?.position, "Staff Product Designer");
  assert.equal(resume.experience[0]?.date, "Mar 2022 - Present");
  assert.equal(resume.education.length, 1);
  assert.equal(resume.education[0]?.school, "UC Berkeley");
});

test("EXT-03b: tracked-out headings (E X P E R I E N C E) and ligatures normalize cleanly", () => {
  const rawLines = [
    "Taylor Brooks",
    "Senior Data Engineer — Platform",
    "E X P E R I E N C E",
    "Helios Data Corp — Senior Data Engineer | Jan 2022 - Present",
    "Built streaming ETL work\uFB02ows and pro\uFB01ling pipelines.",
    "C O N T A C T",
    "taylor.brooks@example.com",
    "+1 (206) 555-0177",
    "Austin, TX",
  ];
  const md = rawLinesToStructuredMarkdown(rawLines);
  assert.match(md, /^## Experience$/m);
  assert.match(md, /^## Contact$/m);
  assert.ok(md.includes("workflows") && md.includes("profiling"));

  const resume = parseRawResumeTextToResume(rawLines.join("\n"), { locale: "en" });
  assert.equal(resume.basic.name, "Taylor Brooks");
  assert.equal(resume.basic.email, "taylor.brooks@example.com");
  assert.equal(resume.experience.length, 1);
  assert.equal(resume.experience[0]?.company, "Helios Data Corp");
});

test("EXT-04: Kangxi radicals & CJK compatibility ideographs in external zh/zh-hant PDFs parse cleanly", () => {
  assert.equal(normalizePdfCjkCompatChars("⼯作經歷 電⼦郵件 台北市"), "工作經歷 電子郵件 台北市");

  const rawZhHant = [
    "陳柏翰",
    "資深後端⼯程師",
    "電⼦郵件：pohan.chen@example.tw | 電話：+886-912-345-678 | 地點：台北市信義區 | GitHub：https://github.com/pohanchen",
    "⼯作經歷",
    "台積雲端數位股份有限公司 · 資深後端⼯程師 | 2021.08 - 至今",
    "設計高併發金流對帳微服務，每日處理超過 500 萬筆交易。",
    "港灣智慧科技有限公司 · 軟體⼯程師 | 2018.09 - 2021.07",
    "開發跨境電商倉儲物流 API 平台。",
    "專案經驗",
    "即時風控規則引擎 · 技術負責人 | 2022.05 - 2024.02",
    "以 Go 與 Kafka 建置毫秒級交易風險評分系統。",
    "學歷",
    "國立臺灣大學 · 資訊⼯程學系 · 學士 | 2014.09 - 2018.06",
    "專業技能",
    "Go、Java、TypeScript、PostgreSQL、Kafka、Redis。",
  ].join("\n");

  const resume = parseRawResumeTextToResume(rawZhHant, { locale: "zh-hant" });
  assert.equal(resume.basic.name, "陳柏翰");
  assert.equal(resume.basic.title, "資深後端工程師");
  assert.equal(resume.basic.email, "pohan.chen@example.tw");
  assert.equal(resume.basic.phone, "+886-912-345-678");
  assert.equal(resume.basic.location, "台北市信義區");
  assert.equal(resume.experience.length, 2);
  assert.equal(resume.experience[0]?.company, "台積雲端數位股份有限公司");
  assert.equal(resume.experience[0]?.position, "資深後端工程師");
  assert.equal(resume.projects.length, 1);
  assert.equal(resume.education.length, 1);
  assert.equal(resume.education[0]?.school, "國立臺灣大學");
  assert.ok(resume.menuSections.some((s) => s.title === "工作經歷"));
});

test("EXT-07: computeDocumentDiff and computeWordDiff isolate 1-line edit inside long resumes", () => {
  const repeatedLines = Array.from(
    { length: 40 },
    (_, i) => `- Built distributed service module #${i + 1} serving 100K RPS with 99.99% uptime across multi-region clusters.`
  );
  const baseDoc = ["Ethan Lin", "Senior Backend Engineer", ...repeatedLines].join("\n");
  const editedDoc = ["Ethan Lin", "Staff Backend Engineer (Variant)", ...repeatedLines].join("\n");

  const docDiff = computeDocumentDiff(baseDoc, editedDoc);
  const removedLen = docDiff.filter((t) => t.type === "removed").reduce((sum, t) => sum + t.text.length, 0);
  const sameLen = docDiff.filter((t) => t.type === "same").reduce((sum, t) => sum + t.text.length, 0);
  assert.ok(sameLen > baseDoc.length * 0.9, `expected >90% unchanged, got ${sameLen}/${baseDoc.length}`);
  assert.ok(removedLen < 40, `expected tiny removed span, got ${removedLen}`);

  const wordDiff = computeWordDiff(baseDoc, editedDoc);
  const wordSameLen = wordDiff.filter((t) => t.type === "same").reduce((sum, t) => sum + t.text.length, 0);
  assert.ok(wordSameLen > baseDoc.length * 0.9);
});

test("EXT-08: splitCjkSyllablesWithoutHyphen emits trailing zero-width glue for single-char CJK runs", () => {
  assert.deepEqual(splitCjkSyllablesWithoutHyphen("號"), ["號", ""]);
  assert.deepEqual(splitCjkSyllablesWithoutHyphen("松仁路100"), [
    "松",
    "",
    "仁",
    "",
    "路",
    "",
    "100",
    "",
  ]);
  assert.deepEqual(splitCjkSyllablesWithoutHyphen("https://github.com/poyuchen"), [
    "https://github.com/poyuchen",
  ]);
});

test("EXT-09: shouldRemoveLocalStorageKey covers easyresume.* and easyresume-* keys", () => {
  assert.equal(shouldRemoveLocalStorageKey("easyresume.cloud.guest_draft_ids"), true);
  assert.equal(shouldRemoveLocalStorageKey("easyresume-application-tracker-v1"), true);
  assert.equal(shouldRemoveLocalStorageKey("unrelated-third-party-key"), false);
});
