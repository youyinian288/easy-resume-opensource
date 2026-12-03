import { useState } from "react";
import { motion } from "framer-motion";
import { ImageIcon, Layout, PanelsLeftBottom } from "lucide-react";
import { ScrollArea } from "@/design-system/ScrollArea";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/design-system/Sheet";
import { DEFAULT_TEMPLATES } from "@/config";
import { useResumeStore } from "@/domain/resume/workspaceStore";
import { useTemplateSnapshots } from "@/features/dashboard/useTemplateSnapshots";
import { useLocale, useTranslations } from "@/i18n/LocaleProvider";
import { cn } from "@/shared/utils/formatters";

type TemplateEntry = (typeof DEFAULT_TEMPLATES)[number];

interface TemplateThumbnailCardProps {
  template: TemplateEntry;
  selected: boolean;
  snapshotUrl: string | null;
  thumbnailUrl: string | null;
  srcSet?: string;
  placeholderUrl: string | null;
  onSelect: (templateId: string) => void;
}

function TemplateThumbnailCard({
  template,
  selected,
  snapshotUrl,
  thumbnailUrl,
  srcSet,
  placeholderUrl,
  onSelect,
}: TemplateThumbnailCardProps) {
  const imageSrc = thumbnailUrl || snapshotUrl;

  return (
    <button
      onClick={() => onSelect(template.id)}
      className={cn(
        "group relative overflow-hidden rounded-lg border-2 text-left transition-all duration-200 hover:scale-[1.02]",
        selected
          ? "border-primary shadow-lg dark:border-primary dark:shadow-black/30"
          : "border-gray-100 hover:border-gray-200 dark:border-border dark:hover:border-input"
      )}
    >
      <div
        className="relative aspect-[210/297] w-full overflow-hidden bg-gray-50 dark:bg-card"
        style={
          placeholderUrl
            ? {
                backgroundImage: `url(${placeholderUrl})`,
                backgroundSize: "cover",
                backgroundPosition: "top",
              }
            : undefined
        }
      >
        {imageSrc ? (
          <img
            src={imageSrc}
            srcSet={srcSet}
            sizes="(max-width: 640px) 45vw, 180px"
            alt={template.name}
            className="h-full w-full object-cover object-top"
            loading="lazy"
            decoding="async"
            draggable={false}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-gray-50 to-gray-100 text-gray-500 dark:from-card dark:to-background dark:text-muted-foreground">
            <ImageIcon className="h-8 w-8" />
            <span className="px-4 text-center text-sm font-medium">
              {template.name}
            </span>
          </div>
        )}
      </div>

      {selected && (
        <motion.div
          layoutId="template-selected"
          className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/10 dark:bg-black/40"
        >
          <Layout className="h-8 w-8 text-primary shadow-sm" />
        </motion.div>
      )}
    </button>
  );
}

export default function TemplatePickerSheet() {
  const t = useTranslations("templates");
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [warmed, setWarmed] = useState(false);

  const activeTemplateId = useResumeStore(
    (state) => state.activeResume?.templateId
  );
  const setTemplate = useResumeStore((state) => state.setTemplate);
  const { snapshotMap, thumbnailMap, srcSetMap, placeholderMap } =
    useTemplateSnapshots(locale, open || warmed);

  const activeTemplate =
    DEFAULT_TEMPLATES.find((tpl) => tpl.id === activeTemplateId) ??
    DEFAULT_TEMPLATES[0];

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <PanelsLeftBottom size={20} onPointerEnter={() => setWarmed(true)} />
      </SheetTrigger>
      <SheetContent overlay={false} side="left" className="w-1/2 sm:max-w-1/2">
        <SheetHeader>
          <SheetTitle>{t("switchTemplate")}</SheetTitle>
        </SheetHeader>
        <SheetDescription />

        <div className="mt-4 h-[calc(100vh-8rem)]">
          <ScrollArea className="h-full w-full pr-4">
            <div className="grid grid-cols-4 gap-4 pb-8">
              {DEFAULT_TEMPLATES.map((template) => (
                <TemplateThumbnailCard
                  key={template.id}
                  template={template}
                  selected={template.id === activeTemplate.id}
                  snapshotUrl={snapshotMap[template.id]}
                  thumbnailUrl={thumbnailMap[template.id]}
                  srcSet={srcSetMap[template.id]}
                  placeholderUrl={placeholderMap[template.id]}
                  onSelect={setTemplate}
                />
              ))}
            </div>
          </ScrollArea>
        </div>
      </SheetContent>
    </Sheet>
  );
}
