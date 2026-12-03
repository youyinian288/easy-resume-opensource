import type React from "react";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, Plus, Settings } from "lucide-react";
import { toast } from "sonner";
import { useShallow } from "zustand/react/shallow";
import pdfWorkerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";
import type { ResumeData } from "@/domain/resume/schema";
import { createResumeFromAIResult } from "@/domain/resume/importBuilder";
import { DEFAULT_TEMPLATES } from "@/features/resume-renderer/catalog";
import { useLocale, useTranslations } from "@/i18n/LocaleProvider";
import { useRouter } from "@/shared/utils/navigation";
import { useResumeStore } from "@/store/useResumeStore";
import { useAIConfigStore } from "@/store/useAIConfigStore";
import { getConfig, getFileHandle } from "@/services/localDirectoryStore";
import {
  getTaskModel,
  isModelConfigured,
  modelDisplayName,
  toAIConnection,
} from "@/config/ai-models";
import {
  isPdfImportConfigured,
  MAX_PDF_FILE_BYTES,
  MAX_PDF_IMPORT_PAGES,
  MAX_PDF_REQUEST_BYTES,
} from "@/config/pdf-import";
import {
  pdfImportErrorMessage,
  requestPdfImport,
} from "@/services/aiClient";
import {
  ResumeImportError,
  validateResume,
  type ImportedResumeContent,
} from "@/domain/resume/importSchema";
import { Alert, AlertDescription, AlertTitle } from "@/design-system/Alert";
import { Button } from "@/design-system/Button";
import { ScrollArea } from "@/design-system/ScrollArea";
import { ImportTriggerButton } from "./ImportTriggerButton";
import { NewResumeDialog } from "./NewResumeDialog";
import { PdfImportModal } from "./PdfImportModal";
import { MarkdownImportModal } from "./MarkdownImportModal";
import { ImportReviewSummary } from "./ImportReviewSummary";
import { ResumeGridCard } from "./ResumeGridCard";

const PDF_JPEG_QUALITY = 0.82;
const PDF_MAX_WIDTH = 1600;

interface PendingImportDraft {
  content: ImportedResumeContent;
  fileName: string;
  source: "pdf" | "markdown";
  warnings: string[];
}

function stripQueryParams(...keys: string[]): void {
  if (typeof window === "undefined") return;
  const next = new URL(window.location.href);
  keys.forEach((k) => next.searchParams.delete(k));
  window.history.replaceState(
    {},
    "",
    next.pathname + (next.search ? `?${next.searchParams}` : ""),
  );
}

async function renderPdfPagesToJpegs(file: File): Promise<string[]> {
  if (file.size > MAX_PDF_FILE_BYTES) {
    throw new ResumeImportError("fileTooLarge");
  }
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  task.onPassword = () => {
    void task.destroy();
  };

  try {
    const doc = await task.promise;
    if (doc.numPages > MAX_PDF_IMPORT_PAGES) {
      throw new ResumeImportError("tooManyPages");
    }

    const images: string[] = [];
    let totalBytes = 0;

    for (let pageNo = 1; pageNo <= doc.numPages; pageNo += 1) {
      const page = await doc.getPage(pageNo);
      const baseViewport = page.getViewport({ scale: 2 });
      const ratio = Math.min(
        1,
        PDF_MAX_WIDTH / baseViewport.width,
        3000 / baseViewport.height,
      );
      const viewport = page.getViewport({ scale: 2 * ratio });
      const canvas = document.createElement("canvas");

      try {
        const ctx = canvas.getContext("2d", { alpha: false });
        if (!ctx) throw new ResumeImportError("invalidPdf");
        canvas.width = Math.max(1, Math.floor(viewport.width));
        canvas.height = Math.max(1, Math.floor(viewport.height));
        await page.render({ canvas, canvasContext: ctx, viewport }).promise;

        const dataUrl = canvas.toDataURL("image/jpeg", PDF_JPEG_QUALITY);
        totalBytes += dataUrl.length;
        if (totalBytes > MAX_PDF_REQUEST_BYTES) {
          throw new ResumeImportError("requestTooLarge");
        }
        images.push(dataUrl);
      } finally {
        canvas.width = 0;
        canvas.height = 0;
        page.cleanup();
      }
    }
    return images;
  } finally {
    await task.destroy();
  }
}

