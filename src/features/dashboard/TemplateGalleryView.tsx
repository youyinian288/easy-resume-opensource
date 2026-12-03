import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import type { ResumeData, ResumeTemplate } from "@/domain/resume/schema";
import { DEFAULT_TEMPLATES } from "@/features/resume-renderer/catalog";
import ResumeDocument from "@/features/resume-renderer/ResumeDocument";
import {
  initialResumeState,
  initialResumeStateEn,
} from "@/config/initialResumeData";
import { useTemplateSnapshots } from "@/features/dashboard/useTemplateSnapshots";
import { useLocale, useTranslations } from "@/i18n/LocaleProvider";
import { useRouter } from "@/shared/utils/navigation";
import { cn } from "@/shared/utils/formatters";
import { useResumeStore } from "@/store/useResumeStore";
import { Button } from "@/design-system/Button";
import { Card, CardContent, CardFooter } from "@/design-system/Card";
import { Dialog, DialogContent, DialogTitle } from "@/design-system/Dialog";
import { ScrollArea } from "@/design-system/ScrollArea";

const A4_PX_WIDTH = 793.700787;
const DIALOG_SCALE = 0.529166667;
const SYSTEM_STACK = "system-ui, sans-serif";
const FEATURED_TEMPLATE_IDS = new Set(["classic", "editorial", "modern"]);

const COLOR_SWATCHES = [
  { name: "default", value: "" },
  { name: "blue", value: "#3b82f6" },
  { name: "green", value: "#10b981" },
  { name: "purple", value: "#8b5cf6" },
  { name: "orange", value: "#f97316" },
  { name: "red", value: "#ef4444" },
  { name: "slate", value: "#475569" },
  { name: "black", value: "#000000" },
] as const;

const templateMessageKey = (id: string) =>
  id === "left-right" ? "leftRight" : id;

function composePreviewDocument(
  source: ResumeData,
  template: ResumeTemplate,
  accentColor: string,
  mockId: string,
): ResumeData {
  return {
    ...source,
    id: mockId,
    templateId: template.id,
    globalSettings: {
      ...source.globalSettings,
      themeColor: accentColor || template.colorScheme.primary,
      sectionSpacing: template.spacing.sectionGap,
      paragraphSpacing: template.spacing.itemGap,
      pagePadding: template.spacing.contentPadding,
    },
    basic: {
      ...source.basic,
      layout: template.basic.layout,
    },
  };
}

interface GalleryCardProps {
  index: number;
  template: ResumeTemplate;
  name: string;
  description: string;
  sampleData: ResumeData;
  accentColor: string;
  snapshotSrc?: string | null;
  srcSet?: string;
  placeholderSrc?: string | null;
  previewLabel: string;
  useLabel: string;
  onPreview: () => void;
  onUse: () => void;
}

