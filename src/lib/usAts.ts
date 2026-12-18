import { DEFAULT_FIELD_ORDER, DEFAULT_FIELD_ORDER_EN } from "@/config/constants";
import { initialResumeStateEn } from "@/config/initialResumeData";
import { DEFAULT_TEMPLATES } from "@/config";
import { PUBLICATION_STATUSES, hasPublicationContent } from "@/lib/publication";
import type { ImportedResumeContent } from "@/lib/resume-import-schema";
import {
  DEFAULT_CONFIG,
  type BasicFieldType,
  type BasicInfo,
  type CustomItem,
  type GlobalSettings,
  type MenuSection,
  type Publication,
  type ResumeData,
} from "@/types/resume";
import { generateUUID } from "@/utils/uuid";
import { toListHtml, toString, toStringArray } from "@/app/app/dashboard/resumes/utils";

const SENSITIVE_US_FIELD_KEYS = new Set<BasicFieldType["key"]>([
  "birthDate",
  "employementStatus",
]);

const ENGLISH_SECTION_TITLES: Record<string, string> = {
  basic: "Profile",
  skills: "Skills",
  experience: "Experience",
  projects: "Projects",
  education: "Education",
  publications: "Publications",
  selfEvaluation: "Summary",
  certificates: "Certificates",
};

/**
 * Returns true when the resume hides personal fields discouraged by US/CA/UK
 * anti-discrimination hiring practices (headshot photo, date of birth, and
 * employment/marital status).
 */
export function isUsAtsMode(
  resume: Pick<ResumeData, "basic"> | null | undefined
): boolean {
  if (!resume?.basic) return false;
  const { basic } = resume;
  const photoHidden = !basic.photo || basic.photoConfig?.visible === false;
  const fields = basic.fieldOrder ?? DEFAULT_FIELD_ORDER;
  const sensitiveHidden = fields.every(
    (field) => !SENSITIVE_US_FIELD_KEYS.has(field.key) || field.visible === false
  );
  return photoHidden && sensitiveHidden;
}

/**
 * Non-destructively toggles US ATS compliance: hides (or restores) photo
 * visibility and sensitive personal fields without erasing stored values, and
 * sets US Letter paper + "MMM YYYY" dates when enabled.
 */
export function buildUsAtsPatch(
  resume: Pick<ResumeData, "basic">,
  enabled: boolean,
  defaultFields: BasicFieldType[] = DEFAULT_FIELD_ORDER
): {
  basic: Partial<BasicInfo>;
  globalSettings: Partial<GlobalSettings>;
} {
  const currentFields = resume.basic.fieldOrder?.length
    ? resume.basic.fieldOrder
    : defaultFields;

  const nextFieldOrder = currentFields.map((field) =>
    SENSITIVE_US_FIELD_KEYS.has(field.key)
      ? { ...field, visible: !enabled }
      : field
  );

  const nextPhotoConfig = {
    ...(resume.basic.photoConfig ?? DEFAULT_CONFIG),
    visible: !enabled,
  };

  return {
    basic: {
      fieldOrder: nextFieldOrder,
      photoConfig: nextPhotoConfig,
    },
    globalSettings: enabled
      ? {
          complianceMode: "us-ats",
          pageSize: "LETTER",
          dateFormat: "short-month",
        }
      : {
          complianceMode: "standard",
        },
  };
}

export interface TranslateEnglishResumeOptions {
  usAtsMode?: boolean;
}

/**
 * Creates a new US-style English ResumeData copy from an existing resume and
 * AI-translated structured content, preserving the user's visual template,
 * theme, spacing, logos, certificates, and section ordering without mutating
 * the original Chinese resume.
 */
