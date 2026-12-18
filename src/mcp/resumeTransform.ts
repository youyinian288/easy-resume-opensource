import { DEFAULT_TEMPLATES } from "@/config";
import { getDefaultFieldOrder } from "@/config/constants";
import {
  blankResumeState,
  blankResumeStateEn,
  blankResumeStateZhHant,
} from "@/config/initialResumeData";
import { toCoreLocale } from "@/i18n/config";
import { sanitizeRichTextHtml } from "@/lib/richText";
import { getCustomFieldDisplayText, getCustomFieldHref, shouldShowCustomFieldLabelPrefix } from "@/lib/customField";
import { getProjectLinkMeta } from "@/lib/projectLink";
import {
  getAuthorDelimiter,
  getPublicationAuthors,
  getPublicationLink,
  getPublicationPaperLabels,
  getPublicationStatusLabel,
  hasPublicationContent,
} from "@/lib/publication";
import {
  buildRegionalCompliancePatch,
  defaultComplianceModeForLocale,
  defaultTemplateIdForLocale,
  formatCefrLevelLabel,
  inferComplianceModeFromTemplateId,
  normalizeComplianceMode,
} from "@/lib/regionalCompliance";
import { formatDateRange, formatDateString, normalizeDateFormat } from "@/lib/utils";
import {
  CEFR_LEVELS,
  DEFAULT_CONFIG,
  type BasicInfo,
  type CefrLevel,
  type CustomFieldType,
  type CustomItem,
  type Education,
  type Experience,
  type GlobalSettings,
  type LanguageSkill,
  type MenuSection,
  type Project,
  type Publication,
  type PublicationStatus,
  type RegionalComplianceMode,
  type ResumeData,
} from "@/types/resume";
import type { ResumeTemplate } from "@/types/template";
import { normalizeImportedResumePayload } from "@/utils/resumeJsonImport";
import { generateUUID } from "@/utils/uuid";

export interface CustomFieldInput {
  id?: string;
  label: string;
  value: string;
  icon?: string;
  visible?: boolean;
  displayLabel?: boolean;
}

export interface BasicInfoInput extends Partial<Omit<BasicInfo, "customFields" | "photoConfig">> {
  customFields?: CustomFieldInput[];
  photoConfig?: Partial<BasicInfo["photoConfig"]>;
}

export interface EducationInput {
  id?: string;
  school: string;
  major?: string;
  degree?: string;
  startDate?: string;
  endDate?: string;
  gpa?: string;
  description?: string | string[];
  visible?: boolean;
  logo?: string;
}

export interface ExperienceInput {
  id?: string;
  company: string;
  position?: string;
  date?: string;
  details?: string | string[];
  visible?: boolean;
  logo?: string;
}

export interface ProjectInput {
  id?: string;
  name: string;
  role?: string;
  date?: string;
  description?: string | string[];
  visible?: boolean;
  link?: string;
  linkLabel?: string;
}

export interface PublicationInput {
  id?: string;
  title: string;
  authors?: string;
  highlightedAuthor?: string;
  venue?: string;
  date?: string;
  status?: PublicationStatus;
  link?: string;
  description?: string | string[];
  visible?: boolean;
}

export interface LanguageInput {
  id?: string;
  name: string;
  level?: CefrLevel | string;
  note?: string;
  visible?: boolean;
}

export interface CustomItemInput {
  id?: string;
  title: string;
  subtitle?: string;
  dateRange?: string;
  description?: string | string[];
  visible?: boolean;
}

export interface CustomSectionInput {
  id?: string;
  title: string;
  icon?: string;
  items: CustomItemInput[];
}

export interface CreateResumeInput {
  title?: string;
  locale?: string;
  templateId?: string;
  complianceMode?: RegionalComplianceMode;
  basic?: BasicInfoInput;
  education?: EducationInput[];
  experience?: ExperienceInput[];
  projects?: ProjectInput[];
  skills?: string | string[];
  selfEvaluation?: string | string[];
  publications?: PublicationInput[];
  languages?: LanguageInput[];
  customSections?: CustomSectionInput[];
  globalSettings?: Partial<GlobalSettings>;
  sectionOrder?: string[];
}

export interface UpdateResumePatch {
  title?: string;
  locale?: string;
  templateId?: string;
  complianceMode?: RegionalComplianceMode;
  mode?: "replace" | "append";
  basic?: BasicInfoInput;
  education?: EducationInput[];
  experience?: ExperienceInput[];
  projects?: ProjectInput[];
  skills?: string | string[];
  selfEvaluation?: string | string[];
  publications?: PublicationInput[];
  languages?: LanguageInput[];
  customSections?: CustomSectionInput[];
  globalSettings?: Partial<GlobalSettings>;
  sectionOrder?: string[];
}

const HTML_TAG_DETECT_REGEX = /<\/?(?:p|ul|ol|li|div|br|strong|em|b|i|a|h[1-6])\b/i;
const SAFE_INLINE_LINK_REGEX = /^(?:https?:|mailto:|tel:)/i;

const SECTION_META: Record<
  string,
  { zh: string; zhHant: string; en: string; ja: string; de: string; fr: string; icon: string }
> = {
  basic: {
    zh: "基本信息",
    zhHant: "基本資訊",
    en: "Profile",
    ja: "基本情報",
    de: "Persönliche Daten",
    fr: "Informations personnelles",
    icon: "👤",
  },
  skills: {
    zh: "专业技能",
    zhHant: "專業技能",
    en: "Skills",
    ja: "スキル",
    de: "Kompetenzen",
    fr: "Compétences",
    icon: "⚡",
  },
  experience: {
    zh: "工作经验",
    zhHant: "工作經歷",
    en: "Experience",
    ja: "職務経歴",
    de: "Berufserfahrung",
    fr: "Expérience professionnelle",
    icon: "💼",
  },
  projects: {
    zh: "项目经历",
    zhHant: "專案經驗",
    en: "Projects",
    ja: "プロジェクト",
    de: "Projekte",
    fr: "Projets",
    icon: "🚀",
  },
  education: {
    zh: "教育经历",
    zhHant: "學歷背景",
    en: "Education",
    ja: "学歴",
    de: "Ausbildung",
    fr: "Formation",
    icon: "🎓",
  },
  selfEvaluation: {
    zh: "自我评价",
    zhHant: "自我評價",
    en: "Summary",
    ja: "自己PR",
    de: "Profil",
    fr: "Profil",
    icon: "📝",
  },
  publications: {
    zh: "学术论文",
    zhHant: "學術論文",
    en: "Publications",
    ja: "論文・出版物",
    de: "Publikationen",
    fr: "Publications",
    icon: "📚",
  },
  languages: {
    zh: "语言能力",
    zhHant: "語言能力",
    en: "Languages",
    ja: "語学力",
    de: "Sprachen",
    fr: "Langues",
    icon: "🌐",
  },
  certificates: {
    zh: "证书",
    zhHant: "證照",
    en: "Certificates",
    ja: "資格・免許",
    de: "Zertifikate",
    fr: "Certifications",
    icon: "🏅",
  },
};

const CEFR_SET = new Set<string>(CEFR_LEVELS);
const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asOptionalTrimmed(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function unescapeHtmlEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_, num: string) => {
      const code = Number(num);
      return Number.isFinite(code) ? String.fromCharCode(code) : _;
    });
}

