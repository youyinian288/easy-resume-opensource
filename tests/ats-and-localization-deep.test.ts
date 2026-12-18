import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_TEMPLATES } from "../src/config";
import { initialResumeState } from "../src/config/initialResumeData";
import {
  initialResumeStateDe,
  initialResumeStateFr,
} from "../src/config/regionalResumeData";
import { runAtsAudit } from "../src/lib/atsAudit";
import {
  buildCoverLetterAIPromptInstructions,
  resolveCoverLetterParagraphs,
} from "../src/lib/coverLetter";
import {
  formatCefrLevelLabel,
  getPrioritizedTemplates,
} from "../src/lib/regionalCompliance";
import {
  buildTranslationInstructions,
  createTranslatedRegionalResume,
} from "../src/lib/regionalTranslation";
import type { ImportedResumeContent } from "../src/lib/resume-import-schema";
import { getTemplateById } from "../src/lib/templatePreview";
import type { ResumeData } from "../src/types/resume";
import { parseAndNormalizeResumeJson } from "../src/utils/resumeJsonImport";

test("resolveCoverLetterParagraphs respects custom body and includes DE salary/start date in auto mode", () => {
  const deAuto = structuredClone(initialResumeStateDe) as ResumeData;
  const autoParagraphs = resolveCoverLetterParagraphs(deAuto, "de");
  assert.ok(
    autoParagraphs.some(
      (p) =>
        p.includes("72.000 € brutto/Jahr") &&
        p.includes("ab sofort")
    ),
    "Expected German default cover letter to include salaryExpectation and earliestStartDate"
  );

  const deCustom: ResumeData = {
    ...deAuto,
    basic: {
      ...deAuto.basic,
      coverLetterContent: "Absatz eins.\n\nAbsatz zwei mit Gehalt.",
    },
  };
  assert.deepEqual(resolveCoverLetterParagraphs(deCustom, "de"), [
    "Absatz eins.",
    "Absatz zwei mit Gehalt.",
  ]);

  const frAuto = structuredClone(initialResumeStateFr) as ResumeData;
  const frAlternanceAuto: ResumeData = {
    ...frAuto,
    basic: {
      ...frAuto.basic,
      coverLetterContent: "",
      alternanceRhythm: "Alternance : 3 sem. entreprise / 1 sem. école",
    },
  };
  const frParagraphs = resolveCoverLetterParagraphs(frAlternanceAuto, "fr");
  assert.ok(
    frParagraphs[0]?.includes("Alternance\u00A0: 3 sem. entreprise / 1 sem. école"),
    "Expected French default cover letter to include alternanceRhythm with non-breaking space"
  );

  const aiPromptDe = buildCoverLetterAIPromptInstructions(
    deAuto,
    "de",
    "Gesucht: Senior Swift Engineer mit SwiftUI"
  );
  assert.match(aiPromptDe, /72\.000 € brutto\/Jahr/);
  assert.match(aiPromptDe, /ab sofort/);
  assert.match(aiPromptDe, /SwiftUI/);
});