function TemplateGalleryCard({
  index,
  template,
  name,
  description,
  sampleData,
  accentColor,
  snapshotSrc,
  srcSet,
  placeholderSrc,
  previewLabel,
  useLabel,
  onPreview,
  onUse,
}: GalleryCardProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.24);
  const showSnapshot = !accentColor && Boolean(snapshotSrc);

  useEffect(() => {
    if (showSnapshot || !frameRef.current) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) {
        setScale(entry.contentRect.width / A4_PX_WIDTH);
      }
    });
    observer.observe(frameRef.current);
    return () => observer.disconnect();
  }, [showSnapshot]);

  const liveData = showSnapshot
    ? null
    : composePreviewDocument(
        sampleData,
        template,
        accentColor,
        `template-preview-${template.id}`,
      );

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.08 }}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
    >
      <Card className="group flex aspect-[210/297] flex-col overflow-hidden border transition-all duration-200 hover:border-primary/40 hover:shadow-lg dark:hover:border-primary/40">
        <CardContent
          className="relative flex-1 cursor-pointer overflow-hidden bg-gray-50 p-0 dark:bg-card"
          onClick={onPreview}
        >
          <div
            ref={frameRef}
            className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden pb-6 transition-transform duration-300 group-hover:scale-[1.02]"
          >
            <div
              className="relative h-full w-full origin-top bg-white"
              style={
                showSnapshot && placeholderSrc
                  ? {
                      backgroundImage: `url(${placeholderSrc})`,
                      backgroundSize: "cover",
                      backgroundPosition: "top",
                    }
                  : undefined
              }
            >
              {showSnapshot && snapshotSrc ? (
                <img
                  src={snapshotSrc}
                  srcSet={srcSet}
                  sizes="(max-width: 640px) 92vw, (max-width: 1280px) 45vw, 380px"
                  alt={name}
                  loading={index < 3 ? "eager" : "lazy"}
                  decoding="async"
                  draggable={false}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <div
                  className="resume-preview absolute left-0 top-0 bg-white"
                  style={{
                    width: "210mm",
                    height: "297mm",
                    transform: `scale(${scale})`,
                    transformOrigin: "top left",
                    padding: `${template.spacing.contentPadding}px`,
                    fontFamily: SYSTEM_STACK,
                  }}
                >
                  <ResumeDocument data={liveData!} template={template} />
                </div>
              )}
            </div>
          </div>

          <div className="pointer-events-none absolute inset-x-0 bottom-0 top-[60%] z-0 bg-gradient-to-t from-white via-white/90 to-transparent dark:from-background dark:via-background/90" />
          <div className="absolute inset-x-0 bottom-0 z-10 flex items-end border-t border-transparent px-4 pb-3 pt-12 transition-colors group-hover:bg-white/50 dark:group-hover:bg-background/50">
            <div className="flex w-full flex-col">
              <span className="truncate text-[15px] font-semibold text-gray-900 drop-shadow-sm dark:text-foreground">
                {name}
              </span>
              <span className="mt-0.5 truncate text-[11px] font-medium text-gray-600 dark:text-foreground/85">
                {description}
              </span>
            </div>
          </div>
        </CardContent>

        <CardFooter className="z-10 border-t border-gray-100 bg-white px-2 pb-2 pt-2 dark:border-border dark:bg-background">
          <div className="grid w-full grid-cols-2 gap-2">
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              transition={{ type: "spring", stiffness: 400, damping: 17 }}
            >
              <Button
                variant="outline"
                size="sm"
                className="w-full text-sm hover:bg-gray-100 dark:border-primary/50 dark:hover:bg-primary/10"
                onClick={(e) => {
                  e.stopPropagation();
                  onPreview();
                }}
              >
                {previewLabel}
              </Button>
            </motion.div>

            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              transition={{ type: "spring", stiffness: 400, damping: 17 }}
            >
              <Button
                size="sm"
                className="w-full text-sm"
                onClick={(e) => {
                  e.stopPropagation();
                  onUse();
                }}
              >
                {useLabel}
              </Button>
            </motion.div>
          </div>
        </CardFooter>
      </Card>
    </motion.div>
  );
}

export const runtime = "edge";

