import TurndownService from "turndown";
import { DEFAULT_FIELD_ORDER } from "@/config";
import {
  getCustomFieldDisplayText,
  getCustomFieldHref,
  shouldShowCustomFieldLabelPrefix,
} from "@/domain/resume/fieldHelpers";
import { getProjectLinkMeta } from "@/domain/resume/fieldHelpers";
import {
  getAuthorDelimiter,
  getPublicationAuthors,
  getPublicationLink,
  getPublicationStatusLabel,
  hasPublicationContent,
} from "@/domain/resume/fieldHelpers";
import {
  formatDateRange,
  formatDateString,
  normalizeDateFormat,
} from "@/shared/utils/formatters";
import type {
  BasicFieldType,
  BasicInfo,
  CustomItem,
  MenuSection,
  ResumeData,
  ResumeDateFormat,
} from "@/types/resume";

type BasicExportField =
  | "name"
  | "title"
  | "employementStatus"
  | "birthDate"
  | "email"
  | "phone"
  | "location";

export interface ResumeMarkdownOptions {
  basicFieldLabels?: Partial<Record<BasicExportField, string>>;
  locale?: string;
}

interface SerializerContext {
  resume: ResumeData;
  options?: ResumeMarkdownOptions;
  locale: string;
  dateFormat?: ResumeDateFormat;
  turndown: TurndownService;
}

const EXPORTABLE_FIELDS = new Set<BasicExportField>([
  "name",
  "title",
  "employementStatus",
  "birthDate",
  "email",
  "phone",
  "location",
]);

const FALLBACK_FIELD_LABELS: Record<BasicExportField, string> = {
  name: "Name",
  title: "Title",
  employementStatus: "Employment Status",
  birthDate: "Birth Date",
  email: "Email",
  phone: "Phone",
  location: "Location",
};

const FALLBACK_SECTIONS: MenuSection[] = [
  { id: "basic", title: "Basic Info", icon: "", enabled: true, order: 0 },
  { id: "skills", title: "Skills", icon: "", enabled: true, order: 1 },
  { id: "experience", title: "Experience", icon: "", enabled: true, order: 2 },
  { id: "projects", title: "Projects", icon: "", enabled: true, order: 3 },
  { id: "education", title: "Education", icon: "", enabled: true, order: 4 },
  {
    id: "selfEvaluation",
    title: "Self Evaluation",
    icon: "",
    enabled: true,
    order: 5,
  },
  { id: "publications", title: "Publications", icon: "", enabled: true, order: 6 },
  { id: "certificates", title: "Certificates", icon: "", enabled: true, order: 7 },
];

const HTML_PATTERN = /<\/?[a-z][\s\S]*>/i;
const DATA_URI_PATTERN = /^data:/i;

const clean = (value?: string): string => value?.trim() || "";

const normalizeRange = (value?: string): string =>
  clean(value)
    .split(/\s+-\s*/)
    .map((segment) => segment.trim())
    .filter(Boolean)
    .join(" - ");

const formatOptionalDate = (text: string, ctx: SerializerContext): string =>
  ctx.dateFormat && text ? formatDateString(text, ctx.locale, ctx.dateFormat) : text;

