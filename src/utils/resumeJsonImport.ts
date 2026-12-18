import { DEFAULT_TEMPLATES } from "@/config";
import { getDefaultFieldOrder } from "@/config/constants";
import {
  blankResumeState,
  blankResumeStateEn,
  blankResumeStateZhHant,
} from "@/config/initialResumeData";
import { toCoreLocale, type AppLocale } from "@/i18n/config";
import {
  buildRegionalCompliancePatch,
  inferComplianceModeFromTemplateId,
  normalizeComplianceMode,
} from "@/lib/regionalCompliance";
import { sanitizeRichTextHtml } from "@/lib/richText";
import {
  CEFR_LEVELS,
  DEFAULT_CONFIG,
  type BasicFieldType,
  type CefrLevel,
  type CustomItem,
  type Education,
  type Experience,
  type HiddenBullet,
  type LanguageSkill,
  type MenuSection,
  type Project,
  type Publication,
  type ResumeData,
} from "@/types/resume";
import { generateUUID } from "@/utils/uuid";

const IMPORT_LABELS: Record<
  AppLocale,
  {
    homepage: string;
    internships: string;
    campus: string;
    academic: string;
    awards: string;
    hobbies: string;
    basic: string;
    skills: string;
    experience: string;
    projects: string;
    education: string;
    selfEvaluation: string;
    iosImportedTitle: string;
    present: string;
    spouseYes: string;
    spouseNo: string;
  }
> = {
  zh: {
    homepage: "个人主页",
    internships: "实习经历",
    campus: "校园经历",
    academic: "科研经历",
    awards: "荣誉证书",
    hobbies: "兴趣爱好",
    basic: "基本信息",
    skills: "专业技能",
    experience: "工作经验",
    projects: "项目经历",
    education: "教育经历",
    selfEvaluation: "自我评价",
    iosImportedTitle: "iOS 导入简历",
    present: "Present",
    spouseYes: "有",
    spouseNo: "無",
  },
  "zh-hant": {
    homepage: "個人主頁",
    internships: "實習經歷",
    campus: "校園經歷",
    academic: "研究經歷",
    awards: "獲獎與證照",
    hobbies: "興趣愛好",
    basic: "基本資訊",
    skills: "專業技能",
    experience: "工作經歷",
    projects: "專案經歷",
    education: "學歷",
    selfEvaluation: "自我介紹",
    iosImportedTitle: "iOS 匯入履歷",
    present: "至今",
    spouseYes: "有",
    spouseNo: "無",
  },
  en: {
    homepage: "Homepage",
    internships: "Internships",
    campus: "Campus Experience",
    academic: "Academic Experience",
    awards: "Awards & Certificates",
    hobbies: "Hobbies",
    basic: "Profile",
    skills: "Skills",
    experience: "Experience",
    projects: "Projects",
    education: "Education",
    selfEvaluation: "Summary",
    iosImportedTitle: "iOS Imported Resume",
    present: "Present",
    spouseYes: "Yes",
    spouseNo: "No",
  },
  ja: {
    homepage: "ホームページ",
    internships: "インターンシップ",
    campus: "課外活動",
    academic: "研究実績",
    awards: "資格・受賞歴",
    hobbies: "趣味・特技",
    basic: "基本情報",
    skills: "スキル",
    experience: "職務経歴",
    projects: "プロジェクト実績",
    education: "学歴",
    selfEvaluation: "自己PR",
    iosImportedTitle: "iOS インポート履歴書",
    present: "現在",
    spouseYes: "有",
    spouseNo: "無",
  },
  de: {
    homepage: "Webseite",
    internships: "Praktika",
    campus: "Hochschulaktivitäten",
    academic: "Forschung & Publikationen",
    awards: "Auszeichnungen & Zertifikate",
    hobbies: "Interessen",
    basic: "Profil",
    skills: "Kenntnisse",
    experience: "Berufserfahrung",
    projects: "Projekte",
    education: "Ausbildung",
    selfEvaluation: "Kurzprofil",
    iosImportedTitle: "iOS-importierter Lebenslauf",
    present: "heute",
    spouseYes: "Ja",
    spouseNo: "Nein",
  },
  fr: {
    homepage: "Site web",
    internships: "Stages",
    campus: "Activités étudiantes",
    academic: "Recherche & Publications",
    awards: "Distinctions & Certifications",
    hobbies: "Centres d'intérêt",
    basic: "Profil",
    skills: "Compétences",
    experience: "Expérience",
    projects: "Projets",
    education: "Formation",
    selfEvaluation: "Résumé",
    iosImportedTitle: "CV importé depuis iOS",
    present: "Présent",
    spouseYes: "Oui",
    spouseNo: "Non",
  },
};

function getBlankDefaultsForLocale(locale: string) {
  const normalized = locale.trim().toLowerCase();
  if (
    normalized === "zh-hant" ||
    normalized.startsWith("zh-tw") ||
    normalized.startsWith("zh-hk") ||
    normalized.startsWith("zh-mo")
  ) {
    return blankResumeStateZhHant;
  }
  return toCoreLocale(locale) === "zh" ? blankResumeState : blankResumeStateEn;
}

function getImportLabels(locale: string) {
  const resolvedLocale = Object.prototype.hasOwnProperty.call(IMPORT_LABELS, locale)
    ? (locale as AppLocale)
    : toCoreLocale(locale);
  return IMPORT_LABELS[resolvedLocale];
}

export type ResumeJsonImportErrorCode =
  | "invalidJson"
  | "unrecognizedResume"
  | "emptyResume";

export class ResumeJsonImportError extends Error {
  readonly code: ResumeJsonImportErrorCode;

  constructor(code: ResumeJsonImportErrorCode, message?: string) {
    super(message ?? code);
    this.name = "ResumeJsonImportError";
    this.code = code;
  }
}

export interface ParseResumeJsonOptions {
  locale?: string;
  preserveId?: boolean;
  fallbackId?: string;
  allowEmpty?: boolean;
  preserveOriginalFormat?: boolean;
}

const APPLE_REFERENCE_UNIX_OFFSET_SECONDS = 978307200;
const UNSAFE_OBJECT_KEYS = new Set(["__proto__", "constructor", "prototype"]);

