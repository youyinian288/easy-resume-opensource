import TurndownService from "turndown";
import { DEFAULT_FIELD_ORDER } from "@/config";
import { getCustomFieldDisplayText, getCustomFieldHref, shouldShowCustomFieldLabelPrefix } from "@/lib/customField";
import { getProjectLinkMeta } from "@/lib/projectLink";
import { getAuthorDelimiter, getPublicationAuthors, getPublicationLink, getPublicationPaperLabels, getPublicationStatusLabel, hasPublicationContent } from "@/lib/publication";
import { formatCefrLevelLabel } from "@/lib/regionalCompliance";
import { BasicFieldType, BasicInfo, CustomItem, MenuSection, ResumeData, ResumeDateFormat } from "@/types/resume";
import { formatDateRange, formatDateString, normalizeDateFormat } from "@/lib/utils";

const HTML_TAG_REGEX = /<\/?[a-z][\s\S]*>/i;
const DATA_URL_REGEX = /^data:/i;

type ExportLocale = "zh" | "zh-hant" | "en" | "ja" | "de" | "fr";

function resolveExportLocale(locale?: string): ExportLocale {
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

const DEFAULT_SECTION_TITLES_BY_LOCALE = {
  zh: {
    basic: "基本信息",
    skills: "专业技能",
    experience: "工作经验",
    projects: "项目经历",
    education: "教育经历",
    selfEvaluation: "自我评价",
    certificates: "证书",
    publications: "学术论文",
    languages: "语言能力"
  },
  "zh-hant": {
    basic: "基本資訊",
    skills: "專業技能",
    experience: "工作經歷",
    projects: "專案經驗",
    education: "學歷背景",
    selfEvaluation: "自我評價",
    certificates: "證照",
    publications: "學術論文",
    languages: "語言能力"
  },
  en: {
    basic: "Basic Info",
    skills: "Skills",
    experience: "Experience",
    projects: "Projects",
    education: "Education",
    selfEvaluation: "Self Evaluation",
    certificates: "Certificates",
    publications: "Publications",
    languages: "Languages"
  },
  ja: {
    basic: "基本情報",
    skills: "スキル",
    experience: "職務経歴",
    projects: "プロジェクト",
    education: "学歴",
    selfEvaluation: "自己PR",
    certificates: "資格・免許",
    publications: "論文・出版物",
    languages: "語学力"
  },
  de: {
    basic: "Persönliche Daten",
    skills: "Kompetenzen",
    experience: "Berufserfahrung",
    projects: "Projekte",
    education: "Ausbildung",
    selfEvaluation: "Profil",
    certificates: "Zertifikate",
    publications: "Publikationen",
    languages: "Sprachen"
  },
  fr: {
    basic: "Informations personnelles",
    skills: "Compétences",
    experience: "Expérience professionnelle",
    projects: "Projets",
    education: "Formation",
    selfEvaluation: "Profil",
    certificates: "Certifications",
    publications: "Publications",
    languages: "Langues"
  }
} as const;

type ExportableBasicFieldKey =
  | "name"
  | "title"
  | "employementStatus"
  | "birthDate"
  | "email"
  | "phone"
  | "location";

const BASIC_FIELD_KEYS = new Set<ExportableBasicFieldKey>([
  "name",
  "title",
  "employementStatus",
  "birthDate",
  "email",
  "phone",
  "location"
]);

const DEFAULT_BASIC_FIELD_LABELS_BY_LOCALE: Record<ExportLocale, Record<ExportableBasicFieldKey, string>> = {
  zh: {
    name: "姓名",
    title: "职位",
    employementStatus: "求职状态",
    birthDate: "出生日期",
    email: "邮箱",
    phone: "电话",
    location: "所在地"
  },
  "zh-hant": {
    name: "姓名",
    title: "職位",
    employementStatus: "求職狀態",
    birthDate: "出生日期",
    email: "電子信箱",
    phone: "電話",
    location: "所在地"
  },
  en: {
    name: "Name",
    title: "Title",
    employementStatus: "Employment Status",
    birthDate: "Birth Date",
    email: "Email",
    phone: "Phone",
    location: "Location"
  },
  ja: {
    name: "氏名",
    title: "希望職種",
    employementStatus: "就業状況",
    birthDate: "生年月日",
    email: "メール",
    phone: "電話番号",
    location: "居住地"
  },
  de: {
    name: "Name",
    title: "Zielposition",
    employementStatus: "Verfügbarkeit",
    birthDate: "Geburtsdatum",
    email: "E-Mail",
    phone: "Telefon",
    location: "Wohnort"
  },
  fr: {
    name: "Nom",
    title: "Poste visé",
    employementStatus: "Disponibilité",
    birthDate: "Date de naissance",
    email: "E-mail",
    phone: "Téléphone",
    location: "Ville"
  }
};

const MARKDOWN_UI_LABELS: Record<
  ExportLocale,
  {
    resumeTitle: string;
    certificate: (index: number) => string;
    certificateOmitted: (index: number) => string;
    item: (index: number) => string;
  }
> = {
  zh: {
    resumeTitle: "个人简历",
    certificate: (i) => `证书 ${i}`,
    certificateOmitted: (i) => `证书 ${i}（已省略内嵌图片）`,
    item: (i) => `条目 ${i}`
  },
  "zh-hant": {
    resumeTitle: "個人履歷",
    certificate: (i) => `證照 ${i}`,
    certificateOmitted: (i) => `證照 ${i}（已略過內嵌圖片）`,
    item: (i) => `項目 ${i}`
  },
  en: {
    resumeTitle: "Resume",
    certificate: (i) => `Certificate ${i}`,
    certificateOmitted: (i) => `Certificate ${i} (embedded image omitted)`,
    item: (i) => `Item ${i}`
  },
  ja: {
    resumeTitle: "履歴書・職務経歴書",
    certificate: (i) => `資格証明書 ${i}`,
    certificateOmitted: (i) => `資格証明書 ${i}（埋め込み画像を省略）`,
    item: (i) => `項目 ${i}`
  },
  de: {
    resumeTitle: "Lebenslauf",
    certificate: (i) => `Zertifikat ${i}`,
    certificateOmitted: (i) => `Zertifikat ${i} (eingebettetes Bild ausgelassen)`,
    item: (i) => `Eintrag ${i}`
  },
  fr: {
    resumeTitle: "CV",
    certificate: (i) => `Certificat ${i}`,
    certificateOmitted: (i) => `Certificat ${i} (image intégrée omise)`,
    item: (i) => `Élément ${i}`
  }
};

export interface ResumeMarkdownOptions {
  basicFieldLabels?: Partial<Record<ExportableBasicFieldKey, string>>;
  locale?: string;
}

interface MarkdownDateContext {
  locale: string;
  dateFormat?: ResumeDateFormat;
}

const normalizeText = (value?: string) => value?.trim() || "";
const normalizeDateRangeText = (value?: string) =>
  normalizeText(value)
    .split(/\s+-\s*/)
    .map((part) => part.trim())
    .filter(Boolean)
    .join(" - ");

const getMarkdownDateContext = (
  resume: ResumeData,
  options?: ResumeMarkdownOptions
): MarkdownDateContext => ({
  locale: options?.locale || "en",
  dateFormat: normalizeDateFormat(resume.globalSettings?.dateFormat)
});

// 仅在用户显式选择日期格式后才格式化；未设置时原样返回，保持历史导出结果不变
const applyDateFormat = (text: string, context: MarkdownDateContext) =>
  context.dateFormat && text
    ? formatDateString(text, context.locale, context.dateFormat)
    : text;

const createTurndownService = () =>
  new TurndownService({
    headingStyle: "atx",
    bulletListMarker: "-"
  });

const markdownFromText = (value?: string) => {
  const normalized = normalizeText(value);
  if (!normalized) return "";

  if (!HTML_TAG_REGEX.test(normalized)) {
    return normalized;
  }

  return createTurndownService().turndown(normalized).trim();
};

const normalizeMarkdown = (content: string) =>
  content
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

const pickBasicFieldValue = (
  basic: BasicInfo,
  key: ExportableBasicFieldKey
) => normalizeText((basic[key] as string | undefined) || "");

const getOrderedEnabledSections = (resume: ResumeData, exportLocale: ExportLocale): MenuSection[] => {
  const enabledSections = (resume.menuSections || [])
    .filter((section) => section.enabled)
    .sort((a, b) => a.order - b.order);

  if (enabledSections.length > 0) return enabledSections;

  const titles = DEFAULT_SECTION_TITLES_BY_LOCALE[exportLocale];
  return [
    { id: "basic", title: titles.basic, icon: "", enabled: true, order: 0 },
    { id: "skills", title: titles.skills, icon: "", enabled: true, order: 1 },
    { id: "experience", title: titles.experience, icon: "", enabled: true, order: 2 },
    { id: "projects", title: titles.projects, icon: "", enabled: true, order: 3 },
    { id: "education", title: titles.education, icon: "", enabled: true, order: 4 },
    { id: "selfEvaluation", title: titles.selfEvaluation, icon: "", enabled: true, order: 5 },
    { id: "publications", title: titles.publications, icon: "", enabled: true, order: 6 },
    { id: "languages", title: titles.languages, icon: "", enabled: true, order: 7 },
    { id: "certificates", title: titles.certificates, icon: "", enabled: true, order: 8 }
  ];
};

const renderBasicSection = (
  title: string,
  resume: ResumeData,
  options: ResumeMarkdownOptions | undefined,
  dateContext: MarkdownDateContext
) => {
  const fieldOrder = (resume.basic.fieldOrder?.length
    ? resume.basic.fieldOrder
    : DEFAULT_FIELD_ORDER) as BasicFieldType[];

  const lines: string[] = [];
  const name = pickBasicFieldValue(resume.basic, "name");
  const summaryTitle = pickBasicFieldValue(resume.basic, "title");

  if (name) lines.push(`### ${name}`);
  if (summaryTitle) lines.push(summaryTitle);

  for (const field of fieldOrder) {
    const key = field.key as ExportableBasicFieldKey;
    if (!BASIC_FIELD_KEYS.has(key)) continue;
    if (field.visible === false) continue;
    if (key === "name" || key === "title") continue;

    const rawValue = pickBasicFieldValue(resume.basic, key);
    const value = key === "birthDate" ? applyDateFormat(rawValue, dateContext) : rawValue;
    if (!value) continue;

    const exportLocale = resolveExportLocale(dateContext.locale);
    const label =
      options?.basicFieldLabels?.[key] ||
      normalizeText(field.label) ||
      DEFAULT_BASIC_FIELD_LABELS_BY_LOCALE[exportLocale][key];

    lines.push(`- ${label}: ${value}`);
  }

  const customFieldLines = (resume.basic.customFields || [])
    .filter((field) => field.visible !== false)
    .map((field) => {
      const displayText = normalizeText(getCustomFieldDisplayText(field));
      if (!displayText) return "";

      const href = getCustomFieldHref(field);
      const normalizedLabel = normalizeText(field.label);
      const showPrefix = shouldShowCustomFieldLabelPrefix(field) && normalizedLabel;
      const markdownValue = href
        ? `[${displayText}](${href})`
        : displayText;

      return showPrefix
        ? `- ${normalizedLabel}: ${markdownValue}`
        : `- ${markdownValue}`;
    })
    .filter(Boolean);

  const sectionBlocks = [...lines, ...customFieldLines];
  if (sectionBlocks.length === 0) return "";

  return `## ${title}\n\n${sectionBlocks.join("\n")}`;
};

const renderSkillsSection = (title: string, resume: ResumeData) => {
  const content = markdownFromText(resume.skillContent);
  if (!content) return "";
  return `## ${title}\n\n${content}`;
};

const renderSelfEvaluationSection = (title: string, resume: ResumeData) => {
  const content = markdownFromText(resume.selfEvaluationContent);
  if (!content) return "";
  return `## ${title}\n\n${content}`;
};

const renderExperienceSection = (title: string, resume: ResumeData, dateContext: MarkdownDateContext) => {
  const blocks = resume.experience
    .filter((item) => item.visible)
    .map((item) => {
      const heading = [normalizeText(item.company), normalizeText(item.position)]
        .filter(Boolean)
        .join(" | ");
      const date = applyDateFormat(normalizeDateRangeText(item.date), dateContext);
      const details = markdownFromText(item.details);
      const lines: string[] = [];

      if (heading) lines.push(`### ${heading}`);
      if (date) lines.push(`_${date}_`);
      if (details) lines.push(details);

      return lines.join("\n\n");
    })
    .filter(Boolean);

  if (blocks.length === 0) return "";
  return `## ${title}\n\n${blocks.join("\n\n")}`;
};

const renderProjectSection = (title: string, resume: ResumeData, dateContext: MarkdownDateContext) => {
  const blocks = resume.projects
    .filter((item) => item.visible)
    .map((item) => {
      const heading = normalizeText(item.name);
      const meta = [normalizeText(item.role), applyDateFormat(normalizeDateRangeText(item.date), dateContext)]
        .filter(Boolean)
        .join(" | ");
      const description = markdownFromText(item.description);
      const linkMeta = getProjectLinkMeta(item, { preferFullUrl: true });
      const lines: string[] = [];

      if (heading) lines.push(`### ${heading}`);
      if (meta) lines.push(`_${meta}_`);
      if (description) lines.push(description);
      if (linkMeta?.href) {
        lines.push(`[${normalizeText(linkMeta.label) || linkMeta.href}](${linkMeta.href})`);
      }

      return lines.join("\n\n");
    })
    .filter(Boolean);

  if (blocks.length === 0) return "";
  return `## ${title}\n\n${blocks.join("\n\n")}`;
};

const renderEducationSection = (title: string, resume: ResumeData, dateContext: MarkdownDateContext) => {
  const blocks = resume.education
    .filter((item) => item.visible)
    .map((item) => {
      const heading = [normalizeText(item.school), normalizeText(item.major)]
        .filter(Boolean)
        .join(" | ");
      const duration = dateContext.dateFormat
        ? formatDateRange(normalizeText(item.startDate), normalizeText(item.endDate), dateContext.locale, dateContext.dateFormat)
        : [normalizeText(item.startDate), normalizeText(item.endDate)]
          .filter(Boolean)
          .join(" - ");
      const metadata = [normalizeText(item.degree), duration, item.gpa ? `GPA: ${normalizeText(item.gpa)}` : ""]
        .filter(Boolean)
        .join(" | ");
      const description = markdownFromText(item.description);
      const lines: string[] = [];

      if (heading) lines.push(`### ${heading}`);
      if (metadata) lines.push(`_${metadata}_`);
      if (description) lines.push(description);

      return lines.join("\n\n");
    })
    .filter(Boolean);

  if (blocks.length === 0) return "";
  return `## ${title}\n\n${blocks.join("\n\n")}`;
};

const renderCertificateSection = (title: string, resume: ResumeData, exportLocale: ExportLocale) => {
  const labels = MARKDOWN_UI_LABELS[exportLocale];
  const lines = resume.certificates
    .map((certificate, index) => {
      const url = normalizeText(certificate.url);
      if (!url) return "";
      if (DATA_URL_REGEX.test(url)) {
        return `- ${labels.certificateOmitted(index + 1)}`;
      }
      return `- ![${labels.certificate(index + 1)}](${url})`;
    })
    .filter(Boolean);

  if (lines.length === 0) return "";
  return `## ${title}\n\n${lines.join("\n")}`;
};

const renderLanguagesSection = (title: string, resume: ResumeData, locale: string) => {
  const lines = (resume.languages ?? [])
    .filter((lang) => lang.visible !== false && lang.name.trim())
    .map((lang) => {
      const level = formatCefrLevelLabel(lang.level, locale);
      const note = lang.note?.trim() ? ` · ${lang.note.trim()}` : "";
      return `- ${lang.name.trim()} (${level}${note})`;
    });
  if (lines.length === 0) return "";
  return `## ${title}\n\n${lines.join("\n")}`;
};

const escapeMarkdownText = (text: string) => text.replace(/([\\`*_{}\[\]<>#])/g, "\\$1");

const renderPublicationsSection = (title: string, resume: ResumeData, dateContext: MarkdownDateContext, locale = "en") => {
  const blocks = (resume.publications ?? [])
    .filter((item) => item.visible !== false && hasPublicationContent(item))
    .map((item) => {
      const delimiter = getAuthorDelimiter(item.authors);
      const authors = getPublicationAuthors(item.authors, item.highlightedAuthor)
        .map(({ name, highlighted }) => highlighted ? `**${escapeMarkdownText(name)}**` : escapeMarkdownText(name)).join(delimiter);
      const date = dateContext.dateFormat ? applyDateFormat(normalizeText(item.date), dateContext) : item.date;
      const meta = [item.venue, date, getPublicationStatusLabel(item.status, locale)].filter(Boolean).map(escapeMarkdownText).join(" | ");
      const link = getPublicationLink(item.link);
      const paperLabel = getPublicationPaperLabels(locale).paper;
      return [item.title && `### ${escapeMarkdownText(item.title)}`, authors, meta, link && `[${paperLabel}](<${link.replace(/</g, "%3C").replace(/>/g, "%3E")}>)`, escapeMarkdownText(item.description)]
        .filter(Boolean).join("\n\n");
    });
  return blocks.length ? `## ${title}\n\n${blocks.join("\n\n")}` : "";
};

const renderCustomSection = (title: string, items: CustomItem[], dateContext: MarkdownDateContext, exportLocale: ExportLocale) => {
  const labels = MARKDOWN_UI_LABELS[exportLocale];
  const blocks = items
    .filter((item) => item.visible)
    .map((item, index) => {
      const heading =
        normalizeText(item.title) ||
        normalizeText(item.subtitle) ||
        labels.item(index + 1);
      const subtitle = normalizeText(item.subtitle);
      const dateRange = applyDateFormat(normalizeDateRangeText(item.dateRange), dateContext);
      const details = markdownFromText(item.description);
      const metadata = [subtitle !== heading ? subtitle : "", dateRange]
        .filter(Boolean)
        .join(" | ");
      const lines: string[] = [];

      if (heading) lines.push(`### ${heading}`);
      if (metadata) lines.push(`_${metadata}_`);
      if (details) lines.push(details);

      return lines.join("\n\n");
    })
    .filter(Boolean);

  if (blocks.length === 0) return "";
  return `## ${title}\n\n${blocks.join("\n\n")}`;
};

export const generateResumeMarkdown = (
  resume: ResumeData,
  options?: ResumeMarkdownOptions
) => {
  const dateContext = getMarkdownDateContext(resume, options);
  const exportLocale = resolveExportLocale(dateContext.locale);
  const topTitle = normalizeText(resume.title) || MARKDOWN_UI_LABELS[exportLocale].resumeTitle;
  const sections = getOrderedEnabledSections(resume, exportLocale);
  const blocks: string[] = [`# ${topTitle}`];

  for (const section of sections) {
    const sectionTitle = normalizeText(section.title) || section.id;
    let content = "";

    switch (section.id) {
      case "basic":
        content = renderBasicSection(sectionTitle, resume, options, dateContext);
        break;
      case "skills":
        content = renderSkillsSection(sectionTitle, resume);
        break;
      case "experience":
        content = renderExperienceSection(sectionTitle, resume, dateContext);
        break;
      case "projects":
        content = renderProjectSection(sectionTitle, resume, dateContext);
        break;
      case "education":
        content = renderEducationSection(sectionTitle, resume, dateContext);
        break;
      case "selfEvaluation":
        content = renderSelfEvaluationSection(sectionTitle, resume);
        break;
      case "certificates":
        content = renderCertificateSection(sectionTitle, resume, exportLocale);
        break;
      case "languages":
        content = renderLanguagesSection(sectionTitle, resume, dateContext.locale);
        break;
      case "publications":
        content = renderPublicationsSection(sectionTitle, resume, dateContext, options?.locale);
        break;
      default: {
        const customItems = resume.customData?.[section.id] || [];
        content = renderCustomSection(sectionTitle, customItems, dateContext, exportLocale);
        break;
      }
    }

    if (content) blocks.push(content);
  }

  return normalizeMarkdown(blocks.join("\n\n"));
};
