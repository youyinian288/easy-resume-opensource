import type { ResumeData } from "@/types/resume";
import { stripHtmlToLines } from "./regionalCompliance";

function formatGermanSchoolDative(school: string): string {
  const trimmed = school.trim();
  // Inflect leading German feminine adjectives for "an der ..." (Dativ), e.g.
  // "Technische Universität München" -> "Technischen Universität München".
  if (/^(Technische|Freie|Rheinische|Westfälische|Bayersche|Bayerische|Staatliche|Private|Europäische|Internationale)\s+/i.test(trimmed)) {
    return trimmed.replace(/^([A-Za-zÄÖÜäöüß]+e)\s+/, "$1n ");
  }
  return trimmed;
}

export function buildDefaultGermanCoverLetterParagraphs(
  data: ResumeData
): string[] {
  const { basic } = data;
  const targetCompany = (basic.targetCompany || "").trim() || "Ihrem Unternehmen";
  const role = (basic.title || "").trim();
  const summaryLines = stripHtmlToLines(data.selfEvaluationContent);
  const recentWork = (data.experience ?? []).find((e) => e.visible !== false);
  const recentEdu = (data.education ?? []).find((e) => e.visible !== false);
  const skillLines = stripHtmlToLines(data.skillContent).slice(0, 3);

  const paragraphs: string[] = [];
  if (role) {
    paragraphs.push(
      `mit großem Interesse bewerbe ich mich bei ${targetCompany} um die Position als ${role}.`
    );
  } else {
    paragraphs.push(
      `mit großem Interesse bewerbe ich mich um eine Mitarbeit bei ${targetCompany}.`
    );
  }

  if (summaryLines.length > 0) {
    paragraphs.push(summaryLines.join(" "));
  }

  if (recentWork && (recentWork.position || recentWork.company)) {
    const workBullets = stripHtmlToLines(recentWork.details).slice(0, 2).join(" ");
    const roleDesc = [
      recentWork.position,
      recentWork.company ? `bei ${recentWork.company}` : "",
    ]
      .filter(Boolean)
      .join(" ");
    if (workBullets) {
      paragraphs.push(
        `In meiner Tätigkeit als ${roleDesc} konnte ich unter anderem folgende Ergebnisse erzielen: ${workBullets}`
      );
    } else {
      paragraphs.push(
        `In meiner bisherigen Tätigkeit als ${roleDesc} habe ich praxisnahe Produkt- und Entwicklungsaufgaben eigenverantwortlich umgesetzt.`
      );
    }
  }

  if (recentEdu && recentEdu.school) {
    const degree = [recentEdu.degree, recentEdu.major].filter(Boolean).join(" – ");
    const schoolDative = formatGermanSchoolDative(recentEdu.school);
    paragraphs.push(
      degree
        ? `Meine akademische Ausbildung (${degree}) an der ${schoolDative} bildet hierfür eine fundierte theoretische Grundlage.`
        : `Mein Studium an der ${schoolDative} bildet hierfür eine fundierte theoretische Grundlage.`
    );
  }

  if (skillLines.length > 0) {
    paragraphs.push(
      `Meine fachlichen Schwerpunkte liegen insbesondere in: ${skillLines.join("; ")}.`
    );
  }

  const salary = (basic.salaryExpectation || "").trim();
  const start = (basic.earliestStartDate || "").trim();
  if (salary && start) {
    paragraphs.push(
      `Meine Gehaltsvorstellung liegt bei ${salary}. Mein frühestmöglicher Eintrittstermin ist ${start}.`
    );
  } else if (salary) {
    paragraphs.push(`Meine Gehaltsvorstellung liegt bei ${salary}.`);
  } else if (start) {
    paragraphs.push(`Mein frühestmöglicher Eintrittstermin ist ${start}.`);
  }

  paragraphs.push(
    "Über eine Einladung zu einem persönlichen Gespräch freue ich mich sehr."
  );

  return paragraphs;
}

function applyFrenchNonBreakingSpaces(text: string): string {
  return text.replace(/ ([;:!?])/g, "\u00A0$1");
}

