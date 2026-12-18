import { DEFAULT_FIELD_ORDER } from "@/config/constants";
import {
  DEFAULT_CONFIG,
  REGIONAL_COMPLIANCE_MODES,
  type BasicFieldType,
  type BasicInfo,
  type CefrLevel,
  type GlobalSettings,
  type RegionalComplianceMode,
  type ResumeData,
} from "@/types/resume";
import type { ResumeTemplate } from "@/types/template";
import { isUsAtsMode } from "./usAts";

const COMPLIANCE_MODE_SET = new Set<string>(REGIONAL_COMPLIANCE_MODES);

export function normalizeComplianceMode(
  value: unknown
): RegionalComplianceMode | undefined {
  return typeof value === "string" && COMPLIANCE_MODE_SET.has(value)
    ? (value as RegionalComplianceMode)
    : undefined;
}

export function regionForComplianceMode(
  mode: RegionalComplianceMode
): "jp" | "de" | "fr" | null {
  switch (mode) {
    case "jp-jis":
      return "jp";
    case "de-din":
      return "de";
    case "fr-cv":
      return "fr";
    default:
      return null;
  }
}

export function inferComplianceModeFromTemplateId(
  templateId?: string | null
): RegionalComplianceMode | null {
  if (!templateId) return null;
  if (templateId.startsWith("jp-")) return "jp-jis";
  if (templateId.startsWith("de-")) return "de-din";
  if (templateId.startsWith("fr-")) return "fr-cv";
  return null;
}

export function defaultComplianceModeForLocale(
  locale?: string | null
): RegionalComplianceMode {
  const normalized = (locale ?? "").trim().toLowerCase();
  if (normalized.startsWith("ja")) return "jp-jis";
  if (normalized.startsWith("de")) return "de-din";
  if (normalized.startsWith("fr")) return "fr-cv";
  if (normalized.startsWith("en")) return "us-ats";
  return "standard";
}

export function defaultTemplateIdForLocale(locale?: string | null): string {
  const normalized = (locale ?? "").trim().toLowerCase();
  if (normalized.startsWith("ja")) return "jp-rirekisho";
  if (normalized.startsWith("de")) return "de-lebenslauf";
  if (normalized.startsWith("fr")) return "fr-cv";
  return "classic";
}

export function defaultRegionFilterForLocale(
  locale?: string | null
): "all" | "general" | "jp" | "de" | "fr" {
  const normalized = (locale ?? "").trim().toLowerCase();
  if (normalized.startsWith("ja")) return "jp";
  if (normalized.startsWith("de")) return "de";
  if (normalized.startsWith("fr")) return "fr";
  return "all";
}

export function resolveComplianceMode(
  resume?: Pick<ResumeData, "basic" | "globalSettings" | "templateId"> | null,
  appLocale?: string | null
): RegionalComplianceMode {
  const explicit = normalizeComplianceMode(resume?.globalSettings?.complianceMode);
  if (explicit) return explicit;

  const inferred = inferComplianceModeFromTemplateId(resume?.templateId);
  if (inferred) return inferred;

  if (isUsAtsMode(resume)) return "us-ats";
  return appLocale ? defaultComplianceModeForLocale(appLocale) : "standard";
}

