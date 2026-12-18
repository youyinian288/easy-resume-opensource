import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "@/i18n/compat/client";
import { useRouter } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { DEFAULT_TEMPLATES } from "@/config";
import { useResumeStore } from "@/store/useResumeStore";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import ResumeTemplateComponent from "@/components/templates";
import { useTemplateSnapshots } from "@/hooks/useTemplateSnapshots";
import { getSampleResumeForTemplateAndLocale } from "@/config/regionalResumeData";
import {
  buildRegionalCompliancePatch,
  defaultRegionFilterForLocale,
  getTemplateI18nKey,
  inferComplianceModeFromTemplateId,
} from "@/lib/regionalCompliance";
import type { ResumeData } from "@/types/resume";
import type { ResumeTemplate } from "@/types/template";
import { normalizeFontFamily, resolveResumeLang } from "@/utils/fonts";
import { getPaperDimensions, normalizePageSize } from "@/utils/resumeLayout";

const PREVIEW_MODAL_WIDTH_PX = 420;

const PRESET_COLORS = [
  { name: "default", value: "" },
  { name: "blue", value: "#3b82f6" },
  { name: "green", value: "#10b981" },
  { name: "purple", value: "#8b5cf6" },
  { name: "orange", value: "#f97316" },
  { name: "red", value: "#ef4444" },
  { name: "slate", value: "#475569" },
  { name: "black", value: "#000000" },
];

const getTemplateKey = (templateId: string) => getTemplateI18nKey(templateId);

type RegionFilter = "all" | "general" | "jp" | "de" | "fr";

type TemplatePreviewBaseData = ResumeData;

const buildTemplatePreviewData = (
  baseData: TemplatePreviewBaseData,
  template: ResumeTemplate,
  selectedColor: string,
  mockId: string
) =>
({
  ...baseData,
  id: mockId,
  templateId: template.id,
  globalSettings: {
    ...baseData.globalSettings,
    themeColor: selectedColor || template.colorScheme.primary,
    sectionSpacing: template.spacing.sectionGap,
    paragraphSpacing: template.spacing.itemGap,
    pagePadding: template.spacing.contentPadding,
  },
  basic: {
    ...baseData.basic,
    layout: template.basic.layout,
  },
} as any);

interface TemplateCardItemProps {
  index: number;
  locale: string;
  template: ResumeTemplate;
  templateName: string;
  templateDescription: string;
  baseData: TemplatePreviewBaseData;
  selectedColor: string;
  snapshotSrc?: string | null;
  srcSet?: string;
  placeholderSrc?: string | null;
  onPreview: () => void;
  onUseTemplate: () => void;
  previewLabel: string;
  useTemplateLabel: string;
}

