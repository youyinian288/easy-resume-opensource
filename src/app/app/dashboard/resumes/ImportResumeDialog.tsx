import React, { useState } from "react";
import { useLocale, useTranslations } from "@/i18n/compat/client";
import {
  ArrowLeft,
  ArrowUpRight,
  Braces,
  CheckCircle2,
  ChevronRight,
  FileArchive,
  FileCode2,
  FileText,
  FileType2,
  Loader2,
  Smartphone,
} from "lucide-react";
import { toast } from "sonner";
import { HAS_IOS_APP_STORE, IOS_APP_STORE_URL } from "@/config/brand";
import { parseMarkdownToResume } from "@/mcp/resumeTransform";
import type { ResumeData } from "@/types/resume";
import { extractTextFromDocxBuffer, parseRawResumeTextToResume } from "@/utils/docxImport";
import { inspectPdfForAts } from "@/utils/pdfTextExtract";
import {
  inspectAndRestoreResumesFromZipBuffer,
  planZipRestore,
  type ZipDuplicateStrategy,
  type ZipRestoreInspection,
  type ZipRestorePlan,
} from "@/utils/zipBackup";
import { useResumeStore } from "@/store/useResumeStore";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface ImportResumeDialogProps {
  open: boolean;
  isImporting: boolean;
  onOpenChange: (open: boolean) => void;
  jsonFileInputRef: React.RefObject<HTMLInputElement>;
  onJsonFileChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onConfirmCalibratedResume?: (resume: ResumeData) => void;
  onRestoreZipResumes?: (
    resumes: ResumeData[],
    options?: { toOverwrite?: ResumeData[]; skippedCount?: number }
  ) => void;
}

