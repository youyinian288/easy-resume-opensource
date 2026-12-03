import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, FilePlus, Sparkles, X } from "lucide-react";
import type { ResumeTemplate } from "@/domain/resume/schema";
import type { Translator } from "@/i18n/LocaleProvider";
import { useLocale, useTranslations } from "@/i18n/LocaleProvider";
import { DEFAULT_TEMPLATES } from "@/features/resume-renderer/catalog";
import { useTemplateSnapshots } from "@/features/dashboard/useTemplateSnapshots";
import { Button } from "@/design-system/Button";
import { Dialog, DialogContent, DialogTitle } from "@/design-system/Dialog";
import { ScrollArea } from "@/design-system/ScrollArea";

type BlankChoice = { id: null; isBlank: true; nameKey: "blankTitle" };
type StyledChoice = ResumeTemplate & { isBlank: false; nameKey: string };
type TemplateChoice = StyledChoice | BlankChoice;

const BLANK_CHOICE: BlankChoice = {
  id: null,
  isBlank: true,
  nameKey: "blankTitle",
};

const TEMPLATE_CHOICES: StyledChoice[] = DEFAULT_TEMPLATES.map((tpl) => ({
  ...tpl,
  isBlank: false,
  nameKey: tpl.id === "left-right" ? "leftRight" : tpl.id,
}));

function TemplatePoster({
  choice,
  t,
  src,
  srcSet,
  sizes,
  placeholder,
  eager = false,
}: {
  choice: TemplateChoice;
  t: Translator;
  src?: string | null;
  srcSet?: string;
  sizes?: string;
  placeholder?: string | null;
  eager?: boolean;
}) {
  if (choice.isBlank) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-gray-50 dark:bg-secondary/50">
        <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-white text-gray-400 shadow-sm transition-colors group-hover:text-primary dark:bg-secondary">
          <FilePlus className="h-12 w-12" />
        </div>
        <span className="text-2xl font-bold text-gray-700 transition-colors group-hover:text-primary dark:text-foreground">
          {t("dashboard.resumes.createDialog.blankTitle")}
        </span>
        <p className="mt-4 px-8 text-center text-base leading-relaxed text-gray-500 dark:text-muted-foreground">
          {t("dashboard.resumes.createDialog.blankThumbnailDescription")}
        </p>
      </div>
    );
  }

  if (src) {
    return (
      <img
        src={src}
        srcSet={srcSet}
        sizes={sizes}
        alt={t(`dashboard.templates.${choice.nameKey}.name`)}
        className="h-full w-full object-cover object-top"
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        draggable={false}
        style={
          placeholder
            ? {
                backgroundImage: `url(${placeholder})`,
                backgroundSize: "cover",
                backgroundPosition: "top",
              }
            : undefined
        }
      />
    );
  }

  return (
    <div className="flex h-full w-full flex-col items-center justify-center bg-gray-50 dark:bg-secondary/50">
      <span className="text-lg font-semibold text-gray-700 dark:text-foreground">
        {t(`dashboard.templates.${choice.nameKey}.name`)}
      </span>
    </div>
  );
}

export interface NewResumeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (templateId: string | null) => void;
}

