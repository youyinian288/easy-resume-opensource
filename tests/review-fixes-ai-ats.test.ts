import test from "node:test";
import assert from "node:assert/strict";
import { initialResumeStateEn } from "../src/config/initialResumeData";
import { DEFAULT_TEMPLATES } from "../src/config";
import { redactPiiForAi, restorePiiFromAi } from "../src/lib/piiRedaction";
import {
  applyBulletDiffItems,
  buildBulletDiffItems,
} from "../src/utils/aiDiff";
import {
  estimateAtsTenure,
  extractResumeRawLinearText,
  runAtsAudit,
} from "../src/lib/atsAudit";
import type { ResumeData } from "../src/types/resume";

test("redactPiiForAi enforces Latin word boundaries and skips 1-char names", () => {
  const text = "Built client pipeline on Linux. Li led the migration for Li.";
  const res = redactPiiForAi(text, "Li");
  assert.ok(res.redactedText.includes("Built client pipeline on Linux."));
  assert.equal(res.redactedCount, 2);
  assert.equal(
    res.redactedText,
    "Built client pipeline on Linux. [CANDIDATE_NAME] led the migration for [CANDIDATE_NAME]."
  );
  assert.equal(restorePiiFromAi(res.redactedText, res.tokenMap), text);

  const anText = "Planned Android architecture with An on management tasks.";
  const anRes = redactPiiForAi(anText, "An");
  assert.ok(anRes.redactedText.includes("Planned Android architecture"));
  assert.ok(anRes.redactedText.includes("management"));
  assert.ok(anRes.redactedText.includes("with [CANDIDATE_NAME] on"));
  assert.equal(restorePiiFromAi(anRes.redactedText, anRes.tokenMap), anText);

  const heText = "Architected the header cache where He owned throughput.";
  const heRes = redactPiiForAi(heText, "He");
  assert.ok(heRes.redactedText.includes("the header cache where"));
  assert.ok(heRes.redactedText.includes("[CANDIDATE_NAME] owned throughput."));

  // 1-char names must be skipped
  const singleChar = redactPiiForAi("A developer built APIs", "A");
  assert.equal(singleChar.redactedCount, 0);
  assert.equal(singleChar.redactedText, "A developer built APIs");

  // CJK names without surrounding spaces still mask cleanly
  const zhText = "我是张伟，负责核心交易系统研发。";
  const zhRes = redactPiiForAi(zhText, "张伟");
  assert.equal(zhRes.redactedCount, 1);
  assert.equal(zhRes.redactedText, "我是[CANDIDATE_NAME]，负责核心交易系统研发。");
  assert.equal(restorePiiFromAi(zhRes.redactedText, zhRes.tokenMap), zhText);
});

test("redactPiiForAi does not mistake date ranges for phone numbers while masking real phones", () => {
  const input = [
    "Employment: 2024.01-2026.03, 2020-2024, 2022/01 - 2024/06, 202401-202603, 2024-01-15.",
    "Phones: +1 (415) 555-0199, 138-0013-8000, 090-1234-5678, +49 170 1111111.",
  ].join(" ");

  const res = redactPiiForAi(input);
  assert.ok(res.redactedText.includes("2024.01-2026.03"));
  assert.ok(res.redactedText.includes("2020-2024"));
  assert.ok(res.redactedText.includes("2022/01 - 2024/06"));
  assert.ok(res.redactedText.includes("202401-202603"));
  assert.ok(res.redactedText.includes("2024-01-15"));

  assert.ok(!res.redactedText.includes("415"));
  assert.ok(!res.redactedText.includes("138-0013-8000"));
  assert.ok(!res.redactedText.includes("090-1234-5678"));
  assert.ok(!res.redactedText.includes("1111111"));
  assert.equal(res.redactedCount, 4);
  assert.equal(restorePiiFromAi(res.redactedText, res.tokenMap), input);
});