const escapeMd = (value: string): string =>
  value.replace(/([\\`*_{}\[\]<>#])/g, "\\$1");

function htmlOrTextToMarkdown(
  value: string | undefined,
  turndown: TurndownService
): string {
  const trimmed = clean(value);
  if (!trimmed) return "";
  return HTML_PATTERN.test(trimmed) ? turndown.turndown(trimmed).trim() : trimmed;
}

function wrapSection(title: string, bodyBlocks: string[]): string {
  if (bodyBlocks.length === 0) return "";
  return `## ${title}\n\n${bodyBlocks.join("\n\n")}`;
}

function readBasicField(basic: BasicInfo, key: BasicExportField): string {
  return clean((basic[key] as string | undefined) || "");
}

function serializeBasicSection(title: string, ctx: SerializerContext): string {
  const { resume, options } = ctx;
  const order = (
    resume.basic.fieldOrder?.length ? resume.basic.fieldOrder : DEFAULT_FIELD_ORDER
  ) as BasicFieldType[];

  const lines: string[] = [];
  const fullName = readBasicField(resume.basic, "name");
  const roleTitle = readBasicField(resume.basic, "title");
  if (fullName) lines.push(`### ${fullName}`);
  if (roleTitle) lines.push(roleTitle);

  for (const field of order) {
    const key = field.key as BasicExportField;
    if (
      !EXPORTABLE_FIELDS.has(key) ||
      field.visible === false ||
      key === "name" ||
      key === "title"
    ) {
      continue;
    }

    const raw = readBasicField(resume.basic, key);
    const value = key === "birthDate" ? formatOptionalDate(raw, ctx) : raw;
    if (!value) continue;

    const label =
      options?.basicFieldLabels?.[key] ||
      clean(field.label) ||
      FALLBACK_FIELD_LABELS[key];
    lines.push(`- ${label}: ${value}`);
  }

  for (const field of resume.basic.customFields || []) {
    if (field.visible === false) continue;
    const text = clean(getCustomFieldDisplayText(field));
    if (!text) continue;

    const href = getCustomFieldHref(field);
    const label = clean(field.label);
    const formattedValue = href ? `[${text}](${href})` : text;
    if (shouldShowCustomFieldLabelPrefix(field) && label) {
      lines.push(`- ${label}: ${formattedValue}`);
    } else {
      lines.push(`- ${formattedValue}`);
    }
  }

  if (lines.length === 0) return "";
  return `## ${title}\n\n${lines.join("\n")}`;
}

function serializeRichTextSection(
  title: string,
  rawHtml: string | undefined,
  ctx: SerializerContext
): string {
  const md = htmlOrTextToMarkdown(rawHtml, ctx.turndown);
  return md ? `## ${title}\n\n${md}` : "";
}

function serializeExperienceSection(title: string, ctx: SerializerContext): string {
  const entries = ctx.resume.experience
    .filter((item) => item.visible)
    .map((item) => {
      const heading = [clean(item.company), clean(item.position)]
        .filter(Boolean)
        .join(" | ");
      const period = formatOptionalDate(normalizeRange(item.date), ctx);
      const details = htmlOrTextToMarkdown(item.details, ctx.turndown);

      return [
        heading && `### ${heading}`,
        period && `_${period}_`,
        details,
      ]
        .filter(Boolean)
        .join("\n\n");
    })
    .filter(Boolean);

  return wrapSection(title, entries);
}

function serializeProjectsSection(title: string, ctx: SerializerContext): string {
  const entries = ctx.resume.projects
    .filter((item) => item.visible)
    .map((item) => {
      const heading = clean(item.name);
      const meta = [
        clean(item.role),
        formatOptionalDate(normalizeRange(item.date), ctx),
      ]
        .filter(Boolean)
        .join(" | ");
      const desc = htmlOrTextToMarkdown(item.description, ctx.turndown);
      const linkMeta = getProjectLinkMeta(item, { preferFullUrl: true });
      const linkLine = linkMeta?.href
        ? `[${clean(linkMeta.label) || linkMeta.href}](${linkMeta.href})`
        : "";

      return [
        heading && `### ${heading}`,
        meta && `_${meta}_`,
        desc,
        linkLine,
      ]
        .filter(Boolean)
        .join("\n\n");
    })
    .filter(Boolean);

  return wrapSection(title, entries);
}

function serializeEducationSection(title: string, ctx: SerializerContext): string {
  const entries = ctx.resume.education
    .filter((item) => item.visible)
    .map((item) => {
      const heading = [clean(item.school), clean(item.major)]
        .filter(Boolean)
        .join(" | ");
      const period = ctx.dateFormat
        ? formatDateRange(
            clean(item.startDate),
            clean(item.endDate),
            ctx.locale,
            ctx.dateFormat
          )
        : [clean(item.startDate), clean(item.endDate)].filter(Boolean).join(" - ");
      const meta = [
        clean(item.degree),
        period,
        item.gpa ? `GPA: ${clean(item.gpa)}` : "",
      ]
        .filter(Boolean)
        .join(" | ");
      const desc = htmlOrTextToMarkdown(item.description, ctx.turndown);

      return [
        heading && `### ${heading}`,
        meta && `_${meta}_`,
        desc,
      ]
        .filter(Boolean)
        .join("\n\n");
    })
    .filter(Boolean);

  return wrapSection(title, entries);
}

function serializeCertificatesSection(title: string, ctx: SerializerContext): string {
  const lines = ctx.resume.certificates
    .map((cert, index) => {
      const url = clean(cert.url);
      if (!url) return "";
      if (DATA_URI_PATTERN.test(url)) {
        return `- Certificate ${index + 1} (embedded image omitted)`;
      }
      return `- ![Certificate ${index + 1}](${url})`;
    })
    .filter(Boolean);

  if (lines.length === 0) return "";
  return `## ${title}\n\n${lines.join("\n")}`;
}

function serializePublicationsSection(title: string, ctx: SerializerContext): string {
  const entries = (ctx.resume.publications ?? [])
    .filter((item) => item.visible !== false && hasPublicationContent(item))
    .map((item) => {
      const delimiter = getAuthorDelimiter(item.authors);
      const authors = getPublicationAuthors(item.authors, item.highlightedAuthor)
        .map(({ name, highlighted }) =>
          highlighted ? `**${escapeMd(name)}**` : escapeMd(name)
        )
        .join(delimiter);
      const dateText = ctx.dateFormat
        ? formatOptionalDate(clean(item.date), ctx)
        : item.date;
      const meta = [
        item.venue,
        dateText,
        getPublicationStatusLabel(item.status, ctx.locale),
      ]
        .filter(Boolean)
        .map(escapeMd)
        .join(" | ");
      const href = getPublicationLink(item.link);
      const linkText = ctx.locale === "en" ? "Paper" : "论文链接";

      return [
        item.title && `### ${escapeMd(item.title)}`,
        authors,
        meta,
        href && `[${linkText}](<${href.replace(/</g, "%3C").replace(/>/g, "%3E")}>)`,
        escapeMd(item.description),
      ]
        .filter(Boolean)
        .join("\n\n");
    })
    .filter(Boolean);

  return wrapSection(title, entries);
}

function serializeCustomSection(
  title: string,
  items: CustomItem[],
  ctx: SerializerContext
): string {
  const entries = items
    .filter((item) => item.visible)
    .map((item, idx) => {
      const heading =
        clean(item.title) || clean(item.subtitle) || `Item ${idx + 1}`;
      const subtitle = clean(item.subtitle);
      const period = formatOptionalDate(normalizeRange(item.dateRange), ctx);
      const meta = [subtitle !== heading ? subtitle : "", period]
        .filter(Boolean)
        .join(" | ");
      const details = htmlOrTextToMarkdown(item.description, ctx.turndown);

      return [
        heading && `### ${heading}`,
        meta && `_${meta}_`,
        details,
      ]
        .filter(Boolean)
        .join("\n\n");
    })
    .filter(Boolean);

  return wrapSection(title, entries);
}

type SectionHandler = (title: string, ctx: SerializerContext) => string;

const SECTION_HANDLERS: Record<string, SectionHandler> = {
  basic: serializeBasicSection,
  skills: (title, ctx) =>
    serializeRichTextSection(title, ctx.resume.skillContent, ctx),
  selfEvaluation: (title, ctx) =>
    serializeRichTextSection(title, ctx.resume.selfEvaluationContent, ctx),
  experience: serializeExperienceSection,
  projects: serializeProjectsSection,
  education: serializeEducationSection,
  certificates: serializeCertificatesSection,
  publications: serializePublicationsSection,
};

export function generateResumeMarkdown(
  resume: ResumeData,
  options?: ResumeMarkdownOptions
): string {
  const enabledSections = (resume.menuSections || [])
    .filter((section) => section.enabled)
    .sort((a, b) => a.order - b.order);

  const orderedSections =
    enabledSections.length > 0 ? enabledSections : FALLBACK_SECTIONS;

  const ctx: SerializerContext = {
    resume,
    options,
    locale: options?.locale || "en",
    dateFormat: normalizeDateFormat(resume.globalSettings?.dateFormat),
    turndown: new TurndownService({
      headingStyle: "atx",
      bulletListMarker: "-",
    }),
  };

  const parts: string[] = [`# ${clean(resume.title) || "Resume"}`];

  for (const section of orderedSections) {
    const title = clean(section.title) || section.id;
    const handler = SECTION_HANDLERS[section.id];
    const output = handler
      ? handler(title, ctx)
      : serializeCustomSection(title, resume.customData?.[section.id] || [], ctx);

    if (output) {
      parts.push(output);
    }
  }

  return parts
    .join("\n\n")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
