import { useState } from "react";
import {
  FolderSync,
  FolderOpen,
  FolderCheck,
  RefreshCw,
  Trash2,
  Laptop,
  Smartphone,
  Crown,
  Cloud,
  LogOut,
  CheckCircle2,
  Sparkles,
  AlertTriangle,
  ArrowUpRight,
  KeyRound,
  FileJson,
  FileText,
} from "lucide-react";
import { toast } from "sonner";
import { useLocale, useTranslations } from "@/i18n/compat/client";
import { Button } from "@/components/ui/button";
import { useLocalBackupDirectory } from "@/hooks/useLocalBackupDirectory";
import { useAuthStore } from "@/store/useAuthStore";
import { isCloudSyncConfigured } from "@/lib/cloud/config";
import { HAS_IOS_APP_STORE, IOS_APP_STORE_URL } from "@/config/brand";
import {
  confirmImportGuestDrafts,
  dismissGuestDrafts,
  resolveCloudSyncConflictKeepAsNew,
  resolveCloudSyncConflictKeepBoth,
  resolveCloudSyncConflictWithCloud,
  resolveCloudSyncConflictWithLocal,
  syncAllResumesWithCloud,
} from "@/utils/cloudResumeSync";
import { cn, formatDateTime } from "@/lib/utils";
import { wipeAllLocalUserData } from "@/utils/wipeLocalData";
import LanguageSettings from "./LanguageSettings";

const AppleMark = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43Zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45Z" />
  </svg>
);