export function buildDefaultFrenchCoverLetterParagraphs(
  data: ResumeData
): string[] {
  const { basic } = data;
  const role = (basic.title || "").trim();
  const alternance = (basic.alternanceRhythm || "").trim();
  const summaryLines = stripHtmlToLines(data.selfEvaluationContent);
  const recentWork = (data.experience ?? []).find((e) => e.visible !== false);
  const recentEdu = (data.education ?? []).find((e) => e.visible !== false);
  const skillLines = stripHtmlToLines(data.skillContent).slice(0, 3);

  const companyPhrase = (basic.targetCompany || "").trim()
    ? ` au sein de ${(basic.targetCompany || "").trim()}`
    : " au sein de votre équipe";
  const alternanceSuffix = alternance ? ` (${alternance})` : "";

  const paragraphs: string[] = [];
  if (role) {
    paragraphs.push(
      `C'est avec un vif intérêt que je vous propose ma candidature au poste de ${role}${companyPhrase}${alternanceSuffix}.`
    );
  } else {
    paragraphs.push(
      `C'est avec un vif intérêt que je vous soumets ma candidature${companyPhrase}${alternanceSuffix}.`
    );
  }

  if (summaryLines.length > 0) {
    paragraphs.push(summaryLines.join(" "));
  }

  if (recentWork && (recentWork.position || recentWork.company)) {
    const workDesc = [
      recentWork.position,
      recentWork.company ? `chez ${recentWork.company}` : "",
    ]
      .filter(Boolean)
      .join(" ");
    const highlights = stripHtmlToLines(recentWork.details).slice(0, 2).join(" ");
    if (highlights) {
      paragraphs.push(
        `Lors de mon expérience en tant que ${workDesc}, j'ai notamment contribué aux réalisations suivantes\u00A0: ${highlights}`
      );
    } else {
      paragraphs.push(
        `Lors de mon expérience en tant que ${workDesc}, j'ai mené à bien des missions concrètes en collaboration avec les équipes produit et techniques.`
      );
    }
  }

  if (recentEdu && recentEdu.school) {
    const degree = [recentEdu.degree, recentEdu.major].filter(Boolean).join(" – ");
    paragraphs.push(
      degree
        ? `Ma formation (${degree}) à ${recentEdu.school} complète cette expérience pratique et renforce ma maîtrise technique.`
        : `Mon parcours académique à ${recentEdu.school} m'a permis d'acquérir des bases solides et opérationnelles.`
    );
  }

  if (skillLines.length > 0) {
    paragraphs.push(
      `Mes compétences clés portent notamment sur\u00A0: ${skillLines.join("\u00A0; ")}.`
    );
  }

  paragraphs.push(
    "Dans l'attente de votre retour, je vous prie d'agréer, Madame, Monsieur, l'expression de mes salutations distinguées."
  );

  return paragraphs.map(applyFrenchNonBreakingSpaces);
}

export type CoverLetterRegion = "de" | "fr" | "en" | "jp";

export function buildDefaultEnglishCoverLetterParagraphs(
  data: ResumeData
): string[] {
  const { basic } = data;
  const targetCompany = (basic.targetCompany || "").trim() || "your team";
  const role = (basic.title || "").trim() || "this position";
  const recentWork = (data.experience ?? []).find((e) => e.visible !== false);
  const skillLines = stripHtmlToLines(data.skillContent).slice(0, 2);

  const paragraphs: string[] = [
    `I am writing to express my strong interest in the ${role} opportunity at ${targetCompany}.`,
  ];

  if (recentWork && (recentWork.position || recentWork.company)) {
    const bullets = stripHtmlToLines(recentWork.details).slice(0, 2).join(" ");
    const roleDesc = [recentWork.position, recentWork.company ? `at ${recentWork.company}` : ""]
      .filter(Boolean)
      .join(" ");
    paragraphs.push(
      bullets
        ? `Most recently as ${roleDesc}, I delivered concrete outcomes including: ${bullets}`
        : `Most recently as ${roleDesc}, I owned cross-functional execution from design through delivery.`
    );
  }

  if (skillLines.length > 0) {
    paragraphs.push(`My core technical and domain strengths include ${skillLines.join("; ")}.`);
  }

  paragraphs.push(
    `I would welcome the opportunity to discuss how my background aligns with ${targetCompany}'s goals. Thank you for your time and consideration.`
  );

  return paragraphs;
}

export function buildDefaultJapaneseCoverLetterParagraphs(
  data: ResumeData
): string[] {
  const { basic } = data;
  const targetCompany = (basic.targetCompany || "").trim() || "貴社";
  const role = (basic.title || "").trim();
  const recentWork = (data.experience ?? []).find((e) => e.visible !== false);
  const skillLines = stripHtmlToLines(data.skillContent).slice(0, 2);

  const paragraphs: string[] = [
    role
      ? `${targetCompany}の${role}ポジションに強く魅力を感じ、応募いたしました。`
      : `${targetCompany}の事業および募集要項に強く魅力を感じ、応募いたしました。`,
  ];

  if (recentWork && (recentWork.position || recentWork.company)) {
    const bullets = stripHtmlToLines(recentWork.details).slice(0, 2).join(" ");
    paragraphs.push(
      bullets
        ? `これまで${recentWork.company || "前職"}にて${recentWork.position || "実務"}を担当し、${bullets}といった成果を上げてまいりました。`
        : `これまで${recentWork.company || "前職"}にて${recentWork.position || "実務"}を担当し、課題解決と品質向上に取り組んでまいりました。`
    );
  }

  if (skillLines.length > 0) {
    paragraphs.push(`培ってきたスキル（${skillLines.join("・")}）を活かし、${targetCompany}の事業成長に貢献したいと考えております。`);
  }

  paragraphs.push("面接の機会をいただけますと幸いです。何卒よろしくお願い申し上げます。");
  return paragraphs;
}