export function NewResumeDialog({
  open,
  onOpenChange,
  onCreate,
}: NewResumeDialogProps) {
  const t = useTranslations();
  const locale = useLocale();
  const { snapshotMap, thumbnailMap, srcSetMap, placeholderMap } =
    useTemplateSnapshots(locale, open);
  const [focused, setFocused] = useState<TemplateChoice | null>(null);

  useEffect(() => {
    if (!open) {
      const timer = window.setTimeout(() => setFocused(null), 300);
      return () => window.clearTimeout(timer);
    }
  }, [open]);

  const confirmChoice = (choice: TemplateChoice) => {
    onCreate(choice.id);
    setFocused(null);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideClose
        className="flex h-[90vh] w-[95vw] max-w-[1100px] flex-col overflow-hidden rounded-[2rem] border-white/20 bg-white/95 p-0 shadow-2xl backdrop-blur-2xl dark:border-border dark:bg-popover sm:h-[85vh]"
      >
        <DialogTitle className="sr-only">
          {t("dashboard.resumes.createDialog.title")}
        </DialogTitle>

        <div className="relative flex h-full min-h-0 w-full flex-col">
          <div className="z-10 flex flex-none items-center justify-between px-8 py-6">
            <div className="flex items-center text-3xl font-extrabold tracking-tight text-foreground">
              {t("dashboard.resumes.createDialog.title")}
            </div>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label={t("common.cancel")}
              className="-mr-2 rounded-full p-2 transition-colors hover:bg-gray-100 dark:hover:bg-secondary"
            >
              <X className="h-6 w-6 text-gray-400" />
            </button>
          </div>

          <div className="relative min-h-0 w-full flex-1">
            <ScrollArea className="h-full w-full">
              <div className="mx-auto max-w-7xl space-y-7 px-8 pb-10">
                <section>
                  <div className="mb-3 flex items-center">
                    <h4 className="text-base font-bold text-gray-900 dark:text-foreground sm:text-lg">
                      {t("dashboard.resumes.createDialog.startFromBlank")}
                    </h4>
                    <div className="ml-4 h-px flex-1 bg-gray-200 dark:bg-secondary" />
                  </div>
                  <motion.div
                    layoutId="card-container-blank"
                    onClick={() => confirmChoice(BLANK_CHOICE)}
                    className="group flex cursor-pointer items-center gap-4 rounded-xl border border-gray-200/60 bg-gray-50/50 p-3.5 shadow-sm transition-colors hover:border-primary/50 hover:bg-white dark:border-border/60 dark:bg-card/50 dark:hover:border-primary/50 dark:hover:bg-card sm:rounded-2xl sm:p-4"
                  >
                    <motion.div
                      layoutId="card-image-blank"
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gray-100 bg-white shadow-inner dark:border-input dark:bg-secondary sm:h-12 sm:w-12"
                    >
                      <FilePlus className="h-5 w-5 text-gray-400 transition-colors group-hover:text-primary sm:h-6 sm:w-6" />
                    </motion.div>

                    <div className="min-w-0 flex-1 text-left">
                      <motion.div
                        layoutId="card-title-blank"
                        className="inline-block"
                      >
                        <h5 className="mb-0.5 text-base font-bold text-gray-900 transition-colors group-hover:text-primary dark:text-foreground">
                          {t("dashboard.resumes.createDialog.blankTitle")}
                        </h5>
                      </motion.div>
                      <p className="line-clamp-1 text-xs leading-normal text-gray-500 dark:text-muted-foreground sm:text-sm">
                        {t("dashboard.resumes.createDialog.blankCardDescription")}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center text-xs font-medium text-primary sm:text-sm">
                      {t("dashboard.resumes.createDialog.createNow")}
                      <ChevronLeft className="ml-1 h-3.5 w-3.5 rotate-180 sm:h-4 sm:w-4" />
                    </div>
                  </motion.div>
                </section>

                <section>
                  <div className="mb-4 flex items-center">
                    <h4 className="text-base font-bold text-gray-900 dark:text-foreground sm:text-lg">
                      {t("dashboard.resumes.createDialog.startFromTemplate")}
                    </h4>
                    <div className="ml-4 h-px flex-1 bg-gray-200 dark:bg-secondary" />
                  </div>
                  <div className="grid grid-cols-2 gap-6 hover:!shadow-none sm:grid-cols-3 sm:gap-8 lg:grid-cols-4 xl:grid-cols-5">
                    {TEMPLATE_CHOICES.map((tpl, idx) => (
                      <motion.div
                        key={tpl.id}
                        layoutId={`card-container-${tpl.id}`}
                        onClick={() => setFocused(tpl)}
                        className="group flex cursor-pointer flex-col"
                      >
                        <motion.div
                          layoutId={`card-image-${tpl.id}`}
                          className="relative aspect-[210/297] overflow-hidden rounded-2xl border border-gray-200/60 bg-white shadow-sm transition-all duration-300 group-hover:border-primary/50 group-hover:shadow-xl dark:border-border/60 dark:bg-card dark:group-hover:border-primary/50"
                        >
                          <TemplatePoster
                            choice={tpl}
                            t={t}
                            src={thumbnailMap[tpl.id] || snapshotMap[tpl.id]}
                            srcSet={srcSetMap[tpl.id]}
                            sizes="(max-width: 640px) 44vw, (max-width: 1024px) 28vw, 200px"
                            placeholder={placeholderMap[tpl.id]}
                            eager={idx < 5}
                          />
                          <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-black/5 dark:ring-white/5" />
                          <div className="absolute inset-0 bg-gradient-to-t from-gray-900/40 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                        </motion.div>

                        <motion.div
                          layoutId={`card-title-${tpl.id}`}
                          className="mt-4 flex items-center justify-center"
                        >
                          <span className="text-[15px] font-semibold text-gray-700 transition-colors group-hover:text-primary dark:text-foreground">
                            {t(`dashboard.templates.${tpl.nameKey}.name`)}
                          </span>
                        </motion.div>
                      </motion.div>
                    ))}
                  </div>
                </section>
              </div>
            </ScrollArea>
          </div>

          <AnimatePresence>
            {focused && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
                className="fixed inset-0 z-50 flex flex-col overflow-hidden rounded-[2rem] bg-white dark:bg-popover sm:flex-row"
              >
                <div className="relative flex h-full flex-1 flex-col items-center justify-center overflow-hidden bg-gray-50 p-8 dark:bg-background sm:p-12">
                  <div className="absolute left-0 top-0 z-20 flex w-full justify-start p-6">
                    <button
                      type="button"
                      onClick={() => setFocused(null)}
                      className="rounded-full p-2 transition-colors hover:bg-white/80 dark:hover:bg-secondary/80"
                      aria-label={t("dashboard.resumes.createDialog.backToGrid")}
                    >
                      <ChevronLeft className="h-5 w-5 text-gray-500 hover:text-primary dark:text-muted-foreground" />
                    </button>
                  </div>

                  <motion.div
                    layoutId={`card-container-${focused.id || "blank"}`}
                    className="flex min-h-0 w-full flex-1 flex-col items-center justify-center p-2"
                  >
                    <motion.div
                      layoutId={`card-image-${focused.id || "blank"}`}
                      className="aspect-[210/297] overflow-hidden rounded-xl bg-white shadow-2xl shadow-black/10 ring-1 ring-black/5 dark:shadow-black/40 dark:ring-white/10"
                      style={{
                        maxHeight: "100%",
                        maxWidth: "100%",
                        height: "100%",
                        width: "auto",
                      }}
                    >
                      <TemplatePoster
                        choice={focused}
                        t={t}
                        src={focused.isBlank ? null : snapshotMap[focused.id]}
                        placeholder={
                          focused.isBlank ? null : placeholderMap[focused.id]
                        }
                        eager
                      />
                    </motion.div>
                  </motion.div>
                </div>

                <div className="relative z-10 flex h-full w-full flex-col border-l border-gray-100 bg-white shadow-[-10px_0_30px_-15px_rgba(0,0,0,0.05)] dark:border-border dark:bg-popover sm:w-[400px]">
                  <div className="flex flex-1 flex-col justify-center p-10">
                    <motion.div
                      layoutId={`card-title-${focused.id || "blank"}`}
                      className="inline-block"
                    >
                      <h3 className="mb-4 text-4xl font-black tracking-tight text-gray-900 dark:text-foreground">
                        {focused.isBlank
                          ? t("dashboard.resumes.createDialog.blankTitle")
                          : t(`dashboard.templates.${focused.nameKey}.name`)}
                      </h3>
                    </motion.div>

                    <div className="mb-6 h-1.5 w-12 rounded-full bg-primary" />

                    <p className="mb-10 text-lg font-medium leading-relaxed text-gray-600 dark:text-muted-foreground">
                      {focused.isBlank
                        ? t(
                            "dashboard.resumes.createDialog.blankPreviewDescription",
                          )
                        : t(
                            `dashboard.templates.${focused.nameKey}.description`,
                          )}
                    </p>

                    <Button
                      size="lg"
                      className="h-14 w-full rounded-xl bg-primary text-lg font-bold text-primary-foreground shadow-lg shadow-primary/25 transition-colors hover:bg-primary/90"
                      onClick={() => confirmChoice(focused)}
                    >
                      {t("dashboard.resumes.createDialog.useThisTemplate")}
                      <Sparkles className="ml-2 h-5 w-5 opacity-70" />
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </DialogContent>
    </Dialog>
  );
}
