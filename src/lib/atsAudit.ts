import { DEFAULT_FIELD_ORDER } from "@/config/constants";
import type { ResumeData } from "@/types/resume";
import type { ResumeTemplate } from "@/types/template";
import { detectAiCliches } from "@/utils/aiDiff";
import { stripHtmlToLines } from "./regionalCompliance";

export type AtsCheckId =
  | "singleColumnTemplate"
  | "paperSizeLetter"
  | "noPhoto"
  | "noSensitiveFields"
  | "contactComplete"
  | "quantifiedImpact"
  | "actionVerbs";

export type AtsCheckStatus = "pass" | "warn" | "fail";

export interface AtsCheckResult {
  id: AtsCheckId;
  status: AtsCheckStatus;
  detail?: string;
  fixAction?: "switchToClassic" | "applyUsAts";
  copyKey?: "paperSizeA4";
}

export interface SynonymAlert {
  jdTerm: string;
  foundAlias: string;
}

export type RecruiterScanKey =
  | "structurePass"
  | "structureWarn"
  | "impactPass"
  | "impactWarn"
  | "deAiPass"
  | "deAiWarn"
  | "readabilityPass"
  | "readabilityWarn";

export interface RecruiterScanItem {
  category: "impact" | "readability" | "deAi" | "structure" | "parser" | "alignment";
  severity: "pass" | "warn" | "fail";
  key: RecruiterScanKey;
  params?: Record<string, string | number>;
  title: string;
  detail: string;
}

export interface AtsParserDiagnostics {
  estimatedTenureYears: number | null;
  unparseableDatesCount: number;
  emDashCount: number;
  iconBulletCount: number;
  overAlignedWarning: boolean;
  jdHeadline: string | null;
  headlineMatched: boolean | null;
}

export interface AtsAuditResult {
  overallScore: number;
  structuralScore: number;
  keywordScore: number | null;
  checks: AtsCheckResult[];
  matchedKeywords: string[];
  missingKeywords: string[];
  synonymAlerts: SynonymAlert[];
  aiCliches: Array<{ phrase: string; suggestion: string }>;
  rawLinearText: string;
  recruiterScan: RecruiterScanItem[];
  parserDiagnostics: AtsParserDiagnostics;
}

const STRONG_ACTION_VERBS = new Set([
  "accelerated",
  "achieved",
  "architected",
  "automated",
  "built",
  "consolidated",
  "created",
  "decreased",
  "delivered",
  "designed",
  "developed",
  "directed",
  "drove",
  "engineered",
  "established",
  "expanded",
  "generated",
  "implemented",
  "improved",
  "increased",
  "initiated",
  "launched",
  "led",
  "managed",
  "mentored",
  "migrated",
  "modernized",
  "negotiated",
  "optimized",
  "orchestrated",
  "owned",
  "pioneered",
  "produced",
  "reduced",
  "redesigned",
  "refactored",
  "scaled",
  "shipped",
  "simplified",
  "spearheaded",
  "streamlined",
  "transformed",
]);

const GERMAN_STRONG_OPENERS = new Set([
  "leitung", "entwicklung", "aufbau", "reduzierung", "optimierung", "umsetzung",
  "analyse", "konzeption", "steuerung", "einführung", "gestaltung", "automatisierung",
  "verbesserung", "koordinierung", "betreuung", "erstellung", "integration", "migration",
  "entwickelt", "konzipiert", "aufgebaut", "reduziert", "optimiert", "umgesetzt", "geleitet",
  "gesteigert", "realisiert", "implementiert", "etabliert", "skaliert",
]);

const FRENCH_STRONG_OPENERS = new Set([
  "conception", "développement", "réduction", "mise", "optimisation", "encadrement",
  "participation", "gestion", "création", "pilotage", "refonte", "amélioration",
  "automatisation", "déploiement", "réalisation", "coordination", "administration",
  "conçu", "développé", "réduit", "optimisé", "piloté", "créé", "dirigé", "lancé",
]);

const CJK_STRONG_OPENER_RE =
  /^(?:负责|主导|设计|开发|重构|优化|搭建|实现|推动|提升|降低|管理|分析|完成|建立|统筹|制定|协调|规划|設計|開發|重構|優化|負責|主導|構建|實現|推進|実装|構築|改善|削減|導入|運用|担当|自動化|統括|策定)/;

const WEAK_PHRASE_RE =
  /^(responsible for|helped with|worked on|assisted with|duties included|tasked with)\b/i;

const METRIC_RE =
  /(?:\d+(?:[.,]\d+)?\s*[%％]|[$€£¥￥][\d,.]+|[\d,.]+\s*(?:€|EUR|USD|GBP|JPY|円|元|万|亿|億)\b|\d+(?:[.,]\d+)?\s*(?:倍|x)\b|\b\d{2,}\+|\b\d+(?:\.\d+)?[kmb]\b|\b\d+(?:[.,\s]\d+)*\s*(?:ms|s|毫秒|秒|users|engineers|teams|clients|customers|projects|hours|days|weeks|months|utilisateurs|écrans|mois|Kunden|Nutzer|Monate|Std\.|人|名|件|次|日|週|週間|ヶ月|か月|時間)\b)/i;