export function resolveCoverLetterParagraphs(
  data: ResumeData,
  region: CoverLetterRegion
): string[] {
  const custom = (data.basic.coverLetterContent ?? "").trim();
  if (custom) {
    if (/<[a-z][\s\S]*>/i.test(custom)) {
      const lines = stripHtmlToLines(custom);
      if (lines.length > 0) return lines;
    }
    const split = custom
      .split(/\r?\n\s*\r?\n+/)
      .map((p) => p.replace(/\s*\r?\n\s*/g, " ").trim())
      .filter(Boolean);
    if (split.length > 0) return split;
  }

  if (region === "de") return buildDefaultGermanCoverLetterParagraphs(data);
  if (region === "fr") return buildDefaultFrenchCoverLetterParagraphs(data);
  if (region === "jp") return buildDefaultJapaneseCoverLetterParagraphs(data);
  return buildDefaultEnglishCoverLetterParagraphs(data);
}

export function buildCoverLetterAIPromptInstructions(
  data: ResumeData,
  region: CoverLetterRegion,
  jobDescription: string
): string {
  const company = (data.basic.targetCompany || "").trim();
  const role = (data.basic.title || "").trim();
  const jd = jobDescription.trim();

  if (region === "de") {
    const extraFacts = [
      company ? `Target company: ${company}` : null,
      role ? `Target position: ${role}` : null,
      data.basic.salaryExpectation?.trim()
        ? `Salary expectation (Gehaltsvorstellung): ${data.basic.salaryExpectation.trim()}`
        : null,
      data.basic.earliestStartDate?.trim()
        ? `Earliest start / notice period (Eintrittstermin): ${data.basic.earliestStartDate.trim()}`
        : null,
    ]
      .filter(Boolean)
      .join("\n");

    return [
      "Task: Write ONLY the body paragraphs of a formal German DIN 5008 cover letter (Anschreiben) in 100% natural, idiomatic German.",
      "Do NOT include sender header, recipient address block, date, Betreff line, salutation ('Sehr geehrte...'), or closing ('Mit freundlichen Grüßen'). Output clean paragraphs separated by blank lines (no Markdown headings or bullet lists).",
      "Strictly ground every claim in the provided resume facts. NEVER invent employers, degrees, certifications, metrics, or technologies not present in the resume.",
      extraFacts,
      jd ? `Target Job Description (align relevant real experience to these requirements):\n${jd}` : "",
      "Include salary expectation and earliest start date naturally in the penultimate paragraph if provided above.",
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  if (region === "en") {
    return [
      "Task: Write ONLY the body paragraphs of a crisp, human-sounding English cover letter (3–4 short paragraphs).",
      "Do NOT include header/address, salutation, or sign-off. Avoid robotic AI clichés ('delve', 'tapestry', 'results-driven', 'passionate').",
      "Strictly ground every claim in the provided resume facts. NEVER fabricate employers, degrees, metrics, or skills.",
      company ? `Target company: ${company}` : "",
      role ? `Target role: ${role}` : "",
      jd ? `Target Job Description:\n${jd}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  if (region === "jp") {
    return [
      "Task: Write ONLY the body paragraphs of a natural, polite Japanese motivation statement (志望動機 / 添え状) in business Japanese (です・ます調).",
      "Strictly ground every claim in the provided resume facts. NEVER fabricate employers, certifications, or metrics.",
      company ? `Target company: ${company}` : "",
      role ? `Target role: ${role}` : "",
      jd ? `Target Job Description:\n${jd}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  const extraFrFacts = [
    company ? `Target company: ${company}` : null,
    role ? `Target position: ${role}` : null,
    data.basic.alternanceRhythm?.trim()
      ? `Alternance rhythm: ${data.basic.alternanceRhythm.trim()}`
      : null,
  ]
    .filter(Boolean)
    .join("\n");

  return [
    "Task: Write ONLY the body paragraphs of a formal French cover letter (Lettre de motivation) in 100% natural, idiomatic French (style professionnel : Vous / Je / Nous).",
    "Do NOT include sender header, recipient block, date, Objet line, salutation ('Madame, Monsieur,'), or signature. End with a polite formal closing sentence ('Dans l'attente de votre retour, je vous prie d'agréer...'). Output clean paragraphs separated by blank lines (no Markdown headings or bullet lists).",
    "Strictly ground every claim in the provided resume facts. NEVER invent employers, degrees, certifications, metrics, or technologies not present in the resume.",
    extraFrFacts,
    jd ? `Target Job Description (align relevant real experience to these requirements):\n${jd}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}
