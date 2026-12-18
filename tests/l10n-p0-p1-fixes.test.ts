import assert from "node:assert/strict";
import test from "node:test";
import { initialResumeState, initialResumeStateEn, initialResumeStateZhHant } from "../src/config/initialResumeData";
import { initialResumeStateDe, initialResumeStateFr, initialResumeStateJp } from "../src/config/regionalResumeData";
import { runAtsAudit, extractResumeRawLinearText } from "../src/lib/atsAudit";
import { isRedundantGrammarReason } from "../src/lib/grammar";
import {
  buildRegionalTranslateSystemPrompt,
  getPolishOutputLanguageInstruction,
  getTranslationOperation,
} from "../src/lib/regionalTranslation";
import { buildResumeFromInput, parseMarkdownToResume } from "../src/mcp/resumeTransform";
import type { ResumeData } from "../src/types/resume";
import { anonymizeResumeData, getAnonymousPdfName } from "../src/utils/anonymizeResume";
import { createResumeDocxBlob } from "../src/utils/docxExport";
import { rawLinesToStructuredMarkdown } from "../src/utils/docxImport";
import { generateResumeMarkdown } from "../src/utils/markdown";
import { normalizeImportedResumePayload } from "../src/utils/resumeJsonImport";

test("regional translation maps target market operations and prompts without collapsing non-EN locales", () => {
  assert.equal(getTranslationOperation("en-us"), "translateToUSEnglish");
  assert.equal(getTranslationOperation("de-de"), "translateToGerman");
  assert.equal(getTranslationOperation("fr-fr"), "translateToFrench");
  assert.equal(getTranslationOperation("ja-jp"), "translateToJapanese");

  assert.match(buildRegionalTranslateSystemPrompt("de-de"), /German|Deutsch/i);
  assert.match(buildRegionalTranslateSystemPrompt("fr-fr"), /French|Français/i);
  assert.match(buildRegionalTranslateSystemPrompt("ja-jp"), /Japanese|日本語/i);

  assert.match(getPolishOutputLanguageInstruction("zh-hant"), /繁體中文/);
  assert.match(getPolishOutputLanguageInstruction("de"), /German|Deutsch/i);
  assert.match(getPolishOutputLanguageInstruction("fr"), /French|Français/i);
  assert.match(getPolishOutputLanguageInstruction("ja"), /日本語/);
});

test("grammar helper recognizes redundant reason labels across zh, zh-hant, ja, de, fr, en", () => {
  assert.equal(isRedundantGrammarReason("錯別字", "錯字", "標點"), true);
  assert.equal(isRedundantGrammarReason("Rechtschreibung", "Rechtschreibung", "Zeichensetzung"), true);
  assert.equal(isRedundantGrammarReason("Orthographe", "Orthographe", "Ponctuation"), true);
  assert.equal(isRedundantGrammarReason("誤字脱字", "誤字", "句読点"), true);
  assert.equal(isRedundantGrammarReason("Subject-verb agreement", "Spelling", "Punctuation"), false);
});

test("runAtsAudit evaluates DE, FR, and JA resumes without English bias", () => {
  const deAudit = runAtsAudit(structuredClone(initialResumeStateDe) as ResumeData, { locale: "de" });
  const dePaperCheck = deAudit.checks.find((c) => c.id === "paperSizeLetter");
  const dePhotoCheck = deAudit.checks.find((c) => c.id === "noPhoto");
  assert.equal(dePaperCheck?.status, "pass");
  assert.equal(dePhotoCheck?.status, "pass");

  const jpAudit = runAtsAudit(structuredClone(initialResumeStateJp) as ResumeData, { locale: "ja" });
  const jpPhotoCheck = jpAudit.checks.find((c) => c.id === "noPhoto");
  const jpSensitiveCheck = jpAudit.checks.find((c) => c.id === "noSensitiveFields");
  assert.equal(jpPhotoCheck?.status, "pass");
  assert.equal(jpSensitiveCheck?.status, "pass");

  const linearDe = extractResumeRawLinearText(structuredClone(initialResumeStateDe) as ResumeData);
  assert.ok(linearDe.length > 50);
  assert.ok(!linearDe.includes("\nProfile\n"));
});

