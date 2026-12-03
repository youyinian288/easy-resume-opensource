import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  Edit2,
  Redo2,
  ShieldAlert,
  ShieldCheck,
  Undo2,
} from "lucide-react";
import { useTranslations } from "@/i18n/LocaleProvider";
import { useRouter } from "@/shared/utils/navigation";
import { useResumeStore } from "@/store/useResumeStore";
import { useGrammarStore } from "@/store/useGrammarStore";
import { getConfig, getFileHandle } from "@/services/localDirectoryStore";
import { Button } from "@/design-system/Button";
import { Input } from "@/design-system/Input";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/design-system/Tooltip";
import PdfExport from "@/features/export/ExportDialogMenu";
import AITranslateResumeDialog from "@/features/ai-tools/TranslateResumeModal";

const LazyGrammarDrawer = React.lazy(() =>
  import("./GrammarDrawer").then((mod) => ({ default: mod.GrammarCheckDrawer })),
);

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(
    target.isContentEditable ||
      target.closest("[contenteditable='true']") ||
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement,
  );
}

export interface EditorToolbarProps {
  isMobile?: boolean;
}

export function EditorHeader({ isMobile: _isMobile }: EditorToolbarProps) {
  const t = useTranslations();
  const router = useRouter();

  const resumeId = useResumeStore((s) => s.activeResume?.id);
  const resumeTitle = useResumeStore((s) => s.activeResume?.title);
  const updateResumeTitle = useResumeStore((s) => s.updateResumeTitle);
  const undo = useResumeStore((s) => s.undo);
  const redo = useResumeStore((s) => s.redo);
  const hasUndo = useResumeStore((s) =>
    Boolean(s.activeResumeId && (s.history[s.activeResumeId]?.length ?? 0) > 0),
  );
  const hasRedo = useResumeStore((s) =>
    Boolean(s.activeResumeId && (s.future[s.activeResumeId]?.length ?? 0) > 0),
  );
  const errorCount = useGrammarStore((s) => s.errors.length);

  const [drawerMounted, setDrawerMounted] = useState(false);
  const [backupConfigured, setBackupConfigured] = useState<boolean | null>(null);
  const [backupPath, setBackupPath] = useState("");

  useEffect(() => {
    if (errorCount > 0) setDrawerMounted(true);
  }, [errorCount]);

  useEffect(() => {
    const open = () => setDrawerMounted(true);
    document.addEventListener("open-grammar-drawer", open);
    return () => document.removeEventListener("open-grammar-drawer", open);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [handle, path] = await Promise.all([
          getFileHandle("syncDirectory"),
          getConfig("syncDirectoryPath"),
        ]);
        if (!active) return;
        setBackupConfigured(Boolean(handle));
        setBackupPath(path || "");
      } catch {
        if (active) setBackupConfigured(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || isEditableElement(event.target)) {
        return;
      }
      const key = event.key.toLowerCase();
      if (key === "z" && !event.shiftKey) {
        event.preventDefault();
        undo();
      } else if (key === "y" || (key === "z" && event.shiftKey)) {
        event.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [undo, redo]);

  const undoLabel = t("richEditor.undo");
  const redoLabel = t("richEditor.redo");

  return (
    <motion.header
      className="sticky top-0 z-10 h-16 shrink-0 border-b bg-background"
      initial={{ y: -100 }}
      animate={{ y: 0 }}
    >
      <div className="flex h-full items-center justify-between gap-2 pl-3 pr-2 sm:pl-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-4">
          <motion.div
            className="flex min-w-0 cursor-pointer items-center"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => router.push("/app/dashboard/resumes")}
          >
            <span className="break-words text-sm font-semibold leading-tight sm:text-lg">
              {t("common.title")}
            </span>
          </motion.div>

          <span className="hidden font-light text-muted-foreground/30 md:inline-block">
            /
          </span>

          <div className="group relative hidden shrink-0 items-center md:flex">
            <Input
              key={resumeId || "resume-title"}
              defaultValue={resumeTitle || ""}
              onBlur={(e) => updateResumeTitle(e.target.value || "未命名简历")}
              className="h-8 w-36 rounded-md border-transparent bg-muted/30 px-2.5 py-1 pr-8 text-sm font-medium text-foreground/90 shadow-none transition-colors hover:bg-muted/60 hover:text-foreground focus:bg-background focus-visible:border-border focus-visible:ring-1 focus-visible:ring-ring lg:w-56"
              placeholder="简历名称"
            />
            <Edit2 className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-muted-foreground/40 transition-colors group-hover:text-muted-foreground/80" />
          </div>

          {backupConfigured !== null && (
            <TooltipProvider delayDuration={100}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <motion.div
                    className={`ml-2 hidden cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors md:flex ${
                      backupConfigured
                        ? "text-emerald-600/80 hover:bg-emerald-100/50 dark:text-emerald-500/80 dark:hover:bg-emerald-900/30"
                        : "text-amber-600/80 hover:bg-amber-100/50 dark:text-amber-500/80 dark:hover:bg-amber-900/30"
                    }`}
                    initial={{ opacity: 0, x: -5 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3, duration: 0.3 }}
                    onClick={() => router.push("/app/dashboard/settings")}
                  >
                    {backupConfigured ? (
                      <>
                        <ShieldCheck className="h-4 w-4" />
                        <span>{t("previewDock.backup.configured")}</span>
                      </>
                    ) : (
                      <>
                        <motion.div
                          animate={{ scale: [1, 1.15, 1] }}
                          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                          className="relative"
                        >
                          <ShieldAlert className="h-4 w-4" />
                          <span className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-amber-500" />
                        </motion.div>
                        <span>{t("previewDock.backup.notConfigured")}</span>
                      </>
                    )}
                  </motion.div>
                </TooltipTrigger>
                <TooltipContent side="bottom" sideOffset={8} className="max-w-[240px]">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs font-medium">
                      {t(
                        backupConfigured
                          ? "previewDock.backup.configured"
                          : "previewDock.backup.notConfigured",
                      )}
                    </span>
                    <span className="truncate text-[10px] text-muted-foreground">
                      {backupConfigured
                        ? backupPath
                        : t("previewDock.backup.clickToConfigure")}
                    </span>
                  </div>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>

        <div className="flex shrink-0 items-center space-x-3">
          <div className="hidden items-center gap-1 md:flex">
            <TooltipProvider delayDuration={100}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={undo}
                    disabled={!hasUndo}
                    aria-label={undoLabel}
                  >
                    <Undo2 className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">{undoLabel}</TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <TooltipProvider delayDuration={100}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={redo}
                    disabled={!hasRedo}
                    aria-label={redoLabel}
                  >
                    <Redo2 className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">{redoLabel}</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>

          {drawerMounted && (
            <React.Suspense fallback={null}>
              <LazyGrammarDrawer />
            </React.Suspense>
          )}

          {errorCount > 0 && (
            <div
              className="flex cursor-pointer items-center space-x-1 animate-pulse"
              onClick={() =>
                document.dispatchEvent(new CustomEvent("open-grammar-drawer"))
              }
            >
              <AlertCircle className="h-4 w-4 text-red-500" />
              <span className="text-sm text-red-500">
                {t("grammarCheck.found_issues", { count: errorCount })}
              </span>
            </div>
          )}

          <div className="flex items-center gap-2">
            <AITranslateResumeDialog />
            <PdfExport />
          </div>
        </div>
      </div>
    </motion.header>
  );
}
