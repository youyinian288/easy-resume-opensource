import test from "node:test";
import assert from "node:assert/strict";
import { initialResumeStateEn } from "../src/config/initialResumeData";
import { DEFAULT_TEMPLATES } from "../src/config";
import { buildCleanPdfMetadata, normalizePdfText } from "../src/pdf/metadata";
import { buildCleanResumeDocxBytes } from "../src/utils/docxExport";
import { readZipEntries, decodeUtf8 } from "../src/utils/zip";
import { scrubPdfMetadataInPlace } from "../src/utils/pdfTextExtract";
import { estimateAtsTenure, runAtsAudit } from "../src/lib/atsAudit";
import {
  collectAllResumeTags,
  extractActiveBullets,
  filterEntriesByTag,
  hideBulletAt,
  parseTagsInput,
  restoreHiddenBulletAt,
} from "../src/utils/masterResume";
import {
  buildApplicationFileStem,
  buildUnemploymentLogCsv,
} from "../src/store/useApplicationTrackerStore";
import { redactPiiForAi, restorePiiFromAi } from "../src/lib/piiRedaction";
import type { ResumeData } from "../src/types/resume";

function makeSampleResume(): ResumeData {
  return {
    ...structuredClone(initialResumeStateEn),
    id: "test-resume-1",
    title: "Staff Backend Resume",
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-14T00:00:00.000Z",
    templateId: "classic",
    basic: {
      ...structuredClone(initialResumeStateEn.basic),
      name: "Alex Rivera",
      title: "Staff Backend Engineer",
      email: "alex.rivera@example.com",
      phone: "+1 (415) 555-0199",
      location: "Seattle, WA",
    },
    experience: [
      {
        id: "exp-1",
        company: "Acme Cloud",
        position: "Senior Backend Engineer",
        date: "2022-01 - 2025-01",
        details:
          "<ul><li><p>Built distributed Go services handling 40k RPS with 99.99% uptime.</p></li><li><p>Cut AWS bill by 28% using spot fleets and autoscaling.</p></li></ul>",
        visible: true,
        tags: ["Backend", "Cloud"],
      },
      {
        id: "exp-2",
        company: "Beta Apps",
        position: "Software Engineer",
        date: "2020-01 - 2022-06",
        details:
          "<ul><li><p>Shipped TypeScript APIs and PostgreSQL migrations.</p></li></ul>",
        visible: true,
        tags: ["Frontend", "Backend"],
      },
    ],
  };
}

test("buildCleanPdfMetadata & normalizePdfText strip React footprints and Unicode ligatures", () => {
  const resume = makeSampleResume();
  const meta = buildCleanPdfMetadata(resume);
  assert.equal(meta.author, "Alex Rivera");
  assert.equal(meta.title, "Staff Backend Resume");
  assert.doesNotMatch(`${meta.author} ${meta.creator} ${meta.producer}`, /react/i);

  assert.equal(normalizePdfText("ef\uFB01cient \uFB02ow \uFB03ce\u200B"), "efficient flow ffice");
});

test("buildCleanResumeDocxBytes generates valid table-free OOXML with tab stops and optional redaction", async () => {
  const resume = makeSampleResume();
  const bytes = buildCleanResumeDocxBytes(resume, { locale: "en" });
  const entries = await readZipEntries(bytes);

  assert.ok(entries.has("[Content_Types].xml"));
  assert.ok(entries.has("word/document.xml"));
  assert.ok(entries.has("docProps/core.xml"));

  const docXml = decodeUtf8(entries.get("word/document.xml")!);
  const coreXml = decodeUtf8(entries.get("docProps/core.xml")!);

  // Strictly zero invisible tables
  assert.ok(!docXml.includes("<w:tbl"), "DOCX must not contain invisible tables");
  assert.ok(docXml.includes('w:val="right"'), "DOCX should use right-aligned tab stops");
  assert.ok(docXml.includes("Alex Rivera"));
  assert.ok(docXml.includes("alex.rivera@example.com"));
  assert.ok(coreXml.includes("<dc:creator>Alex Rivera</dc:creator>"));

  // Recruiter contact redaction mode
  const redactedBytes = buildCleanResumeDocxBytes(resume, {
    locale: "en",
    redactContacts: true,
  });
  const redactedEntries = await readZipEntries(redactedBytes);
  const redactedDocXml = decodeUtf8(redactedEntries.get("word/document.xml")!);
  assert.ok(!redactedDocXml.includes("alex.rivera@example.com"));
  assert.ok(!redactedDocXml.includes("+1 (415) 555-0199"));
});