const TemplateCardItem = ({
  index,
  locale,
  template,
  templateName,
  templateDescription,
  baseData,
  selectedColor,
  snapshotSrc,
  srcSet,
  placeholderSrc,
  onPreview,
  onUseTemplate,
  previewLabel,
  useTemplateLabel,
}: TemplateCardItemProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.24);
  const useStaticSnapshot = !selectedColor && Boolean(snapshotSrc);

  const previewData = useStaticSnapshot
    ? null
    : buildTemplatePreviewData(
        baseData,
        template,
        selectedColor,
        `template-preview-${template.id}`
      );
  const paper = getPaperDimensions(
    normalizePageSize(
      previewData?.globalSettings?.pageSize ?? baseData.globalSettings?.pageSize
    )
  );
  const resumeLang = resolveResumeLang({
    locale,
    templateId: template.id,
    complianceMode:
      previewData?.globalSettings?.complianceMode ??
      baseData.globalSettings?.complianceMode,
  });

  useEffect(() => {
    if (useStaticSnapshot || !containerRef.current) return;

    const observer = new ResizeObserver((entries) => {
      const { width } = entries[0].contentRect;
      if (width > 0) {
        setScale(width / paper.widthPx);
      }
    });

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [paper.widthPx, useStaticSnapshot]);

  return (
    <article className="group flex flex-col">
      <div
        className={cn(
          "relative aspect-[210/297] w-full overflow-hidden rounded-2xl border border-black/[0.08] bg-[#f4efeb] p-3.5 shadow-[0_2px_10px_rgba(0,0,0,0.03),0_14px_28px_-18px_rgba(0,0,0,0.12)] transition-all cursor-pointer",
          "group-hover:-translate-y-0.5 group-hover:border-craft-ink/40 group-hover:shadow-[0_20px_36px_-16px_rgba(0,0,0,0.16)]"
        )}
        onClick={onPreview}
      >
        <div
          className="relative h-full w-full overflow-hidden bg-white shadow-[0_1px_2px_rgb(0_0_0/0.06),0_8px_24px_-12px_rgb(0_0_0/0.12)] pointer-events-none"
          ref={containerRef}
          style={
            useStaticSnapshot && placeholderSrc
              ? {
                  backgroundImage: `url(${placeholderSrc})`,
                  backgroundSize: "cover",
                  backgroundPosition: "top",
                }
              : undefined
          }
        >
          {useStaticSnapshot && snapshotSrc ? (
            <img
              src={snapshotSrc}
              srcSet={srcSet}
              sizes="(max-width: 640px) 92vw, (max-width: 1280px) 45vw, 340px"
              alt={templateName}
              loading={index < 4 ? "eager" : "lazy"}
              decoding="async"
              draggable={false}
              className="h-full w-full object-cover object-top"
            />
          ) : (
            <div
              className="resume-preview absolute top-0 left-0 bg-white"
              lang={resumeLang}
              style={{
                width: `${paper.widthMm}mm`,
                height: `${paper.heightMm}mm`,
                transform: `scale(${scale})`,
                transformOrigin: "top left",
                padding: `${template.spacing.contentPadding}px`,
                fontFamily: normalizeFontFamily(
                  previewData?.globalSettings?.fontFamily,
                  resumeLang
                ),
              }}
            >
              <ResumeTemplateComponent data={previewData!} template={template} />
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-1 text-left">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-sans text-[14px] font-medium text-foreground truncate">
            {templateName}
          </h3>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground line-clamp-2 min-h-[2.25rem]">
          {templateDescription}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            className="shrink-0 rounded-full border-black/[0.1] px-3.5 text-xs whitespace-nowrap"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              onPreview();
            }}
          >
            {previewLabel}
          </Button>
          <Button
            className="flex-1 min-w-[10.5rem] rounded-full bg-craft-ink px-4 text-xs text-white hover:bg-craft-ink/90 whitespace-nowrap"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              onUseTemplate();
            }}
          >
            {useTemplateLabel}
          </Button>
        </div>
      </div>
    </article>
  );
};

