import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslations, useLocale } from "@/i18n/compat/client";
import { useRouter } from "@/lib/navigation";
import {
  Plus,
  Settings,
  AlertCircle,
  Archive,
  GitCompareArrows,
  FolderOpen,
  KeyRound,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useLocalBackupDirectory } from "@/hooks/useLocalBackupDirectory";
import LocalBackupDialog from "@/components/shared/LocalBackupDialog";
import { useShallow } from "zustand/react/shallow";
import { useResumeStore } from "@/store/useResumeStore";
import { DEFAULT_TEMPLATES } from "@/config";
import { ResumeCardItem } from "./ResumeCardItem";
import { AnimatedImportButton } from "./AnimatedImportButton";
import {
  parseAndNormalizeResumeJson,
  ResumeJsonImportError,
} from "@/utils/resumeJsonImport";
import type { ResumeData } from "@/types/resume";
import { buildAllResumesZipBlob } from "@/utils/zipBackup";
import { downloadBlob } from "@/utils/export";

const ResumeDiffDialog = React.lazy(() =>
  import("./ResumeDiffDialog").then((m) => ({ default: m.ResumeDiffDialog }))
);

const CreateResumeModal = React.lazy(() =>
  import("./CreateResumeModal").then((m) => ({ default: m.CreateResumeModal }))
);
const ImportResumeDialog = React.lazy(() =>
  import("./ImportResumeDialog").then((m) => ({
    default: m.ImportResumeDialog,
  }))
);