export function buildRegionalCompliancePatch(
  resume: Pick<ResumeData, "basic" | "globalSettings">,
  mode: RegionalComplianceMode,
  defaultFields: BasicFieldType[] = DEFAULT_FIELD_ORDER
): {
  basic: Partial<BasicInfo>;
  globalSettings: Partial<GlobalSettings>;
} {
  const currentFields = resume.basic.fieldOrder?.length
    ? resume.basic.fieldOrder
    : defaultFields;
  const basePhoto = resume.basic.photoConfig ?? DEFAULT_CONFIG;

  const mapFieldVisibility = (
    showBirthDate: boolean,
    showEmploymentStatus: boolean
  ): BasicFieldType[] =>
    currentFields.map((field) => {
      if (field.key === "birthDate") {
        return { ...field, visible: showBirthDate };
      }
      if (field.key === "employementStatus") {
        return { ...field, visible: showEmploymentStatus };
      }
      return field;
    });

  switch (mode) {
    case "us-ats":
    case "ca-resume":
      return {
        basic: {
          fieldOrder: mapFieldVisibility(false, false),
          photoConfig: {
            ...basePhoto,
            visible: false,
          },
        },
        globalSettings: {
          complianceMode: mode,
          pageSize: "LETTER",
          dateFormat: "short-month",
        },
      };
    case "uk-cv":
    case "au-resume":
    case "sg-resume":
      return {
        basic: {
          fieldOrder: mapFieldVisibility(false, false),
          photoConfig: {
            ...basePhoto,
            visible: false,
          },
        },
        globalSettings: {
          complianceMode: mode,
          pageSize: "A4",
          dateFormat: "short-month",
        },
      };
    case "jp-jis":
      return {
        basic: {
          fieldOrder: mapFieldVisibility(true, false),
          photoConfig: {
            ...basePhoto,
            visible: true,
            aspectRatio: "3:4",
            width: 90,
            height: 120,
          },
        },
        globalSettings: {
          complianceMode: mode,
          pageSize: "A4",
          dateFormat: "YYYY/MM",
        },
      };
    case "de-din":
    case "fr-cv":
      return {
        basic: {
          fieldOrder: mapFieldVisibility(true, false),
          photoConfig: {
            ...basePhoto,
            visible: true,
            aspectRatio: "3:4",
            width: 90,
            height: 120,
          },
        },
        globalSettings: {
          complianceMode: mode,
          pageSize: "A4",
          dateFormat: "MM/YYYY",
        },
      };
    case "standard":
    default:
      return {
        basic: {
          fieldOrder: mapFieldVisibility(true, true),
          photoConfig: {
            ...basePhoto,
            visible: true,
          },
        },
        globalSettings: {
          complianceMode: "standard",
          pageSize: "A4",
          dateFormat: "YYYY/MM",
        },
      };
  }
}

export function getTemplateI18nKey(templateId: string): string {
  return templateId.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase());
}

export function getPrioritizedTemplates(
  templates: ResumeTemplate[],
  mode: RegionalComplianceMode
): ResumeTemplate[] {
  if (
    mode === "us-ats" ||
    mode === "uk-cv" ||
    mode === "au-resume" ||
    mode === "sg-resume" ||
    mode === "ca-resume"
  ) {
    const ats = templates.filter((t) => t.atsFriendly === true);
    const rest = templates.filter((t) => t.atsFriendly !== true);
    return [...ats, ...rest];
  }
  const targetRegion = regionForComplianceMode(mode);
  if (!targetRegion) return [...templates];

  const matching = templates.filter((t) => t.region === targetRegion);
  const rest = templates.filter((t) => t.region !== targetRegion);
  return [...matching, ...rest];
}

const CEFR_SPECIAL_LABELS: Record<
  "native" | "bilingual",
  Record<string, string>
> = {
  native: {
    de: "Muttersprache",
    fr: "Langue maternelle",
    en: "Native",
    ja: "母国語",
    "zh-hant": "母語",
    zh: "母语",
  },
  bilingual: {
    de: "Zweisprachig",
    fr: "Bilingue",
    en: "Bilingual",
    ja: "バイリンガル",
    "zh-hant": "雙語",
    zh: "双语",
  },
};

export function formatCefrLevelLabel(
  level: CefrLevel | string,
  locale: string = "en"
): string {
  if (level !== "native" && level !== "bilingual") {
    return level;
  }
  const normalized = locale.trim().toLowerCase();
  const table = CEFR_SPECIAL_LABELS[level];
  if (normalized.startsWith("de")) return table.de;
  if (normalized.startsWith("fr")) return table.fr;
  if (normalized.startsWith("ja")) return table.ja;
  if (normalized.startsWith("zh-hant") || normalized.startsWith("zh-tw") || normalized.startsWith("zh-hk")) {
    return table["zh-hant"];
  }
  if (normalized.startsWith("zh")) return table.zh;
  return table.en;
}

// MARK: - Regional Formatting & Text Helpers

interface ParsedDateParts {
  year: number;
  month: number;
  day: number;
  hasDay: boolean;
}

