import { generateUUID } from "@/utils/uuid";
import {
  initialResumeState,
  initialResumeStateEn,
  initialResumeStateZhHant,
} from "@/config/initialResumeData";
import {
  initialResumeStateDe,
  initialResumeStateFr,
  initialResumeStateJp,
} from "@/config/regionalResumeData";
import { DEFAULT_TEMPLATES } from "@/config";
import { type AppLocale, toCoreLocale } from "@/i18n/config";
import { PUBLICATION_STATUSES, hasPublicationContent } from "@/lib/publication";
import type { CustomItem, Publication } from "@/types/resume";

const SECTION_TITLE_MAP: Record<
  AppLocale,
  { additional: string; publications: string; selfEvaluation: string; importedTitle: string }
> = {
  zh: { additional: "其他信息", publications: "论文发表", selfEvaluation: "自我评价", importedTitle: "导入简历" },
  "zh-hant": { additional: "其他資訊", publications: "論文發表", selfEvaluation: "自我評價", importedTitle: "匯入履歷" },
  en: { additional: "Additional information", publications: "Publications", selfEvaluation: "Self Evaluation", importedTitle: "Imported Resume" },
  ja: { additional: "その他の情報", publications: "論文・発表", selfEvaluation: "自己PR", importedTitle: "インポート履歴書" },
  de: { additional: "Weitere Angaben", publications: "Publikationen", selfEvaluation: "Profil", importedTitle: "Importierter Lebenslauf" },
  fr: { additional: "Informations complémentaires", publications: "Publications", selfEvaluation: "Profil", importedTitle: "CV importé" },
};

const getInitialDefaultsForLocale = (locale: string) => {
  switch (locale.toLowerCase()) {
    case "zh":
      return initialResumeState;
    case "zh-hant":
      return initialResumeStateZhHant;
    case "ja":
      return initialResumeStateJp;
    case "de":
      return initialResumeStateDe;
    case "fr":
      return initialResumeStateFr;
    default:
      return toCoreLocale(locale) === "zh" ? initialResumeState : initialResumeStateEn;
  }
};

const getSectionTitles = (locale: string) =>
  SECTION_TITLE_MAP[locale as AppLocale] ??
  SECTION_TITLE_MAP[toCoreLocale(locale)];

export const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

export const toString = (value: unknown) =>
  typeof value === "string" ? value.trim() : "";

// Strips a leading list marker (bullet "- * •" or ordered "1." / "2)") followed
// by whitespace. Bare leading numbers are intentionally preserved so content like
// "3.5 GPA" or "5 years of experience" is not corrupted on import.
const LIST_MARKER_PREFIX_REGEX = /^\s*(?:[-*•]+\s*|\d+[.)]\s+)/;

export const toStringArray = (value: unknown) => {
  if (Array.isArray(value)) {
    return value
      .map((item) => toString(item))
      .filter(Boolean);
  }

  if (typeof value === "string") {
    return value
      .split(/\r?\n/)
      .map((line) => line.replace(LIST_MARKER_PREFIX_REGEX, "").trim())
      .filter(Boolean);
  }

  return [] as string[];
};

export const toListHtml = (value: unknown) => {
  const items = toStringArray(value);
  if (items.length === 0) return "";
  return `<ul>${items
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join("")}</ul>`;
};

export const extractJsonContent = (content: string) => {
  const direct = content.trim();
  try {
    return JSON.parse(direct);
  } catch (error) { }

  const fencedMatch = direct.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fencedMatch?.[1]) {
    try {
      return JSON.parse(fencedMatch[1].trim());
    } catch (error) { }
  }

  const objectMatch = direct.match(/\{[\s\S]*\}/);
  if (objectMatch?.[0]) {
    try {
      return JSON.parse(objectMatch[0]);
    } catch (error) { }
  }

  throw new Error("Invalid AI JSON content");
};

export const createResumeFromAIResult = (result: any, fileName: string, locale = "zh") => {
  const defaults = getInitialDefaultsForLocale(locale);
  const sectionTitles = getSectionTitles(locale);
  const now = new Date().toISOString();
  const id = generateUUID();

  const education = Array.isArray(result?.education) ? result.education : [];
  const experience = Array.isArray(result?.experience) ? result.experience : [];
  const projects = Array.isArray(result?.projects) ? result.projects : [];
  const publications: Publication[] = (Array.isArray(result?.publications) ? result.publications : [])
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
    })).filter(hasPublicationContent);

  const skillSource = result?.skillContent ?? result?.skills;
  const skillContent = toListHtml(skillSource);
  const selfEvaluationContent = toListHtml(result?.selfEvaluation);
  const customData: Record<string, CustomItem[]> = {};
  const customSections = (Array.isArray(result?.customSections) ? result.customSections : []).map((section: any) => {
    const sectionId = `custom-${generateUUID()}`;
    customData[sectionId] = (Array.isArray(section?.items) ? section.items : []).map((item: any) => ({
      id: generateUUID(), title: toString(item?.title), subtitle: toString(item?.subtitle),
      dateRange: toString(item?.dateRange), description: toListHtml(item?.description), visible: true,
    }));
    return { id: sectionId, title: toString(section?.title) || sectionTitles.additional, icon: "FileText", enabled: true, order: 0 };
  });

  return {
    ...defaults,
    id,
    title: toString(result?.title) || fileName || `${sectionTitles.importedTitle} ${id.slice(0, 6)}`,
    createdAt: now,
    updatedAt: now,
    templateId: DEFAULT_TEMPLATES[0]?.id,
    basic: {
      ...defaults.basic,
      name: toString(result?.basic?.name),
      title: toString(result?.basic?.title),
      email: toString(result?.basic?.email),
      phone: toString(result?.basic?.phone),
      location: toString(result?.basic?.location),
      employementStatus: toString(result?.basic?.employementStatus),
      birthDate: toString(result?.basic?.birthDate),
      customFields: (Array.isArray(result?.basic?.customFields) ? result.basic.customFields : []).map((field: any) => ({
        id: generateUUID(), label: toString(field?.label), value: toString(field?.value), custom: true, visible: true,
      })).filter((field: { value: string }) => field.value),
      photo: "",
      githubKey: "",
      githubUseName: "",
      githubContributionsVisible: false,
    },
    education: education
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
      .filter((item: any) => item.school || item.major || item.degree || item.startDate || item.endDate || item.gpa || item.description),
    experience: experience
      .map((item: any) => ({
        id: generateUUID(),
        company: toString(item?.company),
        position: toString(item?.position),
        date: toString(item?.date),
        details: toListHtml(item?.details || item?.description),
        visible: true,
        logo: "",
      }))
      .filter((item: any) => item.company || item.position || item.date || item.details),
    projects: projects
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
            item?.linkDisplayText
        ),
        visible: true,
      }))
      .filter((item: any) => item.name || item.role || item.date || item.description),
    skillContent,
    selfEvaluationContent,
    publications,
    menuSections: [
      ...defaults.menuSections,
      ...(publications.length ? [{ id: "publications", title: sectionTitles.publications, icon: "publications", enabled: true, order: 0 }] : []),
      ...(selfEvaluationContent ? [{ id: "selfEvaluation", title: sectionTitles.selfEvaluation, icon: "User", enabled: true, order: 0 }] : []),
      ...customSections,
    ].map((section, order) => ({ ...section, order })),
    customData,
  };
};
