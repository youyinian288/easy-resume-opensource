import React, { useEffect, useState } from "react";
import { useTranslations, useLocale } from "@/i18n/compat/client";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  Copy,
  EyeOff,
  FileText,
  FolderCheck,
  FolderOpen,
  KeyRound,
  Printer,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { useResumeStore } from "@/store/useResumeStore";
import { useLocalBackupDirectory } from "@/hooks/useLocalBackupDirectory";
import { savePdfToLocalDirectory } from "@/utils/resumeFileSync";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  downloadBlob,
  exportResumeAsJson,
  exportResumeAsMarkdown,
  exportToLongPageImage,
  exportToLongPagePdf,
  getSafeFileName,
} from "@/utils/export";
import { createResumeDocxBlob } from "@/utils/docxExport";
import { getAnonymousPdfName, anonymizeResumeData } from "@/utils/anonymizeResume";
import { exportResumeToBrowserPrint } from "@/utils/print";
import { normalizePageSize } from "@/utils/resumeLayout";
import { resolveComplianceMode } from "@/lib/regionalCompliance";
import {
  buildJapaneseExportFileName,
  findJapaneseTargetCompanyMismatches,
} from "@/lib/jpHelpers";
import { JpTargetCompanyMismatchAlert } from "@/components/editor/basic/JpTargetCompanyMismatchAlert";
import { hasNonEmptyWebContent } from "@/utils/resumeJsonImport";
import {
  buildApplicationEmailTemplate,
  buildDefaultSofujoFromResume,
  printSofujoDocument,
} from "@/utils/sofujo";
import type { ResumePageSize } from "@/types/resume";
import { cn } from "@/lib/utils";
import { DEFAULT_TEMPLATES, HAS_IOS_APP_STORE, IOS_APP_STORE_URL } from "@/config";
import { toast } from "sonner";
import {
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  PdfGlassIcon,
  DocxGlassIcon,
  ImageGlassIcon,
  PrintGlassIcon,
  JsonGlassIcon,
  MarkdownGlassIcon,
} from "./GlassIcons";

const ExportCard = ({
  icon: Icon,
  title,
  description,
  onClick,
  isLoading,
  isDisabled,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  onClick: () => void;
  isLoading: boolean;
  isDisabled?: boolean;
}) => {
  const disabled = isLoading || isDisabled;

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "group relative flex items-start gap-4 p-4 sm:p-5 text-left rounded border border-border bg-card text-card-foreground transition-colors",
        disabled
          ? "opacity-60 cursor-not-allowed"
          : "cursor-pointer hover:border-foreground hover:bg-muted/40"
      )}
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-border bg-background text-foreground">
        <Icon className={cn("h-5 w-5", isLoading && "opacity-50")} />
      </div>
      <div className="flex min-w-0 flex-col">
        <h3 className="font-sans font-medium text-[15px] mb-1 text-foreground">
          {title}
        </h3>
        <p className="text-xs text-muted-foreground leading-relaxed">
          {description}
        </p>
      </div>
    </button>
  );
};

interface PdfExportDialogContentProps {
  onLoadingChange: (loading: boolean, text: string) => void;
}

