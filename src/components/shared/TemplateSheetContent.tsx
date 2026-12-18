import { ImageIcon } from "lucide-react";
import { useTranslations, useLocale } from "@/i18n/compat/client";
import {
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet-no-overlay";
import { cn } from "@/lib/utils";
import { DEFAULT_TEMPLATES } from "@/config";
import { useResumeStore } from "@/store/useResumeStore";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useTemplateSnapshots } from "@/hooks/useTemplateSnapshots";
import { useRegionalCompliance } from "@/hooks/useRegionalCompliance";
import { getPrioritizedTemplates, getTemplateI18nKey } from "@/lib/regionalCompliance";
import { preloadTemplateComponent } from "@/components/templates/loader";

type TemplateItem = (typeof DEFAULT_TEMPLATES)[number];

interface TemplatePreviewProps {
  template: TemplateItem;
  isActive: boolean;
  showAtsBadge?: boolean;
  snapshotSrc: string | null;
  thumbnailSrc: string | null;
  srcSet?: string;
  placeholderSrc: string | null;
  onSelect: (templateId: string) => void;
}

const TemplatePreview = ({
  template,
  templateName,
  isActive,
  showAtsBadge,
  snapshotSrc,
  thumbnailSrc,
  srcSet,
  placeholderSrc,
  onSelect,
}: TemplatePreviewProps & { templateName: string }) => {
  const displaySrc = thumbnailSrc || snapshotSrc;
  return (
    <button
      onPointerEnter={() => void preloadTemplateComponent(template.layout)}
      onFocus={() => void preloadTemplateComponent(template.layout)}
      onClick={() => onSelect(template.id)}
      className="group flex flex-col text-left"
    >
      <div
        className={cn(
          "relative aspect-[210/297] w-full overflow-hidden rounded bg-canvas p-1.5 transition-colors",
          isActive
            ? "border-[1.5px] border-foreground"
            : "border border-border group-hover:border-foreground/60"
        )}
      >
        {isActive && (
          <span
            aria-hidden="true"
            className="absolute top-2 right-2 z-20 h-2 w-2 rounded-full bg-focusAccent"
          />
        )}
        {template.region && (
          <span className="absolute top-2 left-2 z-10 rounded-sm border border-border bg-background/95 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            {template.region.toUpperCase()}
          </span>
        )}
        {!template.region && showAtsBadge && template.atsFriendly && (
          <span className="absolute top-2 left-2 z-10 rounded-sm border border-border bg-background/95 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            ATS
          </span>
        )}
        <div
          className="relative h-full w-full overflow-hidden bg-white shadow-[0_1px_2px_rgb(0_0_0/0.06)]"
          style={
            placeholderSrc
              ? {
                  backgroundImage: `url(${placeholderSrc})`,
                  backgroundSize: "cover",
                  backgroundPosition: "top",
                }
              : undefined
          }
        >
          {displaySrc ? (
            <img
              src={displaySrc}
              srcSet={srcSet}
              sizes="(max-width: 640px) 45vw, 180px"
              alt={templateName}
              className="h-full w-full object-cover object-top"
              loading="lazy"
              decoding="async"
              draggable={false}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-muted px-3 text-muted-foreground">
              <ImageIcon className="h-6 w-6 opacity-60" />
              <span className="text-center text-xs font-medium leading-snug">
                {templateName}
              </span>
            </div>
          )}
        </div>
      </div>
      <span
        className={cn(
          "mt-1.5 truncate text-xs",
          isActive ? "font-medium text-foreground" : "text-muted-foreground group-hover:text-foreground"
        )}
      >
        {templateName}
      </span>
    </button>
  );
};

export default function TemplateSheetContent() {
  const t = useTranslations("templates");
  const tDashTemplates = useTranslations("dashboard.templates");
  const locale = useLocale();
  const templateId = useResumeStore((state) => state.activeResume?.templateId);
  const setTemplate = useResumeStore((state) => state.setTemplate);
  const { mode } = useRegionalCompliance();
  const { snapshotMap, thumbnailMap, srcSetMap, placeholderMap } =
    useTemplateSnapshots(locale, true);

  const orderedTemplates = getPrioritizedTemplates(DEFAULT_TEMPLATES, mode);
  const currentTemplate =
    orderedTemplates.find((template) => template.id === templateId) ||
    orderedTemplates[0];

  return (
    <SheetContent side="left" className="w-1/2 sm:max-w-1/2">
      <SheetHeader>
        <SheetTitle>{t("switchTemplate")}</SheetTitle>
      </SheetHeader>
      <SheetDescription />

      <div className="mt-4 h-[calc(100vh-8rem)]">
        <ScrollArea className="h-full w-full pr-4">
          <div className="grid grid-cols-4 gap-4 pb-8">
            {orderedTemplates.map((template) => {
              const nameKey = getTemplateI18nKey(template.id);
              const templateName = tDashTemplates(`${nameKey}.name`);
              return (
                <TemplatePreview
                  key={template.id}
                  template={template}
                  templateName={templateName}
                  isActive={template.id === currentTemplate.id}
                  showAtsBadge={mode === "us-ats"}
                  snapshotSrc={snapshotMap[template.id]}
                  thumbnailSrc={thumbnailMap[template.id]}
                  srcSet={srcSetMap[template.id]}
                  placeholderSrc={placeholderMap[template.id]}
                  onSelect={setTemplate}
                />
              );
            })}
          </div>
        </ScrollArea>
      </div>
    </SheetContent>
  );
}