// Exact-phrase vs synonym pairs so candidates don't lose ATS matches due to wording variance
const SKILL_SYNONYM_GROUPS: string[][] = [
  ["ci/cd", "continuous integration", "continuous deployment", "continuous delivery"],
  ["k8s", "kubernetes"],
  ["js", "javascript", "ecmascript"],
  ["ts", "typescript"],
  ["react", "react.js", "reactjs"],
  ["next.js", "nextjs"],
  ["node.js", "nodejs"],
  ["postgres", "postgresql"],
  ["ml", "machine learning"],
  ["ai", "artificial intelligence"],
  ["nlp", "natural language processing"],
  ["llm", "large language model", "large language models"],
  ["aws", "amazon web services"],
  ["gcp", "google cloud", "google cloud platform"],
  ["sql", "structured query language"],
  ["rest", "restful", "rest api"],
  ["qa", "quality assurance"],
  ["pm", "product management", "product manager"],
  ["ux", "user experience"],
  ["ui", "user interface"],
  ["seo", "search engine optimization"],
  ["a/b testing", "ab testing", "split testing", "experimentation"],
];

const STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "your", "you", "are", "our", "will",
  "have", "has", "was", "were", "been", "being", "into", "across", "about", "such", "more",
  "than", "also", "who", "what", "when", "where", "which", "while", "their", "them", "they",
  "can", "could", "should", "would", "must", "need", "needs", "able", "work", "working",
  "team", "teams", "role", "position", "company", "experience", "years", "year", "strong",
  "excellent", "good", "great", "including", "using", "based", "build", "building", "skills",
  "required", "preferred", "plus", "bonus", "responsibilities", "requirements", "qualifications",
  "job", "description", "looking", "join", "seek", "seeking", "hire", "hiring", "apply", "applying", "candidate", "ideal", "ability", "well",
  "und", "der", "die", "das", "mit", "für", "von", "eine", "einen", "einer", "einem", "ein", "oder", "auf", "aus", "nach", "über", "unter", "zu", "im", "am", "als", "bei", "wir", "sie", "ihr", "ihre", "den", "dem", "des",
  "des", "les", "pour", "avec", "dans", "une", "un", "est", "sont", "nous", "vous", "sur", "par", "aux", "du", "et", "en", "au", "ce", "ces", "son", "sa", "ses", "qui", "que",
  "负责", "参与", "相关", "能力", "具备", "熟练", "熟悉", "良好", "以上", "优先", "岗位", "职责", "任职", "要求", "经验", "团队", "工作",
  "業務", "経験", "歓迎", "必須", "募集", "応募", "求人", "担当", "以上", "スキル",
]);

function isSectionEnabled(resume: ResumeData, sectionId: string): boolean {
  const entry = resume.menuSections?.find((s) => s.id === sectionId);
  return entry ? entry.enabled !== false : true;
}

function getSectionHeading(
  resume: ResumeData,
  sectionId: string,
  fallback: string
): string {
  const title = resume.menuSections?.find((s) => s.id === sectionId)?.title?.trim();
  return (title || fallback).toUpperCase();
}

