import type { ResumeData } from "@/types/resume";

export const ANONYMOUS_PDF_NAME = "Anonymized-Resume.pdf";

export interface AnonymizeOptions {
  maskPersonalInfo?: boolean;
  maskCompanies?: boolean;
  maskSchools?: boolean;
  hidePhoto?: boolean;
  locale?: string;
}

type AnonymizeLocale = "zh" | "zh-hant" | "en" | "ja" | "de" | "fr";

interface AnonymizeLabels {
  candidateName: string;
  company: string;
  project: string;
  university: string;
  redacted: string;
  metroArea: string;
  anonymizedResume: string;
  pdfName: string;
}

const ANONYMIZE_LABELS: Record<AnonymizeLocale, AnonymizeLabels> = {
  zh: {
    candidateName: "候选人姓名",
    company: "企业",
    project: "项目",
    university: "高校",
    redacted: "[已脱敏]",
    metroArea: "所在城市",
    anonymizedResume: "脱敏简历",
    pdfName: "脱敏简历.pdf",
  },
  "zh-hant": {
    candidateName: "候選人姓名",
    company: "企業",
    project: "專案",
    university: "大專院校",
    redacted: "[已去識別化]",
    metroArea: "所在城市",
    anonymizedResume: "去識別化履歷",
    pdfName: "去識別化履歷.pdf",
  },
  en: {
    candidateName: "Candidate Name",
    company: "Company",
    project: "Project",
    university: "University",
    redacted: "[Redacted]",
    metroArea: "Metro Area",
    anonymizedResume: "Anonymized Resume",
    pdfName: ANONYMOUS_PDF_NAME,
  },
  ja: {
    candidateName: "応募者名",
    company: "企業",
    project: "プロジェクト",
    university: "大学",
    redacted: "[非公開]",
    metroArea: "居住地域",
    anonymizedResume: "匿名化履歴書",
    pdfName: "匿名化履歴書.pdf",
  },
  de: {
    candidateName: "Bewerbername",
    company: "Unternehmen",
    project: "Projekt",
    university: "Hochschule",
    redacted: "[Anonymisiert]",
    metroArea: "Stadt / Region",
    anonymizedResume: "Anonymisierter Lebenslauf",
    pdfName: "Anonymisierter-Lebenslauf.pdf",
  },
  fr: {
    candidateName: "Nom du candidat",
    company: "Entreprise",
    project: "Projet",
    university: "Université",
    redacted: "[Masqué]",
    metroArea: "Ville / Région",
    anonymizedResume: "CV Anonymisé",
    pdfName: "CV-Anonymise.pdf",
  },
};

function resolveAnonymizeLocale(locale?: string): AnonymizeLocale {
  const normalized = (locale || "en").trim().toLowerCase();
  if (
    normalized === "zh-hant" ||
    normalized.startsWith("zh-tw") ||
    normalized.startsWith("zh-hk") ||
    normalized.startsWith("zh-mo")
  ) {
    return "zh-hant";
  }
  if (normalized.startsWith("zh")) return "zh";
  if (normalized.startsWith("ja") || normalized === "jp") return "ja";
  if (normalized.startsWith("de")) return "de";
  if (normalized.startsWith("fr")) return "fr";
  return "en";
}

export function getAnonymousPdfName(locale?: string): string {
  return ANONYMIZE_LABELS[resolveAnonymizeLocale(locale)].pdfName;
}

const ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function labelIndex(prefix: string, index: number): string {
  const letter = ALPHA[index % ALPHA.length];
  return `${prefix} ${letter}`;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const DATE_OR_RANGE_RE =
  /^(?:(?:19|20)\d{2}(?:[./-](?:0?[1-9]|1[0-2])(?:[./-](?:0?[1-9]|[12]\d|3[01]))?)?)(?:\s*[-–—~]\s*(?:(?:19|20)\d{2}(?:[./-](?:0?[1-9]|1[0-2])(?:[./-](?:0?[1-9]|[12]\d|3[01]))?)?))?$/;

const SPACED_NUMBER_RE = /^\d{1,3}(?:[ \t]+\d{3}){2,}$/;
const SPACED_RANGE_RE = /[ \t][-–—][ \t]/;
const PHONE_CANDIDATE_RE =
  /(?<!\d)(?<!\d[./-])(?:\+?\d[\d \t().-]{7,}\d)(?!\d)(?![./-]\d)/g;
const HTML_TAG_SPLIT_RE = /(<\/?[a-zA-Z][^>]*>|<!--[\s\S]*?-->)/g;

function redactPhoneNumbers(segment: string): string {
  return segment.replace(PHONE_CANDIDATE_RE, (match) => {
    const trimmed = match.trim();
    const digits = trimmed.replace(/\D/g, "");
    if (
      digits.length < 9 ||
      digits.length > 15 ||
      DATE_OR_RANGE_RE.test(trimmed) ||
      SPACED_NUMBER_RE.test(trimmed) ||
      SPACED_RANGE_RE.test(trimmed)
    ) {
      return match;
    }
    return "+1 (555) 010-0000";
  });
}

function buildReplacementRegex(needle: string): RegExp {
  const escaped = escapeRegExp(needle);
  const leftBoundary = /^[A-Za-z0-9]/.test(needle) ? "(?<![A-Za-z0-9])" : "";
  const rightBoundary = /[A-Za-z0-9]$/.test(needle) ? "(?![A-Za-z0-9])" : "";
  return new RegExp(`${leftBoundary}${escaped}${rightBoundary}`, "gi");
}

interface CompiledReplacement {
  regex: RegExp;
  replacement: string;
}

function compileReplacements(
  replacements: Array<[string, string]>
): CompiledReplacement[] {
  const seen = new Set<string>();
  const sorted = replacements
    .map(([needle, replacement]) => [needle.trim(), replacement] as const)
    .filter(([needle]) => needle.length >= 2)
    .sort((a, b) => b[0].length - a[0].length);

  const compiled: CompiledReplacement[] = [];
  for (const [needle, replacement] of sorted) {
    const key = needle.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    try {
      compiled.push({ regex: buildReplacementRegex(needle), replacement });
    } catch {
      // Ignore invalid regex edge cases
    }
  }
  return compiled;
}

function redactPlainSegment(
  segment: string,
  compiled: CompiledReplacement[],
  shouldRedactPhones: boolean
): string {
  let out = segment.replace(/(?:https?:\/\/|www\.)[^\s<]+/gi, "example.com");
  out = out.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "candidate@example.com");
  if (shouldRedactPhones) {
    out = redactPhoneNumbers(out);
  }
  for (const { regex, replacement } of compiled) {
    out = out.replace(regex, replacement);
  }
  return out;
}

function redactText(
  text: string | undefined,
  replacements: Array<[string, string]> | CompiledReplacement[],
  options: { redactPhones?: boolean } = {}
): string {
  if (!text) return "";
  const shouldRedactPhones = options.redactPhones !== false;
  const compiled: CompiledReplacement[] =
    replacements.length > 0 && Array.isArray(replacements[0])
      ? compileReplacements(replacements as Array<[string, string]>)
      : (replacements as CompiledReplacement[]);

  const stripped = text.replace(/<\/?a\b[^>]*>/gi, "");
  return stripped
    .split(HTML_TAG_SPLIT_RE)
    .map((segment) => {
      if (
        !segment ||
        (/^<\/?[a-zA-Z][^>]*>$/.test(segment) || /^<!--[\s\S]*?-->$/.test(segment))
      ) {
        return segment;
      }
      return redactPlainSegment(segment, compiled, shouldRedactPhones);
    })
    .join("");
}

