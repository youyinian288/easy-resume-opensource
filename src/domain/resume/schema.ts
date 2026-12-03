import type { CSSProperties } from "react";

export const RESUME_SCHEMA_VERSION = 2;

export type MediaAspectRatio = "1:1" | "4:3" | "3:4" | "16:9" | "custom";
export type MediaBorderRadius = "none" | "medium" | "full" | "custom";

export interface MediaBoxConfig {
  width: number;
  height: number;
  aspectRatio: MediaAspectRatio;
  borderRadius: MediaBorderRadius;
  customBorderRadius: number;
  visible?: boolean;
}

export type PhotoConfig = MediaBoxConfig;
export type LogoConfig = MediaBoxConfig;

export const DEFAULT_CONFIG: PhotoConfig = {
  width: 90,
  height: 120,
  aspectRatio: "1:1",
  borderRadius: "none",
  customBorderRadius: 0,
  visible: true,
};

export const DEFAULT_LOGO_CONFIG: LogoConfig = {
  width: 20,
  height: 20,
  aspectRatio: "1:1",
  borderRadius: "none",
  customBorderRadius: 0,
  visible: true,
};

const ASPECT_RATIO_FACTORS: Record<MediaAspectRatio, number> = {
  "1:1": 1,
  "4:3": 3 / 4,
  "3:4": 4 / 3,
  "16:9": 9 / 16,
  custom: 1,
};

const BORDER_RADIUS_TOKENS: Record<Exclude<MediaBorderRadius, "custom">, string> = {
  none: "0",
  medium: "0.5rem",
  full: "9999px",
};

export function getRatioMultiplier(ratio: MediaAspectRatio): number {
  return ASPECT_RATIO_FACTORS[ratio] ?? 1;
}

export function getBorderRadiusValue(config?: MediaBoxConfig): string {
  if (!config) return "0";
  if (config.borderRadius === "custom") {
    return `${config.customBorderRadius}px`;
  }
  return BORDER_RADIUS_TOKENS[config.borderRadius] ?? "0";
}

export const RESUME_DATE_FORMATS = [
  "YYYY/MM",
  "YYYY.MM",
  "YYYY-MM",
  "MM/YYYY",
  "short-month",
] as const;

export type ResumeDateFormat = (typeof RESUME_DATE_FORMATS)[number];

export const RESUME_PAGE_SIZES = ["A4", "LETTER"] as const;

export type ResumePageSize = (typeof RESUME_PAGE_SIZES)[number];

export const THEME_COLORS = [
  "#000000",
  "#1A1A1A",
  "#333333",
  "#4D4D4D",
  "#666666",
  "#808080",
  "#999999",
  "#0047AB",
  "#8B0000",
  "#FF4500",
  "#4B0082",
  "#2E8B57",
];

export interface BasicFieldType {
  id: string;
  key: keyof BasicInfo;
  label: string;
  type?: "date" | "textarea" | "text" | "editor";
  visible: boolean;
  custom?: boolean;
}

export interface CustomFieldType {
  id: string;
  label: string;
  value: string;
  icon?: string;
  visible?: boolean;
  custom?: boolean;
  displayLabel?: boolean;
}

export interface BasicInfo {
  birthDate: string;
  name: string;
  title: string;
  email: string;
  emailUnderline?: boolean;
  phone: string;
  location: string;
  icons: Record<string, string>;
  employementStatus: string;
  photo: string;
  photoConfig: PhotoConfig;
  fieldOrder?: BasicFieldType[];
  customFields: CustomFieldType[];
  githubKey: string;
  githubUseName: string;
  githubContributionsVisible: boolean;
  layout?: "left" | "center" | "right";
}

export interface Education {
  id: string;
  school: string;
  major: string;
  degree: string;
  startDate: string;
  endDate: string;
  gpa?: string;
  description?: string;
  visible?: boolean;
  logo?: string;
  logoConfig?: LogoConfig;
}

export interface Experience {
  id: string;
  company: string;
  position: string;
  date: string;
  details: string;
  visible?: boolean;
  logo?: string;
  logoConfig?: LogoConfig;
}

export interface Skill {
  id: string;
  name: string;
  level: number;
}

export interface Project {
  id: string;
  name: string;
  role: string;
  date: string;
  description: string;
  visible: boolean;
  link?: string;
  linkLabel?: string;
}

export interface Certificate {
  id: string;
  url: string;
  width: number;
}

export type PublicationStatus =
  | ""
  | "published"
  | "accepted"
  | "preprint"
  | "submitted";

export interface Publication {
  id: string;
  title: string;
  authors: string;
  highlightedAuthor: string;
  venue: string;
  date: string;
  status: PublicationStatus;
  link: string;
  description: string;
  visible: boolean;
}

export type GlobalSettings = {
  themeColor?: string | undefined;
  fontFamily?: string | undefined;
  baseFontSize?: number | undefined;
  pagePadding?: number | undefined;
  paragraphSpacing?: number | undefined;
  lineHeight?: number | undefined;
  sectionSpacing?: number | undefined;
  headerSize?: number | undefined;
  subheaderSize?: number | undefined;
  useIconMode?: boolean | undefined;
  centerSubtitle?: boolean | undefined;
  flexibleHeaderLayout?: boolean | undefined;
  autoOnePage?: boolean | undefined;
  dateFormat?: ResumeDateFormat | undefined;
  pageSize?: ResumePageSize | undefined;
};

export interface ResumeTheme {
  id: string;
  name: string;
  color: string;
}

export interface CustomItem {
  id: string;
  title: string;
  subtitle: string;
  dateRange: string;
  description: string;
  visible: boolean;
}

export interface MenuSection {
  id: string;
  title: string;
  icon: string;
  enabled: boolean;
  order: number;
}

export interface ResumeData {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  templateId: string | null | undefined;
  basic: BasicInfo;
  education: Education[];
  experience: Experience[];
  projects: Project[];
  publications?: Publication[];
  certificates: Certificate[];
  customData: Record<string, CustomItem[]>;
  skillContent: string;
  selfEvaluationContent: string;
  activeSection: string;
  draggingProjectId: string | null;
  menuSections: MenuSection[];
  globalSettings: GlobalSettings;
}

export interface ResumeTemplate {
  id: string;
  name: string;
  description: string;
  thumbnail: string;
  layout: string;
  colorScheme: {
    primary: string;
    secondary: string;
    background: string;
    text: string;
  };
  spacing: {
    sectionGap: number;
    itemGap: number;
    contentPadding: number;
  };
  basic: {
    layout?: "left" | "center" | "right";
  };
  availableSections?: string[];
}

export interface TemplateConfig {
  sectionTitle: {
    className?: string;
    styles: CSSProperties;
  };
}

/** Ensures structural collections and settings exist on hydrated/imported documents. */
export function normalizeResumeDocument(doc: ResumeData): ResumeData {
  return {
    ...doc,
    education: Array.isArray(doc.education) ? doc.education : [],
    experience: Array.isArray(doc.experience) ? doc.experience : [],
    projects: Array.isArray(doc.projects) ? doc.projects : [],
    publications: Array.isArray(doc.publications) ? doc.publications : [],
    certificates: Array.isArray(doc.certificates) ? doc.certificates : [],
    customData: doc.customData ?? {},
    menuSections: Array.isArray(doc.menuSections) ? doc.menuSections : [],
    globalSettings: doc.globalSettings ?? {},
  };
}