export function extractResumeRawLinearText(resume: ResumeData): string {
  const lines: string[] = [];
  if (isSectionEnabled(resume, "basic")) {
    if (resume.basic.name?.trim()) lines.push(resume.basic.name.trim());
    if (resume.basic.title?.trim()) lines.push(resume.basic.title.trim());

    const contactBits = [
      resume.basic.email,
      resume.basic.phone,
      resume.basic.location,
      resume.basic.workAuthorization,
      ...(resume.basic.customFields ?? [])
        .filter((f) => f.visible !== false && f.value?.trim())
        .map((f) => (f.displayLabel && f.label ? `${f.label}: ${f.value}` : f.value)),
    ].filter((v): v is string => Boolean(v?.trim()));
    if (contactBits.length) lines.push(contactBits.join(" | "));
  }

  if (isSectionEnabled(resume, "selfEvaluation")) {
    const summary = stripHtmlToLines(resume.selfEvaluationContent);
    if (summary.length) {
      lines.push("", getSectionHeading(resume, "selfEvaluation", "SUMMARY"), ...summary);
    }
  }

  if (isSectionEnabled(resume, "skills")) {
    const skills = stripHtmlToLines(resume.skillContent);
    if (skills.length) {
      lines.push("", getSectionHeading(resume, "skills", "SKILLS"), ...skills);
    }
  }

  if (isSectionEnabled(resume, "experience")) {
    const exps = (resume.experience ?? []).filter((e) => e.visible !== false);
    if (exps.length) {
      lines.push("", getSectionHeading(resume, "experience", "EXPERIENCE"));
      for (const exp of exps) {
        lines.push([exp.position, exp.company, exp.date].filter(Boolean).join(" | "));
        for (const b of stripHtmlToLines(exp.details)) {
          lines.push(`- ${b}`);
        }
      }
    }
  }

  if (isSectionEnabled(resume, "projects")) {
    const projs = (resume.projects ?? []).filter((p) => p.visible !== false);
    if (projs.length) {
      lines.push("", getSectionHeading(resume, "projects", "PROJECTS"));
      for (const proj of projs) {
        lines.push([proj.name, proj.role, proj.date].filter(Boolean).join(" | "));
        for (const b of stripHtmlToLines(proj.description)) {
          lines.push(`- ${b}`);
        }
      }
    }
  }

  if (isSectionEnabled(resume, "education")) {
    const edus = (resume.education ?? []).filter((e) => e.visible !== false);
    if (edus.length) {
      lines.push("", getSectionHeading(resume, "education", "EDUCATION"));
      for (const edu of edus) {
        lines.push(
          [edu.school, edu.degree, edu.major, [edu.startDate, edu.endDate].filter(Boolean).join(" - ")]
            .filter(Boolean)
            .join(" | ")
        );
        for (const b of stripHtmlToLines(edu.description)) {
          lines.push(`- ${b}`);
        }
      }
    }
  }

  if (isSectionEnabled(resume, "publications")) {
    const pubs = (resume.publications ?? []).filter((p) => p.visible !== false);
    if (pubs.length) {
      lines.push("", getSectionHeading(resume, "publications", "PUBLICATIONS"));
      for (const pub of pubs) {
        lines.push(
          [pub.title, pub.authors, pub.venue, pub.date, pub.status]
            .filter(Boolean)
            .join(" | ")
        );
        for (const b of stripHtmlToLines(pub.description)) {
          lines.push(`- ${b}`);
        }
      }
    }
  }

  if (isSectionEnabled(resume, "languages")) {
    const langs = (resume.languages ?? []).filter((l) => l.visible !== false && l.name?.trim());
    if (langs.length) {
      lines.push(
        "",
        getSectionHeading(resume, "languages", "LANGUAGES"),
        langs.map((l) => `${l.name} (${l.level}${l.note ? `, ${l.note}` : ""})`).join(" | ")
      );
    }
  }

  for (const [key, list] of Object.entries(resume.customData ?? {})) {
    if (!isSectionEnabled(resume, key)) continue;
    const visible = list.filter((i) => i.visible !== false);
    if (!visible.length) continue;
    const secTitle = resume.menuSections?.find((s) => s.id === key)?.title || key;
    lines.push("", secTitle.toUpperCase());
    for (const item of visible) {
      lines.push([item.title, item.subtitle, item.dateRange].filter(Boolean).join(" | "));
      for (const b of stripHtmlToLines(item.description)) {
        lines.push(`- ${b}`);
      }
    }
  }

  return lines.join("\n").trim();
}