export function parseDateParts(input?: string | Date): ParsedDateParts | null {
  if (!input) return null;
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return null;
    return {
      year: input.getFullYear(),
      month: input.getMonth() + 1,
      day: input.getDate(),
      hasDay: true,
    };
  }

  const trimmed = input.trim();
  if (!trimmed) return null;

  const fullMatch = trimmed.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (fullMatch) {
    return {
      year: Number(fullMatch[1]),
      month: Number(fullMatch[2]),
      day: Number(fullMatch[3]),
      hasDay: true,
    };
  }

  const ymMatch = trimmed.match(/^(\d{4})[-/.](\d{1,2})$/);
  if (ymMatch) {
    return {
      year: Number(ymMatch[1]),
      month: Number(ymMatch[2]),
      day: 1,
      hasDay: false,
    };
  }

  const dmyMatch = trimmed.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})$/);
  if (dmyMatch) {
    return {
      year: Number(dmyMatch[3]),
      month: Number(dmyMatch[2]),
      day: Number(dmyMatch[1]),
      hasDay: true,
    };
  }

  const myMatch = trimmed.match(/^(\d{1,2})[./](\d{4})$/);
  if (myMatch) {
    return {
      year: Number(myMatch[2]),
      month: Number(myMatch[1]),
      day: 1,
      hasDay: false,
    };
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return {
      year: parsed.getUTCFullYear(),
      month: parsed.getUTCMonth() + 1,
      day: parsed.getUTCDate(),
      hasDay: true,
    };
  }
  return null;
}

function compareYMD(a: ParsedDateParts, b: [number, number, number]): number {
  if (a.year !== b[0]) return a.year - b[0];
  if (a.month !== b[1]) return a.month - b[1];
  return a.day - b[2];
}

export function formatJapaneseWarekiDate(input?: string | Date): string {
  const parts = parseDateParts(input);
  if (!parts) return typeof input === "string" ? input : "";

  let era = `${parts.year}年`;
  if (compareYMD(parts, [2019, 5, 1]) >= 0) {
    const n = parts.year - 2018;
    era = `令和${n === 1 ? "元" : n}年`;
  } else if (compareYMD(parts, [1989, 1, 8]) >= 0) {
    const n = parts.year - 1988;
    era = `平成${n === 1 ? "元" : n}年`;
  } else if (compareYMD(parts, [1926, 12, 25]) >= 0) {
    const n = parts.year - 1925;
    era = `昭和${n === 1 ? "元" : n}年`;
  }

  if (parts.hasDay) {
    return `${era}${parts.month}月${parts.day}日`;
  }
  return `${era}${parts.month}月`;
}

export function calculateAge(
  birthDate?: string,
  referenceDate: Date = new Date()
): number | null {
  const parts = parseDateParts(birthDate);
  if (!parts) return null;
  let age = referenceDate.getFullYear() - parts.year;
  const curMonth = referenceDate.getMonth() + 1;
  const curDay = referenceDate.getDate();
  if (curMonth < parts.month || (curMonth === parts.month && curDay < parts.day)) {
    age -= 1;
  }
  return age >= 0 && age < 120 ? age : null;
}

export function formatGermanDate(input?: string | Date): string {
  const parts = parseDateParts(input);
  if (!parts) return typeof input === "string" ? input : "";
  const mm = String(parts.month).padStart(2, "0");
  if (parts.hasDay) {
    const dd = String(parts.day).padStart(2, "0");
    return `${dd}.${mm}.${parts.year}`;
  }
  return `${mm}.${parts.year}`;
}

export function formatFrenchDate(input?: string | Date): string {
  const parts = parseDateParts(input);
  if (!parts) return typeof input === "string" ? input : "";
  const mm = String(parts.month).padStart(2, "0");
  if (parts.hasDay) {
    const dd = String(parts.day).padStart(2, "0");
    return `${dd}/${mm}/${parts.year}`;
  }
  return `${mm}/${parts.year}`;
}

export function formatGermanLongDate(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat("de-DE", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  } catch {
    return formatGermanDate(date);
  }
}

export function formatFrenchLongDate(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat("fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  } catch {
    return formatFrenchDate(date);
  }
}

const PRESENT_TOKENS = new Set([
  "present",
  "now",
  "current",
  "heute",
  "aktuell",
  "présent",
  "aujourd'hui",
  "現在",
  "至今",
  "现在",
]);

export function isPresentToken(value?: string): boolean {
  const trimmed = (value ?? "").trim();
  if (!trimmed) return false;
  return PRESENT_TOKENS.has(trimmed.toLowerCase()) || PRESENT_TOKENS.has(trimmed);
}