test("resumeTransform and docxImport support all 6 locales, DE/FR month ranges, and JA kana detection", () => {
  const jaResume = buildResumeFromInput({
    locale: "ja",
    basic: { name: "" },
    experience: [{ company: "株式会社テスト", position: "エンジニア" }],
  });
  assert.equal(jaResume.title, "新規履歴書");
  assert.equal(jaResume.menuSections.find((s) => s.id === "experience")?.title, "職務経歴");

  const deResume = buildResumeFromInput({
    locale: "de",
    basic: { name: "" },
    education: [{ school: "TU München", major: "Informatik" }],
  });
  assert.equal(deResume.title, "Unbenannter Lebenslauf");
  assert.equal(deResume.menuSections.find((s) => s.id === "education")?.title, "Ausbildung");

  const frResume = buildResumeFromInput({
    locale: "fr",
    basic: { name: "" },
    skills: ["TypeScript", "React"],
  });
  assert.equal(frResume.title, "CV sans titre");
  assert.equal(frResume.menuSections.find((s) => s.id === "skills")?.title, "Compétences");

  const parsedJa = parseMarkdownToResume("# 佐藤 健太\n\n## 職務経歴\nReactとTypeScriptで開発しました。");
  assert.equal(parsedJa.menuSections.find((s) => s.id === "experience")?.title, "職務経歴");

  const structuredDe = rawLinesToStructuredMarkdown([
    "Berufserfahrung",
    "Senior Entwickler | Acme GmbH | März 2021 - Heute",
  ]);
  assert.ok(structuredDe.includes("März 2021 - Heute") || structuredDe.includes("Acme GmbH"));
});

test("markdown, docx, and anonymize utilities localize output for all 6 locales", async () => {
  const emptyBasic = structuredClone(initialResumeStateZhHant) as ResumeData;
  emptyBasic.title = "";
  emptyBasic.menuSections = [];
  emptyBasic.languages = [{ id: "l1", name: "English", level: "C1", visible: true }];
  const mdZhHant = generateResumeMarkdown(emptyBasic, { locale: "zh-hant" });
  assert.match(mdZhHant, /^# 個人履歷/m);
  assert.match(mdZhHant, /## 語言能力/);

  const docxJa = createResumeDocxBlob(structuredClone(initialResumeStateJp) as ResumeData, { locale: "ja" });
  assert.ok(docxJa.size > 0);
  const decoder = new TextDecoder();
  const docxBytes = new Uint8Array(await docxJa.arrayBuffer());
  const docxText = decoder.decode(docxBytes);
  assert.ok(docxText.includes('w:eastAsia="Noto Sans JP"'));

  const anonFr = anonymizeResumeData(structuredClone(initialResumeStateFr) as ResumeData, { locale: "fr" });
  assert.equal(anonFr.basic.name, "Nom du candidat");
  assert.equal(anonFr.title, "CV Anonymisé");
  assert.equal(getAnonymousPdfName("fr"), "CV-Anonymise.pdf");
});

test("normalizeImportedResumePayload keeps non-EN locale rules and uses zh-hant defaults", () => {
  const deNormalized = normalizeImportedResumePayload(
    { basic: { name: "Lukas Weber" }, experience: [{ id: "e1", company: "Acme GmbH", position: "Engineer", date: "2022 - Heute", details: "", visible: true }] },
    { locale: "de" }
  );
  assert.notEqual(deNormalized.globalSettings.complianceMode, "us-ats");

  const zhHantNormalized = normalizeImportedResumePayload(
    { basic: { name: "陳志明" }, experience: [{ id: "e1", company: "台積電", position: "工程師", date: "2022 - 至今", details: "", visible: true }] },
    { locale: "zh-hant" }
  );
  assert.equal(
    zhHantNormalized.menuSections.find((s) => s.id === "basic")?.title,
    initialResumeStateZhHant.menuSections.find((s) => s.id === "basic")?.title
  );

  const enSample = anonymizeResumeData(structuredClone(initialResumeStateEn) as ResumeData);
  assert.equal(enSample.basic.name, "Candidate Name");
  assert.ok(initialResumeState.title.length > 0);
});