function extractKeywordsFromJD(jobDescription: string): string[] {
  const hasCjk = /[\u4e00-\u9fff\u3040-\u30ff]/.test(jobDescription);
  const protectedTokens = jobDescription
    .replace(/\bci\s*\/\s*cd\b/gi, " ci_cd ")
    .replace(/\ba\s*\/\s*b\s+testing\b/gi, " ab_testing ")
    .replace(/\.net\b/gi, " dotnet ")
    .replace(/c\+\+/gi, " cpp ")
    .replace(/c#/gi, " csharp ");

  const cleaned = protectedTokens
    .replace(/[()[\]{},;:"'“”‘’!?•·|/\\、。，；：「」『』（）【】]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return [];

  const displayMap: Record<string, string> = {
    ci_cd: "CI/CD",
    ab_testing: "A/B testing",
    dotnet: ".NET",
    cpp: "C++",
    csharp: "C#",
  };

  const tokens = cleaned.split(" ");
  const counts = new Map<string, { display: string; count: number }>();

  const recordToken = (rawToken: string, displayOverride?: string) => {
    const lower = rawToken.toLowerCase();
    const isShortTech =
      /^(go|r|c|c\+\+|c#|js|ts|ai|ml|ui|ux|qa|ci|cd|k8s|sql|aws|gcp|ios|api)$/i.test(
        rawToken
      );
    const isProtected = lower in displayMap;
    if (!isProtected && !isShortTech && lower.length < 3) return;
    if (/^\d+$/.test(lower)) return;
    if (STOPWORDS.has(lower)) return;

    const display = displayOverride ?? displayMap[lower] ?? rawToken;
    const existing = counts.get(lower);
    if (existing) {
      existing.count += 1;
    } else {
      counts.set(lower, { display, count: 1 });
    }
  };

  for (const raw of tokens) {
    const token = raw.replace(/^\.+|\.+$/g, "");
    if (!token) continue;
    if (hasCjk && /[\u4e00-\u9fff\u3040-\u30ff]/.test(token)) {
      const latinMatches = token.match(/[A-Za-z0-9_+#.-]+/g) ?? [];
      for (const latin of latinMatches) {
        recordToken(latin);
      }
      const cjkSubSegments = token.split(/[のをにがはとでてからまでなど和与及在了等]/g);
      for (const seg of cjkSubSegments) {
        const cjkRuns = seg.match(/[\u4e00-\u9fff\u3040-\u30ff]{2,6}/g) ?? [];
        for (const run of cjkRuns) {
          if (STOPWORDS.has(run)) continue;
          const existing = counts.get(run);
          if (existing) {
            existing.count += 1;
          } else {
            counts.set(run, { display: run, count: 1 });
          }
        }
      }
      continue;
    }
    recordToken(token);
  }

  return Array.from(counts.entries())
    .sort((a, b) => {
      if (b[1].count !== a[1].count) return b[1].count - a[1].count;
      return b[0].length - a[0].length;
    })
    .slice(0, 30)
    .map(([, entry]) => entry.display);
}

function containsKeyword(haystackLower: string, keyword: string): boolean {
  const kwLower = keyword.toLowerCase();
  if (/^[a-z0-9+#./-]+$/i.test(kwLower)) {
    const escaped = kwLower.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(
      `(?<![a-z0-9+#.-])${escaped}(?![a-z0-9+#.-])`,
      "i"
    ).test(haystackLower);
  }
  return haystackLower.includes(kwLower);
}

const MONTH_MAP: Record<string, number> = {
  jan: 0, januar: 0, january: 0, janv: 0, janvier: 0,
  feb: 1, februar: 1, february: 1, févr: 1, fevr: 1, février: 1, fevrier: 1,
  mar: 2, mär: 2, märz: 2, maerz: 2, march: 2, mars: 2,
  apr: 3, april: 3, avr: 3, avril: 3,
  may: 4, mai: 4,
  jun: 5, juni: 5, june: 5, juin: 5,
  jul: 6, juli: 6, july: 6, juil: 6, juillet: 6,
  aug: 7, august: 7, août: 7, aout: 7,
  sep: 8, sept: 8, september: 8, septembre: 8,
  oct: 9, okt: 9, oktober: 9, october: 9, octo: 9, octobre: 9,
  nov: 10, november: 10, novembre: 10,
  dec: 11, dez: 11, dezember: 11, december: 11, déc: 11, decembre: 11, décembre: 11,
};

function parseSingleDateToMonths(raw: string): number | null {
  const s = raw.trim().toLowerCase();
  if (!s) return null;
  if (/^(?:present|current|now|today|heute|aktuell|présent|現在|至今|现在)$/.test(s)) {
    const now = new Date();
    return now.getFullYear() * 12 + now.getMonth();
  }
  // YYYY-MM, YYYY/MM, YYYY.MM, YYYY年MM月
  const ym = s.match(/^((?:19|20)\d{2})\s*[-/.年]\s*(\d{1,2})月?$/);
  if (ym) {
    const year = Number(ym[1]);
    const month = Math.min(11, Math.max(0, Number(ym[2]) - 1));
    return year * 12 + month;
  }
  // MM/YYYY or MM-YYYY
  const my = s.match(/^(\d{1,2})\s*[-/.]\s*((?:19|20)\d{2})$/);
  if (my) {
    const month = Math.min(11, Math.max(0, Number(my[1]) - 1));
    const year = Number(my[2]);
    return year * 12 + month;
  }
  // Mon YYYY (e.g. "Jun 2024", "März 2024", "févr. 2024")
  const named = s.match(/^([\p{L}]{3,10})\.?\s+((?:19|20)\d{2})$/u);
  if (named && named[1] in MONTH_MAP) {
    return Number(named[2]) * 12 + MONTH_MAP[named[1]];
  }
  // Year only (e.g. "2022" or "2022年")
  const yOnly = s.match(/^((?:19|20)\d{2})年?$/);
  if (yOnly) {
    return Number(yOnly[1]) * 12 + 5;
  }
  return null;
}

function parseDateRangeToMonths(trimmed: string): [number, number] | null {
  const parts = trimmed
    .split(/\s+[-–—~～]\s+|\s*(?:–|—|~|～|\bto\b|\bbis\b|\bà\b)\s*/i)
    .filter(Boolean);
  if (parts.length >= 2) {
    const start = parseSingleDateToMonths(parts[0]);
    const end = parseSingleDateToMonths(parts[parts.length - 1]);
    if (start !== null && end !== null && end >= start) {
      return [start, end];
    }
  }

  // Fallback for compact hyphen ranges without spaces (e.g. "2022-2024",
  // "2022.01-2024.06", "2022/01-2024/06", "2022-01-2024-06", "2022-Present")
  if (trimmed.includes("-")) {
    for (let idx = 1; idx < trimmed.length - 1; idx += 1) {
      if (trimmed[idx] !== "-") continue;
      const left = trimmed.slice(0, idx).trim();
      const right = trimmed.slice(idx + 1).trim();
      if (!left || !right) continue;
      const start = parseSingleDateToMonths(left);
      const end = parseSingleDateToMonths(right);
      if (start !== null && end !== null && end >= start) {
        return [start, end];
      }
    }
  }

  return null;
}

export function estimateAtsTenure(experienceDates: string[]): {
  estimatedTenureYears: number | null;
  unparseableDatesCount: number;
} {
  const intervals: Array<[number, number]> = [];
  let unparseableDatesCount = 0;

  for (const raw of experienceDates) {
    const trimmed = (raw ?? "").trim();
    if (!trimmed) {
      unparseableDatesCount += 1;
      continue;
    }
    const parsed = parseDateRangeToMonths(trimmed);
    if (!parsed) {
      unparseableDatesCount += 1;
      continue;
    }
    intervals.push(parsed);
  }

  if (intervals.length === 0) {
    return { estimatedTenureYears: null, unparseableDatesCount };
  }

  // Merge overlapping employment intervals just like modern ATS tenure calculators
  intervals.sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number]> = [intervals[0]];
  for (let i = 1; i < intervals.length; i += 1) {
    const [curStart, curEnd] = intervals[i];
    const last = merged[merged.length - 1];
    if (curStart <= last[1]) {
      last[1] = Math.max(last[1], curEnd);
    } else {
      merged.push([curStart, curEnd]);
    }
  }

  const totalMonths = merged.reduce((sum, [s, e]) => sum + Math.max(1, e - s + 1), 0);
  return {
    estimatedTenureYears: Number((totalMonths / 12).toFixed(1)),
    unparseableDatesCount,
  };
}

function normalizeWordsForOverlap(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[\u4e00-\u9fff\u3040-\u30ff]+/g, " ")
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function extractCjkLines(text: string): string[] {
  return text
    .split(/[\r\n]+/)
    .map((line) => (line.match(/[\u4e00-\u9fff\u3040-\u30ff]+/g) ?? []).join(""))
    .filter(Boolean);
}

function detectVerbatimJdOverlap(resumeLower: string, jobDescription: string): boolean {
  // 1. Non-CJK Unicode word sliding window with consistent punctuation normalization
  const jdWords = normalizeWordsForOverlap(jobDescription);
  if (jdWords.length >= 9) {
    const resumeNormalized = normalizeWordsForOverlap(resumeLower).join(" ");
    for (let i = 0; i <= jdWords.length - 9; i += 1) {
      const chunk = jdWords.slice(i, i + 9).join(" ");
      if (chunk.length >= 42 && resumeNormalized.includes(chunk)) {
        return true;
      }
    }
  }

  // 2. CJK substring sliding window (14+ CJK characters on punctuation-normalized streams)
  const CJK_WINDOW = 14;
  const jdCjkLines = extractCjkLines(jobDescription).filter(
    (line) => line.length >= CJK_WINDOW
  );
  if (jdCjkLines.length > 0) {
    const resumeCjk = extractCjkLines(resumeLower).join("\n");
    if (resumeCjk.length >= CJK_WINDOW) {
      for (const jdLine of jdCjkLines) {
        const lastStart = jdLine.length - CJK_WINDOW;
        for (let i = 0; i <= lastStart; i += 2) {
          if (resumeCjk.includes(jdLine.slice(i, i + CJK_WINDOW))) {
            return true;
          }
        }
        if (lastStart % 2 !== 0 && resumeCjk.includes(jdLine.slice(lastStart))) {
          return true;
        }
      }
    }
  }

  return false;
}

const SHORT_ROLE_TOKENS = new Set([
  "ai",
  "bi",
  "ml",
  "pm",
  "qa",
  "ui",
  "ux",
  "vp",
  "go",
  "it",
  "hr",
]);

function checkHeadlineMatch(jdHeadline: string, resumeTitle: string): boolean | null {
  const jdLower = jdHeadline.trim().toLowerCase();
  const resumeLower = resumeTitle.trim().toLowerCase();
  if (!jdLower) return null;
  if (!resumeLower) return false;

  const jdNonCjkTokens = (
    jdLower
      .replace(/[\u4e00-\u9fff\u3040-\u30ff]+/g, " ")
      .match(/[\p{L}\p{N}]+/gu) ?? []
  ).filter(
    (tok) =>
      (tok.length >= 3 || SHORT_ROLE_TOKENS.has(tok)) && !STOPWORDS.has(tok)
  );

  const resumeNonCjkTokens = new Set(
    resumeLower
      .replace(/[\u4e00-\u9fff\u3040-\u30ff]+/g, " ")
      .match(/[\p{L}\p{N}]+/gu) ?? []
  );

  const jdCjkBigrams: string[] = [];
  const cjkRuns = jdLower.match(/[\u4e00-\u9fff\u3040-\u30ff]+/g) ?? [];
  for (const run of cjkRuns) {
    if (run.length >= 2) {
      for (let i = 0; i < run.length - 1; i += 1) {
        jdCjkBigrams.push(run.slice(i, i + 2));
      }
    }
  }

  if (jdNonCjkTokens.length === 0 && jdCjkBigrams.length === 0) {
    return null;
  }

  const nonCjkMatched = jdNonCjkTokens.some((tok) =>
    tok.length < 3
      ? resumeNonCjkTokens.has(tok)
      : resumeNonCjkTokens.has(tok) || resumeLower.includes(tok)
  );
  if (nonCjkMatched) return true;

  return jdCjkBigrams.some((bigram) => resumeLower.includes(bigram));
}

function extractJdHeadline(jobDescription?: string): string | null {
  if (!jobDescription?.trim()) return null;
  const firstLine = jobDescription
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => l.length >= 3 && l.length <= 72);
  if (!firstLine) return null;
  return firstLine.replace(/^(?:job title|role|position)\s*[:：-]\s*/i, "").trim() || null;
}

function findSynonymInResume(haystackLower: string, jdTerm: string): string | null {
  const termLower = jdTerm.toLowerCase();
  for (const group of SKILL_SYNONYM_GROUPS) {
    if (!group.includes(termLower)) continue;
    for (const candidate of group) {
      if (candidate === termLower) continue;
      if (containsKeyword(haystackLower, candidate)) {
        return candidate;
      }
    }
  }
  return null;
}

export function runAtsAudit(
  resume: ResumeData,
  template: ResumeTemplate | undefined,
  jobDescription?: string
): AtsAuditResult {
  const fieldOrder = resume.basic.fieldOrder?.length
    ? resume.basic.fieldOrder
    : DEFAULT_FIELD_ORDER;

  const isFieldVisible = (key: string) =>
    fieldOrder.find((f) => f.key === key)?.visible !== false;

  const complianceMode = resume.globalSettings?.complianceMode;
  const isNativeRegionalMode =
    complianceMode === "jp-jis" ||
    complianceMode === "de-din" ||
    complianceMode === "fr-cv";
  const singleColumnOk = template
    ? template.atsFriendly === true ||
      (isNativeRegionalMode &&
        ((complianceMode === "jp-jis" && template.region === "jp") ||
          (complianceMode === "de-din" && template.region === "de") ||
          (complianceMode === "fr-cv" && template.region === "fr")))
    : false;
  const isLetterMode =
    complianceMode === "us-ats" || complianceMode === "ca-resume";
  const isA4RegionalMode =
    complianceMode === "uk-cv" ||
    complianceMode === "au-resume" ||
    complianceMode === "sg-resume";
  const pageSize = resume.globalSettings?.pageSize ?? "A4";
  const expectsLetter = isLetterMode || (!isA4RegionalMode && !isNativeRegionalMode && pageSize === "LETTER");
  const paperSizeOk = expectsLetter
    ? pageSize === "LETTER"
    : complianceMode === "jp-jis"
      ? pageSize === "A4" || pageSize === "B5"
      : pageSize === "A4";
  const noPhotoOk = isNativeRegionalMode
    ? true
    : !resume.basic.photo || resume.basic.photoConfig?.visible === false;

  const hasVisibleBirthDate =
    isFieldVisible("birthDate") && Boolean(resume.basic.birthDate?.trim());
  const hasVisibleEmpStatus =
    isFieldVisible("employementStatus") &&
    Boolean(resume.basic.employementStatus?.trim());
  const hasOtherSensitiveData = Boolean(
    resume.basic.nationality?.trim() ||
      resume.basic.birthPlace?.trim() ||
      resume.basic.hasSpouse?.trim() ||
      resume.basic.dependentsCount?.trim() ||
      resume.basic.drivingLicense?.trim()
  );
  const noSensitiveOk = isNativeRegionalMode
    ? true
    : !hasVisibleBirthDate && !hasVisibleEmpStatus && !hasOtherSensitiveData;

  const contactOk = Boolean(
    isFieldVisible("email") &&
      resume.basic.email?.trim() &&
      isFieldVisible("phone") &&
      resume.basic.phone?.trim() &&
      isFieldVisible("location") &&
      resume.basic.location?.trim()
  );

  const experienceEnabled = isSectionEnabled(resume, "experience");
  const projectsEnabled = isSectionEnabled(resume, "projects");

  const bulletLines: string[] = [];
  if (experienceEnabled) {
    for (const exp of resume.experience ?? []) {
      if (exp.visible === false) continue;
      bulletLines.push(...stripHtmlToLines(exp.details));
    }
  }
  if (projectsEnabled) {
    for (const proj of resume.projects ?? []) {
      if (proj.visible === false) continue;
      bulletLines.push(...stripHtmlToLines(proj.description));
    }
  }

  const metricCount = bulletLines.filter((line) => METRIC_RE.test(line)).length;
  const quantifiedStatus: AtsCheckStatus =
    bulletLines.length === 0
      ? "warn"
      : metricCount >= 2 || metricCount / bulletLines.length >= 0.35
        ? "pass"
        : "warn";

  const expBullets = experienceEnabled
    ? (resume.experience ?? [])
        .filter((e) => e.visible !== false)
        .flatMap((e) => stripHtmlToLines(e.details))
    : [];
  const weakCount = expBullets.filter((b) => WEAK_PHRASE_RE.test(b)).length;
  const hasCjkBullets = /[\u4e00-\u9fff\u3040-\u30ff]/.test(expBullets.join(" "));
  const latinExpBullets = expBullets.filter((b) => /^[\p{L}]/u.test(b.trim()) && !/[\u4e00-\u9fff\u3040-\u30ff]/.test(b));
  const strongVerbCount = expBullets.filter((b) => {
    const trimmed = b.trim();
    if (/[\u4e00-\u9fff\u3040-\u30ff]/.test(trimmed)) {
      if (CJK_STRONG_OPENER_RE.test(trimmed)) return true;
      // Japanese/Chinese tech bullets often start with a stack name followed by an action verb
      return /(?:設計|開発|構築|改善|削減|推進|導入|運用|実装|最適化|担当|主導|负责|主导|开发|重构|优化|搭建|实现|推动|提升|降低|管理|分析|設計|開發|重構|優化|負責|主導)/.test(trimmed);
    }
    const firstWord = trimmed.split(/\s+/)[0]?.replace(/[^\p{L}]/gu, "").toLowerCase();
    return Boolean(
      firstWord &&
        (STRONG_ACTION_VERBS.has(firstWord) ||
          GERMAN_STRONG_OPENERS.has(firstWord) ||
          FRENCH_STRONG_OPENERS.has(firstWord))
    );
  }).length;
  const isNonEnglishBullets =
    expBullets.length > 0 &&
    (hasCjkBullets ||
      complianceMode === "jp-jis" ||
      complianceMode === "de-din" ||
      complianceMode === "fr-cv" ||
      latinExpBullets.length < expBullets.length / 2);
  const actionVerbStatus: AtsCheckStatus =
    expBullets.length === 0
      ? "warn"
      : isNonEnglishBullets
        ? weakCount === 0 && (strongVerbCount > 0 || hasCjkBullets)
          ? "pass"
          : "warn"
        : weakCount === 0 && strongVerbCount >= Math.ceil(latinExpBullets.length * 0.4)
          ? "pass"
          : "warn";

  const rawLinearText = extractResumeRawLinearText(resume);
  const visibleExperiences = experienceEnabled
    ? (resume.experience ?? []).filter((e) => e.visible !== false && (e.company?.trim() || e.position?.trim() || stripHtmlToLines(e.details).length > 0))
    : [];
  const visibleProjects = projectsEnabled
    ? (resume.projects ?? []).filter((p) => p.visible !== false && (p.name?.trim() || stripHtmlToLines(p.description).length > 0))
    : [];
  const visibleEducation = isSectionEnabled(resume, "education")
    ? (resume.education ?? []).filter((e) => e.visible !== false && (e.school?.trim() || e.major?.trim() || e.degree?.trim()))
    : [];
  const hasName = Boolean(resume.basic.name?.trim());
  const hasEmailOrPhone = Boolean(resume.basic.email?.trim() || resume.basic.phone?.trim());
  const isCompletelyBlank =
    rawLinearText.replace(/\s+/g, "").length < 15 &&
    !hasName &&
    !hasEmailOrPhone &&
    visibleExperiences.length === 0 &&
    visibleProjects.length === 0 &&
    visibleEducation.length === 0;

  const checks: AtsCheckResult[] = [
    {
      id: "singleColumnTemplate",
      status: singleColumnOk ? "pass" : "fail",
      fixAction: singleColumnOk ? undefined : "switchToClassic",
    },
    {
      id: "paperSizeLetter",
      status: paperSizeOk ? "pass" : "warn",
      fixAction: paperSizeOk ? undefined : "applyUsAts",
      copyKey: expectsLetter ? undefined : "paperSizeA4",
    },
    {
      id: "noPhoto",
      status: noPhotoOk ? "pass" : "fail",
      fixAction: noPhotoOk ? undefined : "applyUsAts",
    },
    {
      id: "noSensitiveFields",
      status: noSensitiveOk ? "pass" : "fail",
      fixAction: noSensitiveOk ? undefined : "applyUsAts",
    },
    {
      id: "contactComplete",
      status: contactOk && hasName ? "pass" : !hasName && !hasEmailOrPhone ? "fail" : "warn",
    },
    {
      id: "quantifiedImpact",
      status: bulletLines.length === 0 ? "fail" : quantifiedStatus,
      detail: `${metricCount}/${bulletLines.length}`,
    },
    {
      id: "actionVerbs",
      status: expBullets.length === 0 ? "fail" : actionVerbStatus,
      detail:
        isNonEnglishBullets && strongVerbCount === 0
          ? undefined
          : `${strongVerbCount}/${expBullets.length}`,
    },
  ];

  const weights: Record<AtsCheckId, number> = {
    singleColumnTemplate: 25,
    paperSizeLetter: 10,
    noPhoto: 20,
    noSensitiveFields: 15,
    contactComplete: 10,
    quantifiedImpact: 10,
    actionVerbs: 10,
  };

  let structuralEarned = 0;
  for (const check of checks) {
    const weight = weights[check.id];
    if (check.status === "pass") structuralEarned += weight;
    else if (check.status === "warn") structuralEarned += Math.round(weight * 0.4);
  }
  // Apply content-completeness caps so blank or critically incomplete resumes
  // never receive misleadingly high 80+ readiness scores just from empty layout defaults.
  let scoreCap = 100;
  if (isCompletelyBlank) {
    scoreCap = 0;
  } else {
    if (!hasName && !hasEmailOrPhone) {
      scoreCap = Math.min(scoreCap, 40);
    } else if (!hasName || !hasEmailOrPhone) {
      scoreCap = Math.min(scoreCap, 60);
    }
    if (visibleExperiences.length === 0 && visibleProjects.length === 0) {
      scoreCap = Math.min(scoreCap, 45);
    } else if (visibleExperiences.length === 0) {
      scoreCap = Math.min(scoreCap, 65);
    }
  }
  const structuralScore = Math.min(scoreCap, Math.min(100, Math.max(0, structuralEarned)));
  const resumeTextLower = rawLinearText.toLowerCase();
  const aiCliches = detectAiCliches(rawLinearText);

  const jdKeywords = jobDescription?.trim()
    ? extractKeywordsFromJD(jobDescription)
    : [];
  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];
  const synonymAlerts: SynonymAlert[] = [];

  for (const kw of jdKeywords) {
    if (containsKeyword(resumeTextLower, kw)) {
      matchedKeywords.push(kw);
    } else {
      const alias = findSynonymInResume(resumeTextLower, kw);
      if (alias) {
        synonymAlerts.push({ jdTerm: kw, foundAlias: alias });
        matchedKeywords.push(kw);
      } else {
        missingKeywords.push(kw);
      }
    }
  }

  const keywordScore =
    jdKeywords.length > 0
      ? Math.round((matchedKeywords.length / jdKeywords.length) * 100)
      : null;

  const overallScore =
    keywordScore !== null
      ? Math.round(structuralScore * 0.55 + keywordScore * 0.45)
      : structuralScore;

  // Empirical ATS Parser Diagnostics (tenure calculation, em-dash/icon bugs, over-alignment, headline match)
  const { estimatedTenureYears, unparseableDatesCount } = estimateAtsTenure(
    visibleExperiences.map((e) => e.date)
  );
  const emDashCount = (rawLinearText.match(/—/g) ?? []).length;
  const iconBulletCount = bulletLines.filter((line) =>
    /^[\u{1F300}-\u{1FAFF}\u2600-\u27BF▸▹►▶★☆✓✔✦❖➢➤]/u.test(line.trim())
  ).length;
  const overAlignedWarning = Boolean(
    jobDescription?.trim() &&
      ((keywordScore !== null && jdKeywords.length >= 10 && keywordScore >= 95) ||
        detectVerbatimJdOverlap(resumeTextLower, jobDescription))
  );
  const jdHeadline = extractJdHeadline(jobDescription);
  const headlineMatched = jdHeadline
    ? checkHeadlineMatch(jdHeadline, resume.basic.title ?? "")
    : null;

  const parserDiagnostics: AtsParserDiagnostics = {
    estimatedTenureYears,
    unparseableDatesCount,
    emDashCount,
    iconBulletCount,
    overAlignedWarning,
    jdHeadline,
    headlineMatched,
  };

  // 10-Second Recruiter Scan structured critique
  const longBullets = bulletLines.filter((b) => b.length > 180).length;
  const clichePhrasesPreview = aiCliches
    .slice(0, 3)
    .map((c) => c.phrase)
    .join(", ");
  const recruiterScan: RecruiterScanItem[] = [
    {
      category: "structure",
      severity: singleColumnOk ? "pass" : "warn",
      key: singleColumnOk ? "structurePass" : "structureWarn",
      title: singleColumnOk ? "Clean top-to-bottom scan path" : "Multi-column visual split",
      detail: singleColumnOk
        ? "Single-column reading order lets recruiters scan headline, role titles, and metrics in under 10 seconds."
        : "Two-column layouts can scatter dates and job titles during fast visual skimming and ATS parsing.",
    },
    {
      category: "impact",
      severity: quantifiedStatus,
      key: quantifiedStatus === "pass" ? "impactPass" : "impactWarn",
      params: { matched: metricCount, total: bulletLines.length },
      title: `Metric evidence density (${metricCount}/${bulletLines.length})`,
      detail:
        quantifiedStatus === "pass"
          ? "Strong ratio of concrete numbers (%, $, scale, latency) that stand out in a 10-second skim."
          : "Add real scope or before/after metrics (%, users, time saved) to top 3 experience bullets — never fabricate numbers.",
    },
    {
      category: "deAi",
      severity: aiCliches.length === 0 ? "pass" : aiCliches.length <= 2 ? "warn" : "fail",
      key: aiCliches.length === 0 ? "deAiPass" : "deAiWarn",
      params:
        aiCliches.length === 0
          ? { count: 0 }
          : { count: aiCliches.length, phrases: clichePhrasesPreview },
      title:
        aiCliches.length === 0
          ? "Natural human voice (0 AI clichés)"
          : `${aiCliches.length} robotic AI cliché(s) detected`,
      detail:
        aiCliches.length === 0
          ? "Free of overused AI filler phrases that trigger recruiter fatigue."
          : `Replace generic buzzwords (${clichePhrasesPreview}) with specific nouns and outcomes.`,
    },
    {
      category: "readability",
      severity: longBullets === 0 ? "pass" : "warn",
      key: longBullets === 0 ? "readabilityPass" : "readabilityWarn",
      params: { count: longBullets },
      title:
        longBullets === 0
          ? "Concise bullet length"
          : `${longBullets} dense wall-of-text bullet(s)`,
      detail:
        longBullets === 0
          ? "Bullets stay scannable (1–2 lines) for quick recruiter review."
          : "Trim bullets over 180 characters into crisp 1–2 line achievements.",
    },
  ];

  return {
    overallScore,
    structuralScore,
    keywordScore,
    checks,
    matchedKeywords,
    missingKeywords,
    synonymAlerts,
    aiCliches,
    rawLinearText,
    recruiterScan,
    parserDiagnostics,
  };
}