function renderInlineMarkdown(text: string): string {
  const tokens: string[] = [];
  const stash = (html: string) => {
    const placeholder = `\u0000TOK${tokens.length}\u0000`;
    tokens.push(html);
    return placeholder;
  };

  // Extract markdown links [label](url) first so inner characters don't break
  let working = text.replace(
    /\[([^\]]+)\]\(([^)\s]+)\)/g,
    (_m, label: string, rawUrl: string) => {
      const trimmedUrl = rawUrl.trim();
      const safeHref = SAFE_INLINE_LINK_REGEX.test(trimmedUrl)
        ? trimmedUrl
        : /^www\./i.test(trimmedUrl)
          ? `https://${trimmedUrl}`
          : null;
      if (!safeHref) return escapeHtml(label);
      return stash(
        `<a class="rich-text-link" href="${escapeHtml(safeHref)}">${escapeHtml(label)}</a>`
      );
    }
  );

  // Inline code `code`
  working = working.replace(/`([^`]+)`/g, (_m, code: string) =>
    stash(`<code>${escapeHtml(code)}</code>`)
  );

  // Escape remaining raw HTML characters
  working = escapeHtml(working);

  // Bold **text** or __text__
  working = working.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  working = working.replace(/__([^_]+)__/g, "<strong>$1</strong>");

  // Italic *text*
  working = working.replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, "<em>$1</em>");

  // Restore stashed HTML tokens
  return working.replace(/\u0000TOK(\d+)\u0000/g, (_m, idx: string) => tokens[Number(idx)] ?? "");
}

export function toRichHtml(input?: string | string[]): string {
  if (input === undefined || input === null) return "";

  if (Array.isArray(input)) {
    const items = input
      .filter((line): line is string => typeof line === "string")
      .map((line) => line.trim().replace(/^[-*•]\s+/, ""))
      .filter(Boolean);
    if (items.length === 0) return "";
    return `<ul>${items.map((item) => `<li>${renderInlineMarkdown(item)}</li>`).join("")}</ul>`;
  }

  if (typeof input !== "string") return "";
  const trimmed = input.trim();
  if (!trimmed) return "";

  if (HTML_TAG_DETECT_REGEX.test(trimmed)) {
    return sanitizeRichTextHtml(trimmed);
  }

  const lines = trimmed.replace(/\r\n/g, "\n").split("\n");
  const blocks: string[] = [];
  let listType: "ul" | "ol" | null = null;
  let listItems: string[] = [];
  let paragraphLines: string[] = [];

  const flushList = () => {
    if (listType && listItems.length > 0) {
      blocks.push(`<${listType}>${listItems.map((i) => `<li>${i}</li>`).join("")}</${listType}>`);
    }
    listType = null;
    listItems = [];
  };

  const flushParagraph = () => {
    if (paragraphLines.length > 0) {
      blocks.push(`<p>${paragraphLines.join("<br />")}</p>`);
      paragraphLines = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      flushParagraph();
      continue;
    }

    const bulletMatch = /^[-*•]\s+(.+)$/.exec(line);
    if (bulletMatch) {
      flushParagraph();
      if (listType === "ol") flushList();
      listType = "ul";
      listItems.push(renderInlineMarkdown(bulletMatch[1].trim()));
      continue;
    }

    const orderedMatch = /^\d+[.)]\s+(.+)$/.exec(line);
    if (orderedMatch) {
      flushParagraph();
      if (listType === "ul") flushList();
      listType = "ol";
      listItems.push(renderInlineMarkdown(orderedMatch[1].trim()));
      continue;
    }

    flushList();
    paragraphLines.push(renderInlineMarkdown(line));
  }

  flushList();
  flushParagraph();

  return blocks.join("");
}

export function htmlToMarkdown(html?: string): string {
  const raw = html?.trim() ?? "";
  if (!raw) return "";
  if (!HTML_TAG_DETECT_REGEX.test(raw)) {
    return raw;
  }

  let text = raw.replace(/\r\n/g, "\n");

  // Convert ordered lists
  text = text.replace(/<ol\b[^>]*>([\s\S]*?)<\/ol>/gi, (_m, inner: string) => {
    let idx = 1;
    const converted = inner.replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, (_lm, itemHtml: string) => {
      const line = htmlToMarkdown(itemHtml).replace(/\n+/g, " ").trim();
      const prefix = `${idx}. `;
      idx += 1;
      return line ? `${prefix}${line}\n` : "";
    });
    return `\n${converted}\n`;
  });

  // Convert unordered lists
  text = text.replace(/<ul\b[^>]*>([\s\S]*?)<\/ul>/gi, (_m, inner: string) => {
    const converted = inner.replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, (_lm, itemHtml: string) => {
      const line = htmlToMarkdown(itemHtml).replace(/\n+/g, " ").trim();
      return line ? `- ${line}\n` : "";
    });
    return `\n${converted}\n`;
  });

  // Standalone <li> if any remain
  text = text.replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, (_m, inner: string) => {
    const line = htmlToMarkdown(inner).replace(/\n+/g, " ").trim();
    return line ? `- ${line}\n` : "";
  });

  // Headings
  text = text.replace(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (_m, lvl: string, inner: string) => {
    return `\n${"#".repeat(Number(lvl))} ${htmlToMarkdown(inner).trim()}\n\n`;
  });

  // Links
  text = text.replace(
    /<a\b[^>]*href=(?:"([^"]*)"|'([^']*)')[^>]*>([\s\S]*?)<\/a>/gi,
    (_m, dq: string, sq: string, labelHtml: string) => {
      const href = unescapeHtmlEntities((dq ?? sq ?? "").trim());
      const label = htmlToMarkdown(labelHtml).trim();
      return href ? `[${label || href}](${href})` : label;
    }
  );

  // Inline formatting
  text = text.replace(/<(strong|b)\b[^>]*>([\s\S]*?)<\/\1>/gi, "**$2**");
  text = text.replace(/<(em|i)\b[^>]*>([\s\S]*?)<\/\1>/gi, "*$2*");
  text = text.replace(/<code\b[^>]*>([\s\S]*?)<\/code>/gi, "`$1`");

  // Line breaks and blocks
  text = text.replace(/<br\s*\/?>/gi, "\n");
  text = text.replace(/<\/p>/gi, "\n\n");
  text = text.replace(/<p\b[^>]*>/gi, "");
  text = text.replace(/<\/?div\b[^>]*>/gi, "\n");

  // Strip remaining HTML tags
  text = text.replace(/<\/?[^>]+>/g, "");

  return unescapeHtmlEntities(text)
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function resolveTemplate(templateId?: string, locale?: string): ResumeTemplate {
  if (templateId) {
    const found = DEFAULT_TEMPLATES.find((t) => t.id === templateId);
    if (found) return found;
  }
  const fallbackId = defaultTemplateIdForLocale(locale);
  return (
    DEFAULT_TEMPLATES.find((t) => t.id === fallbackId) ??
    DEFAULT_TEMPLATES[0]
  );
}

function normalizeCefrLevel(level?: string): CefrLevel {
  const trimmed = (level ?? "").trim();
  if (CEFR_SET.has(trimmed)) return trimmed as CefrLevel;
  const lower = trimmed.toLowerCase();
  if (lower.includes("native") || lower.includes("母语") || lower.includes("母語") || lower.includes("母国")) {
    return "native";
  }
  if (lower.includes("bilingual") || lower.includes("双语") || lower.includes("雙語")) {
    return "bilingual";
  }
  const upper = trimmed.toUpperCase();
  if (CEFR_SET.has(upper)) return upper as CefrLevel;
  if (lower.includes("fluent") || lower.includes("流利") || lower.includes("精通")) return "C1";
  if (lower.includes("proficient") || lower.includes("熟练")) return "B2";
  if (lower.includes("intermediate") || lower.includes("一般") || lower.includes("日常")) return "B1";
  if (lower.includes("basic") || lower.includes("beginner") || lower.includes("入门")) return "A2";
  return "B2";
}

type AppSectionLocale = "zh" | "zhHant" | "en" | "ja" | "de" | "fr";

function resolveSectionLocale(locale: string): AppSectionLocale {
  const normalized = locale.toLowerCase();
  if (
    normalized === "zh-hant" ||
    normalized.startsWith("zh-tw") ||
    normalized.startsWith("zh-hk") ||
    normalized.startsWith("zh-mo")
  ) {
    return "zhHant";
  }
  if (normalized.startsWith("ja") || normalized === "jp") return "ja";
  if (normalized.startsWith("de")) return "de";
  if (normalized.startsWith("fr")) return "fr";
  if (toCoreLocale(locale) === "zh") return "zh";
  return "en";
}

function buildSectionTitle(id: string, locale: string, customTitle?: string): string {
  if (customTitle?.trim()) return customTitle.trim();
  const meta = SECTION_META[id];
  if (!meta) return id;
  return meta[resolveSectionLocale(locale)];
}

function buildMenuSections(params: {
  locale: string;
  hasSkills: boolean;
  hasExperience: boolean;
  hasProjects: boolean;
  hasEducation: boolean;
  hasSelfEvaluation: boolean;
  hasPublications: boolean;
  hasLanguages: boolean;
  customSections: Array<{ id: string; title: string; icon: string; hasItems: boolean }>;
  preferredOrder?: string[];
  existingSections?: MenuSection[];
}): MenuSection[] {
  const { locale, existingSections, preferredOrder } = params;
  const existingMap = new Map((existingSections ?? []).map((s) => [s.id, s]));

  const defaultOrder = [
    "basic",
    "skills",
    "experience",
    "projects",
    "education",
    "selfEvaluation",
    "publications",
    "languages",
    ...params.customSections.map((c) => c.id),
  ];

  const orderedIds: string[] = [];
  const pushUnique = (id: string) => {
    if (!orderedIds.includes(id)) orderedIds.push(id);
  };

  for (const id of Array.isArray(preferredOrder) ? preferredOrder : []) {
    if (typeof id === "string" && id.trim()) pushUnique(id.trim());
  }
  for (const s of existingSections ?? []) pushUnique(s.id);
  for (const id of defaultOrder) pushUnique(id);

  const customMap = new Map(params.customSections.map((c) => [c.id, c]));

  const isEnabled = (id: string): boolean => {
    switch (id) {
      case "basic":
        return true;
      case "skills":
        return params.hasSkills;
      case "experience":
        return params.hasExperience;
      case "projects":
        return params.hasProjects;
      case "education":
        return params.hasEducation;
      case "selfEvaluation":
        return params.hasSelfEvaluation;
      case "publications":
        return params.hasPublications;
      case "languages":
        return params.hasLanguages;
      default: {
        const custom = customMap.get(id);
        if (custom) return custom.hasItems;
        return existingMap.get(id)?.enabled ?? false;
      }
    }
  };

  return orderedIds
    .filter((id) => {
      if (id === "basic") return true;
      if (isEnabled(id)) return true;
      return existingMap.has(id);
    })
    .map((id, index) => {
      const existing = existingMap.get(id);
      const custom = customMap.get(id);
      const meta = SECTION_META[id];
      return {
        id,
        title: custom?.title || existing?.title || buildSectionTitle(id, locale),
        icon: custom?.icon || existing?.icon || meta?.icon || "📄",
        enabled: isEnabled(id),
        order: index,
      };
    });
}

function mapCustomFields(
  fields?: CustomFieldInput[]
): CustomFieldType[] {
  if (!Array.isArray(fields)) return [];
  return fields
    .filter(
      (f): f is CustomFieldInput =>
        isPlainRecord(f) &&
        Boolean(asOptionalTrimmed(f.label) || asOptionalTrimmed(f.value))
    )
    .map((f, index) => ({
      id: asOptionalTrimmed(f.id) || `custom-${index + 1}`,
      label: asOptionalTrimmed(f.label) ?? "",
      value: asOptionalTrimmed(f.value) ?? "",
      icon: asOptionalTrimmed(f.icon) || "Globe",
      visible: f.visible !== false,
      custom: true,
      displayLabel: typeof f.displayLabel === "boolean" ? f.displayLabel : false,
    }));
}

function mapEducation(items?: EducationInput[]): Education[] {
  if (!Array.isArray(items)) return [];
  return items.filter(isPlainRecord).map((item) => ({
    id: asOptionalTrimmed(item.id) || generateUUID(),
    school: asOptionalTrimmed(item.school) ?? "",
    major: asOptionalTrimmed(item.major) ?? "",
    degree: asOptionalTrimmed(item.degree) ?? "",
    startDate: asOptionalTrimmed(item.startDate) ?? "",
    endDate: asOptionalTrimmed(item.endDate) ?? "",
    ...(asOptionalTrimmed(item.gpa) ? { gpa: asOptionalTrimmed(item.gpa)! } : {}),
    ...(item.description !== undefined
      ? { description: toRichHtml(item.description) }
      : {}),
    visible: item.visible !== false,
    ...(asOptionalTrimmed(item.logo) ? { logo: asOptionalTrimmed(item.logo)! } : {}),
  }));
}

function mapExperience(items?: ExperienceInput[]): Experience[] {
  if (!Array.isArray(items)) return [];
  return items.filter(isPlainRecord).map((item) => ({
    id: asOptionalTrimmed(item.id) || generateUUID(),
    company: asOptionalTrimmed(item.company) ?? "",
    position: asOptionalTrimmed(item.position) ?? "",
    date: asOptionalTrimmed(item.date) ?? "",
    details: toRichHtml(item.details),
    visible: item.visible !== false,
    ...(asOptionalTrimmed(item.logo) ? { logo: asOptionalTrimmed(item.logo)! } : {}),
  }));
}

function mapProjects(items?: ProjectInput[]): Project[] {
  if (!Array.isArray(items)) return [];
  return items.filter(isPlainRecord).map((item) => ({
    id: asOptionalTrimmed(item.id) || generateUUID(),
    name: asOptionalTrimmed(item.name) ?? "",
    role: asOptionalTrimmed(item.role) ?? "",
    date: asOptionalTrimmed(item.date) ?? "",
    description: toRichHtml(item.description),
    visible: item.visible !== false,
    ...(asOptionalTrimmed(item.link) ? { link: asOptionalTrimmed(item.link)! } : {}),
    ...(asOptionalTrimmed(item.linkLabel)
      ? { linkLabel: asOptionalTrimmed(item.linkLabel)! }
      : {}),
  }));
}

function mapPublications(items?: PublicationInput[]): Publication[] {
  if (!Array.isArray(items)) return [];
  return items.filter(isPlainRecord).map((item) => ({
    id: asOptionalTrimmed(item.id) || generateUUID(),
    title: asOptionalTrimmed(item.title) ?? "",
    authors: asOptionalTrimmed(item.authors) ?? "",
    highlightedAuthor: asOptionalTrimmed(item.highlightedAuthor) ?? "",
    venue: asOptionalTrimmed(item.venue) ?? "",
    date: asOptionalTrimmed(item.date) ?? "",
    status: (typeof item.status === "string" ? item.status : "") as PublicationStatus,
    link: asOptionalTrimmed(item.link) ?? "",
    description: toRichHtml(item.description),
    visible: item.visible !== false,
  }));
}

function mapLanguages(items?: LanguageInput[]): LanguageSkill[] {
  if (!Array.isArray(items)) return [];
  return items
    .filter((item): item is LanguageInput => isPlainRecord(item) && Boolean(asOptionalTrimmed(item.name)))
    .map((item) => ({
      id: asOptionalTrimmed(item.id) || generateUUID(),
      name: asOptionalTrimmed(item.name) ?? "",
      level: normalizeCefrLevel(typeof item.level === "string" ? item.level : undefined),
      ...(asOptionalTrimmed(item.note) ? { note: asOptionalTrimmed(item.note)! } : {}),
      visible: item.visible !== false,
    }));
}

function mapCustomSections(
  sections?: CustomSectionInput[]
): {
  customData: Record<string, CustomItem[]>;
  metaList: Array<{ id: string; title: string; icon: string; hasItems: boolean }>;
} {
  const customData: Record<string, CustomItem[]> = {};
  const metaList: Array<{ id: string; title: string; icon: string; hasItems: boolean }> = [];

  if (!Array.isArray(sections)) return { customData, metaList };

  sections.filter(isPlainRecord).forEach((section, index) => {
    const rawTitle = asString(section.title);
    const rawId = asOptionalTrimmed(section.id);
    const candidateId =
      rawId ||
      `custom-${index + 1}-${rawTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "section"}`;
    const sectionId = UNSAFE_KEYS.has(candidateId)
      ? `custom-${index + 1}`
      : candidateId;
    const rawItems = Array.isArray(section.items) ? section.items : [];
    const mappedItems: CustomItem[] = rawItems.filter(isPlainRecord).map((item) => ({
      id: asOptionalTrimmed(item.id) || generateUUID(),
      title: asOptionalTrimmed(item.title) ?? "",
      subtitle: asOptionalTrimmed(item.subtitle) ?? "",
      dateRange: asOptionalTrimmed(item.dateRange) ?? "",
      description: toRichHtml(item.description),
      visible: item.visible !== false,
    }));
    customData[sectionId] = mappedItems;
    metaList.push({
      id: sectionId,
      title: rawTitle.trim() || sectionId,
      icon: asOptionalTrimmed(section.icon) || "📄",
      hasItems: mappedItems.length > 0,
    });
  });

  return { customData, metaList };
}

function formatSkillContent(skills?: string | string[]): string {
  const html = toRichHtml(skills);
  if (!html) return "";
  if (html.includes("skill-content")) return html;
  return `<div class="skill-content">${html}</div>`;
}

export function buildResumeFromInput(input: CreateResumeInput): ResumeData {
  const locale = asOptionalTrimmed(input.locale) || "zh";
  const normalizedLocale = locale.toLowerCase();
  const isZhHant =
    normalizedLocale === "zh-hant" ||
    normalizedLocale.startsWith("zh-tw") ||
    normalizedLocale.startsWith("zh-hk") ||
    normalizedLocale.startsWith("zh-mo");
  const isEn = toCoreLocale(locale) === "en";
  const baseDefaults = isZhHant
    ? blankResumeStateZhHant
    : isEn
      ? blankResumeStateEn
      : blankResumeState;
  const defaultFieldOrder = getDefaultFieldOrder(locale);

  const template = resolveTemplate(asOptionalTrimmed(input.templateId), locale);
  const explicitCompliance = normalizeComplianceMode(input.complianceMode);
  const inferredFromTemplate = inferComplianceModeFromTemplateId(template.id);
  const complianceMode =
    explicitCompliance ??
    inferredFromTemplate ??
    defaultComplianceModeForLocale(locale);

  const basicInput = (isPlainRecord(input.basic)
    ? input.basic
    : {}) as BasicInfoInput;
  const customFields = mapCustomFields(basicInput.customFields);

  const rawBasic: BasicInfo = {
    ...baseDefaults.basic,
    ...basicInput,
    fieldOrder: Array.isArray(basicInput.fieldOrder) && basicInput.fieldOrder.length
      ? basicInput.fieldOrder
      : defaultFieldOrder,
    icons: {
      ...baseDefaults.basic.icons,
      ...(isPlainRecord(basicInput.icons) ? basicInput.icons : {}),
    },
    photoConfig: {
      ...DEFAULT_CONFIG,
      ...(isPlainRecord(basicInput.photoConfig) ? basicInput.photoConfig : {}),
    },
    customFields,
    layout: basicInput.layout ?? template.basic.layout ?? "left",
  };

  const rawGlobalInput = (isPlainRecord(input.globalSettings)
    ? input.globalSettings
    : {}) as Partial<GlobalSettings>;
  const baseGlobalSettings: GlobalSettings = {
    ...baseDefaults.globalSettings,
    themeColor: template.colorScheme.primary,
    sectionSpacing: template.spacing.sectionGap,
    paragraphSpacing: template.spacing.itemGap,
    pagePadding: template.spacing.contentPadding,
    ...rawGlobalInput,
  };

  const compliancePatch = buildRegionalCompliancePatch(
    { basic: rawBasic, globalSettings: baseGlobalSettings },
    complianceMode,
    defaultFieldOrder
  );

  const finalBasic: BasicInfo = {
    ...rawBasic,
    ...compliancePatch.basic,
    photoConfig: {
      ...rawBasic.photoConfig,
      ...(compliancePatch.basic.photoConfig ?? {}),
      ...(typeof basicInput.photoConfig?.visible === "boolean"
        ? { visible: basicInput.photoConfig.visible }
        : {}),
    },
    fieldOrder:
      Array.isArray(basicInput.fieldOrder) && basicInput.fieldOrder.length
        ? basicInput.fieldOrder
        : compliancePatch.basic.fieldOrder ?? rawBasic.fieldOrder,
  };

  const finalGlobalSettings: GlobalSettings = {
    ...baseGlobalSettings,
    ...compliancePatch.globalSettings,
    ...rawGlobalInput,
  };

  const education = mapEducation(input.education);
  const experience = mapExperience(input.experience);
  const projects = mapProjects(input.projects);
  const publications = mapPublications(input.publications);
  const languages = mapLanguages(input.languages);
  const skillContent = formatSkillContent(input.skills);
  const selfEvaluationContent = toRichHtml(input.selfEvaluation);
  const { customData, metaList: customMeta } = mapCustomSections(input.customSections);

  const menuSections = buildMenuSections({
    locale,
    hasSkills: Boolean(skillContent.trim()),
    hasExperience: experience.length > 0,
    hasProjects: projects.length > 0,
    hasEducation: education.length > 0,
    hasSelfEvaluation: Boolean(selfEvaluationContent.trim()),
    hasPublications: publications.length > 0,
    hasLanguages: languages.length > 0,
    customSections: customMeta,
    preferredOrder: input.sectionOrder,
  });

  const DEFAULT_UNTITLED_BY_LOCALE: Record<AppSectionLocale, string> = {
    zh: "新建简历",
    zhHant: "新建履歷",
    en: "Untitled Resume",
    ja: "新規履歴書",
    de: "Unbenannter Lebenslauf",
    fr: "CV sans titre",
  };
  const now = new Date().toISOString();
  const title =
    asOptionalTrimmed(input.title) ||
    [finalBasic.name, finalBasic.title].filter(Boolean).join(" - ") ||
    DEFAULT_UNTITLED_BY_LOCALE[resolveSectionLocale(locale)];

  const candidate: Record<string, unknown> = {
    id: generateUUID(),
    title,
    createdAt: now,
    updatedAt: now,
    templateId: template.id,
    basic: finalBasic,
    education,
    experience,
    projects,
    publications,
    ...(languages.length > 0 ? { languages } : {}),
    certificates: [],
    customData,
    skillContent,
    selfEvaluationContent,
    activeSection: "basic",
    draggingProjectId: null,
    menuSections,
    globalSettings: finalGlobalSettings,
  };

  return normalizeImportedResumePayload(candidate, {
    locale,
    preserveId: false,
    allowEmpty: true,
  });
}

export function patchResume(
  base: ResumeData,
  patch: UpdateResumePatch,
  localeArg?: string
): ResumeData {
  const locale = asOptionalTrimmed(patch.locale) || asOptionalTrimmed(localeArg) || "zh";
  const isAppend = patch.mode === "append";
  const patchTemplateId = asOptionalTrimmed(patch.templateId);

  const nextTemplate = patchTemplateId
    ? DEFAULT_TEMPLATES.find((t) => t.id === patchTemplateId)
    : undefined;

  const patchBasic = (isPlainRecord(patch.basic)
    ? patch.basic
    : undefined) as BasicInfoInput | undefined;
  const mergedBasic: BasicInfo = {
    ...base.basic,
    ...(patchBasic ?? {}),
    icons: {
      ...base.basic.icons,
      ...(patchBasic && isPlainRecord(patchBasic.icons) ? patchBasic.icons : {}),
    },
    photoConfig: {
      ...base.basic.photoConfig,
      ...(patchBasic && isPlainRecord(patchBasic.photoConfig) ? patchBasic.photoConfig : {}),
    },
    customFields: patchBasic?.customFields
      ? isAppend
        ? [...(base.basic.customFields ?? []), ...mapCustomFields(patchBasic.customFields)]
        : mapCustomFields(patchBasic.customFields)
      : base.basic.customFields ?? [],
    layout: patchBasic?.layout ?? nextTemplate?.basic.layout ?? base.basic.layout,
  };

  const nextEducation =
    patch.education !== undefined
      ? isAppend
        ? [...base.education, ...mapEducation(patch.education)]
        : mapEducation(patch.education)
      : base.education;

  const nextExperience =
    patch.experience !== undefined
      ? isAppend
        ? [...base.experience, ...mapExperience(patch.experience)]
        : mapExperience(patch.experience)
      : base.experience;

  const nextProjects =
    patch.projects !== undefined
      ? isAppend
        ? [...base.projects, ...mapProjects(patch.projects)]
        : mapProjects(patch.projects)
      : base.projects;

  const nextPublications =
    patch.publications !== undefined
      ? isAppend
        ? [...(base.publications ?? []), ...mapPublications(patch.publications)]
        : mapPublications(patch.publications)
      : base.publications ?? [];

  const nextLanguages =
    patch.languages !== undefined
      ? isAppend
        ? [...(base.languages ?? []), ...mapLanguages(patch.languages)]
        : mapLanguages(patch.languages)
      : base.languages ?? [];

  const nextSkillContent =
    patch.skills !== undefined
      ? isAppend && base.skillContent.trim()
        ? `${base.skillContent}\n${formatSkillContent(patch.skills)}`
        : formatSkillContent(patch.skills)
      : base.skillContent;

  const nextSelfEval =
    patch.selfEvaluation !== undefined
      ? isAppend && base.selfEvaluationContent.trim()
        ? `${base.selfEvaluationContent}\n${toRichHtml(patch.selfEvaluation)}`
        : toRichHtml(patch.selfEvaluation)
      : base.selfEvaluationContent;

  const { customData: patchedCustomData, metaList: patchedCustomMeta } =
    mapCustomSections(patch.customSections);

  const nextCustomData: Record<string, CustomItem[]> = {};
  for (const [key, items] of Object.entries(base.customData ?? {})) {
    if (!UNSAFE_KEYS.has(key)) {
      nextCustomData[key] = items;
    }
  }
  for (const [key, items] of Object.entries(patchedCustomData)) {
    if (UNSAFE_KEYS.has(key)) continue;
    nextCustomData[key] =
      isAppend && Array.isArray(nextCustomData[key])
        ? [...nextCustomData[key], ...items]
        : items;
  }

  const patchGlobal = isPlainRecord(patch.globalSettings)
    ? patch.globalSettings
    : {};
  let nextGlobalSettings: GlobalSettings = {
    ...base.globalSettings,
    ...(nextTemplate
      ? {
          themeColor: nextTemplate.colorScheme.primary,
          sectionSpacing: nextTemplate.spacing.sectionGap,
          paragraphSpacing: nextTemplate.spacing.itemGap,
          pagePadding: nextTemplate.spacing.contentPadding,
        }
      : {}),
    ...patchGlobal,
  };

  let finalBasic = mergedBasic;
  const targetCompliance =
    normalizeComplianceMode(patch.complianceMode) ??
    (nextTemplate ? inferComplianceModeFromTemplateId(nextTemplate.id) : null);

  if (targetCompliance) {
    const compliancePatch = buildRegionalCompliancePatch(
      { basic: mergedBasic, globalSettings: nextGlobalSettings },
      targetCompliance,
      mergedBasic.fieldOrder ?? getDefaultFieldOrder(locale)
    );
    finalBasic = {
      ...mergedBasic,
      ...compliancePatch.basic,
      photoConfig: {
        ...mergedBasic.photoConfig,
        ...(compliancePatch.basic.photoConfig ?? {}),
        ...(typeof patch.basic?.photoConfig?.visible === "boolean"
          ? { visible: patch.basic.photoConfig.visible }
          : {}),
      },
    };
    nextGlobalSettings = {
      ...nextGlobalSettings,
      ...compliancePatch.globalSettings,
      ...(patch.globalSettings ?? {}),
    };
  }

  const existingCustomMeta = Object.entries(nextCustomData)
    .filter(([id]) => !patchedCustomMeta.some((m) => m.id === id))
    .map(([id, items]) => {
      const prevSection = base.menuSections.find((s) => s.id === id);
      return {
        id,
        title: prevSection?.title ?? id,
        icon: prevSection?.icon ?? "📄",
        hasItems: items.length > 0,
      };
    });

  const nextMenuSections = buildMenuSections({
    locale,
    hasSkills: Boolean(nextSkillContent.trim()),
    hasExperience: nextExperience.length > 0,
    hasProjects: nextProjects.length > 0,
    hasEducation: nextEducation.length > 0,
    hasSelfEvaluation: Boolean(nextSelfEval.trim()),
    hasPublications: nextPublications.length > 0,
    hasLanguages: nextLanguages.length > 0,
    customSections: [...existingCustomMeta, ...patchedCustomMeta],
    preferredOrder: patch.sectionOrder,
    existingSections: base.menuSections,
  });

  const updatedCandidate: Record<string, unknown> = {
    ...base,
    title: patch.title?.trim() || base.title,
    templateId: nextTemplate?.id ?? patch.templateId ?? base.templateId,
    updatedAt: new Date().toISOString(),
    basic: finalBasic,
    education: nextEducation,
    experience: nextExperience,
    projects: nextProjects,
    publications: nextPublications,
    ...(nextLanguages.length > 0 ? { languages: nextLanguages } : { languages: [] }),
    customData: nextCustomData,
    skillContent: nextSkillContent,
    selfEvaluationContent: nextSelfEval,
    menuSections: nextMenuSections,
    globalSettings: nextGlobalSettings,
  };

  return normalizeImportedResumePayload(updatedCandidate, {
    locale,
    preserveId: true,
    fallbackId: base.id,
    allowEmpty: true,
  });
}

export function renderResumeToMarkdown(
  resume: ResumeData,
  locale = "zh"
): string {
  const blocks: string[] = [];
  const topTitle = resume.title?.trim() || resume.basic.name?.trim() || "Resume";
  blocks.push(`# ${topTitle}`);

  const dateFormat = normalizeDateFormat(resume.globalSettings?.dateFormat);
  const formatDate = (text?: string) => {
    const trimmed = text?.trim() ?? "";
    if (!trimmed) return "";
    return dateFormat ? formatDateString(trimmed, locale, dateFormat) : trimmed;
  };
  const formatRange = (start?: string, end?: string, rawRange?: string) => {
    if (rawRange?.trim()) {
      return dateFormat ? formatDateRange(rawRange.trim(), locale, dateFormat) : rawRange.trim();
    }
    const left = formatDate(start);
    const right = formatDate(end);
    if (left && right) return `${left} - ${right}`;
    return left || right;
  };

  const orderedSections = [...(resume.menuSections ?? [])]
    .filter((s) => s.enabled !== false)
    .sort((a, b) => a.order - b.order);

  const sections =
    orderedSections.length > 0
      ? orderedSections
      : [
          { id: "basic", title: buildSectionTitle("basic", locale), icon: "👤", enabled: true, order: 0 },
          { id: "skills", title: buildSectionTitle("skills", locale), icon: "⚡", enabled: true, order: 1 },
          { id: "experience", title: buildSectionTitle("experience", locale), icon: "💼", enabled: true, order: 2 },
          { id: "projects", title: buildSectionTitle("projects", locale), icon: "🚀", enabled: true, order: 3 },
          { id: "education", title: buildSectionTitle("education", locale), icon: "🎓", enabled: true, order: 4 },
          { id: "selfEvaluation", title: buildSectionTitle("selfEvaluation", locale), icon: "📝", enabled: true, order: 5 },
          { id: "publications", title: buildSectionTitle("publications", locale), icon: "📚", enabled: true, order: 6 },
          { id: "languages", title: buildSectionTitle("languages", locale), icon: "🌐", enabled: true, order: 7 },
        ];

  for (const section of sections) {
    const secTitle = section.title?.trim() || buildSectionTitle(section.id, locale);
    let body = "";

    switch (section.id) {
      case "basic": {
        const b = resume.basic;
        const lines: string[] = [];
        if (b.name?.trim()) lines.push(`### ${b.name.trim()}`);
        if (b.title?.trim()) lines.push(b.title.trim());

        const fieldOrder = b.fieldOrder?.length ? b.fieldOrder : getDefaultFieldOrder(locale);
        for (const f of fieldOrder) {
          if (f.visible === false) continue;
          if (f.key === "name" || f.key === "title") continue;
          const rawVal = b[f.key];
          if (typeof rawVal !== "string" || !rawVal.trim()) continue;
          const val = f.key === "birthDate" ? formatDate(rawVal) : rawVal.trim();
          lines.push(`- **${f.label || f.key}**: ${val}`);
        }

        for (const cf of b.customFields ?? []) {
          if (cf.visible === false) continue;
          const text = getCustomFieldDisplayText(cf);
          const href = getCustomFieldHref(cf);
          if (!text && !href) continue;
          const formatted = href ? `[${text || href}](${href})` : text;
          if (shouldShowCustomFieldLabelPrefix(cf) && cf.label?.trim()) {
            lines.push(`- **${cf.label.trim()}**: ${formatted}`);
          } else {
            lines.push(`- ${formatted}`);
          }
        }

        if (lines.length > 0) {
          body = `## ${secTitle}\n\n${lines.join("\n")}`;
        }
        break;
      }

      case "skills": {
        const md = htmlToMarkdown(resume.skillContent);
        if (md) body = `## ${secTitle}\n\n${md}`;
        break;
      }

      case "experience": {
        const items = (resume.experience ?? []).filter((e) => e.visible !== false);
        const itemBlocks = items
          .map((e) => {
            const heading = [e.company?.trim(), e.position?.trim()].filter(Boolean).join(" - ");
            const dateLine = formatRange(undefined, undefined, e.date);
            const details = htmlToMarkdown(e.details);
            const parts: string[] = [];
            if (heading) parts.push(`### ${heading}`);
            if (dateLine) parts.push(`_${dateLine}_`);
            if (details) parts.push(details);
            return parts.join("\n\n");
          })
          .filter(Boolean);
        if (itemBlocks.length > 0) body = `## ${secTitle}\n\n${itemBlocks.join("\n\n")}`;
        break;
      }

      case "projects": {
        const items = (resume.projects ?? []).filter((p) => p.visible !== false);
        const itemBlocks = items
          .map((p) => {
            const heading = p.name?.trim() || "";
            const dateLine = formatRange(undefined, undefined, p.date);
            const meta = [p.role?.trim(), dateLine].filter(Boolean).join(" | ");
            const linkMeta = getProjectLinkMeta(p, { preferFullUrl: true });
            const desc = htmlToMarkdown(p.description);
            const parts: string[] = [];
            if (heading) parts.push(`### ${heading}`);
            if (meta) parts.push(`_${meta}_`);
            if (linkMeta) parts.push(`[${linkMeta.label}](${linkMeta.href})`);
            if (desc) parts.push(desc);
            return parts.join("\n\n");
          })
          .filter(Boolean);
        if (itemBlocks.length > 0) body = `## ${secTitle}\n\n${itemBlocks.join("\n\n")}`;
        break;
      }

      case "education": {
        const items = (resume.education ?? []).filter((e) => e.visible !== false);
        const itemBlocks = items
          .map((e) => {
            const heading = [e.school?.trim(), e.major?.trim(), e.degree?.trim()]
              .filter(Boolean)
              .join(" - ");
            const dateLine = formatRange(e.startDate, e.endDate);
            const meta = [dateLine, e.gpa?.trim() ? `GPA: ${e.gpa.trim()}` : ""]
              .filter(Boolean)
              .join(" | ");
            const desc = htmlToMarkdown(e.description);
            const parts: string[] = [];
            if (heading) parts.push(`### ${heading}`);
            if (meta) parts.push(`_${meta}_`);
            if (desc) parts.push(desc);
            return parts.join("\n\n");
          })
          .filter(Boolean);
        if (itemBlocks.length > 0) body = `## ${secTitle}\n\n${itemBlocks.join("\n\n")}`;
        break;
      }

      case "selfEvaluation": {
        const md = htmlToMarkdown(resume.selfEvaluationContent);
        if (md) body = `## ${secTitle}\n\n${md}`;
        break;
      }

      case "publications": {
        const items = (resume.publications ?? []).filter(
          (p) => p.visible !== false && hasPublicationContent(p)
        );
        const paperLabels = getPublicationPaperLabels(locale);
        const itemBlocks = items
          .map((p) => {
            const parts: string[] = [];
            if (p.title?.trim()) parts.push(`### ${p.title.trim()}`);
            const authors = getPublicationAuthors(p.authors ?? "", p.highlightedAuthor ?? "");
            if (authors.length > 0) {
              const delimiter = getAuthorDelimiter(p.authors ?? "");
              parts.push(
                authors
                  .map((a) => (a.highlighted ? `**${a.name}**` : a.name))
                  .join(delimiter)
              );
            }
            const statusLabel = getPublicationStatusLabel(p.status, locale);
            const meta = [p.venue?.trim(), formatDate(p.date), statusLabel]
              .filter(Boolean)
              .join(" | ");
            if (meta) parts.push(`_${meta}_`);
            const linkHref = getPublicationLink(p.link ?? "");
            if (linkHref) parts.push(`[${paperLabels.readPaper}](${linkHref})`);
            const desc = htmlToMarkdown(p.description);
            if (desc) parts.push(desc);
            return parts.join("\n\n");
          })
          .filter(Boolean);
        if (itemBlocks.length > 0) body = `## ${secTitle}\n\n${itemBlocks.join("\n\n")}`;
        break;
      }

      case "languages": {
        const items = (resume.languages ?? []).filter((l) => l.visible !== false && l.name?.trim());
        if (items.length > 0) {
          const lines = items.map((l) => {
            const levelLabel = formatCefrLevelLabel(l.level, locale);
            const note = l.note?.trim() ? ` (${l.note.trim()})` : "";
            return `- **${l.name.trim()}**: ${levelLabel}${note}`;
          });
          body = `## ${secTitle}\n\n${lines.join("\n")}`;
        }
        break;
      }

      default: {
        const items = (resume.customData?.[section.id] ?? []).filter((c) => c.visible !== false);
        const itemBlocks = items
          .map((c) => {
            const parts: string[] = [];
            if (c.title?.trim()) parts.push(`### ${c.title.trim()}`);
            const meta = [c.subtitle?.trim(), formatRange(undefined, undefined, c.dateRange)]
              .filter(Boolean)
              .join(" | ");
            if (meta) parts.push(`_${meta}_`);
            const desc = htmlToMarkdown(c.description);
            if (desc) parts.push(desc);
            return parts.join("\n\n");
          })
          .filter(Boolean);
        if (itemBlocks.length > 0) body = `## ${secTitle}\n\n${itemBlocks.join("\n\n")}`;
        break;
      }
    }

    if (body) blocks.push(body);
  }

  return blocks
    .join("\n\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

type ParsedSectionKind =
  | "basic"
  | "skills"
  | "experience"
  | "projects"
  | "education"
  | "selfEvaluation"
  | "languages"
  | "publications"
  | "custom";

function classifySectionHeading(heading: string): ParsedSectionKind {
  const h = heading.trim().toLowerCase();
  if (/(basic|profile|contact|基本信息|個人資料|个人资料|連絡先|基本情報|persönliche|coordonnées)/.test(h)) {
    return "basic";
  }
  if (/(skill|tech|专业技能|技能|技術|スキル|kenntnisse|compétences)/.test(h)) {
    return "skills";
  }
  if (/(experience|work|employment|career|工作|经历|履歷|職歴|職務経歴|berufserfahrung|expérience)/.test(h)) {
    return "experience";
  }
  if (/(project|项目|專案|プロジェクト|projekte|projets)/.test(h)) {
    return "projects";
  }
  if (/(education|academic|school|教育|学历|學歷|学歴|ausbildung|formation)/.test(h)) {
    return "education";
  }
  if (/(summary|about|objective|evaluation|自我评价|个人总结|簡介|自己PR|profil|résumé)/.test(h)) {
    return "selfEvaluation";
  }
  if (/(language|语言|語言|語学|sprachen|langues)/.test(h)) {
    return "languages";
  }
  if (/(publication|paper|论文|論文|論文業績|publikationen)/.test(h)) {
    return "publications";
  }
  return "custom";
}

const ENTRY_MONTH_RE =
  "(?:Jan(?:uary|v\\.?|vier)?|Feb(?:ruary)?|Fév(?:r\\.?|rier)?|Mar(?:ch)?|Mär(?:z)?|Apr(?:il)?|Avr(?:il)?|May|Mai|Jun(?:e)?|Juin|Jul(?:y)?|Juil(?:let)?|Aug(?:ust)?|Août|Sep(?:t(?:ember|embre)?)?|Oct(?:ober|obre)?|Okt(?:ober)?|Nov(?:ember|embre)?|Dec(?:ember)?|Déc(?:embre)?|Dez(?:ember)?)";
const ENTRY_DATE_POINT =
  `(?:(?:${ENTRY_MONTH_RE}\\.?\\s+(?:19|20)\\d{2})|(?:(?:19|20)\\d{2}(?:[./-]\\d{1,2}|年\\d{1,2}月?)?))`;
const ENTRY_DATE_RANGE_RE = new RegExp(
  `${ENTRY_DATE_POINT}\\s*(?:[-–—~～]|to|bis|à)\\s*(?:${ENTRY_DATE_POINT}|present|now|current|heute|aktuell|présent|現在|至今|现在)`,
  "i"
);
const SINGLE_ENTRY_DATE_RE = new RegExp(`^${ENTRY_DATE_POINT}$`, "i");

function isDateLikePart(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (ENTRY_DATE_RANGE_RE.test(trimmed)) return true;
  return SINGLE_ENTRY_DATE_RE.test(trimmed);
}

function parseEntryHeadingFields(
  heading: string,
  metaLine: string
): { primary: string; secondary: string; date: string } {
  let working = heading.trim();
  let extractedDate = "";

  // Extract trailing/standalone date range BEFORE splitting on " - " so "Jul 2022 - Present"
  // is never torn apart into "Jul 2022" and "Present".
  if (!working.includes("|")) {
    const dateMatch = ENTRY_DATE_RANGE_RE.exec(working);
    if (dateMatch) {
      extractedDate = dateMatch[0].trim();
      working = (
        working.slice(0, dateMatch.index) +
        " " +
        working.slice(dateMatch.index + dateMatch[0].length)
      )
        .replace(/[\s|,-–—]+$/g, "")
        .replace(/\s+/g, " ")
        .trim();
    }
  }

  const parts = splitEntryHeading(working);
  const metaParts = metaLine ? metaLine.split("|").map((s) => s.trim()) : [];

  // Check if the last pipe/dash part is actually a date range
  if (!extractedDate && parts.length >= 2 && isDateLikePart(parts[parts.length - 1])) {
    extractedDate = parts.pop()!;
  }

  // If removing a pipe-separated date leaves a single segment containing " · " or " - " or " — "
  // (e.g. "云帆智联科技有限公司 · 资深全栈工程师 | 2022.03 - 至今" or
  // "Helios Data Corp — Senior Data Engineer | Jan 2022 - Present"), split company/role cleanly.
  let resolvedParts = parts;
  if (resolvedParts.length === 1) {
    if (/\s+[·•]\s+/.test(resolvedParts[0])) {
      resolvedParts = resolvedParts[0]
        .split(/\s+[·•]\s+/)
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (/\s+[-–—@]\s+/.test(resolvedParts[0])) {
      resolvedParts = resolvedParts[0]
        .split(/\s+[-–—@]\s+/)
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }

  const primary = resolvedParts[0] ?? heading.trim();
  const secondary =
    resolvedParts.slice(1).join(" - ") ||
    (metaParts.length > 1 ? metaParts[0] : "");
  const date =
    extractedDate ||
    (metaParts.length > 1 ? metaParts[1] : metaLine);

  return { primary, secondary, date };
}

function splitEntryHeading(heading: string): string[] {
  if (heading.includes("|")) {
    return heading.split("|").map((s) => s.trim()).filter(Boolean);
  }
  if (/\s+[-–—@]\s+/.test(heading)) {
    return heading.split(/\s+[-–—@]\s+/).map((s) => s.trim()).filter(Boolean);
  }
  return [heading.trim()];
}

interface MarkdownEntryBlock {
  heading: string;
  metaLine: string;
  lines: string[];
}

function parseSubsectionBlocks(lines: string[]): {
  looseLines: string[];
  entries: MarkdownEntryBlock[];
} {
  const looseLines: string[] = [];
  const entries: MarkdownEntryBlock[] = [];
  let current: MarkdownEntryBlock | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    const subMatch = /^###\s+(.+)$/.exec(line);
    if (subMatch) {
      if (current) entries.push(current);
      current = { heading: subMatch[1].trim(), metaLine: "", lines: [] };
      continue;
    }

    if (current) {
      if (
        !current.metaLine &&
        current.lines.length === 0 &&
        /^[_*][^_*].*[_*]$/.test(line)
      ) {
        current.metaLine = line.replace(/^[_*]+|[_*]+$/g, "").trim();
      } else if (line) {
        current.lines.push(line);
      }
    } else if (line) {
      looseLines.push(line);
    }
  }

  if (current) entries.push(current);
  return { looseLines, entries };
}

function extractContactFromLines(
  lines: string[],
  basic: BasicInfoInput
): void {
  const customFields = [...(basic.customFields ?? [])];

  for (const raw of lines) {
    const cleaned = raw.replace(/^[-*•]\s+/, "").trim();
    if (!cleaned) continue;

    // Key-value pattern: **Email**: foo@bar.com or Email: foo@bar.com
    // Skip lines with pipe/middle-dot separators or bare URLs (`https://...`) so inline contact lines parse all tokens.
    const kvMatch = !/[|·]/.test(cleaned)
      ? /^(?:\*\*)?([^:*：/\s][^:*：/]{0,30})(?:\*\*)?\s*[:：]\s*(?!\/\/)(.+)$/.exec(cleaned)
      : null;
    if (kvMatch) {
      const key = kvMatch[1].trim().toLowerCase();
      const val = kvMatch[2].trim();
      if (/(email|邮箱|郵箱|電子郵件|電郵|メール|e-mail)/.test(key) && !basic.email) {
        basic.email = val;
        continue;
      }
      if (/(phone|tel|mobile|电话|手機|手机|電話|telefon)/.test(key) && !basic.phone) {
        basic.phone = val;
        continue;
      }
      if (/(location|city|address|城市|地点|地點|地址|所在地|現住所|住所|wohnort)/.test(key) && !basic.location) {
        basic.location = val;
        continue;
      }
      if (/(title|role|position|职位|職位|崗位|職稱|職種)/.test(key) && !basic.title) {
        basic.title = val;
        continue;
      }
      if (/(name|姓名|氏名)/.test(key) && !basic.name) {
        basic.name = val;
        continue;
      }
      if (/(birth|生日|生年月日)/.test(key) && !basic.birthDate) {
        basic.birthDate = val;
        continue;
      }
      if (/(status|状态|狀態)/.test(key) && !basic.employementStatus) {
        basic.employementStatus = val;
        continue;
      }

      const mdLink = /^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/.exec(val);
      if (mdLink) {
        customFields.push({ label: kvMatch[1].trim(), value: mdLink[2], icon: "Globe" });
      } else {
        customFields.push({ label: kvMatch[1].trim(), value: val, icon: "Globe" });
      }
      continue;
    }

    // Inline tokens separated by | or ·
    const parts = cleaned.split(/\s*[|·]\s*/).map((s) => s.trim()).filter(Boolean);
    for (const part of parts) {
      const segKv = /^(?:\*\*)?([^:*：/\s][^:*：/]{0,20})(?:\*\*)?\s*[:：]\s*(?!\/\/)(.+)$/.exec(part);
      if (segKv) {
        const segKey = segKv[1].trim().toLowerCase();
        const segVal = segKv[2].trim();
        if (/(email|邮箱|郵箱|電子郵件|電郵|メール|e-mail)/.test(segKey) && !basic.email) {
          basic.email = segVal;
          continue;
        }
        if (/(phone|tel|mobile|电话|手機|手机|電話|telefon)/.test(segKey) && !basic.phone) {
          basic.phone = segVal;
          continue;
        }
        if (/(location|city|address|城市|地点|地點|地址|所在地|現住所|住所|wohnort)/.test(segKey) && !basic.location) {
          basic.location = segVal;
          continue;
        }
      }
      const emailMatch = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/.exec(part);
      if (emailMatch && !basic.email) {
        basic.email = emailMatch[0];
        continue;
      }
      const urlMatch = /\[([^\]]+)\]\((https?:\/\/[^)]+)\)|(https?:\/\/\S+)/.exec(part);
      if (urlMatch) {
        const href = urlMatch[2] || urlMatch[3];
        const lowerHref = href.toLowerCase();
        const label =
          urlMatch[1] ||
          (lowerHref.includes("github.com")
            ? "GitHub"
            : lowerHref.includes("linkedin.com")
              ? "LinkedIn"
              : "Link");
        const icon = lowerHref.includes("github.com")
          ? "Github"
          : lowerHref.includes("linkedin.com")
            ? "Linkedin"
            : "Globe";
        customFields.push({ label, value: href, icon });
        continue;
      }
      const bareDomainMatch =
        /^(?:www\.)?(?:linkedin\.com\/\S+|github\.com\/\S+|gitlab\.com\/\S+|[a-z0-9-]+\.[a-z]{2,}(?:\/\S+)?)$/i.exec(
          part
        );
      if (bareDomainMatch) {
        const val = bareDomainMatch[0];
        const lowerVal = val.toLowerCase();
        const label = lowerVal.includes("github.com")
          ? "GitHub"
          : lowerVal.includes("linkedin.com")
            ? "LinkedIn"
            : "Website";
        const icon = lowerVal.includes("github.com")
          ? "Github"
          : lowerVal.includes("linkedin.com")
            ? "Linkedin"
            : "Globe";
        customFields.push({ label, value: val, icon });
        continue;
      }
      const phoneMatch = /(?:\+?\(\d{2,4}\)[\d\s().-]{5,}\d|\+?\d[\d\s().-]{6,}\d)/.exec(part);
      if (phoneMatch && !basic.phone) {
        basic.phone = phoneMatch[0].trim();
        continue;
      }
      if (isDateLikePart(part)) {
        continue;
      }
      if (
        !basic.title &&
        /\b(?:engineer|developer|architect|manager|director|lead|designer|scientist|analyst|consultant|specialist|intern)\b|工程师|工程師|开发|開發|经理|經理|设计师|設計師/i.test(
          part
        )
      ) {
        basic.title = part;
        continue;
      }
      if (!basic.location && part.length <= 40) {
        basic.location = part;
      }
    }
  }

  if (customFields.length > 0) {
    basic.customFields = customFields;
  }
}

