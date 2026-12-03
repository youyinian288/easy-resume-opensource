import type { LogoConfig, ResumeData } from "@/types/resume";
import { getProjectLinkMeta } from "@/domain/resume/fieldHelpers";
import { formatDateRange, formatDateString } from "@/shared/utils/formatters";
import { hasMeaningfulRichTextContent } from "@/shared/utils/richTextHtml";

export interface ResumeEntry {
  id: string;
  title: string;
  subtitle: string;
  date: string;
  description?: string;
  link?: ReturnType<typeof getProjectLinkMeta>;
  logo?: string;
  logoConfig?: LogoConfig;
}

// Convert section-specific fields once, before choosing how to lay out the row.
export function readEntries(data: ResumeData, sectionId: string, locale: string): ResumeEntry[] | undefined {
  const format = data.globalSettings?.dateFormat;
  const date = (value: string) => formatDateString(value, locale, format);
  switch (sectionId) {
    case "experience":
      return (data.experience ?? []).filter(item => item.visible).map(item => ({
        id: item.id, title: item.company, subtitle: item.position, date: date(item.date),
        description: item.details, logo: item.logo, logoConfig: item.logoConfig,
      }));
    case "education":
      return (data.education ?? []).filter(item => item.visible).map(item => ({
        id: item.id, title: item.school,
        subtitle: [item.major, item.degree, item.gpa && `GPA ${item.gpa}`].filter(Boolean).join(" · "),
        date: formatDateRange(item.startDate, item.endDate, locale, format),
        description: hasMeaningfulRichTextContent(item.description) ? item.description : undefined,
        logo: item.logo, logoConfig: item.logoConfig,
      }));
    case "projects":
      return (data.projects ?? []).filter(item => item.visible).map(item => ({
        id: item.id, title: item.name, subtitle: item.role, date: date(item.date),
        description: item.description, link: getProjectLinkMeta(item, { preferFullUrl: data.globalSettings?.centerSubtitle }),
      }));
    default:
      return data.customData?.[sectionId]?.filter(item => item.visible && (item.title || item.description)).map(item => ({
        id: item.id, title: item.title, subtitle: item.subtitle,
        date: date(item.dateRange), description: item.description,
      }));
  }
}
