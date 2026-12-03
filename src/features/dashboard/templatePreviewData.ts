import { DEFAULT_TEMPLATES } from "@/config";
import {
  initialResumeState,
  initialResumeStateEn,
} from "@/config/initialResumeData";
import type { ResumeData } from "@/types/resume";
import type { ResumeTemplate } from "@/types/template";

export const TEMPLATE_PREVIEW_WIDTH_PX = 794;
export const TEMPLATE_PREVIEW_HEIGHT_PX = 1123;
export const TEMPLATE_SNAPSHOT_VERSION = 1;
export const TEMPLATE_SNAPSHOT_ROOT_ATTRIBUTE = "data-template-snapshot-root";
export const TEMPLATE_SNAPSHOT_ROOT_SELECTOR = `[${TEMPLATE_SNAPSHOT_ROOT_ATTRIBUTE}]`;
export const TEMPLATE_SNAPSHOT_PUBLIC_DIR = "template-snapshots";
export const TEMPLATE_PREVIEW_LOCALES = ["zh", "en"] as const;

export type TemplatePreviewLocale = (typeof TEMPLATE_PREVIEW_LOCALES)[number];

export interface TemplateSnapshotManifest {
  version: number;
  generatedAt: string | null;
  locales: Record<TemplatePreviewLocale, Record<string, string>>;
  thumbnails?: Record<TemplatePreviewLocale, Record<string, string>>;
  placeholders?: Record<TemplatePreviewLocale, Record<string, string>>;
}

export function createEmptyTemplateSnapshotManifest(): TemplateSnapshotManifest {
  return {
    version: TEMPLATE_SNAPSHOT_VERSION,
    generatedAt: null,
    locales: { zh: {}, en: {} },
    thumbnails: { zh: {}, en: {} },
    placeholders: { zh: {}, en: {} },
  };
}

export function isTemplatePreviewLocale(
  value: string | null | undefined
): value is TemplatePreviewLocale {
  return value === "zh" || value === "en";
}

export function getTemplateById(
  templateId: string | undefined
): ResumeTemplate {
  return (
    DEFAULT_TEMPLATES.find((tpl) => tpl.id === templateId) ??
    DEFAULT_TEMPLATES[0]
  );
}

export function getTemplatePreviewBaseData(locale: TemplatePreviewLocale) {
  return locale === "en" ? initialResumeStateEn : initialResumeState;
}

export function createTemplatePreviewData(
  template: ResumeTemplate,
  locale: TemplatePreviewLocale
): ResumeData {
  const seed = getTemplatePreviewBaseData(locale);
  const epoch = new Date(0).toISOString();

  return {
    ...seed,
    id: `preview-mock-${locale}-${template.id}`,
    templateId: template.id,
    createdAt: epoch,
    updatedAt: epoch,
    globalSettings: {
      ...seed.globalSettings,
      pageSize: "A4",
      themeColor: template.colorScheme.primary,
      sectionSpacing: template.spacing.sectionGap,
      paragraphSpacing: template.spacing.itemGap,
      pagePadding: template.spacing.contentPadding,
    },
    basic: {
      ...seed.basic,
      layout: template.basic.layout,
    },
  } as ResumeData;
}

export function getTemplateSnapshotPath(
  locale: TemplatePreviewLocale,
  templateId: string,
  ext: "png" | "webp" = "webp"
): string {
  return `/${TEMPLATE_SNAPSHOT_PUBLIC_DIR}/${locale}/${templateId}.${ext}`;
}

export function getTemplateSnapshotThumbPath(
  locale: TemplatePreviewLocale,
  templateId: string
): string {
  return `/${TEMPLATE_SNAPSHOT_PUBLIC_DIR}/${locale}/${templateId}-400w.webp`;
}

export function getTemplateSnapshotSrc(
  manifest: TemplateSnapshotManifest,
  locale: TemplatePreviewLocale,
  templateId: string
): string | null {
  return manifest.locales[locale][templateId] ?? null;
}

export function getTemplateThumbnailSrc(
  manifest: TemplateSnapshotManifest,
  locale: TemplatePreviewLocale,
  templateId: string
): string | null {
  return (
    manifest.thumbnails?.[locale]?.[templateId] ??
    manifest.locales[locale][templateId] ??
    null
  );
}

export function getTemplateSnapshotSrcSet(
  manifest: TemplateSnapshotManifest,
  locale: TemplatePreviewLocale,
  templateId: string
): string | undefined {
  const full = getTemplateSnapshotSrc(manifest, locale, templateId);
  const thumb = manifest.thumbnails?.[locale]?.[templateId];
  if (thumb && full && thumb !== full) {
    return `${thumb} 400w, ${full} 800w`;
  }
  return undefined;
}

export function getTemplatePlaceholderSrc(
  manifest: TemplateSnapshotManifest,
  locale: TemplatePreviewLocale,
  templateId: string
): string | null {
  return manifest.placeholders?.[locale]?.[templateId] ?? null;
}