export const ResumeWorkbench = () => {
  const t = useTranslations();
  const locale = useLocale();
  const {
    resumes,
    setActiveResume,
    addResume,
    deleteResume,
    createResume,
  } = useResumeStore(
    useShallow((state) => ({
      resumes: state.resumes,
      setActiveResume: state.setActiveResume,
      addResume: state.addResume,
      deleteResume: state.deleteResume,
      createResume: state.createResume,
    }))
  );
  const router = useRouter();
  const {
    status: backupStatus,
    folderPath: backupFolderPath,
    saveMode: backupSaveMode,
    supportsDirectoryPicker,
    isSyncing: isBackupSyncing,
    reauthorize: reauthorizeBackup,
    syncNow: syncBackupNow,
  } = useLocalBackupDirectory();
  const [isBackupDialogOpen, setIsBackupDialogOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const [isDiffDialogOpen, setIsDiffDialogOpen] = useState(false);
  const [diffSelection, setDiffSelection] = useState<{ baseId?: string; targetId?: string }>({});
  const [isImporting, setIsImporting] = useState(false);
  const jsonFileInputRef = useRef<HTMLInputElement>(null);
  const handledTemplateParamRef = useRef(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const action = params.get("action");
    const presetParam = params.get("preset");
    const templateParam = params.get("template");
    if (
      (presetParam === "jake" || presetParam === "harvard") &&
      !handledTemplateParamRef.current
    ) {
      handledTemplateParamRef.current = true;
      if (typeof window !== "undefined") {
        const newUrl = new URL(window.location.href);
        newUrl.searchParams.delete("preset");
        newUrl.searchParams.delete("action");
        window.history.replaceState(
          {},
          "",
          newUrl.pathname + (newUrl.search ? `?${newUrl.searchParams}` : "")
        );
      }
      handleCreatePreset(presetParam);
      return;
    }
    if (
      templateParam &&
      !handledTemplateParamRef.current &&
      DEFAULT_TEMPLATES.some((entry) => entry.id === templateParam)
    ) {
      handledTemplateParamRef.current = true;
      if (typeof window !== "undefined") {
        const newUrl = new URL(window.location.href);
        newUrl.searchParams.delete("template");
        newUrl.searchParams.delete("action");
        window.history.replaceState(
          {},
          "",
          newUrl.pathname + (newUrl.search ? `?${newUrl.searchParams}` : "")
        );
      }
      handleCreateFromModal(templateParam);
      return;
    }
    if (action === "import") {
      setIsImportDialogOpen(true);
      if (typeof window !== "undefined") {
        const newUrl = new URL(window.location.href);
        newUrl.searchParams.delete("action");
        window.history.replaceState(
          {},
          "",
          newUrl.pathname + (newUrl.search ? `?${newUrl.searchParams}` : "")
        );
      }
    }
    if (action === "create") {
      setIsCreateModalOpen(true);
      if (typeof window !== "undefined") {
        const newUrl = new URL(window.location.href);
        newUrl.searchParams.delete("action");
        window.history.replaceState(
          {},
          "",
          newUrl.pathname + (newUrl.search ? `?${newUrl.searchParams}` : "")
        );
      }
    }
  }, []);

  const handleCreatePreset = (preset: "jake" | "harvard") => {
    const newId = createResume("classic", false);
    const { resumes: latestResumes, updateResume } = useResumeStore.getState();
    const resume = latestResumes[newId];
    if (resume) {
      const isJake = preset === "jake";
      const orderIds = isJake
        ? ["education", "experience", "projects", "skills"]
        : ["education", "experience", "projects", "skills"];
      const rank = new Map(orderIds.map((id, idx) => [id, idx]));
      const nextSections = [...resume.menuSections]
        .sort((a, b) => {
          if (a.id === "basic") return -1;
          if (b.id === "basic") return 1;
          return (rank.get(a.id) ?? 99 + a.order) - (rank.get(b.id) ?? 99 + b.order);
        })
        .map((s, idx) => ({ ...s, order: idx }));

      updateResume(newId, {
        title: isJake ? "Jake's Style ATS Resume" : "Harvard Standard Resume",
        menuSections: nextSections,
        basic: {
          ...resume.basic,
          layout: "center",
          photoConfig: { ...resume.basic.photoConfig, visible: false },
        },
        globalSettings: {
          ...resume.globalSettings,
          themeColor: "#000000",
          pageSize: "LETTER",
          complianceMode: "us-ats",
          useIconMode: false,
          dateFormat: "short-month",
          fontFamily: isJake
            ? resume.globalSettings.fontFamily
            : '"Source Han Serif SC", "Noto Serif SC", serif',
          baseFontSize: isJake ? 13.5 : 14,
          lineHeight: isJake ? 1.32 : 1.42,
          sectionSpacing: isJake ? 12 : 16,
          paragraphSpacing: isJake ? 6 : 8,
          pagePadding: isJake ? 24 : 30,
        },
      });
    }
    setIsCreateModalOpen(false);
    setActiveResume(newId);
    router.push({ to: "/app/workbench/$id", params: { id: newId } });
  };

  const handleCreateFromModal = (templateId: string | null) => {
    const isBlank = !templateId;
    const newId = createResume(templateId, isBlank);

    if (templateId) {
      const template = DEFAULT_TEMPLATES.find((item) => item.id === templateId);
      if (template) {
        const { resumes: latestResumes, updateResume } = useResumeStore.getState();
        const resume = latestResumes[newId];
        if (resume) {
          updateResume(newId, {
            globalSettings: {
              ...resume.globalSettings,
              themeColor: template.colorScheme.primary,
              sectionSpacing: template.spacing.sectionGap,
              paragraphSpacing: template.spacing.itemGap,
              pagePadding: template.spacing.contentPadding,
            },
            basic: {
              ...resume.basic,
              layout: template.basic.layout,
            },
          });
        }
      }
    }

    setIsCreateModalOpen(false);
    setActiveResume(newId);
    router.push({ to: "/app/workbench/$id", params: { id: newId } });
  };

  const duplicateResume = useCallback(async (resume: any) => {
    const { generateUUID } = await import("@/utils/uuid");
    const now = new Date().toISOString();

    const { id: _ignored, ...rest } = resume;
    const newResume = {
      ...rest,
      id: generateUUID(),
      title: `${resume.title || t("dashboard.resumes.untitled")} - ${t("common.copy")}`,
      createdAt: now,
      updatedAt: now,
    };

    addResume(newResume);
    toast.success(t("previewDock.copyResume.success"));
  }, [addResume, t]);

  const sortedResumes = useMemo(
    () =>
      Object.entries(resumes).sort(([, a], [, b]) => {
        const dateA = new Date(a.updatedAt || a.createdAt || 0).getTime();
        const dateB = new Date(b.updatedAt || b.createdAt || 0).getTime();
        return dateB - dateA;
      }),
    [resumes]
  );

  const importResumeFromJson = async (file: File) => {
    const content = await file.text();
    const normalized = parseAndNormalizeResumeJson(content, {
      locale,
      preserveId: false,
      preserveOriginalFormat: true,
    });
    const resumeId = addResume(normalized);
    setActiveResume(resumeId);
    setIsImportDialogOpen(false);
    toast.success(t("dashboard.resumes.importSuccess"));
    router.push({ to: "/app/workbench/$id", params: { id: resumeId } });
  };

  const handleConfirmCalibratedResume = useCallback(
    (importedResume: ResumeData) => {
      const resumeId = addResume(importedResume);
      setActiveResume(resumeId);
      setIsImportDialogOpen(false);
      toast.success(t("dashboard.resumes.importSuccess"));
      router.push({ to: "/app/workbench/$id", params: { id: resumeId } });
    },
    [addResume, router, setActiveResume, t]
  );

  const handleRestoreZipResumes = useCallback(
    (
      restoredResumes: ResumeData[],
      options?: { toOverwrite?: ResumeData[]; skippedCount?: number }
    ) => {
      let lastId: string | null = null;
      for (const item of restoredResumes) {
        lastId = addResume(item);
      }
      const overwritten = options?.toOverwrite ?? [];
      for (const item of overwritten) {
        useResumeStore.getState().updateResume(item.id, item, { recordHistory: true });
        lastId = item.id;
      }
      setIsImportDialogOpen(false);
      const totalImported = restoredResumes.length + overwritten.length;
      const skippedCount = options?.skippedCount ?? 0;
      if (totalImported === 0 && skippedCount > 0) {
        toast.info(
          t("dashboard.resumes.importDialog.zipAllDuplicatesSkipped", {
            count: skippedCount,
          })
        );
      } else {
        toast.success(
          t("dashboard.resumes.importDialog.zipRestoreSuccess", {
            count: totalImported,
          })
        );
      }
      if (lastId) {
        setActiveResume(lastId);
      }
    },
    [addResume, setActiveResume, t]
  );

  const branchVariantResume = useCallback(
    async (resume: ResumeData) => {
      const { generateUUID } = await import("@/utils/uuid");
      const now = new Date().toISOString();
      const { id: _ignored, ...rest } = resume;
      const parentId = resume.parentResumeId || resume.id;
      const variantId = generateUUID();
      const newResume: ResumeData = {
        ...rest,
        id: variantId,
        parentResumeId: parentId,
        title: `${resume.title || t("dashboard.resumes.untitled")} · ${t("dashboard.resumes.variantBadge")}`,
        createdAt: now,
        updatedAt: now,
      };
      addResume(newResume);
      setActiveResume(variantId);
      toast.success(t("dashboard.resumes.branchCreated"));
      router.push({ to: "/app/workbench/$id", params: { id: variantId } });
    },
    [addResume, router, setActiveResume, t]
  );

  const handleCreateGuidedResume = useCallback(
    (resume: ResumeData) => {
      const newId = addResume(resume);
      setActiveResume(newId);
      setIsCreateModalOpen(false);
      toast.success(t("dashboard.resumes.importSuccess"));
      router.push({ to: "/app/workbench/$id", params: { id: newId } });
    },
    [addResume, router, setActiveResume, t]
  );

  const handleExportAllZip = useCallback(() => {
    const count = Object.keys(resumes).length;
    if (count === 0) return;
    const blob = buildAllResumesZipBlob(resumes, locale);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadBlob(blob, `EasyResume-Backup-${stamp}.zip`, 30_000);
    toast.success(t("dashboard.resumes.zipBackupSuccess", { count }));
  }, [locale, resumes, t]);

  const handleJsonFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || isImporting) return;

    try {
      setIsImporting(true);
      await importResumeFromJson(file);
    } catch (error) {
      console.error("Import JSON error:", error);
      if (error instanceof ResumeJsonImportError) {
        toast.error(t(`dashboard.resumes.importErrors.${error.code}`));
      } else {
        toast.error(t("dashboard.resumes.importError"));
      }
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <ScrollArea className="h-[calc(100vh-2rem)] w-full">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
        className="flex-1 space-y-6 py-8"
      >
        <motion.div
          className="flex w-full items-center justify-center px-4"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.1 }}
        >
          {backupStatus === "ready" ? (
            <Alert className="mb-6 rounded-2xl border border-black/[0.08] bg-craft-green/55">
              <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-status-success">
                  <span>{t("dashboard.resumes.synced")}</span>
                  {backupFolderPath && (
                    <span className="rounded bg-background/70 px-1.5 py-0.5 font-mono text-xs text-foreground">
                      {backupFolderPath}
                    </span>
                  )}
                  <span className="rounded-full border border-status-success/30 px-2 py-0.5 text-[11px] font-medium">
                    {backupSaveMode === "json-and-pdf"
                      ? t("dashboard.settings.syncDirectory.modeBadgeJsonAndPdf")
                      : t("dashboard.settings.syncDirectory.modeBadgeJson")}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={isBackupSyncing}
                    className="hover:bg-status-success/10"
                    onClick={() => void syncBackupNow()}
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 mr-1.5 ${isBackupSyncing ? "animate-spin" : ""}`}
                    />
                    {t("dashboard.settings.syncDirectory.syncNow")}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="hover:bg-status-success/10"
                    onClick={() => setIsBackupDialogOpen(true)}
                  >
                    <Settings className="w-4 h-4 mr-1.5" />
                    {t("dashboard.resumes.view")}
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          ) : backupStatus === "needs-permission" ? (
            <Alert className="mb-6 rounded-2xl border border-black/[0.08] bg-craft-yellow/75 text-craft-ink">
              <KeyRound className="h-4 w-4 text-status-warning" />
              <AlertTitle>
                {t("dashboard.settings.syncDirectory.statusNeedsPermission")}
              </AlertTitle>
              <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  {t("dashboard.settings.syncDirectory.needsPermissionBanner", {
                    folder: backupFolderPath,
                  })}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsBackupDialogOpen(true)}
                  >
                    <FolderOpen className="w-3.5 h-3.5 mr-1.5" />
                    {t("dashboard.settings.syncDirectory.changeFolder")}
                  </Button>
                  <Button
                    size="sm"
                    disabled={isBackupSyncing}
                    onClick={() => void reauthorizeBackup({ autoSync: true })}
                  >
                    <KeyRound className="w-3.5 h-3.5 mr-1.5" />
                    {t("dashboard.settings.syncDirectory.reauthorize")}
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          ) : (
            <Alert
              variant="destructive"
              className="mb-6 rounded-2xl border border-black/[0.08] bg-craft-orange/55 text-craft-ink"
            >
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>{t("dashboard.resumes.notice.title")}</AlertTitle>
              <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-destructive-text">
                  {t("dashboard.resumes.notice.description")}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  className="hover:bg-destructive-text/10"
                  onClick={() => {
                    if (supportsDirectoryPicker) {
                      setIsBackupDialogOpen(true);
                    } else {
                      router.push("/app/dashboard/settings");
                    }
                  }}
                >
                  {supportsDirectoryPicker ? (
                    <>
                      <FolderOpen className="w-4 h-4 mr-1.5" />
                      {t("dashboard.settings.syncDirectory.selectFolder")}
                    </>
                  ) : (
                    <>
                      <Settings className="w-4 h-4 mr-2" />
                      {t("dashboard.resumes.notice.goToSettings")}
                    </>
                  )}
                </Button>
              </AlertDescription>
            </Alert>
          )}
          <LocalBackupDialog
            open={isBackupDialogOpen}
            onOpenChange={setIsBackupDialogOpen}
          />
        </motion.div>

        <motion.div
          className="px-4 sm:px-6 flex items-center justify-between"
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          <h1 className="font-serif text-3xl sm:text-4xl font-normal tracking-tight text-craft-ink dark:text-foreground">
            {t("dashboard.resumes.myResume")}
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            {sortedResumes.length >= 2 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 gap-1.5 rounded-full border-black/[0.1] bg-white hover:bg-black/[0.03]"
                onClick={() => {
                  setDiffSelection({
                    baseId: sortedResumes[1]?.[0],
                    targetId: sortedResumes[0]?.[0],
                  });
                  setIsDiffDialogOpen(true);
                }}
              >
                <GitCompareArrows className="h-4 w-4" />
                <span className="hidden sm:inline">{t("dashboard.resumes.compareDiff")}</span>
              </Button>
            )}
            {sortedResumes.length >= 1 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 gap-1.5 rounded-full border-black/[0.1] bg-white hover:bg-black/[0.03]"
                onClick={handleExportAllZip}
              >
                <Archive className="h-4 w-4" />
                <span className="hidden sm:inline">{t("dashboard.resumes.zipBackup")}</span>
              </Button>
            )}
            <AnimatedImportButton
              onClick={() => setIsImportDialogOpen(true)}
              t={t}
            />
            <motion.div
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: "spring", stiffness: 400, damping: 17 }}
            >
              <Button
                onClick={() => setIsCreateModalOpen(true)}
                variant="default"
                className="h-9 rounded-full bg-craft-ink px-5 text-white hover:bg-craft-ink/90 dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/90"
              >
                <Plus className="mr-2 h-4 w-4" />
                {t("dashboard.resumes.create")}
              </Button>
            </motion.div>
          </div>
        </motion.div>

        <motion.div
          className="flex-1 w-full p-3 sm:p-6"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.2 }}
        >
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-3">
            {Object.keys(resumes).length === 0 && (
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="flex min-h-40 items-center justify-center gap-3 border border-dashed border-stone-400 bg-stone-50 text-stone-800 dark:bg-card dark:text-foreground"
              >
                <Plus size={20} />
                {t("dashboard.resumes.newResume")}
              </button>
            )}
            <AnimatePresence>
              {sortedResumes.map(([id, resume], index) => (
                <ResumeCardItem
                  key={id}
                  id={id}
                  resume={resume}
                  t={t}
                  locale={locale}
                  router={router}
                  deleteResume={deleteResume}
                  duplicateResume={duplicateResume}
                  branchResume={branchVariantResume}
                  onCompareDiff={(variant) => {
                    setDiffSelection({
                      baseId: variant.parentResumeId || sortedResumes[0]?.[0],
                      targetId: variant.id,
                    });
                    setIsDiffDialogOpen(true);
                  }}
                  index={index}
                />
              ))}
            </AnimatePresence>
          </div>
        </motion.div>

        {isCreateModalOpen && (
          <Suspense fallback={null}>
            <CreateResumeModal
              open={isCreateModalOpen}
              onOpenChange={setIsCreateModalOpen}
              onCreate={handleCreateFromModal}
              onCreateGuidedResume={handleCreateGuidedResume}
            />
          </Suspense>
        )}

        {isImportDialogOpen && (
          <Suspense fallback={null}>
            <ImportResumeDialog
              open={isImportDialogOpen}
              isImporting={isImporting}
              onOpenChange={setIsImportDialogOpen}
              jsonFileInputRef={jsonFileInputRef}
              onJsonFileChange={handleJsonFileChange}
              onConfirmCalibratedResume={handleConfirmCalibratedResume}
              onRestoreZipResumes={handleRestoreZipResumes}
            />
          </Suspense>
        )}

        {isDiffDialogOpen && (
          <Suspense fallback={null}>
            <ResumeDiffDialog
              open={isDiffDialogOpen}
              onOpenChange={setIsDiffDialogOpen}
              resumes={sortedResumes.map(([, r]) => r)}
              initialBaseId={diffSelection.baseId}
              initialTargetId={diffSelection.targetId}
            />
          </Suspense>
        )}
      </motion.div>
    </ScrollArea>
  );
};