test("runAtsAudit validates single-column guardrail, compliance checks, and JD keyword match", () => {
  const base = structuredClone(initialResumeState) as unknown as ResumeData;
  const modernTpl = getTemplateById("modern");
  const classicTpl = getTemplateById("classic");

  const multiColAudit = runAtsAudit(
    {
      ...base,
      globalSettings: { ...base.globalSettings, pageSize: "A4" },
    },
    modernTpl,
    "Looking for a Senior React TypeScript Engineer with GraphQL and Kubernetes experience"
  );
  assert.equal(
    multiColAudit.checks.find((c) => c.id === "singleColumnTemplate")?.status,
    "fail"
  );
  assert.equal(
    multiColAudit.checks.find((c) => c.id === "noPhoto")?.status,
    "fail"
  );
  assert.ok(multiColAudit.missingKeywords.includes("Kubernetes"));

  const usCompliant: ResumeData = {
    ...base,
    basic: {
      ...base.basic,
      photo: "",
      photoConfig: { ...base.basic.photoConfig, visible: false },
      fieldOrder: (base.basic.fieldOrder ?? []).map((f) =>
        f.key === "birthDate" || f.key === "employementStatus"
          ? { ...f, visible: false }
          : f
      ),
      workAuthorization: "US Citizen",
    },
    experience: [
      {
        id: "exp-1",
        company: "Acme Corp",
        position: "Senior Software Engineer",
        date: "2022-01 - Present",
        details:
          "<ul><li>Architected React and TypeScript micro-frontends reducing bundle size by 40%</li><li>Engineered GraphQL API gateway serving 2M daily requests</li></ul>",
        visible: true,
      },
    ],
    globalSettings: {
      ...base.globalSettings,
      complianceMode: "us-ats",
      pageSize: "LETTER",
    },
  };

  const classicAudit = runAtsAudit(
    usCompliant,
    classicTpl,
    "Senior React TypeScript GraphQL Engineer"
  );
  assert.equal(
    classicAudit.checks.find((c) => c.id === "singleColumnTemplate")?.status,
    "pass"
  );
  assert.equal(
    classicAudit.checks.find((c) => c.id === "paperSizeLetter")?.status,
    "pass"
  );
  assert.equal(
    classicAudit.checks.find((c) => c.id === "paperSizeLetter")?.copyKey,
    undefined
  );

  // UK / EU / AU A4 resumes in non-US-ATS mode should pass with A4 copy instead of warning for US Letter.
  const ukA4Audit = runAtsAudit(
    {
      ...usCompliant,
      globalSettings: {
        ...usCompliant.globalSettings,
        complianceMode: "auto",
        pageSize: "A4",
      },
    },
    classicTpl,
    "Senior React TypeScript GraphQL Engineer"
  );
  assert.equal(
    ukA4Audit.checks.find((c) => c.id === "paperSizeLetter")?.status,
    "pass"
  );
  assert.equal(
    ukA4Audit.checks.find((c) => c.id === "paperSizeLetter")?.copyKey,
    "paperSizeA4"
  );

  // Explicit US-ATS mode with A4 should still warn and offer the US Letter fix.
  const usModeA4Audit = runAtsAudit(
    {
      ...usCompliant,
      globalSettings: {
        ...usCompliant.globalSettings,
        complianceMode: "us-ats",
        pageSize: "A4",
      },
    },
    classicTpl
  );
  assert.equal(
    usModeA4Audit.checks.find((c) => c.id === "paperSizeLetter")?.status,
    "warn"
  );
  assert.equal(
    usModeA4Audit.checks.find((c) => c.id === "paperSizeLetter")?.copyKey,
    undefined
  );
  assert.equal(
    classicAudit.checks.find((c) => c.id === "noPhoto")?.status,
    "pass"
  );
  assert.equal(
    classicAudit.checks.find((c) => c.id === "actionVerbs")?.status,
    "pass"
  );
  assert.ok(classicAudit.matchedKeywords.includes("React"));
  assert.ok(classicAudit.matchedKeywords.includes("TypeScript"));
  assert.ok(classicAudit.structuralScore >= 90);
});