export default function TemplateGalleryView() {
  const t = useTranslations("dashboard.templates");
  const locale = useLocale();
  const router = useRouter();
  const createResume = useResumeStore((s) => s.createResume);
  const resumes = useResumeStore((s) => s.resumes);

  const [previewId, setPreviewId] = useState<string | null>(null);
  const [accentColor, setAccentColor] = useState<string>(COLOR_SWATCHES[0].value);
  const [sourceId, setSourceId] = useState("");
  const [showAll, setShowAll] = useState(false);

  const sampleData = (
    locale === "en" ? initialResumeStateEn : initialResumeState
  ) as ResumeData;
  const visibleTemplates = showAll
    ? DEFAULT_TEMPLATES
    : DEFAULT_TEMPLATES.filter((tpl) => FEATURED_TEMPLATE_IDS.has(tpl.id));
  const { snapshotMap, thumbnailMap, srcSetMap, placeholderMap } =
    useTemplateSnapshots(locale, false);

  const previewTemplate =
    DEFAULT_TEMPLATES.find((tpl) => tpl.id === previewId) ?? null;
  const selectedSource = resumes[sourceId];

  const applyTemplateAndOpen = (templateId: string, cloneSourceId?: string) => {
    const tpl = DEFAULT_TEMPLATES.find((entry) => entry.id === templateId);
    if (!tpl) return;

    const state = useResumeStore.getState();
    const targetId = cloneSourceId
      ? state.duplicateResume(cloneSourceId)
      : createResume(templateId);
    const created = useResumeStore.getState().resumes[targetId];

    if (created) {
      useResumeStore.getState().updateResume(targetId, {
        templateId,
        globalSettings: {
          ...created.globalSettings,
          themeColor: accentColor || tpl.colorScheme.primary,
          sectionSpacing: tpl.spacing.sectionGap,
          paragraphSpacing: tpl.spacing.itemGap,
          pagePadding: tpl.spacing.contentPadding,
        },
        basic: { ...created.basic, layout: tpl.basic.layout },
      });
    }
    router.push({ to: "/app/workbench/$id", params: { id: targetId } });
  };

  return (
    <ScrollArea className="h-[calc(100vh-2rem)] w-full">
      <div className="mx-auto w-full max-w-[1600px] px-4 py-8 sm:px-6">
        <div className="flex flex-col space-y-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <h2 className="text-3xl font-bold tracking-tight">{t("title")}</h2>

            <div className="flex items-center space-x-2 self-start overflow-x-auto rounded-full border border-gray-100 bg-gray-50/50 p-2 backdrop-blur-sm dark:border-border dark:bg-card/50 sm:self-auto">
              {COLOR_SWATCHES.map((swatch) => (
                <button
                  key={swatch.name}
                  type="button"
                  onClick={() => setAccentColor(swatch.value)}
                  title={swatch.name === "default" ? "Default" : swatch.name}
                  className={cn(
                    "relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-transform hover:scale-110",
                    accentColor === swatch.value &&
                      "scale-110 ring-2 ring-primary ring-offset-2 dark:ring-offset-background",
                  )}
                >
                  {swatch.value ? (
                    <div
                      className="h-full w-full rounded-full border border-black/10 shadow-sm dark:border-white/10"
                      style={{ backgroundColor: swatch.value }}
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center rounded-full border border-gray-300 bg-gradient-to-br from-gray-100 to-gray-200 shadow-sm dark:border-input dark:from-secondary dark:to-card">
                      <span className="text-[10px] font-medium tracking-tighter text-gray-500 dark:text-muted-foreground">
                        Tpl
                      </span>
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3">
            {visibleTemplates.map((tpl, idx) => {
              const key = templateMessageKey(tpl.id);
              return (
                <TemplateGalleryCard
                  key={tpl.id}
                  index={idx}
                  template={tpl}
                  name={t(`${key}.name`)}
                  description={t(`${key}.description`)}
                  sampleData={sampleData}
                  accentColor={accentColor}
                  snapshotSrc={thumbnailMap[tpl.id] || snapshotMap[tpl.id]}
                  srcSet={srcSetMap[tpl.id]}
                  placeholderSrc={placeholderMap[tpl.id]}
                  onPreview={() => {
                    setSourceId("");
                    setPreviewId(tpl.id);
                  }}
                  onUse={() => applyTemplateAndOpen(tpl.id)}
                  previewLabel={t("preview")}
                  useLabel={t("useTemplate")}
                />
              );
            })}
          </div>

          <Button
            variant="outline"
            className="self-center"
            onClick={() => setShowAll((prev) => !prev)}
          >
            {showAll
              ? locale === "zh"
                ? "只看精选版式"
                : "Show featured templates"
              : locale === "zh"
                ? "查看全部版式"
                : "View all templates"}
          </Button>

          <Dialog
            open={Boolean(previewId)}
            onOpenChange={(open) => {
              if (!open) setPreviewId(null);
            }}
          >
            {previewTemplate && (
              <DialogContent className="max-h-[90dvh] max-w-[680px] overflow-y-auto rounded-xl border-0 bg-white p-0 shadow-lg dark:bg-card">
                <div className="flex flex-col">
                  <div className="border-b border-gray-100 px-4 py-4 dark:border-border">
                    <DialogTitle className="text-lg font-medium">
                      {t(`${templateMessageKey(previewTemplate.id)}.name`)}
                    </DialogTitle>
                    {Object.keys(resumes).length > 0 && (
                      <label className="mt-2 flex items-center gap-2 text-sm">
                        {locale === "zh" ? "预览内容" : "Preview content"}
                        <select
                          className="max-w-[65%] min-w-0 rounded border bg-background p-1"
                          value={sourceId}
                          onChange={(e) => setSourceId(e.target.value)}
                        >
                          <option value="">
                            {locale === "zh" ? "示例简历" : "Sample résumé"}
                          </option>
                          {Object.values(resumes).map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.title}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                  </div>

                  <div className="pointer-events-none flex items-center justify-center overflow-hidden bg-gray-50 py-8 dark:bg-background">
                    <div
                      className="relative overflow-hidden bg-white shadow-md ring-1 ring-gray-200/50"
                      style={{ width: "420px", height: "594px" }}
                    >
                      <div
                        className="resume-preview absolute left-0 top-0 bg-white"
                        style={{
                          width: "210mm",
                          height: "297mm",
                          transform: `scale(${DIALOG_SCALE})`,
                          transformOrigin: "top left",
                          padding: `${previewTemplate.spacing.contentPadding}px`,
                          fontFamily: SYSTEM_STACK,
                        }}
                      >
                        <ResumeDocument
                          data={composePreviewDocument(
                            selectedSource ?? sampleData,
                            previewTemplate,
                            accentColor,
                            "preview-mock-id-large",
                          )}
                          template={previewTemplate}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-center border-t border-gray-100 p-3 pt-2 dark:border-border">
                    <Button
                      className="w-full"
                      onClick={() => {
                        const chosenId = previewTemplate.id;
                        setPreviewId(null);
                        applyTemplateAndOpen(chosenId, selectedSource?.id);
                      }}
                    >
                      {selectedSource
                        ? locale === "zh"
                          ? "用此版式创建副本"
                          : "Create a copy with this template"
                        : t("useTemplate")}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            )}
          </Dialog>
        </div>
      </div>
    </ScrollArea>
  );
}