export default function PdfExportDialogContent({
  onLoadingChange,
}: PdfExportDialogContentProps) {
  const [isExportingLocal, setIsExportingLocal] = useState(false);
  const [isExportingSpread, setIsExportingSpread] = useState(false);
  const [isExportingDocx, setIsExportingDocx] = useState(false);
  const [isExportingAnonymized, setIsExportingAnonymized] = useState(false);
  const [isExportingPacket, setIsExportingPacket] = useState(false);
  const [isExportingLongPage, setIsExportingLongPage] = useState(false);
  const [isExportingImage, setIsExportingImage] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [isExportingJson, setIsExportingJson] = useState(false);
  const [isExportingMarkdown, setIsExportingMarkdown] = useState(false);
  const [showMoreFormats, setShowMoreFormats] = useState(false);
  const [lastExportBytes, setLastExportBytes] = useState<number | null>(null);

  const activeResume = useResumeStore((state) => state.activeResume);
  const title = activeResume?.title;
  const pagePadding = activeResume?.globalSettings?.pagePadding || 0;
  const fontFamily = activeResume?.globalSettings?.fontFamily;
  const includeDeckblatt = Boolean(activeResume?.globalSettings?.includeDeckblatt);
  const t = useTranslations("pdfExport");
  const tJpExport = useTranslations("jpTools.export");
  const tIosApp = useTranslations("iosApp");
  const tSyncDir = useTranslations("dashboard.settings.syncDirectory");
  const {
    status: backupStatus,
    folderPath: backupFolderPath,
    saveMode: backupSaveMode,
    supportsDirectoryPicker,
    isSyncing: isBackupSyncing,
    selectDirectory: selectBackupDirectory,
    reauthorize: reauthorizeBackupDirectory,
    updateSaveMode: updateBackupSaveMode,
  } = useLocalBackupDirectory();
  const locale = useLocale();
  const tBasicField = useTranslations("workbench.basicPanel.basicFields");
  const complianceMode = resolveComplianceMode(activeResume, locale);
  const pageSize = normalizePageSize(
    activeResume?.globalSettings?.pageSize ??
      (complianceMode === "us-ats" || complianceMode === "ca-resume"
        ? "LETTER"
        : undefined)
  );
  const isJapaneseMode =
    complianceMode === "jp-jis" ||
    Boolean(activeResume?.templateId?.startsWith("jp-")) ||
    locale === "ja";
  const hasCertificates = (activeResume?.certificates?.length ?? 0) > 0;
  const showPacketExport =
    complianceMode === "de-din" ||
    complianceMode === "fr-cv" ||
    complianceMode === "jp-jis" ||
    hasCertificates;
  const updateGlobalSettings = useResumeStore(
    (state) => state.updateGlobalSettings
  );

  useEffect(() => {
    const currentResume = useResumeStore.getState().activeResume;
    const currentTemplate =
      DEFAULT_TEMPLATES.find((entry) => entry.id === currentResume?.templateId) ??
      DEFAULT_TEMPLATES[0];
    if (currentTemplate.layout === "classic") {
      void import("@/pdf/classic").catch(() => {});
    } else {
      void import("@/pdf/template").catch(() => {});
    }
  }, []);

  const isLoading =
    isExportingLocal ||
    isExportingSpread ||
    isExportingDocx ||
    isExportingAnonymized ||
    isExportingPacket ||
    isExportingLongPage ||
    isExportingImage ||
    isExportingJson ||
    isExportingMarkdown ||
    isPrinting;
  const loadingText =
    isExportingLocal ||
    isExportingSpread ||
    isExportingDocx ||
    isExportingAnonymized ||
    isExportingPacket ||
    isExportingLongPage ||
    isExportingImage ||
    isPrinting
      ? t("button.exporting")
      : isExportingJson
        ? t("button.exportingJson")
        : isExportingMarkdown
          ? t("button.exportingMarkdown")
          : "";

  useEffect(() => {
    onLoadingChange(isLoading, loadingText);
  }, [isLoading, loadingText, onLoadingChange]);

  const handlePageSizeChange = (nextSize: ResumePageSize) => {
    if (nextSize === pageSize) return;
    updateGlobalSettings({ pageSize: nextSize });
  };

  const syncExportedPdfToLocalFolder = async (
    blob: Blob,
    fileName: string,
    defaultSuccessMessage?: string
  ) => {
    const syncResult = await savePdfToLocalDirectory(blob, fileName, {
      interactive: false,
    });

    if (syncResult.saved) {
      const displayPath = syncResult.folderPath
        ? `${syncResult.folderPath}/${syncResult.relativePath || syncResult.fileName}`
        : syncResult.relativePath || fileName;
      toast.success(tSyncDir("pdfSavedToast", { path: displayPath }));
      return;
    }

    if (defaultSuccessMessage) {
      toast.success(defaultSuccessMessage);
    }

    if (syncResult.reason === "permission-required") {
      toast.warning(
        tSyncDir("pdfPermissionHintToast", {
          folder: syncResult.folderPath || backupFolderPath,
        })
      );
    } else if (syncResult.reason === "error") {
      toast.warning(tSyncDir("pdfSaveFailedToast"));
    }
  };

  const isEmptyResume = !hasNonEmptyWebContent(activeResume);
  const companyMismatchReport = findJapaneseTargetCompanyMismatches(activeResume);
  const [confirmedMismatchExport, setConfirmedMismatchExport] = useState(false);

  useEffect(() => {
    setConfirmedMismatchExport(false);
  }, [
    activeResume?.basic.targetCompany,
    activeResume?.basic.motivation,
    activeResume?.basic.coverLetterContent,
  ]);

  const guardExportReady = (resume: typeof activeResume): boolean => {
    if (!resume) return false;
    if (!hasNonEmptyWebContent(resume)) {
      toast.warning(t("toast.emptyResumeWarning"));
      return false;
    }
    const mismatch = findJapaneseTargetCompanyMismatches(resume);
    if (mismatch.uniqueWrongCompanies.length > 0 && !confirmedMismatchExport) {
      toast.warning(
        tJpExport("companyMismatchBlockedToast", {
          found: mismatch.uniqueWrongCompanies.join("・"),
          target: mismatch.targetCompany,
        })
      );
      setConfirmedMismatchExport(true);
      return false;
    }
    return true;
  };

  const guardNonEmptyResume = guardExportReady;

  const handleLocalExport = async () => {
    const resume = useResumeStore.getState().activeResume;
    if (!guardNonEmptyResume(resume) || !resume) return;
    const currentSize = normalizePageSize(
      resume.globalSettings?.pageSize ??
        (complianceMode === "us-ats" || complianceMode === "ca-resume"
          ? "LETTER"
          : undefined)
    );
    const currentPagePadding = resume.globalSettings?.pagePadding || 0;
    const currentFontFamily = resume.globalSettings?.fontFamily;
    setIsExportingLocal(true);
    try {
      const template =
        DEFAULT_TEMPLATES.find((entry) => entry.id === resume.templateId) ??
        DEFAULT_TEMPLATES[0];
      const useVectorClassic = template.layout === "classic";
      const blob = useVectorClassic
        ? await (await import("@/pdf/classic")).createClassicPdf(
            resume,
            locale,
            tBasicField
          )
        : await (await import("@/pdf/template")).createTemplatePdf(
            "resume-preview",
            currentPagePadding,
            currentFontFamily,
            currentSize,
            resume,
            { maxBytes: complianceMode === "jp-jis" ? 1_850_000 : 1_950_000 }
          );
      setLastExportBytes(blob.size);
      const fileStem = isJapaneseMode
        ? buildJapaneseExportFileName(resume, "auto")
        : getSafeFileName(resume.title);
      const fileName = `${fileStem}.pdf`;
      downloadBlob(blob, fileName, 60_000);
      try {
        await syncExportedPdfToLocalFolder(blob, fileName, t("toast.success"));
      } catch (syncError) {
        console.warn("Local folder PDF sync warning:", syncError);
        toast.success(t("toast.success"));
      }
    } catch (error) {
      console.error("Local PDF export failed:", error);
      toast.error(t("toast.error"));
    } finally {
      setIsExportingLocal(false);
    }
  };

  const handleDocxExport = async () => {
    const resume = useResumeStore.getState().activeResume;
    if (!guardNonEmptyResume(resume) || !resume) return;
    setIsExportingDocx(true);
    try {
      const blob = createResumeDocxBlob(resume, {
        locale,
        translateLabel: tBasicField,
      });
      setLastExportBytes(blob.size);
      const fileStem = isJapaneseMode
        ? buildJapaneseExportFileName(resume, "auto")
        : getSafeFileName(resume.title);
      downloadBlob(blob, `${fileStem}.docx`, 60_000);
      toast.success(t("toast.docxSuccess"));
    } catch (error) {
      console.error("DOCX export failed:", error);
      toast.error(t("toast.error"));
    } finally {
      setIsExportingDocx(false);
    }
  };

  const handleAnonymizedPdfExport = async () => {
    const resume = useResumeStore.getState().activeResume;
    if (!guardNonEmptyResume(resume) || !resume) return;
    setIsExportingAnonymized(true);
    try {
      const anonymized = anonymizeResumeData(resume, { locale });
      const blob = await (await import("@/pdf/classic")).createClassicPdf(
        anonymized,
        locale,
        tBasicField
      );
      const anonymousFileName = getAnonymousPdfName(locale);
      setLastExportBytes(blob.size);
      downloadBlob(blob, anonymousFileName, 60_000);
      await syncExportedPdfToLocalFolder(
        blob,
        anonymousFileName,
        t("toast.anonymizedSuccess")
      );
    } catch (error) {
      console.error("Anonymized PDF export failed:", error);
      toast.error(t("toast.error"));
    } finally {
      setIsExportingAnonymized(false);
    }
  };

  const handlePacketExport = async () => {
    const resume = useResumeStore.getState().activeResume;
    if (!guardNonEmptyResume(resume) || !resume) return;
    setIsExportingPacket(true);
    try {
      const { createApplicationPacketPdf } = await import("@/pdf/packet");
      const { blob, fileName } = await createApplicationPacketPdf(
        resume,
        resume.globalSettings?.fontFamily,
        locale
      );
      setLastExportBytes(blob.size);
      downloadBlob(blob, fileName, 60_000);
      await syncExportedPdfToLocalFolder(
        blob,
        fileName,
        t("toast.packetSuccess")
      );
    } catch (error) {
      console.error("Packet PDF export failed:", error);
      toast.error(t("toast.error"));
    } finally {
      setIsExportingPacket(false);
    }
  };

  const handleLongPageExport = async () => {
    const resume = useResumeStore.getState().activeResume;
    if (!guardNonEmptyResume(resume) || !resume) return;
    await exportToLongPagePdf({
      elementId: "resume-preview",
      title: title || "resume",
      pagePadding: resume.globalSettings?.pagePadding || 0,
      fontFamily: resume.globalSettings?.fontFamily,
      pageSize: normalizePageSize(resume.globalSettings?.pageSize),
      onStart: () => setIsExportingLongPage(true),
      onEnd: () => setIsExportingLongPage(false),
      onBlobReady: async (blob, fileName) => {
        setLastExportBytes(blob.size);
        await syncExportedPdfToLocalFolder(blob, fileName, t("toast.success"));
      },
      errorMessage: t("toast.error"),
    });
  };

  const handleLongPageImageExport = async () => {
    const resume = useResumeStore.getState().activeResume;
    if (!guardNonEmptyResume(resume) || !resume) return;
    await exportToLongPageImage({
      elementId: "resume-preview",
      title: title || "resume",
      pagePadding: resume.globalSettings?.pagePadding || 0,
      fontFamily: resume.globalSettings?.fontFamily,
      pageSize: normalizePageSize(resume.globalSettings?.pageSize),
      onStart: () => setIsExportingImage(true),
      onEnd: () => setIsExportingImage(false),
      successMessage: t("toast.imageSuccess"),
      errorMessage: t("toast.imageError"),
    });
  };

  const handleJsonExport = () => {
    const currentResume = useResumeStore.getState().activeResume;
    exportResumeAsJson({
      resume: currentResume,
      title,
      onStart: () => setIsExportingJson(true),
      onEnd: () => setIsExportingJson(false),
      successMessage: t("toast.jsonSuccess"),
      errorMessage: t("toast.jsonError"),
    });
  };

  const handleMarkdownExport = () => {
    const currentResume = useResumeStore.getState().activeResume;
    exportResumeAsMarkdown({
      resume: currentResume,
      title,
      onStart: () => setIsExportingMarkdown(true),
      onEnd: () => setIsExportingMarkdown(false),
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
    });
  };

  const handlePrint = async () => {
    const resume = useResumeStore.getState().activeResume;
    if (!guardNonEmptyResume(resume) || !resume) return;
    const resumeContent = document.getElementById("resume-preview");
    if (!resumeContent) return;
    try {
      setIsPrinting(true);
      await exportResumeToBrowserPrint(
        resumeContent,
        resume.globalSettings?.pagePadding || 0,
        resume.globalSettings?.fontFamily,
        normalizePageSize(resume.globalSettings?.pageSize)
      );
    } finally {
      setIsPrinting(false);
    }
  };

  const handleSpreadExport = async (spreadFormat: "A3" | "B4") => {
    const resume = useResumeStore.getState().activeResume;
    if (!guardNonEmptyResume(resume) || !resume) return;
    setIsExportingSpread(true);
    try {
      const { createJapaneseSpreadPdf } = await import("@/pdf/spread");
      const blob = await createJapaneseSpreadPdf({
        elementId: "resume-preview",
        pagePadding: resume.globalSettings?.pagePadding || 0,
        fontFamily: resume.globalSettings?.fontFamily,
        spreadFormat,
      });
      setLastExportBytes(blob.size);
      const fileStem = buildJapaneseExportFileName(resume, "auto");
      const fileName = `${fileStem}_${spreadFormat}.pdf`;
      downloadBlob(blob, fileName, 60_000);
      await syncExportedPdfToLocalFolder(blob, fileName, t("toast.success"));
    } catch (error) {
      console.error("Spread PDF export failed:", error);
      toast.error(t("toast.error"));
    } finally {
      setIsExportingSpread(false);
    }
  };

  const handlePrintSofujo = () => {
    const sofujo = buildDefaultSofujoFromResume(activeResume);
    printSofujoDocument(sofujo);
  };

  const handleCopyApplicationEmail = async () => {
    const sofujo = buildDefaultSofujoFromResume(activeResume);
    const mail = buildApplicationEmailTemplate(sofujo);
    try {
      await navigator.clipboard.writeText(`${mail.subject}\n\n${mail.body}`);
      toast.success(tJpExport("emailCopied"));
    } catch {
      toast.error(t("toast.error"));
    }
  };

  const formatSizeLabel = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <DialogContent className="max-w-3xl max-h-[90dvh] overflow-y-auto gap-0 p-0 rounded border border-border shadow-none bg-background">
      <div className="p-6 pb-5 border-b border-border bg-background">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <DialogHeader className="gap-1.5">
            <DialogTitle className="text-xl font-medium tracking-tight">
              {t("modal.title")}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              {t("modal.subtitle")}
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center gap-2 self-start sm:self-center">
            <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
              {t("modal.pageSizeLabel")}
            </span>
            <div
              role="group"
              aria-label={t("modal.pageSizeLabel")}
              className="inline-flex items-center rounded border border-border bg-muted/50 p-0.5"
            >
              {(["A4", "B5", "LETTER"] as const).map((size) => {
                const active = pageSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    disabled={isLoading}
                    onClick={() => handlePageSizeChange(size)}
                    aria-pressed={active}
                    className={cn(
                      "px-3 py-1 rounded-sm text-xs font-medium transition-colors",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {size === "LETTER" ? "US Letter" : size}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="p-6 bg-background space-y-5">
        {isEmptyResume && (
          <div
            role="alert"
            data-testid="empty-resume-export-warning"
            className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-3 text-xs text-amber-950"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div className="space-y-0.5">
              <p className="font-medium">{t("modal.emptyResumeTitle")}</p>
              <p className="text-amber-900/90 leading-relaxed">
                {t("modal.emptyResumeDesc")}
              </p>
            </div>
          </div>
        )}
        {companyMismatchReport.uniqueWrongCompanies.length > 0 && (
          <JpTargetCompanyMismatchAlert />
        )}
        {supportsDirectoryPicker && (
          <div
            className={cn(
              "flex flex-col gap-3 rounded-lg border px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between",
              backupStatus === "needs-permission"
                ? "border-status-warning/35 bg-status-warning-soft/50"
                : backupStatus === "ready"
                  ? "border-border bg-muted/30"
                  : "border-dashed border-border bg-muted/20"
            )}
          >
            {backupStatus === "ready" ? (
              <>
                <div className="flex min-w-0 items-start gap-2.5">
                  <FolderCheck className="mt-0.5 h-4 w-4 shrink-0 text-status-success" />
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-medium text-foreground">
                        {tSyncDir("exportBarToggleLabel")}
                      </span>
                      <span className="truncate rounded bg-background px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground border border-border/70">
                        {backupFolderPath}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      {tSyncDir("exportBarReadyDesc", {
                        folder: backupFolderPath,
                      })}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2.5 self-end sm:self-center">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={isLoading || isBackupSyncing}
                    className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                    onClick={() =>
                      void selectBackupDirectory({
                        saveMode: backupSaveMode,
                        autoSync: true,
                      })
                    }
                  >
                    <FolderOpen className="mr-1 h-3.5 w-3.5" />
                    {tSyncDir("changeFolder")}
                  </Button>
                  <Switch
                    id="export-local-pdf-sync-toggle"
                    aria-label={tSyncDir("exportBarToggleLabel")}
                    checked={backupSaveMode === "json-and-pdf"}
                    disabled={isLoading}
                    onCheckedChange={(checked) =>
                      void updateBackupSaveMode(checked ? "json-and-pdf" : "json")
                    }
                  />
                </div>
              </>
            ) : backupStatus === "needs-permission" ? (
              <>
                <div className="flex min-w-0 items-start gap-2.5">
                  <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-status-warning" />
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-medium text-status-warning">
                      {tSyncDir("statusNeedsPermission")}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {tSyncDir("exportBarNeedsAuthDesc", {
                        folder: backupFolderPath,
                      })}
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  disabled={isLoading || isBackupSyncing}
                  className="h-8 shrink-0 self-end rounded-lg px-3 text-xs sm:self-center"
                  onClick={() =>
                    void reauthorizeBackupDirectory({ autoSync: true })
                  }
                >
                  <KeyRound className="mr-1.5 h-3.5 w-3.5" />
                  {tSyncDir("reauthorize")}
                </Button>
              </>
            ) : (
              <>
                <div className="flex min-w-0 items-start gap-2.5">
                  <FolderOpen className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-medium text-foreground">
                      {tSyncDir("exportBarUnconfiguredTitle")}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {tSyncDir("exportBarUnconfiguredDesc")}
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isLoading || isBackupSyncing}
                  className="h-8 shrink-0 self-end rounded-lg px-3 text-xs sm:self-center"
                  onClick={() =>
                    void selectBackupDirectory({
                      saveMode: "json-and-pdf",
                      autoSync: true,
                    })
                  }
                >
                  <FolderOpen className="mr-1.5 h-3.5 w-3.5" />
                  {tSyncDir("selectFolder")}
                </Button>
              </>
            )}
          </div>
        )}

        {lastExportBytes !== null && (
          <div
            className={cn(
              "flex items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-xs",
              lastExportBytes <= 2 * 1024 * 1024
                ? "border-emerald-500/30 bg-emerald-500/5 text-emerald-800 dark:text-emerald-300"
                : "border-amber-500/30 bg-amber-500/5 text-amber-800 dark:text-amber-300"
            )}
          >
            <div className="flex items-center gap-2">
              {lastExportBytes > 2 * 1024 * 1024 ? (
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              )}
              <span>
                {lastExportBytes > 2 * 1024 * 1024
                  ? typeof t.raw("modal.sizeCheckOverLimit") === "string"
                    ? t("modal.sizeCheckOverLimit", {
                        size: formatSizeLabel(lastExportBytes),
                      })
                    : `Last export size: ${formatSizeLabel(lastExportBytes)} — Exceeds 2 MB portal upload limit`
                  : t("modal.sizeCheckBadge", {
                      size: formatSizeLabel(lastExportBytes),
                    })}
              </span>
            </div>
            <span className="font-mono text-[11px] opacity-80">
              {lastExportBytes <= 500 * 1024
                ? "< 500 KB"
                : lastExportBytes <= 2 * 1024 * 1024
                  ? "< 2 MB"
                  : "> 2 MB"}
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ExportCard
            icon={PdfGlassIcon}
            title={`${t("button.exportPdf")} (${pageSize === "LETTER" ? "US Letter" : pageSize})`}
            description={t("modal.pdfDesc")}
            isLoading={isExportingLocal}
            isDisabled={isLoading}
            onClick={handleLocalExport}
          />
          {isJapaneseMode && (
            <ExportCard
              icon={PdfGlassIcon}
              title={tJpExport("a3SpreadTitle")}
              description={tJpExport("a3SpreadDesc")}
              isLoading={isExportingSpread}
              isDisabled={isLoading}
              onClick={() =>
                void handleSpreadExport(pageSize === "B5" ? "B4" : "A3")
              }
            />
          )}
          <ExportCard
            icon={DocxGlassIcon}
            title={t("button.exportDocx")}
            description={t("modal.docxDesc")}
            isLoading={isExportingDocx}
            isDisabled={isLoading}
            onClick={handleDocxExport}
          />
          {showPacketExport && (
            <ExportCard
              icon={PdfGlassIcon}
              title={
                complianceMode === "jp-jis"
                  ? t("button.exportPacketJp")
                  : t("button.exportPacket")
              }
              description={
                complianceMode === "de-din"
                  ? t("modal.packetDescDe")
                  : complianceMode === "jp-jis"
                    ? t("modal.packetDescJp")
                    : complianceMode === "fr-cv"
                      ? t("modal.packetDescFr")
                      : t("modal.packetDescDefault")
              }
              isLoading={isExportingPacket}
              isDisabled={isLoading}
              onClick={handlePacketExport}
            />
          )}
          <ExportCard
            icon={PrintGlassIcon}
            title={t("button.print")}
            description={t("modal.printDesc")}
            isLoading={isPrinting}
            isDisabled={isLoading}
            onClick={handlePrint}
          />
        </div>

        {complianceMode === "de-din" && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/35 px-4 py-3">
            <div className="space-y-0.5">
              <Label htmlFor="de-deckblatt-toggle" className="text-xs font-medium cursor-pointer">
                {t("modal.deckblattTitle")}
              </Label>
              <p className="text-[11px] text-muted-foreground">
                {t("modal.deckblattDesc")}
              </p>
            </div>
            <Switch
              id="de-deckblatt-toggle"
              checked={includeDeckblatt}
              onCheckedChange={(checked) =>
                updateGlobalSettings({ includeDeckblatt: checked })
              }
            />
          </div>
        )}

        {isJapaneseMode && (
          <div className="rounded-lg border border-border bg-muted/35 p-3.5 text-xs space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-medium text-foreground">
                <Printer className="h-4 w-4 text-primary shrink-0" />
                <span>{tJpExport("konbiniTitle")}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 px-2.5 text-xs gap-1"
                  onClick={handlePrintSofujo}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>{tJpExport("sofujoButton")}</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 px-2.5 text-xs gap-1"
                  onClick={() => void handleCopyApplicationEmail()}
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{tJpExport("copyEmailButton")}</span>
                </Button>
              </div>
            </div>
            <ul className="list-disc pl-4 space-y-1 text-muted-foreground leading-relaxed">
              <li>{tJpExport("konbiniStep1")}</li>
              <li>{tJpExport("konbiniStep2")}</li>
              <li>{tJpExport("konbiniStep3")}</li>
            </ul>
          </div>
        )}

        <div>
          <button
            type="button"
            onClick={() => setShowMoreFormats((prev) => !prev)}
            aria-expanded={showMoreFormats}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ChevronDown
              className={cn(
                "w-3.5 h-3.5 transition-transform duration-200",
                showMoreFormats && "rotate-180"
              )}
            />
            <span>{t("modal.moreFormats")}</span>
          </button>

          {showMoreFormats && (
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <ExportCard
                icon={EyeOff}
                title={t("button.exportAnonymizedPdf")}
                description={t("modal.anonymizedPdfDesc")}
                isLoading={isExportingAnonymized}
                isDisabled={isLoading}
                onClick={handleAnonymizedPdfExport}
              />
              <ExportCard
                icon={PdfGlassIcon}
                title={t("button.exportLongPagePdf")}
                description={t("modal.longPagePdfDesc")}
                isLoading={isExportingLongPage}
                isDisabled={isLoading}
                onClick={handleLongPageExport}
              />
              <ExportCard
                icon={ImageGlassIcon}
                title={t("button.exportLongPageImage")}
                description={t("modal.longPageImageDesc")}
                isLoading={isExportingImage}
                isDisabled={isLoading}
                onClick={handleLongPageImageExport}
              />
              <ExportCard
                icon={JsonGlassIcon}
                title={t("button.exportJson")}
                description={t("modal.jsonDesc")}
                isLoading={isExportingJson}
                isDisabled={isLoading}
                onClick={handleJsonExport}
              />
              <ExportCard
                icon={MarkdownGlassIcon}
                title={t("button.exportMarkdown")}
                description={t("modal.markdownDesc")}
                isLoading={isExportingMarkdown}
                isDisabled={isLoading}
                onClick={handleMarkdownExport}
              />
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 p-3 sm:px-4 rounded bg-muted/60 border border-border text-muted-foreground">
          <ShieldCheck className="w-4 h-4 shrink-0 text-focusAccent" />
          <p className="text-xs font-medium text-foreground/80">
            {t("modal.privacyNotice")}
          </p>
        </div>

        {HAS_IOS_APP_STORE && (
          <div className="flex flex-col gap-3 rounded border border-border bg-muted/30 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-4">
            <div className="flex items-start gap-2.5">
              <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-foreground" />
              <div className="space-y-0.5">
                <p className="text-[13px] font-medium text-foreground">
                  {tIosApp("exportBannerTitle")}
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {tIosApp("exportBannerDesc")}
                </p>
              </div>
            </div>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="shrink-0 rounded text-xs"
            >
              <a
                href={IOS_APP_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                {tIosApp("downloadCta")}
                <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
              </a>
            </Button>
          </div>
        )}
      </div>
    </DialogContent>
  );
}