const TemplatesPage = () => {
  const t = useTranslations("dashboard.templates");
  const locale = useLocale();
  const router = useRouter();
  const createResume = useResumeStore((state) => state.createResume);
  const [previewTemplate, setPreviewTemplate] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string>(PRESET_COLORS[0].value);
  const resumes = useResumeStore(state => state.resumes);
  const [sourceId, setSourceId] = useState("");
  const source = resumes[sourceId];
  const [regionFilter, setRegionFilter] = useState<RegionFilter>(() =>
    defaultRegionFilterForLocale(locale)
  );
  useEffect(() => {
    setRegionFilter(defaultRegionFilterForLocale(locale));
  }, [locale]);
  const templates = DEFAULT_TEMPLATES.filter((template) => {
    if (regionFilter === "all") return true;
    if (regionFilter === "general") return !template.region;
    return template.region === regionFilter;
  });
  const { snapshotMap, thumbnailMap, srcSetMap, placeholderMap } = useTemplateSnapshots(locale, false);
  const activePreviewTemplate =
    DEFAULT_TEMPLATES.find((template) => template.id === previewTemplate) ??
    null;

  const handleCreateResume = (templateId: string, originalId?: string) => {
    const template = DEFAULT_TEMPLATES.find((entry) => entry.id === templateId);
    if (!template) return;

    const resumeId = originalId ? useResumeStore.getState().duplicateResume(originalId) : createResume(templateId);
    const { resumes, updateResume } = useResumeStore.getState();
    const resume = resumes[resumeId];

    if (resume) {
      const inferredMode = inferComplianceModeFromTemplateId(templateId);
      const compliancePatch =
        inferredMode && resume.globalSettings?.complianceMode !== inferredMode
          ? buildRegionalCompliancePatch(resume, inferredMode)
          : null;
      updateResume(resumeId, {
        templateId,
        globalSettings: {
          ...resume.globalSettings,
          ...(compliancePatch?.globalSettings ?? {}),
          themeColor: selectedColor || template.colorScheme.primary,
          sectionSpacing: template.spacing.sectionGap,
          paragraphSpacing: template.spacing.itemGap,
          pagePadding: template.spacing.contentPadding,
        },
        basic: {
          ...resume.basic,
          ...(compliancePatch?.basic ?? {}),
          layout: template.basic.layout,
        },
      });
    }

    router.push({ to: "/app/workbench/$id", params: { id: resumeId } });
  };

  return (
    <ScrollArea className="h-[calc(100vh-2rem)] w-full">
      <div className="w-full max-w-[1600px] mx-auto py-8 px-4 sm:px-6">
        <div className="flex flex-col space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-black/[0.08] pb-5">
            <h2 className="font-serif text-3xl font-normal tracking-tight text-craft-ink">{t("title")}</h2>

            <div className="flex items-center gap-2 self-start sm:self-auto overflow-x-auto p-1">
              {PRESET_COLORS.map((color) => (
                <button
                  key={color.name}
                  type="button"
                  onClick={() => setSelectedColor(color.value)}
                  className={cn(
                    "relative h-7 rounded flex items-center justify-center shrink-0 transition-colors",
                    color.value ? "w-7" : "min-w-7 w-auto",
                    selectedColor === color.value
                      ? "ring-1 ring-foreground ring-offset-2 ring-offset-background"
                      : "opacity-80 hover:opacity-100"
                  )}
                  title={color.name === "default" ? t("defaultColor") : color.name}
                >
                  {color.value ? (
                    <div
                      className="w-full h-full rounded border border-black/15 dark:border-white/15"
                      style={{ backgroundColor: color.value }}
                    />
                  ) : (
                    <div className="w-full h-full rounded bg-muted border border-border flex items-center justify-center px-1.5">
                      <span className="text-[10px] text-muted-foreground font-medium tracking-tighter whitespace-nowrap">
                        {t("defaultColorShort")}
                      </span>
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 border-b border-border">
            {(["all", "general", "jp", "de", "fr"] as const).map((filterKey) => {
              const active = regionFilter === filterKey;
              return (
                <button
                  key={filterKey}
                  type="button"
                  onClick={() => setRegionFilter(filterKey)}
                  className={cn(
                    "pb-2.5 -mb-px text-sm border-b-2 transition-colors",
                    active
                      ? "border-foreground text-foreground font-medium"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  )}
                >
                  {t(`regions.${filterKey}`)}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {templates.map((template, index) => {
              const templateKey = getTemplateKey(template.id);
              const regionalBase = getSampleResumeForTemplateAndLocale(template.id, locale);
              return (
                <TemplateCardItem
                  key={template.id}
                  index={index}
                  locale={locale}
                  template={template}
                  templateName={t(`${templateKey}.name`)}
                  templateDescription={t(`${templateKey}.description`)}
                  baseData={regionalBase}
                  selectedColor={selectedColor}
                  snapshotSrc={thumbnailMap[template.id] || snapshotMap[template.id]}
                  srcSet={srcSetMap[template.id]}
                  placeholderSrc={placeholderMap[template.id]}
                  onPreview={() => { setSourceId(""); setPreviewTemplate(template.id); }}
                  onUseTemplate={() => handleCreateResume(template.id)}
                  previewLabel={t("preview")}
                  useTemplateLabel={t("useTemplate")}
                />
              );
            })}
          </div>

          <Dialog
            open={!!previewTemplate}
            onOpenChange={(open) => {
              if (!open) setPreviewTemplate(null);
            }}
          >
            {activePreviewTemplate && (() => {
              const modalPreviewData = buildTemplatePreviewData(
                source ?? getSampleResumeForTemplateAndLocale(activePreviewTemplate.id, locale),
                activePreviewTemplate,
                selectedColor,
                "preview-mock-id-large"
              );
              const modalPaper = getPaperDimensions(
                normalizePageSize(modalPreviewData.globalSettings?.pageSize)
              );
              const modalScale = PREVIEW_MODAL_WIDTH_PX / modalPaper.widthPx;
              const modalHeightPx = Math.round(
                PREVIEW_MODAL_WIDTH_PX * (modalPaper.heightMm / modalPaper.widthMm)
              );
              const modalLang = resolveResumeLang({
                locale,
                templateId: activePreviewTemplate.id,
                complianceMode: modalPreviewData.globalSettings?.complianceMode,
              });
              return (
              <DialogContent className="max-w-[680px] max-h-[90dvh] p-0 overflow-y-auto border border-black/[0.08] shadow-[0_32px_64px_-24px_rgba(0,0,0,0.28)] rounded-3xl bg-white">
                <div className="flex flex-col">
                  <div className="border-b border-border px-5 py-4">
                    <DialogTitle className="text-lg font-medium">
                      {t(`${getTemplateKey(activePreviewTemplate.id)}.name`)}
                    </DialogTitle>
                    {Object.keys(resumes).length > 0 && <label className="mt-2 flex items-center gap-2 text-sm">
                      {t("previewContent")}
                      <select className="min-w-0 max-w-[65%] rounded border border-border bg-background p-1" value={sourceId} onChange={e => setSourceId(e.target.value)}>
                        <option value="">{t("sampleResume")}</option>
                        {Object.values(resumes).map(resume => <option key={resume.id} value={resume.id}>{resume.title}</option>)}
                      </select>
                    </label>}

                  </div>
                  <div className="overflow-hidden flex items-center justify-center bg-canvas py-8 pointer-events-none">
                    <div
                      className="relative bg-white shadow-[0_1px_2px_rgb(0_0_0/0.06),0_8px_24px_-12px_rgb(0_0_0/0.12)] overflow-hidden"
                      style={{ width: `${PREVIEW_MODAL_WIDTH_PX}px`, height: `${modalHeightPx}px` }}
                    >
                      <div
                        className="resume-preview absolute top-0 left-0 bg-white"
                        lang={modalLang}
                        style={{
                          width: `${modalPaper.widthMm}mm`,
                          height: `${modalPaper.heightMm}mm`,
                          transform: `scale(${modalScale})`,
                          transformOrigin: "top left",
                          padding: `${activePreviewTemplate.spacing.contentPadding}px`,
                          fontFamily: normalizeFontFamily(
                            modalPreviewData.globalSettings?.fontFamily,
                            modalLang
                          ),
                        }}
                      >
                        <ResumeTemplateComponent
                          data={modalPreviewData}
                          template={activePreviewTemplate}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="p-4 border-t border-border flex justify-center bg-background">
                    <Button
                      className="w-full rounded"
                      onClick={() => {
                        const templateId = activePreviewTemplate.id;
                        setPreviewTemplate(null);
                        handleCreateResume(templateId, source?.id);
                      }}
                    >
                      {source ? t("createCopyWithTemplate") : t("useTemplate")}
                    </Button>
                  </div>
                </div>
              </DialogContent>
              );
            })()}
          </Dialog>
        </div>
      </div>
    </ScrollArea>
  );
};

export const runtime = "edge";

export default TemplatesPage;