export function createTranslatedEnglishResume(
  source: ResumeData,
  translated: ImportedResumeContent,
  options: TranslateEnglishResumeOptions = {}
): ResumeData {
  const usAtsMode = options.usAtsMode ?? true;
  const now = new Date().toISOString();
  const id = generateUUID();

  const fieldOrder = DEFAULT_FIELD_ORDER_EN.map((field) =>
    SENSITIVE_US_FIELD_KEYS.has(field.key)
      ? { ...field, visible: !usAtsMode }
      : { ...field }
  );

  const sourceCustomFields = (source.basic.customFields ?? []).filter(
    (field) => field.visible !== false
  );
  const customFields = translated.basic.customFields.map((field, index) => {
    const matchedSource = sourceCustomFields[index];
    return {
      id: generateUUID(),
      label: toString(field.label),
      value: toString(field.value),
      icon: matchedSource?.icon || "Globe",
      displayLabel: matchedSource?.displayLabel ?? Boolean(field.label),
      custom: true,
      visible: matchedSource?.visible ?? true,
    };
  }).filter((field) => field.value);

  const visibleSourceEdu = source.education.filter((item) => item.visible);
  const education = translated.education
    .map((item, index) => {
      const sourceEdu = visibleSourceEdu[index];
      return {
        id: generateUUID(),
        school: toString(item.school),
        major: toString(item.major),
        degree: toString(item.degree),
        startDate: toString(item.startDate),
        endDate: toString(item.endDate),
        gpa: toString(item.gpa),
        description: toListHtml(item.description),
        visible: sourceEdu?.visible ?? true,
        logo: sourceEdu?.logo ?? "",
        logoConfig: sourceEdu?.logoConfig,
      };
    })
    .filter(
      (item) =>
        item.school ||
        item.major ||
        item.degree ||
        item.startDate ||
        item.endDate ||
        item.gpa ||
        item.description
    );

  const visibleSourceExp = source.experience.filter((item) => item.visible);
  const experience = translated.experience
    .map((item, index) => {
      const sourceExp = visibleSourceExp[index];
      return {
        id: generateUUID(),
        company: toString(item.company),
        position: toString(item.position),
        date: toString(item.date),
        details: toListHtml(item.details),
        visible: sourceExp?.visible ?? true,
        logo: sourceExp?.logo ?? "",
        logoConfig: sourceExp?.logoConfig,
      };
    })
    .filter((item) => item.company || item.position || item.date || item.details);

  const visibleSourceProj = source.projects.filter((item) => item.visible);
  const projects = translated.projects
    .map((item, index) => {
      const sourceProj = visibleSourceProj[index];
      return {
        id: generateUUID(),
        name: toString(item.name),
        role: toString(item.role),
        date: toString(item.date),
        description: toListHtml(item.description),
        link: toString(item.link) || sourceProj?.link || "",
        linkLabel: toString(item.linkLabel) || sourceProj?.linkLabel || "",
        visible: sourceProj?.visible ?? true,
      };
    })
    .filter((item) => item.name || item.role || item.date || item.description);

  const sourcePublications = (source.publications ?? []).filter(
    (item) => item.visible !== false && hasPublicationContent(item)
  );
  const publications: Publication[] = translated.publications
    .map((item, index): Publication => {
      const sourcePub = sourcePublications[index];
      return {
        id: generateUUID(),
        title: toString(item.title),
        authors: toString(item.authors),
        highlightedAuthor: toString(item.highlightedAuthor),
        venue: toString(item.venue),
        date: toString(item.date),
        status: (PUBLICATION_STATUSES as readonly string[]).includes(
          item.status ?? ""
        )
          ? (item.status as Publication["status"])
          : "",
        link: toString(item.link) || sourcePub?.link || "",
        description: toStringArray(item.description).join("\n"),
        visible: sourcePub?.visible ?? true,
      };
    })
    .filter(hasPublicationContent);

  const skillContent = toListHtml(translated.skills);
  const selfEvaluationContent = toListHtml(translated.selfEvaluation);

  const customData: Record<string, CustomItem[]> = {};
  const sourceCustomEntries = Object.entries(source.customData ?? {});
  const translatedCustomSections = translated.customSections.map((section, index) => {
    const matchedSectionId = sourceCustomEntries[index]?.[0] ?? `custom-${generateUUID()}`;
    customData[matchedSectionId] = section.items.map((item) => ({
      id: generateUUID(),
      title: toString(item.title),
      subtitle: toString(item.subtitle),
      dateRange: toString(item.dateRange),
      description: toListHtml(item.description),
      visible: true,
    }));
    return {
      id: matchedSectionId,
      title: toString(section.title) || "Additional Information",
    };
  });

  const translatedCustomTitleById = new Map(
    translatedCustomSections.map((s) => [s.id, s.title])
  );

  const baseSections: MenuSection[] = (
    source.menuSections?.length ? source.menuSections : initialResumeStateEn.menuSections
  ).map((section) => ({
    ...section,
    title:
      ENGLISH_SECTION_TITLES[section.id] ??
      translatedCustomTitleById.get(section.id) ??
      section.title,
  }));

  const existingIds = new Set(baseSections.map((s) => s.id));
  const ensureSection = (id: string, title: string, icon: string) => {
    if (existingIds.has(id)) return;
    baseSections.push({ id, title, icon, enabled: true, order: 0 });
    existingIds.add(id);
  };

  if (publications.length) {
    ensureSection("publications", ENGLISH_SECTION_TITLES.publications, "publications");
  }
  if (selfEvaluationContent) {
    ensureSection("selfEvaluation", ENGLISH_SECTION_TITLES.selfEvaluation, "User");
  }
  for (const customSec of translatedCustomSections) {
    ensureSection(customSec.id, customSec.title, "FileText");
  }

  const normalizedTitle =
    toString(translated.title) ||
    `${source.title || "Resume"} (EN)`;

  return {
    ...initialResumeStateEn,
    ...source,
    id,
    title: normalizedTitle,
    createdAt: now,
    updatedAt: now,
    templateId: source.templateId ?? DEFAULT_TEMPLATES[0]?.id,
    basic: {
      ...source.basic,
      name: toString(translated.basic.name) || source.basic.name,
      title: toString(translated.basic.title),
      email: toString(translated.basic.email) || source.basic.email,
      phone: toString(translated.basic.phone) || source.basic.phone,
      location: toString(translated.basic.location),
      employementStatus: usAtsMode
        ? source.basic.employementStatus
        : toString(translated.basic.employementStatus),
      birthDate: usAtsMode
        ? source.basic.birthDate
        : toString(translated.basic.birthDate) || source.basic.birthDate,
      fieldOrder,
      customFields,
      photo: source.basic.photo,
      photoConfig: {
        ...(source.basic.photoConfig ?? DEFAULT_CONFIG),
        visible: usAtsMode ? false : (source.basic.photoConfig?.visible ?? true),
      },
    },
    education,
    experience,
    projects,
    publications,
    skillContent,
    selfEvaluationContent,
    customData,
    menuSections: baseSections.map((section, order) => ({ ...section, order })),
    globalSettings: {
      ...source.globalSettings,
      dateFormat: "short-month",
      pageSize: usAtsMode ? "LETTER" : source.globalSettings?.pageSize ?? "A4",
    },
  };
}
