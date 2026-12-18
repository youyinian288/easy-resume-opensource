import React, { useEffect, useState } from "react";
import { useTranslations } from "@/i18n/compat/client";
import {
  ShieldCheck,
  ShieldAlert,
  Edit2,
  Undo2,
  Redo2,
  KeyRound,
} from "lucide-react";
import { useRouter } from "@/lib/navigation";
import { Input } from "@/components/ui/input";
import PdfExport from "../shared/PdfExport";
import AtsCheckDialog from "../shared/AtsCheckDialog";
import TailorTrackDialog from "../shared/TailorTrackDialog";
import AITranslateResumeDialog from "../shared/ai/AITranslateResumeDialog";
import { useResumeStore } from "@/store/useResumeStore";
import { useAIConfigStore } from "@/store/useAIConfigStore";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { useLocalBackupDirectory } from "@/hooks/useLocalBackupDirectory";
import LocalBackupDialog from "../shared/LocalBackupDialog";

interface EditorHeaderProps {
  isMobile?: boolean;
}

export function EditorHeader({ isMobile }: EditorHeaderProps) {
  const resumeId = useResumeStore((state) => state.activeResume?.id);
  const zeroAiMode = useAIConfigStore((state) => state.zeroAiMode);
  const resumeTitle = useResumeStore((state) => state.activeResume?.title);
  const updateResumeTitle = useResumeStore((state) => state.updateResumeTitle);
  const undo = useResumeStore((state) => state.undo);
  const redo = useResumeStore((state) => state.redo);
  const hasUndo = useResumeStore((state) =>
    Boolean(
      state.activeResumeId &&
        (state.history[state.activeResumeId]?.length ?? 0) > 0
    )
  );
  const hasRedo = useResumeStore((state) =>
    Boolean(
      state.activeResumeId &&
        (state.future[state.activeResumeId]?.length ?? 0) > 0
    )
  );
  const router = useRouter();
  const t = useTranslations();
  const undoLabel = t("richEditor.undo");
  const redoLabel = t("richEditor.redo");

  const {
    status: backupStatus,
    loading: backupLoading,
    folderPath: backupPath,
    saveMode: backupSaveMode,
    reauthorize: reauthorizeBackup,
  } = useLocalBackupDirectory();
  const [isBackupDialogOpen, setIsBackupDialogOpen] = useState(false);

  useEffect(() => {
    const isEditableTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) {
        return false;
      }

      return (
        target.isContentEditable ||
        target.closest("[contenteditable='true']") ||
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement
      );
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      const isModifierPressed = event.metaKey || event.ctrlKey;
      if (!isModifierPressed || isEditableTarget(event.target)) {
        return;
      }

      const key = event.key.toLowerCase();
      if (key === "z" && !event.shiftKey) {
        event.preventDefault();
        undo();
        return;
      }

      if (key === "y" || (key === "z" && event.shiftKey)) {
        event.preventDefault();
        redo();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [undo, redo]);

  return (
    <header className="sticky top-0 z-10 h-14 shrink-0 overflow-hidden border-b border-black/[0.08] bg-[#fcf9f7]/88 backdrop-blur-md">
      <div className="flex h-full items-center justify-between gap-2 px-3 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3 overflow-hidden">
          <div
            className="flex min-w-0 shrink cursor-pointer items-center transition-opacity hover:opacity-75"
            onClick={() => {
              router.push("/app/dashboard/resumes");
            }}
          >
            <span className="truncate whitespace-nowrap text-sm font-semibold leading-tight sm:text-base xl:hidden">
              {t("common.title").split(/\s*[-–—|·]\s*/)[0]}
            </span>
            <span className="hidden xl:inline truncate whitespace-nowrap text-base font-semibold leading-tight">
              {t("common.title")}
            </span>
          </div>

          {!isMobile && (
            <>
              <span className="text-muted-foreground/30 max-lg:hidden inline-block shrink-0 font-light">/</span>

              <div className="group relative max-lg:hidden shrink-0 items-center flex">
                <Input
                  key={resumeId || "resume-title"}
                  defaultValue={resumeTitle || ""}
                  onBlur={(e) => {
                    updateResumeTitle(
                      e.target.value || t("workbench.editorHeader.untitled")
                    );
                  }}
                  className="w-36 xl:w-64 text-sm h-8 bg-black/[0.04] border-transparent hover:bg-black/[0.07] focus:bg-white transition-colors px-3.5 py-1 pr-8 shadow-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:border-black/15 rounded-full font-medium text-foreground/90 hover:text-foreground"
                  placeholder={t("workbench.editorHeader.titlePlaceholder")}
                />
                <Edit2 className="w-3.5 h-3.5 absolute right-2.5 text-muted-foreground/40 pointer-events-none transition-colors group-hover:text-muted-foreground/80" />
              </div>
            </>
          )}

          {/* Backup Status Badge */}
          {!isMobile && !backupLoading && (
            <TooltipProvider delayDuration={100}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    className={`
                      max-lg:hidden flex shrink-0 items-center gap-1.5 px-2 py-1 rounded cursor-pointer
                      text-xs font-medium transition-colors ml-1
                      ${backupStatus === "ready"
                        ? "text-status-success hover:bg-status-success-soft"
                        : "text-status-warning hover:bg-status-warning-soft"
                      }
                    `}
                    onClick={() => {
                      if (backupStatus === "needs-permission") {
                        void reauthorizeBackup({ autoSync: true });
                        return;
                      }
                      setIsBackupDialogOpen(true);
                    }}
                  >
                    {backupStatus === "ready" ? (
                      <>
                        <ShieldCheck className="w-4 h-4 shrink-0" />
                        <span className="hidden xl:inline whitespace-nowrap">{t("previewDock.backup.configured")}</span>
                      </>
                    ) : backupStatus === "needs-permission" ? (
                      <>
                        <div className="relative shrink-0">
                          <KeyRound className="w-4 h-4" />
                          <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-status-warning animate-pulse" />
                        </div>
                        <span className="hidden xl:inline whitespace-nowrap">{t("previewDock.backup.needsPermission")}</span>
                      </>
                    ) : (
                      <>
                        <div className="relative shrink-0">
                          <ShieldAlert className="w-4 h-4" />
                          <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-status-warning" />
                        </div>
                        <span className="hidden xl:inline whitespace-nowrap">{t("previewDock.backup.notConfigured")}</span>
                      </>
                    )}
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom" sideOffset={8} className="max-w-[260px]">
                  {backupStatus === "ready" ? (
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs font-medium">
                        {t("previewDock.backup.configured")} ·{" "}
                        {backupSaveMode === "json-and-pdf"
                          ? t("dashboard.settings.syncDirectory.modeBadgeJsonAndPdf")
                          : t("dashboard.settings.syncDirectory.modeBadgeJson")}
                      </span>
                      <span className="text-[10px] text-muted-foreground truncate">
                        {backupPath}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {t("previewDock.backup.clickToManage")}
                      </span>
                    </div>
                  ) : backupStatus === "needs-permission" ? (
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs font-medium">
                        {t("previewDock.backup.needsPermission")}
                      </span>
                      <span className="text-[10px] text-muted-foreground truncate">
                        {backupPath}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {t("previewDock.backup.clickToReauthorize")}
                      </span>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs font-medium">
                        {t("previewDock.backup.notConfigured")}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {t("previewDock.backup.clickToConfigure")}
                      </span>
                    </div>
                  )}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
          <LocalBackupDialog
            open={isBackupDialogOpen}
            onOpenChange={setIsBackupDialogOpen}
          />
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          {!isMobile && (
            <div className="max-lg:hidden flex items-center gap-1">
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
          )}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <TailorTrackDialog />
            {!isMobile && <AtsCheckDialog />}
            {!zeroAiMode && <AITranslateResumeDialog />}
            <PdfExport />
          </div>
        </div>
      </div>
    </header>
  );
}