test("buildBulletDiffItems aligns merged and inserted bullets without duplicating dropped lines", () => {
  const original = [
    "- Built payment gateway API in Go",
    "- Reduced checkout latency by 30%",
    "- Mentored 5 backend engineers",
  ].join("\n");
  const merged = [
    "- Built payment gateway API in Go, reducing checkout latency by 30%",
    "- Mentored 5 backend engineers across two squads",
  ].join("\n");

  const items = buildBulletDiffItems(original, merged);
  assert.equal(items.length, 3);
  assert.equal(items[0].original, "Built payment gateway API in Go");
  assert.equal(
    items[0].proposed,
    "Built payment gateway API in Go, reducing checkout latency by 30%"
  );
  // Dropped bullet must be marked as deletion (proposed: ""), NOT duplicated
  assert.equal(items[1].original, "Reduced checkout latency by 30%");
  assert.equal(items[1].proposed, "");
  assert.equal(items[1].editedText, "");
  // Third bullet remains aligned with the second proposed bullet
  assert.equal(items[2].original, "Mentored 5 backend engineers");
  assert.equal(
    items[2].proposed,
    "Mentored 5 backend engineers across two squads"
  );

  const applied = applyBulletDiffItems(original, items);
  assert.equal(
    applied,
    [
      "- Built payment gateway API in Go, reducing checkout latency by 30%",
      "- Mentored 5 backend engineers across two squads",
    ].join("\n")
  );

  // Rejecting the deletion restores the original dropped line
  const itemsWithRejectedDeletion = items.map((item, idx) =>
    idx === 1 ? { ...item, decision: "rejected" as const } : item
  );
  const appliedWithRestore = applyBulletDiffItems(
    original,
    itemsWithRejectedDeletion
  );
  assert.ok(appliedWithRestore.includes("- Reduced checkout latency by 30%"));

  // Inserting a new bullet at the top does not shift subsequent pairs
  const inserted = [
    "- Led cloud cost optimization program",
    "- Built payment gateway API in Go with 99.99% uptime",
    "- Reduced checkout latency by 30%",
    "- Mentored 5 backend engineers",
  ].join("\n");
  const insertedItems = buildBulletDiffItems(original, inserted);
  assert.equal(insertedItems.length, 4);
  assert.equal(insertedItems[0].original, "");
  assert.equal(insertedItems[0].proposed, "Led cloud cost optimization program");
  assert.equal(insertedItems[1].original, "Built payment gateway API in Go");
  assert.equal(insertedItems[3].original, "Mentored 5 backend engineers");
  assert.equal(insertedItems[3].proposed, "Mentored 5 backend engineers");
});

test("applyBulletDiffItems preserves paragraphs, headings, numbered lists, and mixed sections", () => {
  // Multi-paragraph plain text
  const paragraphs = "First summary paragraph.\n\nSecond impact paragraph.";
  const paraDiff = buildBulletDiffItems(
    paragraphs,
    "Refined first summary paragraph.\n\nRefined second impact paragraph."
  );
  assert.equal(
    applyBulletDiffItems(paragraphs, paraDiff),
    "Refined first summary paragraph.\n\nRefined second impact paragraph."
  );

  // Headings + paragraphs must NOT be prefixed with "- "
  const headings = "### Core Strengths\nDistributed systems.\n\n### Leadership\nLed 5 engineers.";
  const headingDiff = buildBulletDiffItems(
    headings,
    "### Core Strengths\nHigh-throughput distributed systems.\n\n### Leadership\nMentored 5 engineers."
  );
  const appliedHeadings = applyBulletDiffItems(headings, headingDiff);
  assert.ok(!appliedHeadings.includes("- ###"));
  assert.ok(appliedHeadings.includes("### Core Strengths"));
  assert.ok(appliedHeadings.includes("### Leadership"));

  // Numbered list stays numbered
  const numbered = "1. Designed billing schema\n2. Migrated legacy database";
  const numberedDiff = buildBulletDiffItems(
    numbered,
    "1. Architected billing schema\n2. Migrated legacy PostgreSQL database"
  );
  assert.equal(
    applyBulletDiffItems(numbered, numberedDiff),
    "1. Architected billing schema\n2. Migrated legacy PostgreSQL database"
  );
});