export const ImportResumeDialog = ({
  open,
  isImporting,
  onOpenChange,
  jsonFileInputRef,
  onJsonFileChange,
  onConfirmCalibratedResume,
  onRestoreZipResumes,
}: ImportResumeDialogProps) => {
  const t = useTranslations();
  const locale = useLocale();
  const pdfInputRef = React.useRef<HTMLInputElement>(null);
  const docxInputRef = React.useRef<HTMLInputElement>(null);
  const mdInputRef = React.useRef<HTMLInputElement>(null);
  const zipInputRef = React.useRef<HTMLInputElement>(null);

  const [localBusy, setLocalBusy] = useState(false);
  const [calibratedDraft, setCalibratedDraft] = useState<ResumeData | null>(null);
  const [sourceSummary, setSourceSummary] = useState<{
    sourceKind: "pdf" | "docx" | "markdown";
    warnings: string[];
  } | null>(null);
  const [pendingZipInspection, setPendingZipInspection] =
    useState<ZipRestoreInspection | null>(null);
  const existingResumes = useResumeStore((s) => s.resumes);

  const busy = isImporting || localBusy;

  const resetDialog = () => {
    setCalibratedDraft(null);
    setSourceSummary(null);
    setPendingZipInspection(null);
    setLocalBusy(false);
  };

  const handlePdfSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || busy) return;
    setLocalBusy(true);
    try {
      const inspection = await inspectPdfForAts(file, { renderPreviews: false });
      const isScannedPdf =
        inspection.totalCharacters < 80 ||
        inspection.issues.some((i) => i.id === "scannedOrImagePdf");
      if (isScannedPdf) {
        toast.error(t("dashboard.resumes.importDialog.scannedPdfError"));
        return;
      }
      const baseTitle = file.name.replace(/\.pdf$/i, "").trim();
      const parsed = parseRawResumeTextToResume(inspection.pageTexts.join("\n"), {
        locale,
        templateId: "classic",
      });
      if (baseTitle) {
        parsed.title = baseTitle;
      }
      const warnings = inspection.issues
        .filter((i) => i.severity !== "pass")
        .map((i) => (i.detail ? `${i.id}: ${i.detail}` : i.id));
      setCalibratedDraft(parsed);
      setSourceSummary({ sourceKind: "pdf", warnings });
    } catch (error) {
      console.error("PDF import failed:", error);
      toast.error(t("dashboard.resumes.importDialog.importFailed"));
    } finally {
      setLocalBusy(false);
    }
  };

  const handleDocxSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || busy) return;
    setLocalBusy(true);
    try {
      const buffer = await file.arrayBuffer();
      const { rawText } = await extractTextFromDocxBuffer(buffer);
      const baseTitle = file.name.replace(/\.docx$/i, "").trim();
      const parsed = parseRawResumeTextToResume(rawText, {
        locale,
        templateId: "classic",
      });
      if (baseTitle) {
        parsed.title = baseTitle;
      }
      setCalibratedDraft(parsed);
      setSourceSummary({ sourceKind: "docx", warnings: [] });
    } catch (error) {
      console.error("DOCX import failed:", error);
      toast.error(t("dashboard.resumes.importDialog.importFailed"));
    } finally {
      setLocalBusy(false);
    }
  };

  const handleMarkdownSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || busy) return;
    setLocalBusy(true);
    try {
      const text = await file.text();
      const baseTitle = file.name.replace(/\.(?:md|markdown|txt)$/i, "").trim();
      const parsed = parseMarkdownToResume(text, {
        locale,
        templateId: "classic",
      });
      if (baseTitle) {
        parsed.title = baseTitle;
      }
      setCalibratedDraft(parsed);
      setSourceSummary({ sourceKind: "markdown", warnings: [] });
    } catch (error) {
      console.error("Markdown import failed:", error);
      toast.error(t("dashboard.resumes.importDialog.importFailed"));
    } finally {
      setLocalBusy(false);
    }
  };

  const applyZipRestorePlan = (plan: ZipRestorePlan) => {
    onRestoreZipResumes?.(plan.toAdd, {
      toOverwrite: plan.toOverwrite,
      skippedCount: plan.skippedCount,
    });
    resetDialog();
    onOpenChange(false);
  };

  const handleConfirmZipStrategy = (strategy: ZipDuplicateStrategy) => {
    if (!pendingZipInspection) return;
    const plan = planZipRestore(pendingZipInspection, existingResumes, strategy);
    applyZipRestorePlan(plan);
  };

  const handleZipSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || busy) return;
    setLocalBusy(true);
    try {
      const buffer = await file.arrayBuffer();
      const inspection = await inspectAndRestoreResumesFromZipBuffer(buffer, locale);
      if (inspection.resumes.length === 0) {
        toast.error(t("dashboard.resumes.importDialog.zipEmptyError"));
        return;
      }
      const previewPlan = planZipRestore(inspection, existingResumes, "skip");
      if (previewPlan.duplicateCount > 0 || inspection.integrityWarnings.length > 0) {
        setPendingZipInspection(inspection);
        return;
      }
      applyZipRestorePlan(previewPlan);
    } catch (error) {
      console.error("ZIP restore failed:", error);
      toast.error(t("dashboard.resumes.importDialog.importFailed"));
    } finally {
      setLocalBusy(false);
    }
  };

  const handleConfirmCalibration = () => {
    if (!calibratedDraft) return;
    onConfirmCalibratedResume?.(calibratedDraft);
    resetDialog();
    onOpenChange(false);
  };

  return (
    <>
      <input
        ref={jsonFileInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={onJsonFileChange}
      />
      <input
        ref={pdfInputRef}
        type="file"
        accept=".pdf,application/pdf"
        className="hidden"
        onChange={handlePdfSelected}
      />
      <input
        ref={docxInputRef}
        type="file"
        accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="hidden"
        onChange={handleDocxSelected}
      />
      <input
        ref={mdInputRef}
        type="file"
        accept=".md,.markdown,.txt,text/markdown,text/plain"
        className="hidden"
        onChange={handleMarkdownSelected}
      />
      <input
        ref={zipInputRef}
        type="file"
        accept=".zip,application/zip"
        className="hidden"
        onChange={handleZipSelected}
      />

      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (busy) return;
          if (!nextOpen) resetDialog();
          onOpenChange(nextOpen);
        }}
      >
        <DialogContent className="max-h-[90dvh] gap-0 overflow-y-auto border border-border/80 bg-background p-6 shadow-[0_24px_64px_-16px_rgba(28,28,24,0.14)] dark:border-border/70 dark:shadow-[0_24px_64px_-16px_rgba(0,0,0,0.65)] sm:max-w-[540px] sm:rounded-2xl">
          {pendingZipInspection ? (() => {
            const previewPlan = planZipRestore(pendingZipInspection, existingResumes, "skip");
            return (
              <div className="space-y-4" data-testid="zip-restore-review">
                <DialogHeader className="space-y-1.5 text-left">
                  <DialogTitle className="text-lg font-semibold tracking-tight text-foreground">
                    {t("dashboard.resumes.importDialog.zipDuplicateTitle")}
                  </DialogTitle>
                  <DialogDescription className="text-[13px] leading-relaxed text-muted-foreground">
                    {t("dashboard.resumes.importDialog.zipDuplicateDesc", {
                      total: pendingZipInspection.resumes.length,
                      duplicates: previewPlan.duplicateCount,
                    })}
                  </DialogDescription>
                </DialogHeader>

                {pendingZipInspection.integrityWarnings.length > 0 && (
                  <div
                    role="alert"
                    className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 space-y-1"
                  >
                    {pendingZipInspection.integrityWarnings.map((warning, idx) => (
                      <p key={idx}>{warning}</p>
                    ))}
                  </div>
                )}

                {previewPlan.duplicateTitles.length > 0 && (
                  <div className="rounded-lg border border-border/80 bg-muted/40 p-3 text-xs space-y-1">
                    <p className="font-medium text-foreground">
                      {t("dashboard.resumes.importDialog.zipDuplicateListLabel")}
                    </p>
                    <ul className="list-disc pl-4 text-muted-foreground space-y-0.5">
                      {previewPlan.duplicateTitles.slice(0, 8).map((title, idx) => (
                        <li key={idx}>{title}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="flex flex-col gap-2 pt-1">
                  {previewPlan.duplicateCount > 0 && (
                    <>
                      <Button
                        type="button"
                        onClick={() => handleConfirmZipStrategy("skip")}
                        className="w-full justify-start"
                      >
                        {t("dashboard.resumes.importDialog.zipSkipDuplicates", {
                          count: previewPlan.toAdd.length,
                        })}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => handleConfirmZipStrategy("overwrite")}
                        className="w-full justify-start"
                      >
                        {t("dashboard.resumes.importDialog.zipOverwriteDuplicates")}
                      </Button>
                    </>
                  )}
                  <Button
                    type="button"
                    variant={previewPlan.duplicateCount > 0 ? "ghost" : "default"}
                    onClick={() => handleConfirmZipStrategy("copy")}
                    className="w-full justify-start"
                  >
                    {t("dashboard.resumes.importDialog.zipImportAsCopies")}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setPendingZipInspection(null)}
                    className="w-full justify-start text-muted-foreground"
                  >
                    <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                    {t("common.cancel")}
                  </Button>
                </div>
              </div>
            );
          })() : !calibratedDraft ? (
            <>
              <DialogHeader className="space-y-1.5 text-left">
                <DialogTitle className="text-lg font-semibold tracking-tight text-foreground">
                  {t("dashboard.resumes.importDialog.title")}
                </DialogTitle>
                <DialogDescription className="text-[13px] leading-relaxed text-muted-foreground">
                  {t("dashboard.resumes.importDialog.multiFormatDesc")}
                </DialogDescription>
              </DialogHeader>

              <div className="mt-5 space-y-2.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => pdfInputRef.current?.click()}
                  className={cn(
                    "group flex w-full items-center gap-3.5 rounded-xl border border-primary/30 bg-primary/[0.03] px-4 py-3 text-left transition-colors",
                    "hover:border-primary/60 hover:bg-primary/[0.06]",
                    "disabled:cursor-not-allowed disabled:opacity-60"
                  )}
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground">
                      {t("dashboard.resumes.importDialog.pdfTitle")}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      {t("dashboard.resumes.importDialog.pdfDescription")}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/45 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-foreground/75" />
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => docxInputRef.current?.click()}
                  className={cn(
                    "group flex w-full items-center gap-3.5 rounded-xl border border-border/80 bg-white px-4 py-3 text-left transition-colors dark:border-border/70 dark:bg-card",
                    "hover:border-foreground/20 hover:bg-secondary/20 dark:hover:bg-secondary/35",
                    "disabled:cursor-not-allowed disabled:opacity-60"
                  )}
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary/70 text-foreground/80 dark:bg-secondary">
                    <FileType2 className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground">
                      {t("dashboard.resumes.importDialog.docxTitle")}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      {t("dashboard.resumes.importDialog.docxDescription")}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/45 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-foreground/75" />
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => mdInputRef.current?.click()}
                  className={cn(
                    "group flex w-full items-center gap-3.5 rounded-xl border border-border/80 bg-white px-4 py-3 text-left transition-colors dark:border-border/70 dark:bg-card",
                    "hover:border-foreground/20 hover:bg-secondary/20 dark:hover:bg-secondary/35",
                    "disabled:cursor-not-allowed disabled:opacity-60"
                  )}
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary/70 text-foreground/80 dark:bg-secondary">
                    <FileCode2 className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground">
                      {t("dashboard.resumes.importDialog.markdownTitle")}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      {t("dashboard.resumes.importDialog.markdownDescription")}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/45 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-foreground/75" />
                </button>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => jsonFileInputRef.current?.click()}
                    className={cn(
                      "group flex w-full items-center gap-3 rounded-xl border border-border/80 bg-white px-3.5 py-3 text-left transition-colors dark:border-border/70 dark:bg-card",
                      "hover:border-foreground/20 hover:bg-secondary/20 dark:hover:bg-secondary/35",
                      "disabled:cursor-not-allowed disabled:opacity-60"
                    )}
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary/70 text-foreground/80 dark:bg-secondary">
                      <Braces className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-foreground">
                        {t("dashboard.resumes.importDialog.jsonTitle")}
                      </p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        Web / iOS JSON
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => zipInputRef.current?.click()}
                    className={cn(
                      "group flex w-full items-center gap-3 rounded-xl border border-border/80 bg-white px-3.5 py-3 text-left transition-colors dark:border-border/70 dark:bg-card",
                      "hover:border-foreground/20 hover:bg-secondary/20 dark:hover:bg-secondary/35",
                      "disabled:cursor-not-allowed disabled:opacity-60"
                    )}
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary/70 text-foreground/80 dark:bg-secondary">
                      <FileArchive className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-foreground">
                        {t("dashboard.resumes.importDialog.zipTitle")}
                      </p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {t("dashboard.resumes.importDialog.zipShortDesc")}
                      </p>
                    </div>
                  </button>
                </div>

                <div className="flex items-start gap-2.5 rounded-xl border border-border/60 bg-secondary/30 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
                  <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <div className="space-y-1">
                    <p>{t("dashboard.resumes.importDialog.iosCompatHint")}</p>
                    {HAS_IOS_APP_STORE && (
                      <a
                        href={IOS_APP_STORE_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                      >
                        <span>{t("iosApp.downloadCta")}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>

                {busy && (
                  <div className="flex items-center gap-2 pt-1 text-xs text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                    <span>{t("dashboard.resumes.importDialog.importing")}</span>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <DialogHeader className="space-y-1.5 text-left">
                <DialogTitle className="flex items-center gap-2 text-lg font-semibold tracking-tight text-foreground">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  <span>{t("dashboard.resumes.importDialog.calibrateTitle")}</span>
                </DialogTitle>
                <DialogDescription className="text-[13px] leading-relaxed text-muted-foreground">
                  {t("dashboard.resumes.importDialog.calibrateDesc")}
                </DialogDescription>
              </DialogHeader>

              <div className="mt-4 space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">
                      {t("workbench.basicPanel.basicFields.name")}
                    </Label>
                    <Input
                      value={calibratedDraft.basic.name}
                      onChange={(e) =>
                        setCalibratedDraft((prev) =>
                          prev
                            ? { ...prev, basic: { ...prev.basic, name: e.target.value } }
                            : prev
                        )
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">
                      {t("workbench.basicPanel.basicFields.title")}
                    </Label>
                    <Input
                      value={calibratedDraft.basic.title}
                      onChange={(e) =>
                        setCalibratedDraft((prev) =>
                          prev
                            ? { ...prev, basic: { ...prev.basic, title: e.target.value } }
                            : prev
                        )
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">
                      {t("workbench.basicPanel.basicFields.email")}
                    </Label>
                    <Input
                      value={calibratedDraft.basic.email}
                      onChange={(e) =>
                        setCalibratedDraft((prev) =>
                          prev
                            ? { ...prev, basic: { ...prev.basic, email: e.target.value } }
                            : prev
                        )
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">
                      {t("workbench.basicPanel.basicFields.phone")}
                    </Label>
                    <Input
                      value={calibratedDraft.basic.phone}
                      onChange={(e) =>
                        setCalibratedDraft((prev) =>
                          prev
                            ? { ...prev, basic: { ...prev.basic, phone: e.target.value } }
                            : prev
                        )
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">
                      {t("workbench.basicPanel.basicFields.location")}
                    </Label>
                    <Input
                      value={calibratedDraft.basic.location}
                      onChange={(e) =>
                        setCalibratedDraft((prev) =>
                          prev
                            ? { ...prev, basic: { ...prev.basic, location: e.target.value } }
                            : prev
                        )
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">
                      {t("dashboard.resumes.importDialog.targetTemplate")}
                    </Label>
                    <Select
                      value={calibratedDraft.templateId ?? "classic"}
                      onValueChange={(value) =>
                        setCalibratedDraft((prev) =>
                          prev ? { ...prev, templateId: value } : prev
                        )
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="classic">{t("dashboard.templates.classic.name")}</SelectItem>
                        <SelectItem value="jakes-latex">{t("dashboard.templates.jakesLatex.name")}</SelectItem>
                        <SelectItem value="career-hybrid">{t("dashboard.templates.careerHybrid.name")}</SelectItem>
                        <SelectItem value="minimalist">{t("dashboard.templates.minimalist.name")}</SelectItem>
                        <SelectItem value="jp-rirekisho">{t("dashboard.templates.jpRirekisho.name")}</SelectItem>
                        <SelectItem value="de-lebenslauf">{t("dashboard.templates.deLebenslauf.name")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-xl border border-border bg-muted/40 p-3 text-center">
                  <div>
                    <div className="text-lg font-bold text-foreground">
                      {calibratedDraft.experience.length}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {t("dashboard.resumes.importDialog.statExperience")}
                    </div>
                  </div>
                  <div>
                    <div className="text-lg font-bold text-foreground">
                      {calibratedDraft.projects.length}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {t("dashboard.resumes.importDialog.statProjects")}
                    </div>
                  </div>
                  <div>
                    <div className="text-lg font-bold text-foreground">
                      {calibratedDraft.education.length}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {t("dashboard.resumes.importDialog.statEducation")}
                    </div>
                  </div>
                </div>

                {sourceSummary && sourceSummary.warnings.length > 0 && (
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                    {t("dashboard.resumes.importDialog.parseWarningsHint", {
                      count: sourceSummary.warnings.length,
                    })}
                  </div>
                )}
              </div>

              <DialogFooter className="mt-5 gap-2 sm:gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetDialog}
                  className="gap-1.5"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>{t("dashboard.resumes.importDialog.backButton")}</span>
                </Button>
                <Button type="button" onClick={handleConfirmCalibration}>
                  {t("dashboard.resumes.importDialog.confirmImport")}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};
