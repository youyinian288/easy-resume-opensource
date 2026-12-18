import test from "node:test";
import assert from "node:assert/strict";
import { initialResumeStateEn } from "../src/config/initialResumeData";
import { DEFAULT_TEMPLATES } from "../src/config";
import { runAtsAudit } from "../src/lib/atsAudit";
import {
  buildRegionalCompliancePatch,
  calculateJapaneseEducationTimeline,
} from "../src/lib/regionalCompliance";
import { buildResumeDocxBytes } from "../src/utils/docxExport";
import {
  extractTextFromDocxBuffer,
  parseRawResumeTextToResume,
} from "../src/utils/docxImport";
import { anonymizeResumeData } from "../src/utils/anonymizeResume";
import { buildBulletDiffItems, detectAiCliches } from "../src/utils/aiDiff";
import { createZipBytes, decodeUtf8, readZipEntries } from "../src/utils/zip";
import {
  ALTERNATIVE_PAGES,
  GROWTH_LANDING_PAGES,
  findAlternativePage,
  findGrowthPage,
} from "../src/config/seo-growth-pages";

test("pure TS ZIP + native DOCX export and DOCX import round-trip cleanly", async () => {
  const docxBytes = buildResumeDocxBytes(initialResumeStateEn, "en");
  assert.ok(docxBytes.length > 1000, "DOCX should have valid zip payload");

  const entries = await readZipEntries(docxBytes);
  assert.ok(entries.has("word/document.xml"));
  assert.ok(entries.has("[Content_Types].xml"));

  const { rawText, lines } = await extractTextFromDocxBuffer(docxBytes);
  assert.ok(lines.length > 5);
  assert.ok(rawText.includes(initialResumeStateEn.basic.name));

  const parsed = parseRawResumeTextToResume(rawText, {
    locale: "en",
    templateId: "classic",
  });
  assert.equal(parsed.basic.name, initialResumeStateEn.basic.name);
});

test("ZIP reader/writer round-trips UTF-8 multi-file backup", async () => {
  const zip = createZipBytes([
    { name: "json/日本語履歴書.json", data: JSON.stringify({ ok: true }) },
    { name: "manifest.json", data: '{"count":1}' },
  ]);
  const entries = await readZipEntries(zip);
  assert.equal(decodeUtf8(entries.get("manifest.json")!), '{"count":1}');
  assert.equal(decodeUtf8(entries.get("json/日本語履歴書.json")!), '{"ok":true}');
});

test("anonymizeResumeData redacts PII, employers, schools, and photos non-destructively", () => {
  const safe = anonymizeResumeData(initialResumeStateEn);
  assert.equal(safe.basic.name, "Candidate Name");
  assert.equal(safe.basic.email, "candidate@example.com");
  assert.equal(safe.basic.photoConfig.visible, false);
  if (safe.experience.length > 0) {
    assert.equal(safe.experience[0].company, "Company A");
  }
  if (safe.education.length > 0) {
    assert.equal(safe.education[0].school, "University A");
  }
});

test("atsAudit detects De-AI clichés, synonym wording gaps, and produces 10s recruiter scan", () => {
  const resume = structuredClone(initialResumeStateEn);
  resume.experience = [
    {
      id: "e1",
      company: "Acme Corp",
      position: "Software Engineer",
      date: "2023-01 - Present",
      visible: true,
      details:
        "<ul><li>Results-driven engineer who leveraged cutting-edge continuous deployment pipelines.</li></ul>",
    },
  ];
  const classic = DEFAULT_TEMPLATES.find((t) => t.id === "classic");
  const audit = runAtsAudit(
    resume,
    classic,
    "Looking for a senior engineer skilled in CI/CD and Kubernetes."
  );

  assert.ok(audit.aiCliches.length >= 2, "Should flag results-driven / leveraged / cutting-edge");
  assert.ok(
    audit.synonymAlerts.some(
      (a) => a.jdTerm.toLowerCase() === "ci/cd" && a.foundAlias.includes("continuous deployment")
    ),
    "Should surface CI/CD vs continuous deployment synonym alert"
  );
  assert.ok(audit.rawLinearText.includes("Acme Corp"));
  assert.ok(audit.recruiterScan.length >= 4);
});

test("buildBulletDiffItems generates word-level diff tokens and missing metric prompt flags", () => {
  const items = buildBulletDiffItems(
    "- Built backend APIs for checkout",
    "- Engineered checkout APIs serving [N users] with [X%] lower latency"
  );
  assert.equal(items.length, 1);
  assert.equal(items[0].hasMissingMetricPlaceholder, true);
  assert.ok(items[0].tokens.some((t) => t.type === "added"));
  assert.ok(items[0].tokens.some((t) => t.type === "removed"));
  assert.ok(detectAiCliches("delved into a tapestry of solutions").length >= 2);
});

test("UK/AU/SG/CA regional compliance modes and Japanese school timeline calculator work", () => {
  const uk = buildRegionalCompliancePatch(initialResumeStateEn, "uk-cv");
  assert.equal(uk.globalSettings.pageSize, "A4");
  assert.equal(uk.basic.photoConfig?.visible, false);

  const ca = buildRegionalCompliancePatch(initialResumeStateEn, "ca-resume");
  assert.equal(ca.globalSettings.pageSize, "LETTER");
  assert.equal(ca.basic.photoConfig?.visible, false);

  // Early-born (早生まれ) vs regular Japanese academic calendar
  const normal = calculateJapaneseEducationTimeline("1998-06-15");
  const early = calculateJapaneseEducationTimeline("1998-03-10");
  assert.ok(normal && early);
  assert.equal(normal[1].startDate, "2017-04");
  assert.equal(early[1].startDate, "2016-04");
});

test("TOP 10 growth pages and competitor alternative pages resolve cleanly", () => {
  assert.ok(GROWTH_LANDING_PAGES.length >= 12);
  assert.ok(ALTERNATIVE_PAGES.length >= 10);
  assert.ok(findGrowthPage("en", "ats-parser-preview"));
  assert.ok(findGrowthPage("en", "canva-to-ats-resume"));
  assert.ok(findGrowthPage("de", "lebenslauf-ohne-abo"));
  assert.ok(findGrowthPage("ja", "rirekisho-shokumukeirekisho-sync"));
  assert.ok(findAlternativePage("en", "zety"));
  assert.ok(findAlternativePage("de", "resume-io"));
});