test("extractResumeRawLinearText respects menuSections enabled flags and includes publications", () => {
  const resume: ResumeData = structuredClone(initialResumeStateEn);
  resume.menuSections = [
    { id: "basic", title: "Profile", icon: "👤", enabled: true, order: 0 },
    { id: "experience", title: "Experience", icon: "💼", enabled: true, order: 1 },
    { id: "projects", title: "Projects", icon: "🚀", enabled: false, order: 2 },
    { id: "skills", title: "Skills", icon: "⚡", enabled: false, order: 3 },
    { id: "publications", title: "Publications", icon: "📄", enabled: true, order: 4 },
    { id: "awards", title: "Awards", icon: "🏆", enabled: false, order: 5 },
  ];
  resume.projects = [
    {
      id: "p1",
      name: "HiddenDisabledProject",
      role: "Lead",
      date: "2023",
      description: "<p>SecretDisabledProjectKeyword</p>",
      visible: true,
    },
  ];
  resume.skillContent = "<p>DisabledSkillToken</p>";
  resume.publications = [
    {
      id: "pub1",
      title: "Scalable Consensus Protocols",
      authors: "Ethan Lin, Jane Doe",
      highlightedAuthor: "Ethan Lin",
      venue: "SOSP",
      date: "2025",
      status: "published",
      link: "",
      description: "<p>Reduced tail latency by 45%.</p>",
      visible: true,
    },
    {
      id: "pub2",
      title: "Invisible Draft Paper",
      authors: "Ethan Lin",
      highlightedAuthor: "",
      venue: "Draft",
      date: "2026",
      status: "submitted",
      link: "",
      description: "",
      visible: false,
    },
  ];
  resume.customData = {
    awards: [
      {
        id: "a1",
        title: "DisabledAwardEntry",
        subtitle: "",
        dateRange: "2024",
        description: "",
        visible: true,
      },
    ],
    // Not listed in menuSections => enabled by default
    volunteering: [
      {
        id: "v1",
        title: "UnlistedEnabledSection",
        subtitle: "Mentor",
        dateRange: "2024",
        description: "",
        visible: true,
      },
    ],
  };

  const text = extractResumeRawLinearText(resume);
  assert.ok(!text.includes("HiddenDisabledProject"));
  assert.ok(!text.includes("DisabledSkillToken"));
  assert.ok(!text.includes("DisabledAwardEntry"));
  assert.ok(text.includes("PUBLICATIONS"));
  assert.ok(text.includes("Scalable Consensus Protocols"));
  assert.ok(!text.includes("Invisible Draft Paper"));
  assert.ok(text.includes("UnlistedEnabledSection"));
});

test("atsAudit headlineMatched supports CJK, German, and French accurately", () => {
  const classic = DEFAULT_TEMPLATES.find((t) => t.id === "classic");

  // Chinese mismatch must return false (NOT silently true!)
  const zhResume = structuredClone(initialResumeStateEn);
  zhResume.basic.title = "高级前端工程师";
  const zhMismatch = runAtsAudit(zhResume, classic, "产品经理\n负责产品规划与需求分析");
  assert.equal(zhMismatch.parserDiagnostics.headlineMatched, false);

  const zhMatch = runAtsAudit(zhResume, classic, "资深前端工程师\n负责前端架构设计");
  assert.equal(zhMatch.parserDiagnostics.headlineMatched, true);

  // Japanese mismatch vs match
  const jaResume = structuredClone(initialResumeStateEn);
  jaResume.basic.title = "バックエンドエンジニア";
  const jaMismatch = runAtsAudit(
    jaResume,
    classic,
    "プロダクトマネージャー\nプロダクト戦略の策定"
  );
  assert.equal(jaMismatch.parserDiagnostics.headlineMatched, false);

  const jaMatch = runAtsAudit(
    jaResume,
    classic,
    "シニアバックエンドエンジニア\nGoでのAPI設計"
  );
  assert.equal(jaMatch.parserDiagnostics.headlineMatched, true);

  // French accented title
  const frResume = structuredClone(initialResumeStateEn);
  frResume.basic.title = "Développeur Full-Stack";
  const frMatch = runAtsAudit(
    frResume,
    classic,
    "Développeur Backend\nArchitecture microservices"
  );
  assert.equal(frMatch.parserDiagnostics.headlineMatched, true);

  const frMismatch = runAtsAudit(
    frResume,
    classic,
    "Chef de Projet\nGestion de budget"
  );
  assert.equal(frMismatch.parserDiagnostics.headlineMatched, false);

  // German umlaut title
  const deResume = structuredClone(initialResumeStateEn);
  deResume.basic.title = "Geschäftsführer IT";
  const deMatch = runAtsAudit(deResume, classic, "Geschäftsführer\nUnternehmensführung");
  assert.equal(deMatch.parserDiagnostics.headlineMatched, true);

  const deMismatch = runAtsAudit(
    deResume,
    classic,
    "Buchhalter\nFinanzbuchhaltung"
  );
  assert.equal(deMismatch.parserDiagnostics.headlineMatched, false);
});