const sanitizeImportedRichText = (value: unknown): string | undefined => {
  if (typeof value !== "string") return undefined;
  return /<\/?[a-z][\s\S]*>/i.test(value) ? sanitizeRichTextHtml(value) : value;
};

const CHARACTERISTIC_WEB_KEYS = [
  "education",
  "experience",
  "projects",
  "menuSections",
  "skillContent",
  "selfEvaluationContent",
  "customData",
  "globalSettings",
  "publications",
] as const;

const CHARACTERISTIC_IOS_KEYS = [
  "name",
  "email",
  "phoneNumber",
  "works",
  "educations",
  "projects",
  "skillSum",
  "introduceSelf",
  "wantJobTitle",
] as const;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

const asTrimmedString = (value: unknown): string =>
  typeof value === "string" ? value.trim() : "";

function readTailoringFields(item: Record<string, unknown>) {
  const result: Pick<Experience, "tags" | "hiddenBullets" | "hiddenByTag"> = {};
  if (Array.isArray(item.tags)) {
    result.tags = item.tags.filter((tag): tag is string => typeof tag === "string" && !!tag.trim());
  }
  if (Array.isArray(item.hiddenBullets)) {
    result.hiddenBullets = item.hiddenBullets.flatMap<HiddenBullet>((bullet) => {
      if (typeof bullet === "string") return bullet ? [bullet] : [];
      if (!isRecord(bullet) || typeof bullet.offset !== "number" ||
          !Number.isSafeInteger(bullet.offset) || bullet.offset < 0) return [];
      const html = sanitizeImportedRichText(bullet.html);
      return html ? [{ html, offset: bullet.offset }] : [];
    });
  }
  if (item.visible === false && item.hiddenByTag === true) result.hiddenByTag = true;
  return result;
}

const isInforDetailWrapper = (value: unknown): value is Record<string, unknown> =>
  isRecord(value) && ("id" in value || "value" in value) && typeof value.id === "string";

const readInforValue = (obj: Record<string, unknown>, key: string): unknown => {
  const entry = obj[key];
  if (isRecord(entry) && "value" in entry) {
    return entry.value;
  }
  return undefined;
};

const formatDateToMonth = (date: Date): string => {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
};

const formatDateToFull = (date: Date): string => {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

/**
 * Converts Swift `JSONEncoder` default Date values (seconds since 2001-01-01),
 * Unix timestamps, or date strings into `YYYY-MM` or `YYYY-MM-DD`.
 */
export const parseIOSDate = (value: unknown, mode: "month" | "full" = "month"): string => {
  if (typeof value === "number" && Number.isFinite(value)) {
    // Swift JSONEncoder encodes Date as seconds since 2001-01-01 (~0..1.5e9 for 2001..2048).
    // Unix ms would be > 1e11; Unix seconds around 2020s are ~1.7e9 while Swift seconds are ~7e8.
    let ms: number;
    if (Math.abs(value) >= 1e11) {
      ms = value;
    } else if (value >= -978307200 && value < 1_300_000_000) {
      ms = (value + APPLE_REFERENCE_UNIX_OFFSET_SECONDS) * 1000;
    } else {
      ms = value * 1000;
    }
    const date = new Date(ms);
    if (!Number.isNaN(date.getTime())) {
      return mode === "full" ? formatDateToFull(date) : formatDateToMonth(date);
    }
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return "";
    if (/^\d{4}-\d{2}(-\d{2})?$/.test(trimmed)) {
      return trimmed;
    }
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      return mode === "full" ? formatDateToFull(parsed) : formatDateToMonth(parsed);
    }
    return trimmed;
  }
  return "";
};

const parseIOSTimeRange = (raw: unknown, presentLabel = "Present"): string => {
  if (!isRecord(raw)) return "";
  const from = parseIOSDate(raw.from, "month");
  const to = parseIOSDate(raw.to, "month");
  if (from && to) return `${from} - ${to}`;
  if (from) return `${from} - ${presentLabel}`;
  if (to) return to;
  return "";
};

const escapeHtmlText = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const unwrapCandidateObject = (parsed: Record<string, unknown>): Record<string, unknown>[] => {
  const candidates: Record<string, unknown>[] = [parsed];
  if (isRecord(parsed.resume)) candidates.push(parsed.resume);
  if (isRecord(parsed.data)) candidates.push(parsed.data);
  return candidates;
};

const isWebResumeCandidate = (obj: Record<string, unknown>): boolean => {
  if (!isRecord(obj.basic)) return false;
  if ("id" in obj.basic && "value" in obj.basic) return false;
  return CHARACTERISTIC_WEB_KEYS.some((key) => key in obj && obj[key] !== undefined);
};

const isIOSNativeCandidate = (obj: Record<string, unknown>): boolean =>
  CHARACTERISTIC_IOS_KEYS.some((key) => isInforDetailWrapper(obj[key]));

