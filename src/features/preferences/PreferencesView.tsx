import { useEffect, useState } from "react";
import { FolderCheck, FolderOpen, FolderSync, Trash2 } from "lucide-react";
import { useTranslations } from "@/i18n/LocaleProvider";
import { cn } from "@/shared/utils/formatters";
import { useResumeStore } from "@/store/useResumeStore";
import {
  getConfig,
  getFileHandle,
  storeConfig,
  storeFileHandle,
  verifyPermission,
} from "@/services/localDirectoryStore";
import { syncResumesFromDirectory } from "@/services/localDirectoryStore";
import { Button } from "@/design-system/Button";
import LocalePreferenceCard from "./LocalePreferenceCard";
import ThemePreferenceCard from "./ThemePreferenceCard";

export const runtime = "edge";

export default function PreferencesView() {
  const t = useTranslations();
  const updateResumeFromFile = useResumeStore((s) => s.updateResumeFromFile);
  const [dirHandle, setDirHandle] = useState<FileSystemDirectoryHandle | null>(
    null,
  );
  const [dirName, setDirName] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [handle, path] = await Promise.all([
          getFileHandle("syncDirectory"),
          getConfig("syncDirectoryPath"),
        ]);
        if (!active || !handle || !path) return;
        if (await verifyPermission(handle)) {
          setDirHandle(handle as FileSystemDirectoryHandle);
          setDirName(path);
        }
      } catch (err) {
        console.error("Error loading saved config:", err);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const chooseDirectory = async () => {
    try {
      if (!("showDirectoryPicker" in window)) {
        alert(
          "Your browser does not support directory selection. Please use a modern browser.",
        );
        return;
      }
      const handle = await window.showDirectoryPicker({ mode: "readwrite" });
      if (await verifyPermission(handle)) {
        setDirHandle(handle);
        setDirName(handle.name);
        await storeFileHandle("syncDirectory", handle);
        await storeConfig("syncDirectoryPath", handle.name);
        await syncResumesFromDirectory(updateResumeFromFile);
      }
    } catch (err) {
      console.error("Error selecting directory:", err);
    }
  };

  const clearDirectory = async () => {
    try {
      setDirHandle(null);
      setDirName("");
      await storeFileHandle("syncDirectory", null as never);
      await storeConfig("syncDirectoryPath", "");
    } catch (err) {
      console.error("Error removing directory:", err);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1600px] px-4 py-8 sm:px-6">
      <header className="mb-8">
        <div className="flex min-h-[50px] flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            {t("dashboard.settings.title")}
          </h1>
        </div>
      </header>

      <div className="space-y-5">
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <ThemePreferenceCard />
          </div>
          <div className="lg:col-span-5">
            <LocalePreferenceCard />
          </div>
        </div>

        <section className="rounded-2xl border border-border/80 bg-white/90 p-6 shadow-[0_1px_2px_rgba(28,28,24,0.03),0_6px_20px_rgba(28,28,24,0.02)] dark:bg-card">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3.5">
              <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary/70 text-foreground">
                <FolderSync className="h-4 w-4" />
                {dirHandle && (
                  <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-card" />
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
                      dirHandle
                        ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                        : "border-border/70 bg-secondary/60 text-muted-foreground",
                    )}
                  >
                    <span
                      className={cn(
                        "size-1.5 rounded-full",
                        dirHandle ? "bg-emerald-500" : "bg-muted-foreground/45",
                      )}
                    />
                    {dirHandle
                      ? t("dashboard.settings.syncDirectory.statusConfigured")
                      : t(
                          "dashboard.settings.syncDirectory.statusNotConfigured",
                        )}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {t("dashboard.settings.sync.description")}
                </p>
              </div>
            </div>

            <div className="flex flex-col items-stretch gap-2.5 sm:flex-row sm:items-center lg:min-w-[420px] xl:min-w-[480px]">
              <div className="min-w-0 flex-1">
                {dirHandle ? (
                  <div className="flex h-10 items-center gap-2.5 rounded-xl border border-border/80 bg-background/80 px-3.5 shadow-[inset_0_1px_2px_rgba(28,28,24,0.02)] dark:bg-secondary/40">
                    <FolderCheck className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span className="truncate font-mono text-xs font-medium text-foreground sm:text-sm">
                      {dirName}
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => void chooseDirectory()}
                    className="flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-xl border border-dashed border-border/90 bg-background/50 px-3.5 text-left text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:bg-background/90 hover:text-foreground dark:bg-background/25 dark:hover:bg-secondary/30 sm:text-sm"
                  >
                    <FolderOpen className="size-4 shrink-0 text-muted-foreground/70" />
                    <span className="truncate">
                      {t("dashboard.settings.syncDirectory.noFolderConfigured")}
                    </span>
                  </button>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <Button
                  type="button"
                  onClick={() => void chooseDirectory()}
                  variant={dirHandle ? "outline" : "default"}
                  className={cn(
                    "h-10 flex-1 cursor-pointer rounded-xl px-4 text-xs font-medium transition-all sm:flex-none sm:text-sm",
                    dirHandle
                      ? "border-border/80 bg-background/70 hover:bg-accent/60"
                      : "bg-primary text-primary-foreground shadow-xs hover:opacity-90",
                  )}
                >
                  <FolderOpen className="mr-2 size-3.5" />
                  {dirHandle
                    ? t("dashboard.settings.syncDirectory.changeFolder")
                    : t("dashboard.settings.sync.select")}
                </Button>

                {dirHandle && (
                  <Button
                    type="button"
                    onClick={() => void clearDirectory()}
                    variant="outline"
                    size="icon"
                    className="size-10 shrink-0 cursor-pointer rounded-xl border-border/80 bg-background/70 text-muted-foreground transition-colors hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
                    title={t("dashboard.settings.syncDirectory.removeFolder")}
                    aria-label={t(
                      "dashboard.settings.syncDirectory.removeFolder",
                    )}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