export function ResumesDashboardView() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();

  const { resumes, setActiveResume, addResume, deleteResume, createResume } =
    useResumeStore(
      useShallow((s) => ({
        resumes: s.resumes,
        setActiveResume: s.setActiveResume,
        addResume: s.addResume,
        deleteResume: s.deleteResume,
        createResume: s.createResume,
      })),
    );

  const aiConfig = useAIConfigStore();
  const pdfModel = getTaskModel(aiConfig, "pdf");
  const textModel = getTaskModel(aiConfig, "text");
  const markdownModel = isModelConfigured(textModel) ? textModel : pdfModel;

  const [pendingImport, setPendingImport] = useState<PendingImportDraft | null>(
    null,
  );
  const [markdownOpen, setMarkdownOpen] = useState(false);
  const [markdownDraftSeq, setMarkdownDraftSeq] = useState(0);
  const [syncFolderReady, setSyncFolderReady] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importing, setImporting] = useState(false);

  const jsonInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const templateQueryConsumed = useRef(false);

  const createWithTemplate = (templateId: string | null) => {
    const newId = createResume(templateId, !templateId);
    if (templateId) {
      const tpl = DEFAULT_TEMPLATES.find((entry) => entry.id === templateId);
      if (tpl) {
        const state = useResumeStore.getState();
        const doc = state.resumes[newId];
        if (doc) {
          state.updateResume(newId, {
            globalSettings: {
              ...doc.globalSettings,
              themeColor: tpl.colorScheme.primary,
              sectionSpacing: tpl.spacing.sectionGap,
              paragraphSpacing: tpl.spacing.itemGap,
              pagePadding: tpl.spacing.contentPadding,
            },
            basic: { ...doc.basic, layout: tpl.basic.layout },
          });
        }
      }
    }
    setCreateOpen(false);
    setActiveResume(newId);
    router.push({ to: "/app/workbench/$id", params: { id: newId } });
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const action = params.get("action");
    const tplParam = params.get("template");

    if (
      tplParam &&
      !templateQueryConsumed.current &&
      DEFAULT_TEMPLATES.some((entry) => entry.id === tplParam)
    ) {
      templateQueryConsumed.current = true;
      stripQueryParams("template", "action");
      createWithTemplate(tplParam);
      return;
    }

    if (action === "import") {
      setImportOpen(true);
      stripQueryParams("action");
    } else if (action === "create") {
      setCreateOpen(true);
      stripQueryParams("action");
    }

    void (async () => {
      try {
        const [handle, path] = await Promise.all([
          getFileHandle("syncDirectory"),
          getConfig("syncDirectoryPath"),
        ]);
        if (handle && path) setSyncFolderReady(true);
      } catch (err) {
        console.error("Error loading saved config:", err);
      }
    })();
  }, []);

  const handleDuplicate = async (source: ResumeData) => {
    const { generateUUID } = await import("@/services/idGenerator");
    const now = new Date().toISOString();
    const { id: _oldId, ...rest } = source;
    addResume({
      ...rest,
      id: generateUUID(),
      title: `${source.title || t("dashboard.resumes.untitled")} - ${t("common.copy")}`,
      createdAt: now,
      updatedAt: now,
    });
    toast.success(t("previewDock.copyResume.success"));
  };

  const handleJsonChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || importing) return;

    try {
      setImporting(true);
      const parsed = JSON.parse(await file.text());
      const now = new Date().toISOString();
      const [{ generateUUID }, { initialResumeState }] = await Promise.all([
        import("@/services/idGenerator"),
        import("@/config/initialResumeData"),
      ]);
      const newId = addResume({
        ...(initialResumeState as ResumeData),
        ...parsed,
        id: generateUUID(),
        createdAt: now,
        updatedAt: now,
      });
      setActiveResume(newId);
      setImportOpen(false);
      toast.success(t("dashboard.resumes.importSuccess"));
      router.push({ to: "/app/workbench/$id", params: { id: newId } });
    } catch (err) {
      console.error("Import JSON error:", err);
      toast.error(t("dashboard.resumes.importError"));
    } finally {
      setImporting(false);
    }
  };

  const handlePdfChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || importing) return;

    try {
      setImporting(true);
      if (!isPdfImportConfigured(pdfModel)) {
        toast.error(t("dashboard.resumes.importDialog.configRequired"));
        router.push("/app/dashboard/ai");
        return;
      }
      const images = await renderPdfPagesToJpegs(file);
      const data = await requestPdfImport(toAIConnection(pdfModel), images);
      if (!data.resume) throw new ResumeImportError("invalidOutput");
      const baseName = file.name.replace(/\.[^.]+$/, "").trim();
      const validated = validateResume(data.resume);
      setPendingImport({
        content: validated.resume,
        fileName: baseName,
        source: "pdf",
        warnings: validated.warnings,
      });
      setImportOpen(false);
    } catch (err) {
      toast.error(pdfImportErrorMessage(err, t));
    } finally {
      setImporting(false);
    }
  };

  const confirmImport = () => {
    if (!pendingImport) return;
    const newId = addResume(
      createResumeFromAIResult(
        pendingImport.content,
        pendingImport.fileName,
        locale,
      ),
    );
    setActiveResume(newId);
    const src = pendingImport.source;
    setPendingImport(null);
    if (src === "markdown") setMarkdownDraftSeq((seq) => seq + 1);
    toast.success(
      t(
        src === "markdown"
          ? "dashboard.resumes.importDialog.markdownSuccess"
          : "dashboard.resumes.importDialog.pdfSuccess",
      ),
    );
    router.push({ to: "/app/workbench/$id", params: { id: newId } });
  };

  const sortedEntries = Object.entries(resumes).sort(([, a], [, b]) => {
    const ta = new Date(a.updatedAt || a.createdAt || 0).getTime();
    const tb = new Date(b.updatedAt || b.createdAt || 0).getTime();
    return tb - ta;
  });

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
          {syncFolderReady ? (
            <Alert className="mb-6 border-green-200 bg-green-50/50 dark:border-green-900 dark:bg-green-950/30">
              <AlertDescription className="flex items-center justify-between">
                <span className="text-green-700 dark:text-green-400">
                  {t("dashboard.resumes.synced")}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  className="ml-4 hover:bg-green-100 dark:hover:bg-green-900"
                  onClick={() => router.push("/app/dashboard/settings")}
                >
                  <Settings className="mr-2 h-4 w-4" />
                  {t("dashboard.resumes.view")}
                </Button>
              </AlertDescription>
            </Alert>
          ) : (
            <Alert
              variant="destructive"
              className="mb-6 border-red-200 bg-red-50/50 dark:border-red-900 dark:bg-red-950/30"
            >
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>{t("dashboard.resumes.notice.title")}</AlertTitle>
              <AlertDescription className="flex items-center justify-between">
                <span className="text-red-700 dark:text-red-400">
                  {t("dashboard.resumes.notice.description")}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  className="ml-4 hover:bg-red-100 dark:hover:bg-red-900"
                  onClick={() => router.push("/app/dashboard/settings")}
                >
                  <Settings className="mr-2 h-4 w-4" />
                  {t("dashboard.resumes.notice.goToSettings")}
                </Button>
              </AlertDescription>
            </Alert>
          )}
        </motion.div>

        <motion.div
          className="flex items-center justify-between px-4 sm:px-6"
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-foreground">
            {t("dashboard.resumes.myResume")}
          </h1>
          <div className="flex items-center space-x-2">
            <ImportTriggerButton onClick={() => setImportOpen(true)} t={t} />
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              transition={{ type: "spring", stiffness: 400, damping: 17 }}
            >
              <Button
                onClick={() => setCreateOpen(true)}
                variant="default"
                className="bg-gray-900 text-white hover:bg-gray-800 dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/90"
              >
                <Plus className="mr-2 h-4 w-4" />
                {t("dashboard.resumes.create")}
              </Button>
            </motion.div>
          </div>
        </motion.div>

        <motion.div
          className="w-full flex-1 p-3 sm:p-6"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.2 }}
        >
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-3">
            {sortedEntries.length === 0 && (
              <button
                onClick={() => setCreateOpen(true)}
                className="flex min-h-40 items-center justify-center gap-3 border border-dashed border-stone-400 bg-stone-50 text-stone-800 dark:bg-card dark:text-foreground"
              >
                <Plus size={20} />
                {t("dashboard.resumes.newResume")}
              </button>
            )}

            <AnimatePresence>
              {sortedEntries.map(([id, resume], idx) => (
                <ResumeGridCard
                  key={id}
                  id={id}
                  resume={resume}
                  t={t}
                  locale={locale}
                  onOpen={(targetId) =>
                    router.push({
                      to: "/app/workbench/$id",
                      params: { id: targetId },
                    })
                  }
                  onDelete={deleteResume}
                  onDuplicate={handleDuplicate}
                  index={idx}
                />
              ))}
            </AnimatePresence>
          </div>
        </motion.div>

        <NewResumeDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          onCreate={createWithTemplate}
        />

        <ImportReviewSummary
          content={pendingImport?.content ?? null}
          source={pendingImport?.source}
          warnings={pendingImport?.warnings}
          onCancel={() => {
            if (pendingImport?.source === "markdown") setMarkdownOpen(true);
            setPendingImport(null);
          }}
          onConfirm={confirmImport}
        />

        <MarkdownImportModal
          key={markdownDraftSeq}
          open={markdownOpen}
          connection={markdownModel}
          onOpenChange={setMarkdownOpen}
          onConfigure={() => router.push("/app/dashboard/ai")}
          onParsed={(content, fileName, warnings) =>
            setPendingImport({ content, fileName, warnings, source: "markdown" })
          }
        />

        <PdfImportModal
          modelLabel={
            isPdfImportConfigured(pdfModel) && pdfModel
              ? modelDisplayName(pdfModel)
              : t("dashboard.resumes.importDialog.modelNotConfigured")
          }
          markdownModelLabel={
            isModelConfigured(markdownModel) && markdownModel
              ? modelDisplayName(markdownModel)
              : t("dashboard.resumes.importDialog.modelNotConfigured")
          }
          pdfProvider={
            isPdfImportConfigured(pdfModel) ? pdfModel?.provider : undefined
          }
          markdownProvider={
            isModelConfigured(markdownModel)
              ? markdownModel?.provider
              : undefined
          }
          onMarkdown={() => {
            setImportOpen(false);
            setMarkdownOpen(true);
          }}
          onConfigure={() => router.push("/app/dashboard/ai")}
          open={importOpen}
          isImporting={importing}
          onOpenChange={setImportOpen}
          jsonFileInputRef={jsonInputRef}
          pdfFileInputRef={pdfInputRef}
          onJsonFileChange={handleJsonChange}
          onPdfFileChange={handlePdfChange}
        />
      </motion.div>
    </ScrollArea>
  );
}

export const runtime = "edge";

export default function ResumesDashboardRoute() {
  return <ResumesDashboardView />;
}