const stripRichTextToPlain = (value?: string): string =>
  (value ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

export const hasNonEmptyWebContent = (resume: ResumeData | null | undefined): boolean => {
  if (!resume) return false;
  const b = resume.basic;
  const hasBasic = Boolean(
    b.name.trim() ||
      b.title.trim() ||
      b.email.trim() ||
      b.phone.trim() ||
      b.location.trim() ||
      b.birthDate.trim() ||
      b.employementStatus.trim() ||
      (b.furigana ?? "").trim() ||
      (b.nearestStation ?? "").trim() ||
      (b.birthPlace ?? "").trim() ||
      (b.nationality ?? "").trim() ||
      (b.drivingLicense ?? "").trim() ||
      (b.alternanceRhythm ?? "").trim() ||
      (b.targetCompany ?? "").trim() ||
      (b.salaryExpectation ?? "").trim() ||
      (b.earliestStartDate ?? "").trim() ||
      (b.workAuthorization ?? "").trim() ||
      (b.motivation ?? "").trim() ||
      (b.personalRequests ?? "").trim() ||
      (b.shokumuSelfPr ?? "").trim() ||
      (b.coverLetterContent ?? "").trim() ||
      (b.signatureImage ?? "").trim() ||
      b.customFields.some((f) => f.visible !== false && (f.value.trim() || f.label.trim()))
  );
  const hasCustom = Object.values(resume.customData ?? {}).some((items) =>
    items.some(
      (item) =>
        item.visible !== false &&
        Boolean(
          item.title.trim() ||
            item.subtitle.trim() ||
            item.dateRange.trim() ||
            stripRichTextToPlain(item.description)
        )
    )
  );
  return (
    hasBasic ||
    resume.education.some(
      (e) =>
        e.visible !== false &&
        Boolean(e.school.trim() || e.major.trim() || e.degree.trim() || stripRichTextToPlain(e.description))
    ) ||
    resume.experience.some(
      (e) =>
        e.visible !== false &&
        Boolean(e.company.trim() || e.position.trim() || stripRichTextToPlain(e.details))
    ) ||
    resume.projects.some(
      (p) =>
        p.visible !== false &&
        Boolean(p.name.trim() || p.role.trim() || stripRichTextToPlain(p.description))
    ) ||
    (resume.publications ?? []).some(
      (p) => p.visible !== false && Boolean(p.title.trim() || p.venue.trim())
    ) ||
    (resume.languages ?? []).some((l) => l.visible !== false && Boolean(l.name.trim())) ||
    resume.certificates.some((c) => Boolean(c.url.trim())) ||
    Boolean(stripRichTextToPlain(resume.skillContent)) ||
    Boolean(stripRichTextToPlain(resume.selfEvaluationContent)) ||
    hasCustom
  );
};

const normalizeFieldOrder = (
  incoming: unknown,
  defaultOrder: BasicFieldType[]
): BasicFieldType[] => {
  if (!Array.isArray(incoming) || incoming.length === 0) {
    return defaultOrder.map((field) => ({ ...field }));
  }
  const normalized = incoming
    .filter(isRecord)
    .map((item, idx) => ({
      id: asTrimmedString(item.id) || String(idx + 1),
      key: (asTrimmedString(item.key) || "name") as BasicFieldType["key"],
      label: typeof item.label === "string" ? item.label : asTrimmedString(item.key),
      type: (asTrimmedString(item.type) || "text") as BasicFieldType["type"],
      visible: item.visible !== false,
      ...(typeof item.custom === "boolean" ? { custom: item.custom } : {}),
    }))
    .filter((item) => Boolean(item.key));

  return normalized.length > 0
    ? normalized
    : defaultOrder.map((field) => ({ ...field }));
};

const normalizeWebCandidate = (
  candidate: Record<string, unknown>,
  options: ParseResumeJsonOptions
): ResumeData => {
  const locale = options.locale ?? "zh";
  const normalizedLocale = locale.trim().toLowerCase();
  const isEnglishLocale =
    normalizedLocale === "en" || normalizedLocale.startsWith("en-");
  const labels = getImportLabels(locale);
  const baseDefaults = getBlankDefaultsForLocale(locale);
  const defaultFieldOrder = getDefaultFieldOrder(locale);
  const now = new Date().toISOString();

  const rawBasic = isRecord(candidate.basic) ? candidate.basic : {};
  const rawPhotoConfig = isRecord(rawBasic.photoConfig) ? rawBasic.photoConfig : {};
  const rawIcons = isRecord(rawBasic.icons) ? rawBasic.icons : {};

  const basic: ResumeData["basic"] = {
    ...baseDefaults.basic,
    birthDate: typeof rawBasic.birthDate === "string" ? rawBasic.birthDate : "",
    name: typeof rawBasic.name === "string" ? rawBasic.name : "",
    title: typeof rawBasic.title === "string" ? rawBasic.title : "",
    email: typeof rawBasic.email === "string" ? rawBasic.email : "",
    ...(typeof rawBasic.emailUnderline === "boolean"
      ? { emailUnderline: rawBasic.emailUnderline }
      : {}),
    phone: typeof rawBasic.phone === "string" ? rawBasic.phone : "",
    location: typeof rawBasic.location === "string" ? rawBasic.location : "",
    employementStatus:
      typeof rawBasic.employementStatus === "string" ? rawBasic.employementStatus : "",
    photo: typeof rawBasic.photo === "string" ? rawBasic.photo : "",
    icons: {
      ...baseDefaults.basic.icons,
      ...(Object.fromEntries(
        Object.entries(rawIcons).filter(([, v]) => typeof v === "string")
      ) as Record<string, string>),
    },
    photoConfig: {
      ...DEFAULT_CONFIG,
      ...(rawPhotoConfig as Partial<ResumeData["basic"]["photoConfig"]>),
    },
    fieldOrder: normalizeFieldOrder(rawBasic.fieldOrder, defaultFieldOrder),
    customFields: Array.isArray(rawBasic.customFields)
      ? rawBasic.customFields.filter(isRecord).map((field, index) => ({
          id: asTrimmedString(field.id) || `custom-${index + 1}`,
          label: typeof field.label === "string" ? field.label : "",
          value: typeof field.value === "string" ? field.value : "",
          ...(typeof field.icon === "string"
            ? { icon: field.icon }
            : options.preserveOriginalFormat
              ? {}
              : { icon: "Globe" }),
          ...(typeof field.visible === "boolean"
            ? { visible: field.visible }
            : options.preserveOriginalFormat
              ? {}
              : { visible: true }),
          ...(typeof field.custom === "boolean"
            ? { custom: field.custom }
            : options.preserveOriginalFormat
              ? {}
              : { custom: true }),
          ...(typeof field.displayLabel === "boolean"
            ? { displayLabel: field.displayLabel }
            : {}),
        }))
      : [],
    githubKey: typeof rawBasic.githubKey === "string" ? rawBasic.githubKey : "",
    githubUseName:
      typeof rawBasic.githubUseName === "string" ? rawBasic.githubUseName : "",
    githubContributionsVisible: Boolean(rawBasic.githubContributionsVisible),
    ...(rawBasic.layout === "left" ||
    rawBasic.layout === "center" ||
    rawBasic.layout === "right"
      ? { layout: rawBasic.layout }
      : {}),
    ...Object.fromEntries(
      [
        "addressFurigana", "genderCustom", "submissionDate", "altContactLocation",
        "altContactFurigana", "altContactPhone", "altContactEmail", "motivation",
        "personalRequests", "shiftAvailability", "seminarTopic", "visaStatus",
        "visaExpiry", "visaSponsorNeeded", "japaneseLevel", "commonName", "shokumuSelfPr",
      ].filter(key => typeof rawBasic[key] === "string")
        .map(key => [key, rawBasic[key]])
    ),
    ...(typeof rawBasic.altContactSameAsCurrent === "boolean"
      ? { altContactSameAsCurrent: rawBasic.altContactSameAsCurrent } : {}),
    ...(rawBasic.gender === "" || rawBasic.gender === "male" ||
      rawBasic.gender === "female" || rawBasic.gender === "other" ? { gender: rawBasic.gender } : {}),
    ...(typeof rawBasic.furigana === "string" ? { furigana: rawBasic.furigana } : {}),
    ...(typeof rawBasic.nearestStation === "string" ? { nearestStation: rawBasic.nearestStation } : {}),
    ...(typeof rawBasic.commuteTime === "string" ? { commuteTime: rawBasic.commuteTime } : {}),
    ...(typeof rawBasic.dependentsCount === "string" ? { dependentsCount: rawBasic.dependentsCount } : {}),
    ...(typeof rawBasic.hasSpouse === "string" ? { hasSpouse: rawBasic.hasSpouse } : {}),
    ...(typeof rawBasic.birthPlace === "string" ? { birthPlace: rawBasic.birthPlace } : {}),
    ...(typeof rawBasic.nationality === "string" ? { nationality: rawBasic.nationality } : {}),
    ...(typeof rawBasic.drivingLicense === "string" ? { drivingLicense: rawBasic.drivingLicense } : {}),
    ...(typeof rawBasic.alternanceRhythm === "string" ? { alternanceRhythm: rawBasic.alternanceRhythm } : {}),
    ...(typeof rawBasic.targetCompany === "string" ? { targetCompany: rawBasic.targetCompany } : {}),
    ...(typeof rawBasic.salaryExpectation === "string" ? { salaryExpectation: rawBasic.salaryExpectation } : {}),
    ...(typeof rawBasic.earliestStartDate === "string" ? { earliestStartDate: rawBasic.earliestStartDate } : {}),
    ...(typeof rawBasic.signatureImage === "string" ? { signatureImage: rawBasic.signatureImage } : {}),
    ...(typeof rawBasic.workAuthorization === "string" ? { workAuthorization: rawBasic.workAuthorization } : {}),
    ...(typeof rawBasic.coverLetterSubject === "string" ? { coverLetterSubject: rawBasic.coverLetterSubject } : {}),
    ...(typeof rawBasic.coverLetterSalutation === "string" ? { coverLetterSalutation: rawBasic.coverLetterSalutation } : {}),
    ...(typeof rawBasic.coverLetterContent === "string" ? { coverLetterContent: rawBasic.coverLetterContent } : {}),
  };

  const education: Education[] = Array.isArray(candidate.education)
    ? candidate.education.filter(isRecord).map((item) => {
        const description = sanitizeImportedRichText(item.description);
        return {
          id: asTrimmedString(item.id) || generateUUID(),
          ...(typeof item.entryLabel === "string" ? { entryLabel: item.entryLabel } : {}),
          ...(typeof item.exitLabel === "string" ? { exitLabel: item.exitLabel } : {}),
          school: typeof item.school === "string" ? item.school : "",
          major: typeof item.major === "string" ? item.major : "",
          degree: typeof item.degree === "string" ? item.degree : "",
          startDate: typeof item.startDate === "string" ? item.startDate : "",
          endDate: typeof item.endDate === "string" ? item.endDate : "",
          ...(typeof item.gpa === "string" ? { gpa: item.gpa } : {}),
          ...(description !== undefined ? { description } : {}),
          visible: item.visible !== false,
          ...(typeof item.logo === "string" ? { logo: item.logo } : {}),
          ...(isRecord(item.logoConfig)
            ? { logoConfig: item.logoConfig as unknown as Education["logoConfig"] }
            : {}),
        };
      })
    : [];

  const experience: Experience[] = Array.isArray(candidate.experience)
    ? candidate.experience.filter(isRecord).map((item) => ({
        ...readTailoringFields(item),
        id: asTrimmedString(item.id) || generateUUID(),
        ...(item.entryType === "work" || item.entryType === "career-break" ? { entryType: item.entryType as Experience["entryType"] } : {}),
        ...Object.fromEntries(
          ["entryLabel", "exitLabel", "companyBusiness", "companyEmployees", "companyCapital", "employmentType", "techStack"]
            .filter(key => typeof item[key] === "string")
            .map(key => [key, item[key]])
        ),
        company: typeof item.company === "string" ? item.company : "",
        position: typeof item.position === "string" ? item.position : "",
        date: typeof item.date === "string" ? item.date : "",
        details: sanitizeImportedRichText(item.details) ?? "",
        visible: item.visible !== false,
        ...(typeof item.logo === "string" ? { logo: item.logo } : {}),
        ...(isRecord(item.logoConfig)
          ? { logoConfig: item.logoConfig as unknown as Experience["logoConfig"] }
          : {}),
      }))
    : [];

  const projects: Project[] = Array.isArray(candidate.projects)
    ? candidate.projects.filter(isRecord).map((item) => ({
        ...readTailoringFields(item),
        id: asTrimmedString(item.id) || generateUUID(),
        name: typeof item.name === "string" ? item.name : "",
        role: typeof item.role === "string" ? item.role : "",
        date: typeof item.date === "string" ? item.date : "",
        description: sanitizeImportedRichText(item.description) ?? "",
        visible: item.visible !== false,
        ...(typeof item.link === "string" ? { link: item.link } : {}),
        ...(typeof item.linkLabel === "string" ? { linkLabel: item.linkLabel } : {}),
      }))
    : [];

  const publications: Publication[] = Array.isArray(candidate.publications)
    ? candidate.publications.filter(isRecord).map((item) => ({
        id: asTrimmedString(item.id) || generateUUID(),
        title: typeof item.title === "string" ? item.title : "",
        authors: typeof item.authors === "string" ? item.authors : "",
        highlightedAuthor:
          typeof item.highlightedAuthor === "string" ? item.highlightedAuthor : "",
        venue: typeof item.venue === "string" ? item.venue : "",
        date: typeof item.date === "string" ? item.date : "",
        status: (typeof item.status === "string" ? item.status : "") as Publication["status"],
        link: typeof item.link === "string" ? item.link : "",
        description: sanitizeImportedRichText(item.description) ?? "",
        visible: item.visible !== false,
      }))
    : [];

  const customData: Record<string, CustomItem[]> = {};
  if (isRecord(candidate.customData)) {
    for (const [key, list] of Object.entries(candidate.customData)) {
      if (UNSAFE_OBJECT_KEYS.has(key) || !Array.isArray(list)) continue;
      customData[key] = list.filter(isRecord).map((item) => ({
        id: asTrimmedString(item.id) || generateUUID(),
        title: typeof item.title === "string" ? item.title : "",
        subtitle: typeof item.subtitle === "string" ? item.subtitle : "",
        dateRange: typeof item.dateRange === "string" ? item.dateRange : "",
        description: sanitizeImportedRichText(item.description) ?? "",
        visible: item.visible !== false,
      }));
    }
  }

  const CEFR_SET = new Set<string>(CEFR_LEVELS);
  const languages: LanguageSkill[] = Array.isArray(candidate.languages)
    ? candidate.languages
        .filter(isRecord)
        .map((item) => {
          const rawLevel = asTrimmedString(item.level);
          const level: CefrLevel = CEFR_SET.has(rawLevel)
            ? (rawLevel as CefrLevel)
            : "B2";
          return {
            id: asTrimmedString(item.id) || generateUUID(),
            name: asTrimmedString(item.name),
            level,
            ...(asTrimmedString(item.note) ? { note: asTrimmedString(item.note) } : {}),
            visible: item.visible !== false,
          };
        })
        .filter((item) => Boolean(item.name))
    : [];

  const localizedSectionTitle = (sectionId: string, fallback: string): string => {
    switch (sectionId) {
      case "basic":
        return labels.basic;
      case "skills":
        return labels.skills;
      case "experience":
        return labels.experience;
      case "projects":
        return labels.projects;
      case "education":
        return labels.education;
      case "selfEvaluation":
        return labels.selfEvaluation;
      default:
        return fallback;
    }
  };

  const menuSections: MenuSection[] =
    Array.isArray(candidate.menuSections) && candidate.menuSections.length > 0
      ? candidate.menuSections.filter(isRecord).map((section, idx) => ({
          id: asTrimmedString(section.id) || `section-${idx}`,
          title: typeof section.title === "string" ? section.title : asTrimmedString(section.id),
          icon: typeof section.icon === "string" ? section.icon : "📄",
          enabled: section.enabled !== false,
          order: typeof section.order === "number" ? section.order : idx,
        }))
      : baseDefaults.menuSections.map((section) => ({
          ...section,
          title: localizedSectionTitle(section.id, section.title),
        }));

  const resolvedId = options.preserveId
    ? asTrimmedString(candidate.id) || options.fallbackId || generateUUID()
    : generateUUID();

  const rawGlobal = isRecord(candidate.globalSettings) ? candidate.globalSettings : {};
  const templateId =
    typeof candidate.templateId === "string" && candidate.templateId.trim()
      ? candidate.templateId.trim()
      : DEFAULT_TEMPLATES[0]?.id ?? "classic";

  const parentResumeId = asTrimmedString(candidate.parentResumeId);
  const targetCompany = asTrimmedString(candidate.targetCompany);
  const targetRole = asTrimmedString(candidate.targetRole);
  const jdSnapshot = asTrimmedString(candidate.jdSnapshot);

  const normalized: ResumeData = {
    id: resolvedId,
    title:
      asTrimmedString(candidate.title) ||
      [basic.name, basic.title].filter(Boolean).join(" - ") ||
      baseDefaults.title,
    createdAt:
      options.preserveId && asTrimmedString(candidate.createdAt)
        ? asTrimmedString(candidate.createdAt)
        : now,
    updatedAt:
      options.preserveId && asTrimmedString(candidate.updatedAt)
        ? asTrimmedString(candidate.updatedAt)
        : now,
    templateId,
    basic,
    education,
    experience,
    projects,
    ...(Array.isArray(candidate.publications) || !options.preserveOriginalFormat
      ? { publications }
      : {}),
    ...(languages.length > 0
      ? { languages }
      : Array.isArray(candidate.languages) && options.preserveOriginalFormat
        ? { languages: [] }
        : {}),
    certificates: Array.isArray(candidate.certificates)
      ? candidate.certificates.filter(isRecord).map((cert) => ({
          id: asTrimmedString(cert.id) || generateUUID(),
          url: typeof cert.url === "string" ? cert.url : "",
          width: typeof cert.width === "number" ? cert.width : 100,
        }))
      : [],
    customData,
    skillContent: sanitizeImportedRichText(candidate.skillContent) ?? "",
    selfEvaluationContent:
      sanitizeImportedRichText(candidate.selfEvaluationContent) ?? "",
    activeSection:
      asTrimmedString(candidate.activeSection) || "basic",
    draggingProjectId: null,
    menuSections,
    globalSettings: options.preserveOriginalFormat && Object.keys(rawGlobal).length > 0
      ? ({ ...(rawGlobal as Partial<ResumeData["globalSettings"]>) } as ResumeData["globalSettings"])
      : {
          ...baseDefaults.globalSettings,
          ...(rawGlobal as Partial<ResumeData["globalSettings"]>),
        },
    ...(parentResumeId ? { parentResumeId } : {}),
    ...(targetCompany ? { targetCompany } : {}),
    ...(targetRole ? { targetRole } : {}),
    ...(jdSnapshot ? { jdSnapshot } : {}),
    ...(isRecord(candidate.extensions) ? { extensions: candidate.extensions } : {}),
  };

  if (!options.allowEmpty && !hasNonEmptyWebContent(normalized)) {
    throw new ResumeJsonImportError("emptyResume");
  }

  const explicitCompliance = normalizeComplianceMode(
    rawGlobal.complianceMode as string | undefined
  );
  const inferredTemplateCompliance = inferComplianceModeFromTemplateId(templateId);
  if (
    isEnglishLocale &&
    !options.preserveId &&
    !options.preserveOriginalFormat &&
    !explicitCompliance &&
    !inferredTemplateCompliance
  ) {
    const usPatch = buildRegionalCompliancePatch(
      normalized,
      "us-ats",
      defaultFieldOrder
    );
    return {
      ...normalized,
      basic: {
        ...normalized.basic,
        ...usPatch.basic,
      },
      globalSettings: {
        ...normalized.globalSettings,
        ...usPatch.globalSettings,
      },
    };
  }

  return normalized;
};

const convertIOSNativeToWeb = (
  obj: Record<string, unknown>,
  options: ParseResumeJsonOptions
): ResumeData => {
  const locale = options.locale ?? "zh";
  const labels = getImportLabels(locale);
  const baseDefaults = getBlankDefaultsForLocale(locale);
  const defaultFieldOrder = getDefaultFieldOrder(locale);
  const now = new Date().toISOString();

  const name = asTrimmedString(readInforValue(obj, "name"));
  const wantJobTitle = asTrimmedString(readInforValue(obj, "wantJobTitle"));
  const email = asTrimmedString(readInforValue(obj, "email"));
  const phone = asTrimmedString(readInforValue(obj, "phoneNumber"));
  const location = asTrimmedString(readInforValue(obj, "location"));
  const birthDate = parseIOSDate(readInforValue(obj, "birthDay"), "full");
  const homePage = asTrimmedString(readInforValue(obj, "homePage"));
  const furigana = asTrimmedString(readInforValue(obj, "furigana"));
  const nearestStation = asTrimmedString(readInforValue(obj, "nearestStation"));
  const commuteTime = asTrimmedString(readInforValue(obj, "commuteTime"));
  const rawDependents = readInforValue(obj, "dependentsCount");
  const dependentsCount =
    typeof rawDependents === "number"
      ? String(rawDependents)
      : asTrimmedString(rawDependents);
  const rawHasSpouse = readInforValue(obj, "hasSpouse");
  const hasSpouse =
    typeof rawHasSpouse === "boolean"
      ? rawHasSpouse
        ? labels.spouseYes
        : labels.spouseNo
      : asTrimmedString(rawHasSpouse);
  const birthPlace = asTrimmedString(readInforValue(obj, "birthPlace"));
  const nationality = asTrimmedString(readInforValue(obj, "nationality"));
  const drivingLicense = asTrimmedString(readInforValue(obj, "drivingLicense"));
  const alternanceRhythm = asTrimmedString(readInforValue(obj, "alternanceRhythm"));
  const targetCompany = asTrimmedString(readInforValue(obj, "targetCompany"));
  const salaryExpectation = asTrimmedString(readInforValue(obj, "salaryExpectation"));
  const earliestStartDate = asTrimmedString(readInforValue(obj, "earliestStartDate"));
  const workAuthorization = asTrimmedString(readInforValue(obj, "workAuthorization"));
  const coverLetterSubject = asTrimmedString(readInforValue(obj, "coverLetterSubject"));
  const coverLetterSalutation = asTrimmedString(readInforValue(obj, "coverLetterSalutation"));
  const coverLetterContent = asTrimmedString(readInforValue(obj, "coverLetterContent"));
  const signatureImage = asTrimmedString(readInforValue(obj, "signatureImage"));

  const CEFR_SET = new Set<string>(CEFR_LEVELS);
  const rawLanguageSkills = Array.isArray(obj.languageSkills) ? obj.languageSkills : [];
  const iosLanguages: LanguageSkill[] = rawLanguageSkills
    .filter(isRecord)
    .map((item) => {
      const rawLevel = asTrimmedString(item.level);
      const level: CefrLevel = CEFR_SET.has(rawLevel)
        ? (rawLevel as CefrLevel)
        : "B2";
      return {
        id: asTrimmedString(item.id) || generateUUID(),
        name: asTrimmedString(item.name),
        level,
        ...(asTrimmedString(item.note) ? { note: asTrimmedString(item.note) } : {}),
        visible: item.visible !== false,
      };
    })
    .filter((item) => Boolean(item.name));

  const inferredComplianceMode: "jp-jis" | "fr-cv" | "de-din" | "us-ats" | undefined =
    furigana || nearestStation || commuteTime || dependentsCount || hasSpouse
      ? "jp-jis"
      : drivingLicense || alternanceRhythm
        ? "fr-cv"
        : birthPlace || nationality || salaryExpectation || earliestStartDate || signatureImage
          ? "de-din"
          : workAuthorization
            ? "us-ats"
            : undefined;

  const customFields: ResumeData["basic"]["customFields"] = [];
  if (homePage) {
    customFields.push({
      id: "homepage",
      label: labels.homepage,
      value: homePage,
      icon: "Globe",
      visible: true,
      custom: true,
      displayLabel: false,
    });
  }

  const rawEducations = readInforValue(obj, "educations");
  const education: Education[] = Array.isArray(rawEducations)
    ? rawEducations.filter(isRecord).map((item) => {
        const range = isRecord(item.timeRange) ? item.timeRange : {};
        return {
          id: asTrimmedString(item.id) || generateUUID(),
          school: asTrimmedString(item.school),
          major: asTrimmedString(item.majorin),
          degree: asTrimmedString(item.schoolLevel),
          startDate: parseIOSDate(range.from, "month"),
          endDate: parseIOSDate(range.to, "month"),
          description: sanitizeImportedRichText(item.detail) ?? "",
          visible: true,
        };
      })
    : [];

  const rawWorks = readInforValue(obj, "works");
  const experience: Experience[] = Array.isArray(rawWorks)
    ? rawWorks.filter(isRecord).map((item) => ({
        id: asTrimmedString(item.id) || generateUUID(),
        company: asTrimmedString(item.company),
        position: asTrimmedString(item.workTitle),
        date: parseIOSTimeRange(item.timeRange, labels.present),
        details: sanitizeImportedRichText(item.detail) ?? "",
        visible: true,
      }))
    : [];

  const rawProjects = readInforValue(obj, "projects");
  const projects: Project[] = Array.isArray(rawProjects)
    ? rawProjects.filter(isRecord).map((item) => ({
        id: asTrimmedString(item.id) || generateUUID(),
        name: asTrimmedString(item.projectName),
        role: asTrimmedString(item.projectPosition),
        date: parseIOSTimeRange(item.timeRange, labels.present),
        description: sanitizeImportedRichText(item.detail) ?? "",
        visible: true,
      }))
    : [];

  const customData: Record<string, CustomItem[]> = {};
  const customSectionMeta = new Map<string, { title: string; icon: string }>();

  const rawInterns = readInforValue(obj, "interns");
  if (Array.isArray(rawInterns) && rawInterns.length > 0) {
    customData["custom-internships"] = rawInterns.filter(isRecord).map((item) => ({
      id: asTrimmedString(item.id) || generateUUID(),
      title: asTrimmedString(item.company),
      subtitle: asTrimmedString(item.internTitle),
      dateRange: parseIOSTimeRange(item.timeRange, labels.present),
      description: sanitizeImportedRichText(item.detail) ?? "",
      visible: true,
    }));
    customSectionMeta.set("custom-internships", {
      title: labels.internships,
      icon: "💼",
    });
  }

  const rawCampus = readInforValue(obj, "campusExperices");
  if (Array.isArray(rawCampus) && rawCampus.length > 0) {
    customData["custom-campus"] = rawCampus.filter(isRecord).map((item) => ({
      id: asTrimmedString(item.id) || generateUUID(),
      title: asTrimmedString(item.campusExpriceName),
      subtitle: asTrimmedString(item.campusExpricePosition),
      dateRange: parseIOSTimeRange(item.timeRange, labels.present),
      description: sanitizeImportedRichText(item.detail) ?? "",
      visible: true,
    }));
    customSectionMeta.set("custom-campus", {
      title: labels.campus,
      icon: "🏫",
    });
  }

  const rawAcademic = readInforValue(obj, "academicExperices");
  if (Array.isArray(rawAcademic) && rawAcademic.length > 0) {
    customData["custom-academic"] = rawAcademic.filter(isRecord).map((item) => ({
      id: asTrimmedString(item.id) || generateUUID(),
      title: asTrimmedString(item.academicName),
      subtitle: asTrimmedString(item.academicExpricePosition),
      dateRange: parseIOSTimeRange(item.timeRange, labels.present),
      description: sanitizeImportedRichText(item.detail) ?? "",
      visible: true,
    }));
    customSectionMeta.set("custom-academic", {
      title: labels.academic,
      icon: "📚",
    });
  }

  const rawRewards = readInforValue(obj, "rewards");
  if (Array.isArray(rawRewards) && rawRewards.length > 0) {
    const rewardItems = rawRewards
      .filter(isRecord)
      .map((item) => ({
        id: asTrimmedString(item.id) || generateUUID(),
        title: asTrimmedString(item.name),
        subtitle: "",
        dateRange: parseIOSDate(item.date, "month"),
        description: "",
        visible: true,
      }))
      .filter((item) => Boolean(item.title));
    if (rewardItems.length > 0) {
      customData["custom-awards"] = rewardItems;
      customSectionMeta.set("custom-awards", {
        title: labels.awards,
        icon: "🏆",
      });
    }
  }

  const hobbyText = asTrimmedString(readInforValue(obj, "hobby"));
  if (hobbyText) {
    customData["custom-hobbies"] = [
      {
        id: generateUUID(),
        title: labels.hobbies,
        subtitle: "",
        dateRange: "",
        description: `<p>${escapeHtmlText(hobbyText)}</p>`,
        visible: true,
      },
    ];
    customSectionMeta.set("custom-hobbies", {
      title: labels.hobbies,
      icon: "✨",
    });
  }

  const skillContent =
    sanitizeImportedRichText(readInforValue(obj, "skillSum")) ?? "";
  const selfEvaluationContent =
    sanitizeImportedRichText(readInforValue(obj, "introduceSelf")) ?? "";

  const menuSections: MenuSection[] = [];
  const addedSectionIds = new Set<string>();
  const addSection = (id: string, title: string, icon: string, enabled: boolean) => {
    if (addedSectionIds.has(id)) return;
    addedSectionIds.add(id);
    menuSections.push({ id, title, icon, enabled, order: menuSections.length });
  };

  const moduleOrder = Array.isArray(obj.moduleOrder)
    ? obj.moduleOrder.filter((entry): entry is string => typeof entry === "string")
    : [];

  for (const mod of moduleOrder) {
    switch (mod) {
      case "baseInfor":
        addSection("basic", labels.basic, "👤", true);
        break;
      case "skillSum":
        addSection("skills", labels.skills, "⚡", Boolean(skillContent.trim()));
        break;
      case "workExperice":
        addSection("experience", labels.experience, "💼", experience.length > 0);
        break;
      case "projectExperice":
        addSection("projects", labels.projects, "🚀", projects.length > 0);
        break;
      case "educationExperice":
        addSection("education", labels.education, "🎓", education.length > 0);
        break;
      case "selfIntroduce":
        addSection("selfEvaluation", labels.selfEvaluation, "📝", Boolean(selfEvaluationContent.trim()));
        break;
      case "internExperice":
        if (customSectionMeta.has("custom-internships")) {
          const meta = customSectionMeta.get("custom-internships")!;
          addSection("custom-internships", meta.title, meta.icon, true);
        }
        break;
      case "campusExperice":
        if (customSectionMeta.has("custom-campus")) {
          const meta = customSectionMeta.get("custom-campus")!;
          addSection("custom-campus", meta.title, meta.icon, true);
        }
        break;
      case "academicExperice":
        if (customSectionMeta.has("custom-academic")) {
          const meta = customSectionMeta.get("custom-academic")!;
          addSection("custom-academic", meta.title, meta.icon, true);
        }
        break;
      case "rewardCert":
        if (customSectionMeta.has("custom-awards")) {
          const meta = customSectionMeta.get("custom-awards")!;
          addSection("custom-awards", meta.title, meta.icon, true);
        }
        break;
      case "hobby":
        if (customSectionMeta.has("custom-hobbies")) {
          const meta = customSectionMeta.get("custom-hobbies")!;
          addSection("custom-hobbies", meta.title, meta.icon, true);
        }
        break;
      default:
        break;
    }
  }

  addSection("basic", labels.basic, "👤", true);
  addSection("skills", labels.skills, "⚡", Boolean(skillContent.trim()));
  addSection("experience", labels.experience, "💼", experience.length > 0);
  addSection("projects", labels.projects, "🚀", projects.length > 0);
  addSection("education", labels.education, "🎓", education.length > 0);
  if (selfEvaluationContent.trim()) {
    addSection("selfEvaluation", labels.selfEvaluation, "📝", true);
  }
  for (const [sectionId, meta] of customSectionMeta.entries()) {
    addSection(sectionId, meta.title, meta.icon, true);
  }

  const iosExtensions: Record<string, unknown> = {};
  const assignExtString = (key: string) => {
    const val = asTrimmedString(readInforValue(obj, key));
    if (val) iosExtensions[key] = val;
  };
  const assignExtNumber = (key: string) => {
    const val = readInforValue(obj, key);
    if (typeof val === "number" && Number.isFinite(val)) iosExtensions[key] = val;
  };
  assignExtString("gender");
  assignExtNumber("height");
  assignExtNumber("weight");
  assignExtString("politicalBackGround");
  assignExtString("maritalStatus");
  assignExtString("wantJobType");
  assignExtString("wantJobSalary");
  assignExtString("wantJobLocation");

  const docTitle =
    [name, wantJobTitle].filter(Boolean).join(" - ") ||
    labels.iosImportedTitle;

  const converted: ResumeData = {
    id: options.preserveId && options.fallbackId ? options.fallbackId : generateUUID(),
    title: docTitle,
    createdAt: now,
    updatedAt: now,
    templateId: DEFAULT_TEMPLATES[0]?.id ?? "classic",
    basic: {
      ...baseDefaults.basic,
      name,
      title: wantJobTitle,
      email,
      phone,
      location,
      birthDate,
      employementStatus: "",
      photo: "",
      photoConfig: {
        ...DEFAULT_CONFIG,
        ...(inferredComplianceMode && inferredComplianceMode !== "us-ats"
          ? { aspectRatio: "3:4" as const, width: 90, height: 120, visible: true }
          : { visible: false }),
      },
      fieldOrder: defaultFieldOrder.map((f) => ({ ...f })),
      customFields,
      githubKey: "",
      githubUseName: "",
      githubContributionsVisible: false,
      layout: "left",
      ...(furigana ? { furigana } : {}),
      ...(nearestStation ? { nearestStation } : {}),
      ...(commuteTime ? { commuteTime } : {}),
      ...(dependentsCount ? { dependentsCount } : {}),
      ...(hasSpouse ? { hasSpouse } : {}),
      ...(birthPlace ? { birthPlace } : {}),
      ...(nationality ? { nationality } : {}),
      ...(drivingLicense ? { drivingLicense } : {}),
      ...(alternanceRhythm ? { alternanceRhythm } : {}),
      ...(targetCompany ? { targetCompany } : {}),
      ...(salaryExpectation ? { salaryExpectation } : {}),
      ...(earliestStartDate ? { earliestStartDate } : {}),
      ...(workAuthorization ? { workAuthorization } : {}),
      ...(coverLetterSubject ? { coverLetterSubject } : {}),
      ...(coverLetterSalutation ? { coverLetterSalutation } : {}),
      ...(coverLetterContent ? { coverLetterContent } : {}),
      ...(signatureImage ? { signatureImage } : {}),
    },
    education,
    experience,
    projects,
    publications: [],
    ...(iosLanguages.length > 0 ? { languages: iosLanguages } : {}),
    certificates: [],
    customData,
    skillContent,
    selfEvaluationContent,
    activeSection: "basic",
    draggingProjectId: null,
    menuSections,
    globalSettings: {
      ...baseDefaults.globalSettings,
      ...(inferredComplianceMode
        ? {
            complianceMode: inferredComplianceMode,
            pageSize: inferredComplianceMode === "us-ats" ? ("LETTER" as const) : ("A4" as const),
            dateFormat:
              inferredComplianceMode === "jp-jis"
                ? ("YYYY/MM" as const)
                : inferredComplianceMode === "us-ats"
                  ? ("short-month" as const)
                  : ("MM/YYYY" as const),
          }
        : {}),
    },
    ...(Object.keys(iosExtensions).length > 0
      ? { extensions: { ios: iosExtensions } }
      : {}),
  };

  if (!options.allowEmpty && !hasNonEmptyWebContent(converted)) {
    throw new ResumeJsonImportError("emptyResume");
  }

  return converted;
};

export function normalizeImportedResumePayload(
  parsed: unknown,
  options: ParseResumeJsonOptions = {}
): ResumeData {
  if (!isRecord(parsed)) {
    throw new ResumeJsonImportError("invalidJson");
  }

  const candidates = unwrapCandidateObject(parsed);

  const webCandidate = candidates.find(isWebResumeCandidate);
  if (webCandidate) {
    return normalizeWebCandidate(webCandidate, options);
  }

  const iosCandidate = candidates.find(isIOSNativeCandidate);
  if (iosCandidate) {
    return convertIOSNativeToWeb(iosCandidate, options);
  }

  throw new ResumeJsonImportError("unrecognizedResume");
}

export function parseAndNormalizeResumeJson(
  raw: string,
  options: ParseResumeJsonOptions = {}
): ResumeData {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new ResumeJsonImportError("invalidJson");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new ResumeJsonImportError("invalidJson");
  }

  return normalizeImportedResumePayload(parsed, options);
}