test("scrubPdfMetadataInPlace removes tool fingerprints while preserving exact byte length", () => {
  const fakePdf =
    "%PDF-1.4\n1 0 obj << /Author (React-PDF) /Creator (Jobright AI Builder) /Producer (react-pdf 4.9) >> endobj\n%%EOF";
  const input = new Uint8Array(Array.from(fakePdf).map((c) => c.charCodeAt(0)));
  const { bytes, scrubbedFields } = scrubPdfMetadataInPlace(input, {
    author: "Alex R",
  });

  assert.equal(bytes.length, input.length, "Byte length must stay identical for xref safety");
  assert.deepEqual(scrubbedFields.sort(), ["Author", "Creator", "Producer"]);
  const text = Array.from(bytes)
    .map((b) => String.fromCharCode(b))
    .join("");
  assert.ok(!text.includes("React-PDF"));
  assert.ok(!text.includes("Jobright"));
  assert.ok(text.includes("/Author (Alex R"));
});

test("estimateAtsTenure merges overlapping dates and runAtsAudit reports parser diagnostics", () => {
  // 2020-01..2022-06 overlaps with 2022-01..2025-01 => merged 2020-01..2025-01 (61 months ≈ 5.1 yrs)
  const tenure = estimateAtsTenure(["2022-01 - 2025-01", "2020-01 - 2022-06"]);
  assert.equal(tenure.unparseableDatesCount, 0);
  assert.ok(
    tenure.estimatedTenureYears !== null &&
      tenure.estimatedTenureYears >= 5.0 &&
      tenure.estimatedTenureYears <= 5.2
  );

  const resume = makeSampleResume();
  resume.experience[0].details =
    "<ul><li><p>Built cloud pipeline — improved latency by 40%.</p></li></ul>";
  const classic = DEFAULT_TEMPLATES.find((t) => t.id === "classic");
  const audit = runAtsAudit(
    resume,
    classic,
    "Principal Product Manager\nLooking for Amazon Web Services and Kubernetes expertise."
  );

  assert.ok(audit.parserDiagnostics.emDashCount >= 1);
  assert.equal(audit.parserDiagnostics.unparseableDatesCount, 0);
  assert.equal(audit.parserDiagnostics.headlineMatched, false);
  assert.equal(audit.parserDiagnostics.jdHeadline, "Principal Product Manager");
});

test("Master Resume bullet toggles and tag filters are non-destructive", () => {
  const resume = makeSampleResume();
  const initialBullets = extractActiveBullets(resume.experience[0].details);
  assert.equal(initialBullets.length, 2);

  const afterHide = hideBulletAt(resume.experience[0].details, [], 0);
  assert.equal(extractActiveBullets(afterHide.html).length, 1);
  assert.equal(afterHide.hiddenBullets.length, 1);

  const afterRestore = restoreHiddenBulletAt(afterHide.html, afterHide.hiddenBullets, 0);
  assert.equal(extractActiveBullets(afterRestore.html).length, 2);
  assert.equal(afterRestore.hiddenBullets.length, 0);

  assert.deepEqual(parseTagsInput("Backend, Cloud, Backend"), ["Backend", "Cloud"]);
  assert.deepEqual(collectAllResumeTags(resume), ["Backend", "Cloud", "Frontend"]);

  const filtered = filterEntriesByTag(resume.experience, "Cloud");
  assert.equal(filtered[0].visible, true);
  assert.equal(filtered[1].visible, false);
});

test("Application tracker CSV export and file naming work cleanly", () => {
  const stem = buildApplicationFileStem({
    candidateName: "Alex Rivera",
    resumeTitle: "Base Resume",
    company: "Stripe",
    role: "Staff Engineer",
  });
  assert.equal(stem, "Alex_Rivera_Stripe_Staff_Engineer");

  const csv = buildUnemploymentLogCsv([
    {
      id: "1",
      company: "Acme, Inc.",
      role: "Backend Engineer",
      appliedAt: "2026-12-14",
      status: "applied",
      resumeId: "r1",
      resumeTitle: "Backend v2",
      jobUrl: "https://acme.example/jobs/1",
      createdAt: "2026-12-14T00:00:00.000Z",
      updatedAt: "2026-12-14T00:00:00.000Z",
    },
  ]);
  assert.match(csv, /^Date Applied,Company \/ Employer/);
  assert.ok(csv.includes('"Acme, Inc."'));
  assert.ok(csv.includes("Backend v2"));
});

test("redactPiiForAi masks email, phone, and candidate name and restores cleanly", () => {
  const input =
    "Alex Rivera (alex.rivera@example.com, +1 415-555-0199) led migration from 2022-2025 cutting costs 30%.";
  const { redactedText, tokenMap, redactedCount } = redactPiiForAi(input, "Alex Rivera");

  assert.equal(redactedCount, 3);
  assert.ok(!redactedText.includes("alex.rivera@example.com"));
  assert.ok(!redactedText.includes("415-555-0199"));
  assert.ok(!redactedText.includes("Alex Rivera"));
  assert.ok(redactedText.includes("2022-2025"), "Date ranges must not be mistaken for phone numbers");

  const restored = restorePiiFromAi(redactedText, tokenMap);
  assert.equal(restored, input);
});