export function parseMarkdownToResume(
  markdown: string,
  options: { templateId?: string; locale?: string; title?: string } = {}
): ResumeData {
  const normalizedMd = markdown.replace(/\r\n/g, "\n").trim();
  if (!normalizedMd) {
    throw new Error("Markdown input is empty");
  }

  const locale =
    options.locale?.trim() ||
    (/[\u3040-\u30ff]/.test(normalizedMd)
      ? "ja"
      : /[\u4e00-\u9fff]/.test(normalizedMd)
        ? "zh"
        : "en");

  const lines = normalizedMd.split("\n");
  let docTitle = options.title?.trim() || "";
  const headerLines: string[] = [];
  const sections: Array<{ heading: string; lines: string[] }> = [];
  let currentSection: { heading: string; lines: string[] } | null = null;

  for (const line of lines) {
    const h1 = /^#\s+(.+)$/.exec(line.trim());
    if (h1 && !docTitle && !currentSection) {
      docTitle = h1[1].trim();
      continue;
    }

    const h2 = /^##\s+(.+)$/.exec(line.trim());
    if (h2) {
      if (currentSection) sections.push(currentSection);
      currentSection = { heading: h2[1].trim(), lines: [] };
      continue;
    }

    if (currentSection) {
      currentSection.lines.push(line);
    } else if (line.trim()) {
      headerLines.push(line.trim());
    }
  }
  if (currentSection) sections.push(currentSection);

  const basic: BasicInfoInput = {};
  if (docTitle) {
    const titleParts = splitEntryHeading(docTitle);
    if (titleParts.length >= 2) {
      basic.name = titleParts[0];
      basic.title = titleParts.slice(1).join(" - ");
    } else {
      basic.name = docTitle;
    }
  }

  if (headerLines.length > 0) {
    const nonContactSubtitle = headerLines[0];
    if (
      nonContactSubtitle &&
      !nonContactSubtitle.includes("@") &&
      !/^[-*•]/.test(nonContactSubtitle) &&
      !nonContactSubtitle.includes("http") &&
      !basic.title &&
      nonContactSubtitle.length <= 60
    ) {
      basic.title = nonContactSubtitle.replace(/^#+\s*/, "").trim();
      extractContactFromLines(headerLines.slice(1), basic);
    } else {
      extractContactFromLines(headerLines, basic);
    }
  }

  const education: EducationInput[] = [];
  const experience: ExperienceInput[] = [];
  const projects: ProjectInput[] = [];
  const languages: LanguageInput[] = [];
  const publications: PublicationInput[] = [];
  const customSections: CustomSectionInput[] = [];
  let skillsRaw = "";
  let selfEvalRaw = "";

  for (const sec of sections) {
    const kind = classifySectionHeading(sec.heading);
    const { looseLines, entries } = parseSubsectionBlocks(sec.lines);

    switch (kind) {
      case "basic": {
        for (const entry of entries) {
          if (!basic.name || basic.name === docTitle) {
            basic.name = entry.heading;
          }
          if (entry.lines.length > 0 && !basic.title && !entry.lines[0].includes(":")) {
            basic.title = entry.lines[0];
          }
          extractContactFromLines(entry.lines, basic);
        }
        extractContactFromLines(looseLines, basic);
        break;
      }

      case "skills": {
        const text = sec.lines.join("\n").trim();
        skillsRaw = skillsRaw ? `${skillsRaw}\n${text}` : text;
        break;
      }

      case "selfEvaluation": {
        const text = sec.lines.join("\n").trim();
        selfEvalRaw = selfEvalRaw ? `${selfEvalRaw}\n${text}` : text;
        break;
      }

      case "experience": {
        for (const entry of entries) {
          const parsed = parseEntryHeadingFields(entry.heading, entry.metaLine);
          experience.push({
            company: parsed.primary,
            position: parsed.secondary,
            date: parsed.date,
            details: entry.lines.join("\n"),
          });
        }
        if (entries.length === 0 && looseLines.length > 0) {
          experience.push({
            company: sec.heading,
            details: looseLines.join("\n"),
          });
        }
        break;
      }

      case "projects": {
        for (const entry of entries) {
          const parsed = parseEntryHeadingFields(entry.heading, entry.metaLine);
          let link: string | undefined;
          let linkLabel: string | undefined;
          const bodyLines: string[] = [];

          for (const l of entry.lines) {
            const linkOnly = /^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/.exec(l);
            if (linkOnly && !link) {
              linkLabel = linkOnly[1];
              link = linkOnly[2];
            } else {
              bodyLines.push(l);
            }
          }

          projects.push({
            name: parsed.primary,
            role: parsed.secondary,
            date: parsed.date,
            ...(link ? { link } : {}),
            ...(linkLabel ? { linkLabel } : {}),
            description: bodyLines.join("\n"),
          });
        }
        if (entries.length === 0 && looseLines.length > 0) {
          projects.push({
            name: sec.heading,
            description: looseLines.join("\n"),
          });
        }
        break;
      }

      case "education": {
        for (const entry of entries) {
          const parsed = parseEntryHeadingFields(entry.heading, entry.metaLine);
          const metaParts = entry.metaLine ? entry.metaLine.split("|").map((s) => s.trim()) : [];
          const dateRange =
            parsed.date || metaParts.find((m) => /\d{4}/.test(m)) || entry.metaLine;
          const [startDate, endDate] = dateRange
            ? dateRange.split(/\s+[-–—~至]\s+/).map((s) => s.trim())
            : ["", ""];
          const secondaryParts = parsed.secondary
            ? parsed.secondary.split(/\s*[·•]\s*|\s+-\s+/).map((s) => s.trim()).filter(Boolean)
            : [];
          const gpaFromSecondary = secondaryParts.find((p) => /gpa/i.test(p));
          const nonGpaSecondary = secondaryParts.filter((p) => !/gpa/i.test(p));
          const gpaPart = gpaFromSecondary ?? metaParts.find((m) => /gpa/i.test(m));

          education.push({
            school: parsed.primary,
            major: nonGpaSecondary[0] ?? "",
            degree: nonGpaSecondary[1] ?? "",
            startDate: startDate ?? "",
            endDate: endDate ?? "",
            ...(gpaPart ? { gpa: gpaPart.replace(/^gpa\s*[:：]?\s*/i, "") } : {}),
            description: entry.lines.join("\n"),
          });
        }
        if (entries.length === 0 && looseLines.length > 0) {
          education.push({
            school: looseLines[0],
            description: looseLines.slice(1).join("\n"),
          });
        }
        break;
      }

      case "languages": {
        for (const line of [...looseLines, ...entries.flatMap((e) => [e.heading, ...e.lines])]) {
          const cleaned = line.replace(/^[-*•]\s+/, "").trim();
          const match = /^(?:\*\*)?([^:*：]+?)(?:\*\*)?\s*[:：]\s*(.+)$/.exec(cleaned);
          if (match) {
            const rawLevel = match[2].trim();
            const noteMatch = /^([^(（]+)[(（]([^)）]+)[)）]$/.exec(rawLevel);
            languages.push({
              name: match[1].trim(),
              level: noteMatch ? noteMatch[1].trim() : rawLevel,
              ...(noteMatch ? { note: noteMatch[2].trim() } : {}),
            });
          } else if (cleaned) {
            languages.push({ name: cleaned, level: "B2" });
          }
        }
        break;
      }

      case "publications": {
        for (const entry of entries) {
          const metaParts = entry.metaLine ? entry.metaLine.split("|").map((s) => s.trim()) : [];
          publications.push({
            title: entry.heading,
            authors: entry.lines[0] ?? "",
            venue: metaParts[0] ?? "",
            date: metaParts[1] ?? "",
            description: entry.lines.slice(1).join("\n"),
          });
        }
        break;
      }

      case "custom":
      default: {
        const items: CustomItemInput[] = entries.map((entry) => {
          const metaParts = entry.metaLine ? entry.metaLine.split("|").map((s) => s.trim()) : [];
          return {
            title: entry.heading,
            subtitle: metaParts.length > 1 ? metaParts[0] : "",
            dateRange: metaParts.length > 1 ? metaParts[1] : entry.metaLine,
            description: entry.lines.join("\n"),
          };
        });
        if (items.length === 0 && looseLines.length > 0) {
          items.push({
            title: sec.heading,
            description: looseLines.join("\n"),
          });
        }
        if (items.length > 0) {
          customSections.push({
            title: sec.heading,
            items,
          });
        }
        break;
      }
    }
  }

  return buildResumeFromInput({
    title: options.title?.trim() || docTitle || undefined,
    locale,
    templateId: options.templateId,
    basic,
    education,
    experience,
    projects,
    skills: skillsRaw || undefined,
    selfEvaluation: selfEvalRaw || undefined,
    publications,
    languages,
    customSections,
  });
}