test("createTranslatedRegionalResume supports de-de, fr-fr, ja-jp, and en-us with regional compliance", () => {
  const source = structuredClone(initialResumeState) as unknown as ResumeData;
  source.languages = [
    { id: "l1", name: "Deutsch", level: "C1", visible: true },
  ];

  const translatedPayload: ImportedResumeContent = {
    title: "Lebenslauf – Max Mustermann",
    basic: {
      name: "Max Mustermann",
      title: "Senior Software-Ingenieur",
      email: "max@example.de",
      phone: "+49 170 1111111",
      location: "Berlin",
      employementStatus: "",
      birthDate: "1994-03-10",
      customFields: [],
    },
    education: [
      {
        school: "TU Berlin",
        major: "Informatik",
        degree: "Master of Science",
        startDate: "2015-10",
        endDate: "2018-09",
        gpa: "",
        description: ["Verteilte Systeme"],
      },
    ],
    experience: [
      {
        company: "CloudWerk GmbH",
        position: "Senior Software-Ingenieur",
        date: "2020-01 - heute",
        details: ["Architektur einer hochverfügbaren Plattform mit 99,99 % Uptime."],
      },
    ],
    projects: [],
    publications: [],
    skills: ["TypeScript, Go, Kubernetes"],
    selfEvaluation: ["Erfahrener Entwickler."],
    customSections: [],
  };

  assert.match(buildTranslationInstructions("de-de"), /German/i);
  assert.match(buildTranslationInstructions("fr-fr"), /French/i);
  assert.match(buildTranslationInstructions("ja-jp"), /Japanese/i);

  const deCopy = createTranslatedRegionalResume(source, translatedPayload, {
    target: "de-de",
    applyRegionalCompliance: true,
  });
  assert.equal(deCopy.templateId, "de-lebenslauf");
  assert.equal(deCopy.globalSettings.complianceMode, "de-din");
  assert.equal(deCopy.globalSettings.pageSize, "A4");
  assert.equal(deCopy.globalSettings.dateFormat, "MM/YYYY");
  assert.equal(deCopy.basic.photoConfig.aspectRatio, "3:4");
  assert.equal(deCopy.languages?.length, 1);

  const usCopy = createTranslatedRegionalResume(source, translatedPayload, {
    target: "en-us",
    applyRegionalCompliance: true,
  });
  assert.equal(usCopy.templateId, "classic");
  assert.equal(usCopy.globalSettings.complianceMode, "us-ats");
  assert.equal(usCopy.globalSettings.pageSize, "LETTER");
  assert.equal(usCopy.basic.photoConfig.visible, false);
});

test("US ATS prioritizes single-column templates, CEFR labels localize cleanly, and JSON round-trips deep fields", () => {
  const usOrdered = getPrioritizedTemplates(DEFAULT_TEMPLATES, "us-ats");
  assert.equal(usOrdered[0]?.id, "classic");
  const firstNonAtsIdx = usOrdered.findIndex((t) => t.atsFriendly !== true);
  assert.ok(firstNonAtsIdx >= 5);
  assert.ok(
    usOrdered.slice(0, firstNonAtsIdx).every((t) => t.atsFriendly === true)
  );

  assert.equal(formatCefrLevelLabel("native", "de"), "Muttersprache");
  assert.equal(formatCefrLevelLabel("bilingual", "fr"), "Bilingue");
  assert.equal(formatCefrLevelLabel("C1", "de"), "C1");

  const iosDePayload = JSON.stringify({
    name: { id: "name", value: "Lukas Weber" },
    birthPlace: { id: "birthPlace", value: "Augsburg" },
    nationality: { id: "nationality", value: "Deutsch" },
    targetCompany: { id: "targetCompany", value: "AlpenCloud GmbH" },
    salaryExpectation: { id: "salaryExpectation", value: "75.000 €" },
    earliestStartDate: { id: "earliestStartDate", value: "ab sofort" },
    coverLetterContent: { id: "coverLetterContent", value: "Custom DE paragraph." },
    signatureImage: { id: "signatureImage", value: "data:image/png;base64,AAA" },
    languageSkills: [
      { id: "11111111-1111-1111-1111-111111111111", name: "Deutsch", level: "native", visible: true },
      { id: "22222222-2222-2222-2222-222222222222", name: "Englisch", level: "C1", note: "TOEIC 920", visible: true },
    ],
  });

  const imported = parseAndNormalizeResumeJson(iosDePayload, { locale: "de" });
  assert.equal(imported.globalSettings.complianceMode, "de-din");
  assert.equal(imported.basic.salaryExpectation, "75.000 €");
  assert.equal(imported.basic.earliestStartDate, "ab sofort");
  assert.equal(imported.basic.coverLetterContent, "Custom DE paragraph.");
  assert.equal(imported.basic.signatureImage, "data:image/png;base64,AAA");
  assert.equal(imported.languages?.length, 2);
  assert.equal(imported.languages?.[1]?.note, "TOEIC 920");

  const roundTripped = parseAndNormalizeResumeJson(JSON.stringify(imported), {
    locale: "de",
    preserveId: true,
  });
  assert.equal(roundTripped.basic.salaryExpectation, "75.000 €");
  assert.equal(roundTripped.languages?.length, 2);
});