test("atsAudit detects verbatim JD overlap across punctuation differences and CJK text", () => {
  const classic = DEFAULT_TEMPLATES.find((t) => t.id === "classic");

  // English with punctuation variance (commas/hyphens)
  const enResume = structuredClone(initialResumeStateEn);
  enResume.experience = [
    {
      id: "e1",
      company: "Acme",
      position: "Engineer",
      date: "2022-01 - 2024-06",
      visible: true,
      details:
        "<ul><li>Architect cloud-native real-time streaming pipelines for mission-critical enterprise analytics workloads.</li></ul>",
    },
  ];
  const enAudit = runAtsAudit(
    enResume,
    classic,
    "Engineer\nArchitect cloud-native, real-time streaming pipelines for mission-critical enterprise analytics workloads!"
  );
  assert.equal(enAudit.parserDiagnostics.overAlignedWarning, true);

  // Chinese verbatim JD copy-paste (14+ CJK chars)
  const zhResume = structuredClone(initialResumeStateEn);
  zhResume.experience = [
    {
      id: "e1",
      company: "星云科技",
      position: "后端工程师",
      date: "2022.01-2024.06",
      visible: true,
      details:
        "<ul><li>负责高并发分布式支付核心系统的架构设计与稳定性保障，支持千万级日活。</li></ul>",
    },
  ];
  const zhAudit = runAtsAudit(
    zhResume,
    classic,
    "后端工程师\n岗位职责：负责高并发分布式支付核心系统的架构设计与稳定性保障。"
  );
  assert.equal(zhAudit.parserDiagnostics.overAlignedWarning, true);

  // Non-overlapping Chinese JD should NOT trigger overAlignedWarning
  const zhCleanAudit = runAtsAudit(
    zhResume,
    classic,
    "前端工程师\n岗位职责：负责移动端跨平台组件库建设与无障碍体验优化。"
  );
  assert.equal(zhCleanAudit.parserDiagnostics.overAlignedWarning, false);
});

test("estimateAtsTenure parses compact hyphen ranges without spaces and rejects invalid dates", () => {
  const r1 = estimateAtsTenure(["2022-2024"]);
  assert.equal(r1.unparseableDatesCount, 0);
  assert.ok(r1.estimatedTenureYears !== null && r1.estimatedTenureYears >= 2.0);

  const r2 = estimateAtsTenure(["2022.01-2024.06"]);
  assert.equal(r2.unparseableDatesCount, 0);
  assert.equal(r2.estimatedTenureYears, 2.5);

  const r3 = estimateAtsTenure(["2022/01-2024/06"]);
  assert.equal(r3.unparseableDatesCount, 0);
  assert.equal(r3.estimatedTenureYears, 2.5);

  const r4 = estimateAtsTenure(["2022-01-2024-06", "2020年01月-2021年12月"]);
  assert.equal(r4.unparseableDatesCount, 0);
  assert.equal(r4.estimatedTenureYears, 4.5);

  // Single date or reversed range should remain unparseable
  const invalid = estimateAtsTenure(["2022-01", "2025-2022", ""]);
  assert.equal(invalid.unparseableDatesCount, 3);
  assert.equal(invalid.estimatedTenureYears, null);
});

test("atsAudit recruiterScan exposes structured i18n keys and params alongside English fallbacks", () => {
  const classic = DEFAULT_TEMPLATES.find((t) => t.id === "classic");
  const resume = structuredClone(initialResumeStateEn);
  resume.selfEvaluationContent = "";
  resume.projects = [];
  resume.experience = [
    {
      id: "e1",
      company: "Acme",
      position: "Senior Engineer",
      date: "2022.01-2024.06",
      visible: true,
      details:
        "<ul><li>★ Leveraged cutting-edge platform — improved latency by 40% across 200k users.</li></ul>",
    },
  ];

  const audit = runAtsAudit(resume, classic);
  assert.equal(audit.parserDiagnostics.estimatedTenureYears, 2.5);
  assert.equal(audit.parserDiagnostics.unparseableDatesCount, 0);
  assert.equal(audit.parserDiagnostics.emDashCount, 1);
  assert.equal(audit.parserDiagnostics.iconBulletCount, 1);

  const byCategory = Object.fromEntries(
    audit.recruiterScan.map((item) => [item.category, item])
  );
  assert.equal(byCategory.structure?.key, "structurePass");
  assert.equal(byCategory.impact?.key, "impactPass");
  assert.deepEqual(byCategory.impact?.params, { matched: 1, total: 1 });
  assert.equal(byCategory.deAi?.key, "deAiWarn");
  assert.ok(Number(byCategory.deAi?.params?.count) >= 2);
  assert.ok(typeof byCategory.deAi?.params?.phrases === "string");
  assert.equal(byCategory.readability?.key, "readabilityPass");
  // Fallbacks preserved
  assert.ok(byCategory.structure?.title.length > 0);
  assert.ok(byCategory.structure?.detail.length > 0);
});
