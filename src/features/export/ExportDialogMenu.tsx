import React, { useState } from "react";
import { ChevronDown, Download, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/design-system/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/design-system/Dialog";
import { DEFAULT_TEMPLATES } from "@/config";
import { useResumeStore } from "@/domain/resume/workspaceStore";
import {
  ImageGlassIcon,
  JsonGlassIcon,
  MarkdownGlassIcon,
  PdfGlassIcon,
  PrintGlassIcon,
  type ExportIconProps,
} from "@/features/export/ExportOptionIcons";
import { normalizePageSize } from "@/features/export/paperMetrics";
import {
  downloadBlob,
  exportResumeAsJson,
  exportResumeAsMarkdown,
  exportToLongPageImage,
  exportToLongPagePdf,
  getSafeFileName,
} from "@/features/export/pdfCaptureService";
import { exportResumeToBrowserPrint } from "@/features/export/printService";
import { useLocale, useTranslations } from "@/i18n/LocaleProvider";
import { cn } from "@/shared/utils/formatters";
import type { ResumePageSize } from "@/types/resume";

type ExportActionKey =
  | "pdf"
  | "longPdf"
  | "longImage"
  | "print"
  | "json"
  | "markdown";

interface ExportActionDescriptor {
  key: ExportActionKey;
  icon: React.ComponentType<ExportIconProps>;
  titleKey: string;
  descKey: string;
  bgGradient: string;
  hoverBorder: string;
  onExecute: () => void | Promise<void>;
}

interface ExportActionCardProps {
  icon: React.ComponentType<ExportIconProps>;
  title: string;
  description: string;
  onClick: () => void;
  busy: boolean;
  disabled: boolean;
  bgGradient: string;
  hoverBorder: string;
}

function ExportActionCard({
  icon: Icon,
  title,
  description,
  onClick,
  busy,
  disabled,
  bgGradient,
  hoverBorder,
}: ExportActionCardProps) {
  const locked = busy || disabled;

  return (
    <button
      type="button"
      disabled={locked}
      onClick={onClick}
      className={cn(
        "group relative flex min-h-[130px] flex-col justify-center overflow-hidden rounded-3xl border border-border/50 bg-card p-6 pl-[136px] text-left text-card-foreground shadow-sm transition-all duration-500",
        locked
          ? "cursor-not-allowed opacity-70"
          : cn(
              "cursor-pointer hover:-translate-y-1 hover:bg-muted/10 hover:shadow-2xl active:scale-[0.98]",
              hoverBorder
            )
      )}
    >
      <div className="pointer-events-none absolute inset-0 rounded-3xl opacity-0 mix-blend-overlay ring-1 ring-inset ring-white/10 transition-opacity duration-500 group-hover:opacity-100" />
      <div
        className={cn(
          "pointer-events-none absolute inset-0 bg-gradient-to-r to-transparent transition-opacity duration-500",
          locked ? "opacity-50" : "opacity-0 group-hover:opacity-100",
          bgGradient
        )}
      />
      <div
        className={cn(
          "pointer-events-none absolute left-6 top-1/2 h-24 w-24 -translate-y-1/2 drop-shadow-xl transition-transform duration-500 will-change-transform",
          locked
            ? "-rotate-6 scale-[1.05] opacity-80"
            : "-rotate-6 group-hover:-rotate-3 group-hover:scale-[1.1]"
        )}
      >
        <Icon className="h-full w-full object-contain" isLoading={busy} />
      </div>
      <div className="pointer-events-none relative z-10 flex flex-col">
        <h3 className="mb-1.5 text-[17px] font-semibold tracking-tight text-foreground/90 transition-colors">
          {title}
        </h3>
        <p className="line-clamp-3 text-[13px] leading-relaxed text-muted-foreground/75 transition-colors group-hover:text-muted-foreground/90">
          {description}
        </p>
      </div>
    </button>
  );
}

export default function ExportDialogMenu({
  children,
}: {
  children?: React.ReactNode;
}) {
  const t = useTranslations("pdfExport");
  const tBasicField = useTranslations("workbench.basicPanel.basicFields");
  const locale = useLocale();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [activeJob, setActiveJob] = useState<ExportActionKey | null>(null);

  const title = useResumeStore((state) => state.activeResume?.title);
  const pagePadding = useResumeStore(
    (state) => state.activeResume?.globalSettings?.pagePadding || 0
  );
  const fontFamily = useResumeStore(
    (state) => state.activeResume?.globalSettings?.fontFamily
  );
  const pageSize = useResumeStore((state) =>
    normalizePageSize(state.activeResume?.globalSettings?.pageSize)
  );
  const updateGlobalSettings = useResumeStore(
    (state) => state.updateGlobalSettings
  );

  const anyExportBusy = activeJob !== null;

  const loadingMessage =
    activeJob === "json"
      ? t("button.exportingJson")
      : activeJob === "markdown"
        ? t("button.exportingMarkdown")
        : activeJob
          ? t("button.exporting")
          : "";

  const handlePageSizeSelect = (nextSize: ResumePageSize) => {
    if (nextSize !== pageSize) {
      updateGlobalSettings({ pageSize: nextSize });
    }
  };

  const runVectorOrTemplatePdf = async () => {
    const resume = useResumeStore.getState().activeResume;
    if (!resume) return;
    const size = normalizePageSize(resume.globalSettings?.pageSize);
    setActiveJob("pdf");

    try {
      const template =
        DEFAULT_TEMPLATES.find((item) => item.id === resume.templateId) ??
        DEFAULT_TEMPLATES[0];

      const pdfBlob =
        template.layout === "classic"
          ? await (await import("@/pdf/classic")).createClassicPdf(
              resume,
              locale,
              tBasicField
            )
          : await (await import("@/pdf/template")).createTemplatePdf(
              "resume-preview",
              pagePadding,
              fontFamily,
              size
            );

      downloadBlob(pdfBlob, `${getSafeFileName(resume.title)}.pdf`, 60_000);
      toast.success(t("toast.success"));
    } catch (err) {
      console.error("Local PDF export failed:", err);
      toast.error(t("toast.error"));
    } finally {
      setActiveJob(null);
    }
  };

  const runPrint = async () => {
    const node = document.getElementById("resume-preview");
    if (!node) {
      console.error("Resume content not found");
      return;
    }

    setActiveJob("print");
    try {
      await exportResumeToBrowserPrint(node, pagePadding, fontFamily, pageSize);
    } finally {
      setActiveJob(null);
    }
  };

  const actions: ExportActionDescriptor[] = [
    {
      key: "pdf",
      icon: PdfGlassIcon,
      titleKey: "button.exportPdf",
      descKey: "modal.pdfDesc",
      bgGradient: "from-emerald-500/10",
      hoverBorder: "hover:border-emerald-500/40",
      onExecute: runVectorOrTemplatePdf,
    },
    {
      key: "longPdf",
      icon: PdfGlassIcon,
      titleKey: "button.exportLongPagePdf",
      descKey: "modal.longPagePdfDesc",
      bgGradient: "from-violet-500/10 dark:from-violet-500/20",
      hoverBorder: "hover:border-violet-500/40 hover:ring-1 hover:ring-violet-500/20",
      onExecute: () =>
        exportToLongPagePdf({
          elementId: "resume-preview",
          title: title || "resume",
          pagePadding,
          fontFamily,
          pageSize,
          onStart: () => setActiveJob("longPdf"),
          onEnd: () => setActiveJob(null),
          successMessage: t("toast.success"),
          errorMessage: t("toast.error"),
        }),
    },
    {
      key: "longImage",
      icon: ImageGlassIcon,
      titleKey: "button.exportLongPageImage",
      descKey: "modal.longPageImageDesc",
      bgGradient: "from-teal-500/10 dark:from-teal-500/20",
      hoverBorder: "hover:border-teal-500/40 hover:ring-1 hover:ring-teal-500/20",
      onExecute: () =>
        exportToLongPageImage({
          elementId: "resume-preview",
          title: title || "resume",
          pagePadding,
          fontFamily,
          pageSize,
          onStart: () => setActiveJob("longImage"),
          onEnd: () => setActiveJob(null),
          successMessage: t("toast.imageSuccess"),
          errorMessage: t("toast.imageError"),
        }),
    },
    {
      key: "print",
      icon: PrintGlassIcon,
      titleKey: "button.print",
      descKey: "modal.printDesc",
      bgGradient: "from-sky-500/10 dark:from-sky-500/20",
      hoverBorder: "hover:border-sky-500/40 hover:ring-1 hover:ring-sky-500/20",
      onExecute: runPrint,
    },
    {
      key: "json",
      icon: JsonGlassIcon,
      titleKey: "button.exportJson",
      descKey: "modal.jsonDesc",
      bgGradient: "from-amber-500/10 dark:from-amber-500/20",
      hoverBorder: "hover:border-amber-500/40 hover:ring-1 hover:ring-amber-500/20",
      onExecute: () =>
        exportResumeAsJson({
          resume: useResumeStore.getState().activeResume,
          title,
          onStart: () => setActiveJob("json"),
          onEnd: () => setActiveJob(null),
          successMessage: t("toast.jsonSuccess"),
          errorMessage: t("toast.jsonError"),
        }),
    },
    {
      key: "markdown",
      icon: MarkdownGlassIcon,
      titleKey: "button.exportMarkdown",
      descKey: "modal.markdownDesc",
      bgGradient: "from-indigo-500/10 dark:from-indigo-500/20",
      hoverBorder: "hover:border-indigo-500/40 hover:ring-1 hover:ring-indigo-500/20",
      onExecute: () =>
        exportResumeAsMarkdown({
          resume: useResumeStore.getState().activeResume,
          title,
          onStart: () => setActiveJob("markdown"),
          onEnd: () => setActiveJob(null),
          successMessage: t("toast.markdownSuccess"),
          errorMessage: t("toast.markdownError"),
          markdownOptions: {
            locale,
            basicFieldLabels: {
              name: tBasicField("name"),
              title: tBasicField("title"),
              employementStatus: tBasicField("employementStatus"),
              birthDate: tBasicField("birthDate"),
              email: tBasicField("email"),
              phone: tBasicField("phone"),
              location: tBasicField("location"),
            },
          },
        }),
    },
  ];

  return (
    <Dialog
      open={dialogOpen}
      onOpenChange={(open) => {
        if (anyExportBusy) return;
        setDialogOpen(open);
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("resume-export-dialog-change", {
              detail: { open },
            })
          );
        }
      }}
    >
      <DialogTrigger asChild>
        {children ?? (
          <Button
            className="flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-all hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-50"
            disabled={anyExportBusy}
          >
            {anyExportBusy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{loadingMessage}</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                <span>{t("button.export")}</span>
                <ChevronDown className="ml-0.5 h-3.5 w-3.5 opacity-60" />
              </>
            )}
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="max-h-[90dvh] max-w-4xl gap-0 overflow-y-auto border border-border/60 bg-background p-0 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.1)] sm:rounded-[2rem]">
        <div className="relative border-b border-border/40 bg-muted/10 p-8 pb-6">
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />

          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <DialogHeader className="gap-2">
              <DialogTitle className="text-2xl font-bold tracking-tight">
                {t("modal.title")}
              </DialogTitle>
              <DialogDescription className="mt-1 text-[15px] text-muted-foreground/80">
                {t("modal.subtitle")}
              </DialogDescription>
            </DialogHeader>

            <div className="flex items-center gap-2 self-start sm:self-center">
              <span className="whitespace-nowrap text-xs font-medium text-muted-foreground">
                {t("modal.pageSizeLabel")}
              </span>
              <div
                role="group"
                aria-label={t("modal.pageSizeLabel")}
                className="inline-flex items-center rounded-xl border border-border/60 bg-background/80 p-1 shadow-xs"
              >
                {(["A4", "LETTER"] as const).map((sizeOption) => {
                  const selected = pageSize === sizeOption;
                  return (
                    <button
                      key={sizeOption}
                      type="button"
                      disabled={anyExportBusy}
                      aria-pressed={selected}
                      onClick={() => handlePageSizeSelect(sizeOption)}
                      className={cn(
                        "rounded-lg px-3 py-1 text-xs font-medium transition-all",
                        selected
                          ? "bg-primary text-primary-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {sizeOption === "A4" ? "A4" : "US Letter"}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-background p-8">
          <div className="relative grid grid-cols-1 gap-5 md:grid-cols-2">
            {actions.map((action) => (
              <ExportActionCard
                key={action.key}
                icon={action.icon}
                title={t(action.titleKey)}
                description={t(action.descKey)}
                busy={activeJob === action.key}
                disabled={anyExportBusy}
                onClick={action.onExecute}
                bgGradient={action.bgGradient}
                hoverBorder={action.hoverBorder}
              />
            ))}
          </div>

          <div className="mt-6 flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-emerald-600 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400 sm:px-4">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <p className="text-[13px] font-medium">{t("modal.privacyNotice")}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
