import React, { useEffect, useState } from "react";
import {
  FileJson,
  FileText,
  FolderCheck,
  FolderOpen,
  KeyRound,
  RefreshCw,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useRouter } from "@/lib/navigation";
import { useTranslations } from "@/i18n/compat/client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useLocalBackupDirectory } from "@/hooks/useLocalBackupDirectory";
import type { LocalBackupSaveMode } from "@/utils/resumeFileSync";
import { cn } from "@/lib/utils";

interface LocalBackupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const LocalBackupDialog: React.FC<LocalBackupDialogProps> = ({
  open,
  onOpenChange,
}) => {
  const t = useTranslations("dashboard.settings.syncDirectory");
  const router = useRouter();
  const {
    status,
    folderPath,
    saveMode,
    supportsDirectoryPicker,
    isSyncing,
    selectDirectory,
    reauthorize,
    removeDirectory,
    updateSaveMode,
    syncNow,
  } = useLocalBackupDirectory();

  const [draftMode, setDraftMode] = useState<LocalBackupSaveMode>(saveMode);

  useEffect(() => {
    setDraftMode(saveMode);
  }, [saveMode, open]);

  const handleModeSelect = async (mode: LocalBackupSaveMode) => {
    setDraftMode(mode);
    await updateSaveMode(mode);
  };

  const handlePickFolder = async () => {
    const ok = await selectDirectory({ saveMode: draftMode, autoSync: true });
    if (ok && status === "unconfigured") {
      onOpenChange(false);
    }
  };

  const handleReauthorize = async () => {
    const ok = await reauthorize({ autoSync: true });
    if (ok) {
      onOpenChange(false);
    }
  };

  const isConfigured = status === "ready" || status === "needs-permission";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg rounded-2xl border border-border bg-background p-6 shadow-lg">
        <DialogHeader className="space-y-2 text-left">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-secondary/70">
              {status === "ready" ? (
                <FolderCheck className="size-4.5 text-status-success" />
              ) : status === "needs-permission" ? (
                <ShieldAlert className="size-4.5 text-status-warning" />
              ) : (
                <FolderOpen className="size-4.5 text-foreground" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <DialogTitle className="text-base font-semibold tracking-tight">
                  {t("dialogTitle")}
                </DialogTitle>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium",
                    status === "ready"
                      ? "border-status-success/25 bg-status-success-soft text-status-success"
                      : status === "needs-permission"
                        ? "border-status-warning/30 bg-status-warning-soft text-status-warning"
                        : "border-border/70 bg-secondary/60 text-muted-foreground"
                  )}
                >
                  {status === "ready"
                    ? t("statusConfigured")
                    : status === "needs-permission"
                      ? t("statusNeedsPermission")
                      : t("statusNotConfigured")}
                </span>
              </div>
            </div>
          </div>
          <DialogDescription className="text-xs sm:text-sm leading-relaxed text-muted-foreground">
            {t("dialogDesc")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1">
          {!supportsDirectoryPicker ? (
            <div className="rounded-xl border border-border bg-muted/40 p-3.5 text-xs leading-relaxed text-muted-foreground">
              {t("unsupportedBrowser")}
            </div>
          ) : (
            <>
              {isConfigured && (
                <div
                  className={cn(
                    "rounded-xl border p-3.5 space-y-2",
                    status === "needs-permission"
                      ? "border-status-warning/35 bg-status-warning-soft/50"
                      : "border-border/80 bg-muted/30"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      {status === "ready" ? (
                        <FolderCheck className="size-4 shrink-0 text-status-success" />
                      ) : (
                        <ShieldAlert className="size-4 shrink-0 text-status-warning" />
                      )}
                      <span className="truncate font-mono text-xs sm:text-sm font-medium text-foreground">
                        {folderPath}
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => void removeDirectory()}
                      className="size-7 shrink-0 text-muted-foreground hover:text-destructive-text"
                      title={t("removeFolder")}
                      aria-label={t("removeFolder")}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                  {status === "needs-permission" && (
                    <p className="text-xs leading-relaxed text-status-warning">
                      {t("needsPermissionHint")}
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-2">
                <p className="text-xs font-medium text-foreground">
                  {t("saveModeLabel")}
                </p>
                <div className="grid gap-2.5">
                  <button
                    type="button"
                    onClick={() => void handleModeSelect("json-and-pdf")}
                    aria-pressed={draftMode === "json-and-pdf"}
                    className={cn(
                      "flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors cursor-pointer",
                      draftMode === "json-and-pdf"
                        ? "border-primary bg-primary/[0.04]"
                        : "border-border/80 bg-background hover:border-foreground/30 hover:bg-muted/30"
                    )}
                  >
                    <div
                      className={cn(
                        "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border",
                        draftMode === "json-and-pdf"
                          ? "border-primary/30 bg-primary/10 text-primary"
                          : "border-border bg-muted/40 text-muted-foreground"
                      )}
                    >
                      <FileText className="size-4" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs sm:text-sm font-medium text-foreground">
                          {t("saveModeJsonAndPdfTitle")}
                        </span>
                        <span
                          className={cn(
                            "size-3.5 shrink-0 rounded-full border",
                            draftMode === "json-and-pdf"
                              ? "border-4 border-primary"
                              : "border-muted-foreground/40"
                          )}
                        />
                      </div>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {t("saveModeJsonAndPdfDesc")}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleModeSelect("json")}
                    aria-pressed={draftMode === "json"}
                    className={cn(
                      "flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors cursor-pointer",
                      draftMode === "json"
                        ? "border-primary bg-primary/[0.04]"
                        : "border-border/80 bg-background hover:border-foreground/30 hover:bg-muted/30"
                    )}
                  >
                    <div
                      className={cn(
                        "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border",
                        draftMode === "json"
                          ? "border-primary/30 bg-primary/10 text-primary"
                          : "border-border bg-muted/40 text-muted-foreground"
                      )}
                    >
                      <FileJson className="size-4" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs sm:text-sm font-medium text-foreground">
                          {t("saveModeJsonTitle")}
                        </span>
                        <span
                          className={cn(
                            "size-3.5 shrink-0 rounded-full border",
                            draftMode === "json"
                              ? "border-4 border-primary"
                              : "border-muted-foreground/40"
                          )}
                        />
                      </div>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {t("saveModeJsonDesc")}
                      </p>
                    </div>
                  </button>
                </div>
              </div>
            </>
          )}

          <div className="flex items-center gap-2 rounded-lg border border-border/70 bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            <ShieldCheck className="size-3.5 shrink-0 text-status-success" />
            <span>{t("dialogPrivacyNote")}</span>
          </div>
        </div>

        <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-xs text-muted-foreground hover:text-foreground"
            onClick={() => {
              onOpenChange(false);
              router.push("/app/dashboard/settings");
            }}
          >
            <Settings className="mr-1.5 size-3.5" />
            {t("openSettings")}
          </Button>

          {supportsDirectoryPicker && (
            <div className="flex flex-wrap items-center justify-end gap-2">
              {status === "ready" && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSyncing}
                  onClick={() => void syncNow()}
                  className="rounded-lg text-xs"
                >
                  <RefreshCw
                    className={cn("mr-1.5 size-3.5", isSyncing && "animate-spin")}
                  />
                  {t("syncNow")}
                </Button>
              )}

              {status === "needs-permission" ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isSyncing}
                    onClick={() => void handlePickFolder()}
                    className="rounded-lg text-xs"
                  >
                    <FolderOpen className="mr-1.5 size-3.5" />
                    {t("changeFolder")}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={isSyncing}
                    onClick={() => void handleReauthorize()}
                    className="rounded-lg text-xs"
                  >
                    <KeyRound className="mr-1.5 size-3.5" />
                    {t("reauthorize")}
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  disabled={isSyncing}
                  onClick={() => void handlePickFolder()}
                  className="rounded-lg text-xs"
                >
                  <FolderOpen className="mr-1.5 size-3.5" />
                  {isConfigured ? t("changeFolder") : t("selectFolder")}
                </Button>
              )}
            </div>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default LocalBackupDialog;