const SettingsPage = () => {
  const [isCloudActionRunning, setIsCloudActionRunning] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const locale = useLocale();
  const t = useTranslations();
  const {
    status: backupStatus,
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
  const hasConfiguredDirectory =
    backupStatus === "ready" || backupStatus === "needs-permission";

  const session = useAuthStore((state) => state.session);
  const entitlement = useAuthStore((state) => state.entitlement);
  const syncStatus = useAuthStore((state) => state.syncStatus);
  const lastSyncedAt = useAuthStore((state) => state.lastSyncedAt);
  const lastSyncError = useAuthStore((state) => state.lastSyncError);
  const syncConflicts = useAuthStore((state) => state.syncConflicts);
  const pendingGuestDrafts = useAuthStore((state) => state.pendingGuestDrafts);
  const isRefreshingEntitlement = useAuthStore(
    (state) => state.isRefreshingEntitlement
  );
  const startAppleSignIn = useAuthStore((state) => state.startAppleSignIn);
  const refreshEntitlement = useAuthStore((state) => state.refreshEntitlement);
  const signOut = useAuthStore((state) => state.signOut);
  const cloudSyncConfigured = isCloudSyncConfigured();

  const handleAppleSignIn = async () => {
    try {
      await startAppleSignIn("/app/dashboard/settings");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : t("dashboard.settings.cloudAccount.signInFailed")
      );
    }
  };

  const handleRefreshEntitlement = async () => {
    setIsCloudActionRunning(true);
    try {
      const next = await refreshEntitlement();
      toast.success(
        next.isPro
          ? t("dashboard.settings.cloudAccount.entitlementProSynced", {
              remaining: next.creditsRemaining,
              total: next.creditsTotal || 20,
            })
          : t("dashboard.settings.cloudAccount.entitlementFree")
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : t("dashboard.settings.cloudAccount.syncFailed")
      );
    } finally {
      setIsCloudActionRunning(false);
    }
  };

  const handleCloudSyncNow = async () => {
    setIsCloudActionRunning(true);
    try {
      const result = await syncAllResumesWithCloud();
      toast.success(
        t("dashboard.settings.cloudAccount.cloudSyncDone", {
          pulled: result.pulled,
          pushed: result.pushed,
        })
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : t("dashboard.settings.cloudAccount.syncFailed")
      );
    } finally {
      setIsCloudActionRunning(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    toast.success(t("dashboard.settings.cloudAccount.signedOut"));
  };

  const handleResolveWithCloud = (resumeId: string) => {
    resolveCloudSyncConflictWithCloud(resumeId);
    toast.success(t("dashboard.settings.cloudAccount.conflictResolved"));
  };

  const handleResolveWithLocal = async (resumeId: string) => {
    setIsCloudActionRunning(true);
    try {
      await resolveCloudSyncConflictWithLocal(resumeId);
      toast.success(t("dashboard.settings.cloudAccount.conflictResolved"));
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : t("dashboard.settings.cloudAccount.syncFailed")
      );
    } finally {
      setIsCloudActionRunning(false);
    }
  };

  const handleResolveKeepBoth = async (resumeId: string) => {
    setIsCloudActionRunning(true);
    try {
      await resolveCloudSyncConflictKeepBoth(resumeId);
      toast.success(t("dashboard.settings.cloudAccount.conflictResolved"));
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : t("dashboard.settings.cloudAccount.syncFailed")
      );
    } finally {
      setIsCloudActionRunning(false);
    }
  };

  const handleResolveKeepAsNew = async (resumeId: string) => {
    setIsCloudActionRunning(true);
    try {
      await resolveCloudSyncConflictKeepAsNew(resumeId);
      toast.success(t("dashboard.settings.cloudAccount.conflictResolved"));
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : t("dashboard.settings.cloudAccount.syncFailed")
      );
    } finally {
      setIsCloudActionRunning(false);
    }
  };

  const handleConfirmImportGuestDrafts = async () => {
    setIsCloudActionRunning(true);
    try {
      await confirmImportGuestDrafts();
      toast.success(t("dashboard.settings.cloudAccount.guestDraftsImported"));
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : t("dashboard.settings.cloudAccount.syncFailed")
      );
    } finally {
      setIsCloudActionRunning(false);
    }
  };

  const handleDismissGuestDrafts = () => {
    dismissGuestDrafts();
    toast.success(t("dashboard.settings.cloudAccount.guestDraftsDismissed"));
  };

  const runBidirectionalSync = async () => {
    await syncNow();
  };

  const handleSelectDirectory = async () => {
    await selectDirectory({ saveMode, autoSync: true });
  };

  const handleReauthorizeDirectory = async () => {
    await reauthorize({ autoSync: true });
  };

  const handleRemoveDirectory = async () => {
    await removeDirectory();
  };

  const handleClearAllLocalData = async () => {
    try {
      await wipeAllLocalUserData();
      toast.success(t("jpTools.clearLocal.clearedToast"));
      setConfirmClearAll(false);
      window.location.reload();
    } catch (error) {
      console.error("Failed to clear local storage:", error);
      toast.error(t("jpTools.clearLocal.errorToast"));
    }
  };

  const creditsTotal = entitlement.creditsTotal || 20;
  const creditsPercent = entitlement.isPro
    ? Math.min(100, Math.round((entitlement.creditsRemaining / creditsTotal) * 100))
    : 0;

  return (
    <div className="mx-auto w-full max-w-[1600px] px-4 py-8 sm:px-6">
      <header className="mb-8">
        <div className="flex min-h-[50px] flex-wrap items-center justify-between gap-3">
          <h1 className="font-serif text-3xl sm:text-4xl font-normal tracking-tight text-craft-ink">
            {t("dashboard.settings.title")}
          </h1>
        </div>
      </header>

      <div className="space-y-5">
        <section className="rounded-2xl border border-black/[0.08] bg-white p-6 shadow-[0_2px_10px_rgba(0,0,0,0.03),0_12px_28px_-16px_rgba(0,0,0,0.09)] dark:bg-card">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400">
                {entitlement.isPro ? (
                  <Crown className="h-5 w-5" />
                ) : (
                  <Cloud className="h-5 w-5" />
                )}
              </div>
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-sans text-base font-semibold tracking-tight text-foreground">
                    {t("dashboard.settings.cloudAccount.title")}
                  </h2>
                  {session ? (
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                        entitlement.isPro
                          ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                          : "border-border/70 bg-secondary/60 text-muted-foreground"
                      )}
                    >
                      {entitlement.isPro
                        ? t("dashboard.settings.cloudAccount.badgePro")
                        : t("dashboard.settings.cloudAccount.badgeFree")}
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full border border-border/70 bg-secondary/60 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                      {t("dashboard.settings.cloudAccount.badgeSignedOut")}
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {t("dashboard.settings.cloudAccount.description")}
                </p>
              </div>
            </div>

            {!session ? (
              <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
                <Button
                  type="button"
                  onClick={handleAppleSignIn}
                  disabled={!cloudSyncConfigured}
                  className="h-10 rounded-full bg-craft-ink px-5 text-xs sm:text-sm font-medium text-white hover:opacity-90"
                >
                  <AppleMark className="mr-2 size-4" />
                  {t("dashboard.settings.cloudAccount.signInWithApple")}
                </Button>
                {HAS_IOS_APP_STORE && (
                  <Button
                    asChild
                    type="button"
                    variant="outline"
                    className="h-10 rounded-xl text-xs sm:text-sm"
                  >
                    <a
                      href={IOS_APP_STORE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Smartphone className="mr-1.5 size-4" />
                      {t("iosApp.downloadCta")}
                      <ArrowUpRight className="ml-1 size-3.5" />
                    </a>
                  </Button>
                )}
                {!cloudSyncConfigured && (
                  <span className="text-xs text-muted-foreground">
                    {t("dashboard.settings.cloudAccount.notConfiguredHint")}
                  </span>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleRefreshEntitlement}
                  disabled={isCloudActionRunning || isRefreshingEntitlement}
                  className="h-9 rounded-xl text-xs sm:text-sm"
                >
                  <RefreshCw
                    className={cn(
                      "mr-1.5 size-3.5",
                      (isCloudActionRunning || isRefreshingEntitlement) &&
                        "animate-spin"
                    )}
                  />
                  {t("dashboard.settings.cloudAccount.refreshEntitlement")}
                </Button>
                <Button
                  type="button"
                  onClick={handleCloudSyncNow}
                  disabled={isCloudActionRunning || syncStatus === "syncing"}
                  className="h-9 rounded-xl text-xs sm:text-sm"
                >
                  <Cloud className="mr-1.5 size-3.5" />
                  {t("dashboard.settings.cloudAccount.syncNow")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleSignOut}
                  className="h-9 rounded-xl text-xs sm:text-sm text-muted-foreground hover:text-destructive"
                >
                  <LogOut className="mr-1.5 size-3.5" />
                  {t("dashboard.settings.cloudAccount.signOut")}
                </Button>
              </div>
            )}
          </div>

          {session && (
            <div className="mt-5 grid gap-4 border-t border-border/60 pt-4 md:grid-cols-3">
              <div className="rounded-xl border border-border/70 bg-background/60 p-3.5 dark:bg-secondary/20">
                <div className="text-xs text-muted-foreground">
                  {t("dashboard.settings.cloudAccount.accountLabel")}
                </div>
                <div className="mt-1 truncate font-mono text-xs sm:text-sm font-medium text-foreground">
                  {session.user.email || session.user.id}
                </div>
                <div className="mt-1 text-[11px] text-muted-foreground">
                  {entitlement.isPro
                    ? t("dashboard.settings.cloudAccount.proUnlockedDetail")
                    : t("dashboard.settings.cloudAccount.freeDetail")}
                </div>
              </div>

              <div className="rounded-xl border border-border/70 bg-background/60 p-3.5 dark:bg-secondary/20">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="size-3.5 text-primary" />
                    {t("dashboard.settings.cloudAccount.creditsLabel")}
                  </span>
                  <span className="font-semibold text-foreground">
                    {entitlement.isPro
                      ? `${entitlement.creditsRemaining} / ${creditsTotal}`
                      : "0"}
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${creditsPercent}%` }}
                  />
                </div>
                <div className="mt-1.5 text-[11px] text-muted-foreground">
                  {entitlement.isPro && entitlement.creditsRemaining === 0
                    ? t("dashboard.settings.cloudAccount.creditsExhaustedHint")
                    : t("dashboard.settings.cloudAccount.creditsHint")}
                </div>
              </div>

              <div className="rounded-xl border border-border/70 bg-background/60 p-3.5 dark:bg-secondary/20">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{t("dashboard.settings.cloudAccount.cloudSyncLabel")}</span>
                  <span className="inline-flex items-center gap-1 font-medium text-foreground">
                    {syncStatus === "synced" && (
                      <CheckCircle2 className="size-3.5 text-status-success" />
                    )}
                    {syncStatus === "conflict" && (
                      <AlertTriangle className="size-3.5 text-amber-500" />
                    )}
                    {t(`dashboard.settings.cloudAccount.syncStates.${syncStatus}`)}
                  </span>
                </div>
                <div className="mt-1 text-xs text-foreground">
                  {lastSyncedAt
                    ? formatDateTime(lastSyncedAt, locale)
                    : t("dashboard.settings.cloudAccount.neverSynced")}
                </div>
                {lastSyncError && (
                  <div className="mt-1 truncate text-[11px] text-destructive">
                    {lastSyncError}
                  </div>
                )}
              </div>
            </div>
          )}

          {session && syncConflicts.length > 0 && (
            <div className="mt-4 space-y-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-800 dark:text-amber-300">
                <AlertTriangle className="size-4 shrink-0" />
                <span>
                  {t("dashboard.settings.cloudAccount.conflictTitle", {
                    count: syncConflicts.length,
                  })}
                </span>
              </div>
              <div className="space-y-3">
                {syncConflicts.map((conflict) => {
                  const isRemoteDeleted = conflict.kind === "remoteDeleted";
                  return (
                    <div
                      key={conflict.id}
                      className="flex flex-col gap-3 rounded-lg border border-amber-500/25 bg-background/80 p-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="text-xs font-medium text-foreground">
                          {isRemoteDeleted
                            ? t(
                                "dashboard.settings.cloudAccount.remoteDeletedDescription",
                                {
                                  title: conflict.title,
                                  platform:
                                    conflict.remoteSourcePlatform === "ios"
                                      ? "iOS"
                                      : "Web",
                                }
                              )
                            : t(
                                "dashboard.settings.cloudAccount.conflictDescription",
                                {
                                  title: conflict.title,
                                  platform:
                                    conflict.remoteSourcePlatform === "ios"
                                      ? "iOS"
                                      : "Web",
                                }
                              )}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {conflict.local.updatedAt
                            ? new Date(conflict.local.updatedAt).toLocaleString()
                            : "-"}
                          {" / "}
                          {conflict.remoteUpdatedAt
                            ? new Date(conflict.remoteUpdatedAt).toLocaleString()
                            : "-"}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {isRemoteDeleted ? (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={isCloudActionRunning}
                              onClick={() => handleResolveWithCloud(conflict.id)}
                              className="h-8 text-xs"
                            >
                              {t("dashboard.settings.cloudAccount.deleteLocalCopy")}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              disabled={isCloudActionRunning}
                              onClick={() =>
                                void handleResolveKeepAsNew(conflict.id)
                              }
                              className="h-8 text-xs"
                            >
                              {t("dashboard.settings.cloudAccount.keepAsNewResume")}
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={isCloudActionRunning}
                              onClick={() => handleResolveWithCloud(conflict.id)}
                              className="h-8 text-xs"
                            >
                              {t("dashboard.settings.cloudAccount.useCloudVersion")}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={isCloudActionRunning}
                              onClick={() =>
                                void handleResolveWithLocal(conflict.id)
                              }
                              className="h-8 text-xs"
                            >
                              {t("dashboard.settings.cloudAccount.keepLocalVersion")}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              disabled={isCloudActionRunning}
                              onClick={() =>
                                void handleResolveKeepBoth(conflict.id)
                              }
                              className="h-8 text-xs"
                            >
                              {t("dashboard.settings.cloudAccount.keepBothVersions")}
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {session && pendingGuestDrafts.length > 0 && (
            <div className="mt-4 flex flex-col gap-3 rounded-xl border border-blue-500/40 bg-blue-500/10 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-1">
                <div className="text-sm font-semibold text-blue-800 dark:text-blue-300">
                  {t("dashboard.settings.cloudAccount.guestDraftsTitle", {
                    count: pendingGuestDrafts.length,
                  })}
                </div>
                <div className="text-xs text-muted-foreground">
                  {t("dashboard.settings.cloudAccount.guestDraftsDescription")}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isCloudActionRunning}
                  onClick={handleDismissGuestDrafts}
                  className="h-8 text-xs"
                >
                  {t("dashboard.settings.cloudAccount.discardGuestDrafts")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={isCloudActionRunning}
                  onClick={() => void handleConfirmImportGuestDrafts()}
                  className="h-8 text-xs"
                >
                  {t("dashboard.settings.cloudAccount.importGuestDrafts")}
                </Button>
              </div>
            </div>
          )}
        </section>

        <LanguageSettings />

        <section className="rounded-2xl border border-black/[0.08] bg-white p-6 shadow-[0_2px_10px_rgba(0,0,0,0.03),0_12px_28px_-16px_rgba(0,0,0,0.09)] dark:bg-card">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3.5">
              <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary/70 text-foreground">
                <FolderSync className="h-4 w-4" />
                {backupStatus === "ready" && (
                  <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-status-success ring-2 ring-white dark:ring-card" />
                )}
                {backupStatus === "needs-permission" && (
                  <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-status-warning ring-2 ring-white dark:ring-card" />
                )}
              </div>
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-sans text-base font-semibold tracking-tight text-foreground">
                    {t("dashboard.settings.sync.title")}
                  </h2>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                      backupStatus === "ready"
                        ? "border-status-success/25 bg-status-success-soft text-status-success"
                        : backupStatus === "needs-permission"
                          ? "border-status-warning/30 bg-status-warning-soft text-status-warning"
                          : "border-border/70 bg-secondary/60 text-muted-foreground"
                    )}
                  >
                    <span
                      className={cn(
                        "size-1.5 rounded-full",
                        backupStatus === "ready"
                          ? "bg-status-success"
                          : backupStatus === "needs-permission"
                            ? "bg-status-warning"
                            : "bg-muted-foreground/45"
                      )}
                    />
                    {backupStatus === "ready"
                      ? t("dashboard.settings.syncDirectory.statusConfigured")
                      : backupStatus === "needs-permission"
                        ? t("dashboard.settings.syncDirectory.statusNeedsPermission")
                        : t("dashboard.settings.syncDirectory.statusNotConfigured")}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {t("dashboard.settings.sync.description")}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 lg:min-w-[440px] xl:min-w-[500px]">
              <div className="min-w-0 flex-1">
                {hasConfiguredDirectory ? (
                  <div
                    className={cn(
                      "flex h-10 items-center gap-2.5 rounded-xl border px-3.5 shadow-[inset_0_1px_2px_rgba(28,28,24,0.02)]",
                      backupStatus === "needs-permission"
                        ? "border-status-warning/35 bg-status-warning-soft/50"
                        : "border-border/80 bg-background/80 dark:bg-secondary/40"
                    )}
                  >
                    {backupStatus === "needs-permission" ? (
                      <KeyRound className="size-4 shrink-0 text-status-warning" />
                    ) : (
                      <FolderCheck className="size-4 shrink-0 text-status-success" />
                    )}
                    <span className="truncate font-mono text-xs sm:text-sm font-medium text-foreground">
                      {folderPath}
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleSelectDirectory}
                    className="flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-xl border border-dashed border-border/90 bg-background/50 px-3.5 text-left text-xs sm:text-sm text-muted-foreground transition-colors hover:border-foreground/30 hover:bg-background/90 hover:text-foreground dark:bg-background/25 dark:hover:bg-secondary/30"
                  >
                    <FolderOpen className="size-4 shrink-0 text-muted-foreground/70" />
                    <span className="truncate">
                      {t("dashboard.settings.syncDirectory.noFolderConfigured")}
                    </span>
                  </button>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {backupStatus === "needs-permission" && (
                  <Button
                    type="button"
                    onClick={handleReauthorizeDirectory}
                    disabled={isSyncing}
                    className="h-10 rounded-xl bg-primary px-3.5 text-xs sm:text-sm font-medium text-primary-foreground shadow-xs hover:opacity-90"
                  >
                    <KeyRound className="mr-1.5 size-3.5" />
                    {t("dashboard.settings.syncDirectory.reauthorize")}
                  </Button>
                )}
                {backupStatus === "ready" && (
                  <Button
                    type="button"
                    onClick={runBidirectionalSync}
                    disabled={isSyncing}
                    variant="outline"
                    className="h-10 rounded-xl border-border/80 bg-background/70 px-3.5 text-xs sm:text-sm font-medium hover:bg-accent/60"
                  >
                    <RefreshCw
                      className={cn("mr-1.5 size-3.5", isSyncing && "animate-spin")}
                    />
                    {t("dashboard.settings.syncDirectory.syncNow")}
                  </Button>
                )}
                <Button
                  type="button"
                  onClick={handleSelectDirectory}
                  variant={hasConfiguredDirectory ? "outline" : "default"}
                  className={cn(
                    "h-10 flex-1 sm:flex-none rounded-xl px-4 text-xs sm:text-sm font-medium cursor-pointer transition-all",
                    hasConfiguredDirectory
                      ? "border-border/80 bg-background/70 hover:bg-accent/60"
                      : "bg-primary text-primary-foreground shadow-xs hover:opacity-90"
                  )}
                >
                  <FolderOpen className="mr-2 size-3.5" />
                  {hasConfiguredDirectory
                    ? t("dashboard.settings.syncDirectory.changeFolder")
                    : t("dashboard.settings.sync.select")}
                </Button>
                {hasConfiguredDirectory && (
                  <Button
                    type="button"
                    onClick={handleRemoveDirectory}
                    variant="outline"
                    size="icon"
                    className="size-10 shrink-0 rounded-xl border-border/80 bg-background/70 text-muted-foreground hover:border-destructive/30 hover:bg-destructive-soft hover:text-destructive-text transition-colors cursor-pointer"
                    title={t("dashboard.settings.syncDirectory.removeFolder")}
                    aria-label={t("dashboard.settings.syncDirectory.removeFolder")}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                )}
              </div>
            </div>
          </div>

          {backupStatus === "needs-permission" && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-status-warning/30 bg-status-warning-soft/50 px-4 py-3 text-xs text-status-warning">
              <span>{t("dashboard.settings.syncDirectory.needsPermissionHint")}</span>
            </div>
          )}

          {supportsDirectoryPicker && (
            <div className="mt-5 border-t border-border/60 pt-5">
              <p className="mb-3 text-xs font-medium text-foreground">
                {t("dashboard.settings.syncDirectory.saveModeLabel")}
              </p>
              <div className="grid gap-3 md:grid-cols-2">
                <button
                  type="button"
                  onClick={() => void updateSaveMode("json-and-pdf")}
                  aria-pressed={saveMode === "json-and-pdf"}
                  className={cn(
                    "flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors cursor-pointer",
                    saveMode === "json-and-pdf"
                      ? "border-primary bg-primary/[0.04]"
                      : "border-border/70 bg-background/50 hover:border-foreground/30"
                  )}
                >
                  <div
                    className={cn(
                      "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border",
                      saveMode === "json-and-pdf"
                        ? "border-primary/30 bg-primary/10 text-primary"
                        : "border-border bg-muted/40 text-muted-foreground"
                    )}
                  >
                    <FileText className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-medium text-foreground">
                        {t("dashboard.settings.syncDirectory.saveModeJsonAndPdfTitle")}
                      </span>
                      <span
                        className={cn(
                          "size-3.5 shrink-0 rounded-full border",
                          saveMode === "json-and-pdf"
                            ? "border-4 border-primary"
                            : "border-muted-foreground/40"
                        )}
                      />
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {t("dashboard.settings.syncDirectory.saveModeJsonAndPdfDesc")}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => void updateSaveMode("json")}
                  aria-pressed={saveMode === "json"}
                  className={cn(
                    "flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors cursor-pointer",
                    saveMode === "json"
                      ? "border-primary bg-primary/[0.04]"
                      : "border-border/70 bg-background/50 hover:border-foreground/30"
                  )}
                >
                  <div
                    className={cn(
                      "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border",
                      saveMode === "json"
                        ? "border-primary/30 bg-primary/10 text-primary"
                        : "border-border bg-muted/40 text-muted-foreground"
                    )}
                  >
                    <FileJson className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-medium text-foreground">
                        {t("dashboard.settings.syncDirectory.saveModeJsonTitle")}
                      </span>
                      <span
                        className={cn(
                          "size-3.5 shrink-0 rounded-full border",
                          saveMode === "json"
                            ? "border-4 border-primary"
                            : "border-muted-foreground/40"
                        )}
                      />
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {t("dashboard.settings.syncDirectory.saveModeJsonDesc")}
                    </p>
                  </div>
                </button>
              </div>
            </div>
          )}

          <div className="mt-6 border-t border-border/60 pt-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-foreground">
                {t("dashboard.settings.syncDirectory.guideTitle")}
              </h3>
              <span
                className={cn(
                  "rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                  supportsDirectoryPicker
                    ? "border-status-success/25 bg-status-success-soft text-status-success"
                    : "border-border/70 bg-secondary/70 text-muted-foreground"
                )}
              >
                {supportsDirectoryPicker
                  ? t("dashboard.settings.syncDirectory.browserSupported")
                  : t("dashboard.settings.syncDirectory.browserUnsupported")}
              </span>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-border/70 bg-background/50 p-4 dark:bg-secondary/20">
                <div className="mb-2 flex items-center gap-2 text-sm font-medium text-foreground">
                  <Laptop className="size-4 text-primary" />
                  <span>{t("dashboard.settings.syncDirectory.macGuideTitle")}</span>
                </div>
                <ol className="list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-muted-foreground">
                  <li>{t("dashboard.settings.syncDirectory.macGuideStep1")}</li>
                  <li>{t("dashboard.settings.syncDirectory.macGuideStep2")}</li>
                  <li>{t("dashboard.settings.syncDirectory.macGuideStep3")}</li>
                </ol>
              </div>

              <div className="rounded-xl border border-border/70 bg-background/50 p-4 dark:bg-secondary/20">
                <div className="mb-2 flex items-center gap-2 text-sm font-medium text-foreground">
                  <Smartphone className="size-4 text-primary" />
                  <span>{t("dashboard.settings.syncDirectory.nonMacGuideTitle")}</span>
                </div>
                <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-muted-foreground">
                  <li>{t("dashboard.settings.syncDirectory.nonMacGuideStep1")}</li>
                  <li>{t("dashboard.settings.syncDirectory.nonMacGuideStep2")}</li>
                  <li>{t("dashboard.settings.syncDirectory.nonMacGuideStep3")}</li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h2 className="font-sans text-base font-semibold tracking-tight text-foreground flex items-center gap-2">
                <Trash2 className="h-4 w-4 text-destructive" />
                <span>{t("jpTools.clearLocal.title")}</span>
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                {t("jpTools.clearLocal.description")}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {confirmClearAll ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setConfirmClearAll(false)}
                  >
                    {t("common.cancel")}
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => void handleClearAllLocalData()}
                  >
                    {t("jpTools.clearLocal.confirmButton")}
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="border-destructive/40 text-destructive hover:bg-destructive hover:text-destructive-foreground"
                  onClick={() => setConfirmClearAll(true)}
                >
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                  {t("jpTools.clearLocal.button")}
                </Button>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
export const runtime = "edge";

export default SettingsPage;
