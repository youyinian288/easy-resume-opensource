import type {
  CustomItem,
  MenuSection,
  Publication,
  ResumeData,
} from "@/domain/resume/schema";
import { DEFAULT_TEMPLATES } from "@/features/resume-renderer/catalog";
import {
  initialResumeState,
  initialResumeStateEn,
} from "@/config/initialResumeData";
import { hasPublicationContent, PUBLICATION_STATUSES } from "@/domain/resume/fieldHelpers";
import { generateUUID } from "@/services/idGenerator";

const HTML_ESCAPE_CHARS: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
};

const LIST_PREFIX_RE = /^\s*(?:[-*•]+\s*|\d+[.)]\s+)/;

export function escapeHtml(value: string): string {
  return value.replace(/[&<>]/g, (ch) => HTML_ESCAPE_CHARS[ch] ?? ch);
}

export function toString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((entry) => toString(entry)).filter(Boolean);
  }
  if (typeof value === "string") {
    return value
      .split(/\r?\n/)
      .map((line) => line.replace(LIST_PREFIX_RE, "").trim())
      .filter(Boolean);
  }
  return [];
}

export function toListHtml(value: unknown): string {
  const items = toStringArray(value);
  if (items.length === 0) return "";
  return `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
}

export function extractJsonContent(content: string): unknown {
  const trimmed = content.trim();
  const candidates: string[] = [trimmed];

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) candidates.push(fenced[1].trim());

  const objectSlice = trimmed.match(/\{[\s\S]*\}/);
  if (objectSlice?.[0]) candidates.push(objectSlice[0]);

  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate);
    } catch {
      // Try next JSON extraction strategy.
    }
  }
  throw new Error("Invalid AI JSON content");
}

function buildPublications(rawList: unknown): Publication[] {
  if (!Array.isArray(rawList)) return [];
  return rawList
    .map((item: any): Publication => ({
      id: generateUUID(),
      title: toString(item?.title),
      authors: toString(item?.authors),
      highlightedAuthor: toString(item?.highlightedAuthor),
      venue: toString(item?.venue),
      date: toString(item?.date),
      status: PUBLICATION_STATUSES.includes(item?.status) ? item.status : "",
      link: toString(item?.link),
      description: toStringArray(item?.description).join("\n"),
      visible: true,
    }))
    .filter(hasPublicationContent);
}

function buildCustomSections(
  rawSections: unknown,
  locale: string,
): {
  customData: Record<string, CustomItem[]>;
  sections: MenuSection[];
} {
  const customData: Record<string, CustomItem[]> = {};
  if (!Array.isArray(rawSections)) return { customData, sections: [] };

  const fallbackTitle = locale === "en" ? "Additional information" : "其他信息";
  const sections: MenuSection[] = rawSections.map((section: any) => {
    const sectionId = `custom-${generateUUID()}`;
    const items = Array.isArray(section?.items) ? section.items : [];
    customData[sectionId] = items.map((item: any) => ({
      id: generateUUID(),
      title: toString(item?.title),
      subtitle: toString(item?.subtitle),
      dateRange: toString(item?.dateRange),
      description: toListHtml(item?.description),
      visible: true,
    }));
    return {
      id: sectionId,
      title: toString(section?.title) || fallbackTitle,
      icon: "FileText",
      enabled: true,
      order: 0,
    };
  });

  return { customData, sections };
}

export function createResumeFromAIResult(
  result: any,
  fileName: string,
  locale = "zh",
): ResumeData {
  const seed = (locale === "en"
    ? initialResumeStateEn
    : initialResumeState) as ResumeData;
  const now = new Date().toISOString();
  const id = generateUUID();

  const education = (Array.isArray(result?.education) ? result.education : [])
    .map((item: any) => ({
      id: generateUUID(),
      school: toString(item?.school),
      major: toString(item?.major),
      degree: toString(item?.degree),
      startDate: toString(item?.startDate),
      endDate: toString(item?.endDate),
      gpa: toString(item?.gpa),
      description: toListHtml(item?.description),
      visible: true,
      logo: "",
    }))
    .filter(
      (item: any) =>
        item.school ||
        item.major ||
        item.degree ||
        item.startDate ||
        item.endDate ||
        item.gpa ||
        item.description,
    );

  const experience = (Array.isArray(result?.experience) ? result.experience : [])
    .map((item: any) => ({
      id: generateUUID(),
      company: toString(item?.company),
      position: toString(item?.position),
      date: toString(item?.date),
      details: toListHtml(item?.details || item?.description),
      visible: true,
      logo: "",
    }))
    .filter(
      (item: any) => item.company || item.position || item.date || item.details,
    );

  const projects = (Array.isArray(result?.projects) ? result.projects : [])
    .map((item: any) => ({
      id: generateUUID(),
      name: toString(item?.name),
      role: toString(item?.role),
      date: toString(item?.date),
      description: toListHtml(item?.description || item?.details),
      link: toString(item?.link),
      linkLabel: toString(
        item?.linkLabel ??
          item?.linkText ??
          item?.displayText ??
          item?.linkDisplayText,
      ),
      visible: true,
    }))
    .filter(
      (item: any) => item.name || item.role || item.date || item.description,
    );

  const publications = buildPublications(result?.publications);
  const skillContent = toListHtml(result?.skillContent ?? result?.skills);
  const selfEvaluationContent = toListHtml(result?.selfEvaluation);
  const { customData, sections: customSections } = buildCustomSections(
    result?.customSections,
    locale,
  );

  const rawCustomFields = Array.isArray(result?.basic?.customFields)
    ? result.basic.customFields
    : [];

  const menuSections: MenuSection[] = [
    ...seed.menuSections,
    ...(publications.length > 0
      ? [
          {
            id: "publications",
            title: locale === "en" ? "Publications" : "论文发表",
            icon: "publications",
            enabled: true,
            order: 0,
          },
        ]
      : []),
    ...(selfEvaluationContent
      ? [
          {
            id: "selfEvaluation",
            title: locale === "en" ? "Self Evaluation" : "自我评价",
            icon: "User",
            enabled: true,
            order: 0,
          },
        ]
      : []),
    ...customSections,
  ].map((sec, order) => ({ ...sec, order }));

  return {
    ...seed,
    id,
    title: toString(result?.title) || fileName || `Imported Resume ${id.slice(0, 6)}`,
    createdAt: now,
    updatedAt: now,
    templateId: DEFAULT_TEMPLATES[0]?.id,
    basic: {
      ...seed.basic,
      name: toString(result?.basic?.name),
      title: toString(result?.basic?.title),
      email: toString(result?.basic?.email),
      phone: toString(result?.basic?.phone),
      location: toString(result?.basic?.location),
      employementStatus: toString(result?.basic?.employementStatus),
      birthDate: toString(result?.basic?.birthDate),
      customFields: rawCustomFields
        .map((field: any) => ({
          id: generateUUID(),
          label: toString(field?.label),
          value: toString(field?.value),
          custom: true,
          visible: true,
        }))
        .filter((f: { value: string }) => f.value),
      photo: "",
      githubKey: "",
      githubUseName: "",
      githubContributionsVisible: false,
    },
    education,
    experience,
    projects,
    skillContent,
    selfEvaluationContent,
    publications,
    menuSections,
    customData,
  };
}