export function anonymizeResumeData(
  resume: ResumeData,
  options: AnonymizeOptions = {}
): ResumeData {
  const {
    maskPersonalInfo = true,
    maskCompanies = true,
    maskSchools = true,
    hidePhoto = true,
    locale = "en",
  } = options;
  const labels = ANONYMIZE_LABELS[resolveAnonymizeLocale(locale)];

  const clone: ResumeData = structuredClone(resume);
  const replacements: Array<[string, string]> = [];

  if (maskPersonalInfo && clone.basic.name?.trim()) {
    replacements.push([clone.basic.name.trim(), labels.candidateName]);
  }

  if (maskCompanies) {
    clone.experience = (clone.experience ?? []).map((exp, idx) => {
      const alias = labelIndex(labels.company, idx);
      if (exp.company?.trim()) {
        replacements.push([exp.company.trim(), alias]);
      }
      return {
        ...exp,
        company: exp.company?.trim() ? alias : exp.company,
        logo: "",
      };
    });
    clone.projects = (clone.projects ?? []).map((proj, idx) => {
      const alias = labelIndex(labels.project, idx);
      if (proj.name?.trim()) {
        replacements.push([proj.name.trim(), alias]);
      }
      return {
        ...proj,
        name: proj.name?.trim() ? alias : proj.name,
      };
    });
  }

  if (maskSchools) {
    clone.education = (clone.education ?? []).map((edu, idx) => {
      const alias = labelIndex(labels.university, idx);
      if (edu.school?.trim()) {
        replacements.push([edu.school.trim(), alias]);
      }
      return {
        ...edu,
        school: edu.school?.trim() ? alias : edu.school,
        logo: "",
      };
    });
  }

  if (maskPersonalInfo) {
    const basic = clone.basic;
    for (const value of [basic.location, basic.commonName, basic.furigana, basic.addressFurigana,
      basic.altContactLocation, basic.altContactFurigana, basic.githubUseName, basic.birthPlace]) {
      if (value) replacements.push([value, labels.redacted]);
    }
    // Keep only the fields needed by the anonymous document. In particular,
    // never copy alternate contacts, account details or cover letters.
    clone.basic = {
      name: labels.candidateName,
      title: redactText(basic.title, replacements),
      email: "candidate@example.com",
      phone: "+1 (555) 010-0000",
      location: basic.location ? labels.metroArea : "",
      birthDate: "",
      icons: basic.icons,
      employementStatus: "",
      layout: basic.layout,
      fieldOrder: basic.fieldOrder?.filter(field => !field.custom),
      customFields: [],
      githubKey: "",
      githubUseName: "",
      githubContributionsVisible: false,
      photo: basic.photo,
      photoConfig: basic.photoConfig,
    };
  }

  if (hidePhoto) {
    clone.basic = {
      ...clone.basic,
      photo: "",
      photoConfig: {
        ...clone.basic.photoConfig,
        visible: false,
      },
    };
  }

  clone.title = labels.anonymizedResume;
  const compiled = compileReplacements(replacements);
  const clean = (value?: string) => redactText(value, compiled);
  const cleanDateRange = (value?: string) =>
    redactText(value, compiled, { redactPhones: false });
  clone.menuSections = (clone.menuSections ?? []).map(section => ({
    ...section, title: clean(section.title),
  }));
  clone.publications = (clone.publications ?? []).map(pub => ({
    ...pub,
    title: clean(pub.title),
    authors: maskPersonalInfo ? "" : clean(pub.authors),
    highlightedAuthor: "",
    link: "",
    venue: clean(pub.venue),
    description: clean(pub.description),
  }));
  for (const items of Object.values(clone.customData ?? {})) {
    for (const item of items) {
      item.title = clean(item.title);
      item.subtitle = clean(item.subtitle);
      item.description = clean(item.description);
      item.dateRange = cleanDateRange(item.dateRange);
    }
  }
  clone.selfEvaluationContent = redactText(clone.selfEvaluationContent, compiled);
  clone.skillContent = redactText(clone.skillContent, compiled);
  if (clone.languages) {
    clone.languages = clone.languages.map((lang) => ({
      ...lang,
      note: lang.note ? clean(lang.note) : lang.note,
    }));
  }
  clone.experience = (clone.experience ?? []).map((exp) => ({
    ...exp,
    position: clean(exp.position),
    hiddenBullets: [],
    tags: [],
    details: clean(exp.details),
  }));
  clone.projects = (clone.projects ?? []).map((proj) => ({
    ...proj,
    role: clean(proj.role),
    hiddenBullets: [],
    tags: [],
    link: "",
    linkLabel: "",
    description: redactText(proj.description, compiled),
  }));
  clone.education = (clone.education ?? []).map((edu) => ({
    ...edu,
    major: clean(edu.major),
    degree: clean(edu.degree),
    description: clean(edu.description),
  }));
  clone.certificates = [];

  return clone;
}