export function extractCityFromLocation(location?: string): string {
  const cleaned = (location ?? "").replace(/\([^)]*\)/g, "").trim();
  if (!cleaned) return "";

  const segments = cleaned
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  if (segments.length === 0) return "";

  const stripPostal = (segment: string) =>
    segment.replace(/^\d{4,6}\s+/, "").trim();

  const postalSegment = [...segments]
    .reverse()
    .find((part) => /^\d{4,6}\s+/.test(part));
  if (postalSegment) {
    return stripPostal(postalSegment);
  }

  const COUNTRY_RE = /^(deutschland|germany|österreich|austria|schweiz|switzerland|france|japan|日本)$/i;
  let candidate = segments[segments.length - 1];
  if (segments.length > 1 && COUNTRY_RE.test(candidate)) {
    candidate = segments[segments.length - 2];
  }
  return stripPostal(candidate);
}

export function resolveStableDisplayDate(updatedAt?: string): Date {
  if (updatedAt) {
    const ms = Date.parse(updatedAt);
    if (Number.isFinite(ms) && ms > 0) {
      return new Date(ms);
    }
  }
  return new Date(Date.UTC(2026, 5, 1));
}

function formatPeriodEndpoint(
  token: string,
  region: "jp" | "de" | "fr"
): string {
  const trimmed = token.trim();
  if (!trimmed) return "";
  if (PRESENT_TOKENS.has(trimmed.toLowerCase()) || PRESENT_TOKENS.has(trimmed)) {
    switch (region) {
      case "jp":
        return "現在";
      case "de":
        return "heute";
      case "fr":
        return "Présent";
    }
  }
  const parts = parseDateParts(trimmed);
  if (!parts) return trimmed;
  if (region === "jp") {
    return `${parts.year}年${parts.month}月`;
  }
  const mm = String(parts.month).padStart(2, "0");
  return `${mm}/${parts.year}`;
}

export function formatRegionalPeriod(
  rawRange: string | undefined,
  region: "jp" | "de" | "fr"
): string {
  const trimmed = (rawRange ?? "").trim();
  if (!trimmed) return "";
  const parts = trimmed.split(/\s*(?:–|—|\s-\s|~|～)\s*/);
  if (parts.length >= 2) {
    const start = formatPeriodEndpoint(parts[0], region);
    const end = formatPeriodEndpoint(parts[parts.length - 1], region);
    return [start, end].filter(Boolean).join(" – ");
  }
  return formatPeriodEndpoint(trimmed, region);
}

export interface JpEducationMilestone {
  stage: "highSchool" | "university";
  startDate: string;
  endDate: string;
  warekiStart: string;
  warekiEnd: string;
}

/**
 * @deprecated Use `calculateJapaneseEducationTimeline` from `@/lib/jpHelpers` instead.
 * Kept for backwards compatibility with existing callers/tests.
 */
export function calculateJapaneseEducationTimeline(
  birthDateInput?: string
): JpEducationMilestone[] | null {
  const parts = parseDateParts(birthDateInput);
  if (!parts || parts.year < 1950 || parts.year > 2015) return null;
  // Born between Jan 1 and Apr 1 enters school one academic year earlier (早生まれ)
  const hayauMareOffset =
    parts.month < 4 || (parts.month === 4 && parts.day === 1) ? -1 : 0;
  const baseYear = parts.year + hayauMareOffset;
  const hsStart = `${baseYear + 16}-04`;
  const hsEnd = `${baseYear + 19}-03`;
  const uniStart = `${baseYear + 19}-04`;
  const uniEnd = `${baseYear + 23}-03`;

  return [
    {
      stage: "highSchool",
      startDate: hsStart,
      endDate: hsEnd,
      warekiStart: formatJapaneseWarekiDate(hsStart),
      warekiEnd: formatJapaneseWarekiDate(hsEnd),
    },
    {
      stage: "university",
      startDate: uniStart,
      endDate: uniEnd,
      warekiStart: formatJapaneseWarekiDate(uniStart),
      warekiEnd: formatJapaneseWarekiDate(uniEnd),
    },
  ];
}

export function stripHtmlToLines(html?: string): string[] {
  if (!html) return [];
  const withBreaks = html
    .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<li[^>]*>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");

  return withBreaks
    .split(/\r?\n/)
    // Preserve non-breaking spaces (\u00A0) used in French typography (e.g. "450\u00A0000", "30\u00A0%")
    .map((line) => line.replace(/[ \t\f\v]+/g, " ").trim().replace(/^[•\-–]\s*/, "").trim())
    .filter(Boolean);
}
