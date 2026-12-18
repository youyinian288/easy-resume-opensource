import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { useTranslations } from "@/i18n/compat/client";
import { useResumeStore } from "@/store/useResumeStore";
import { LOCAL_BACKUP_CHANGE_EVENT } from "@/utils/fileSystem";
import {
  getLocalDirectorySnapshot,
  isDirectoryPickerSupported,
  reauthorizeLocalBackupDirectory,
  removeLocalBackupDirectory,
  selectLocalBackupDirectory,
  setLocalBackupSaveMode,
  syncAllResumesToDirectory,
  syncResumesFromDirectory,
  type LocalBackupSaveMode,
  type LocalDirectoryStatus,
} from "@/utils/resumeFileSync";

export interface UseLocalBackupDirectoryResult {
  status: LocalDirectoryStatus;
  loading: boolean;
  folderPath: string;
  saveMode: LocalBackupSaveMode;
  supportsDirectoryPicker: boolean;
  isSyncing: boolean;
  refresh: () => Promise<void>;
  selectDirectory: (options?: {
    saveMode?: LocalBackupSaveMode;
    autoSync?: boolean;
  }) => Promise<boolean>;
  reauthorize: (options?: { autoSync?: boolean }) => Promise<boolean>;
  removeDirectory: () => Promise<void>;
  updateSaveMode: (mode: LocalBackupSaveMode) => Promise<void>;
  syncNow: () => Promise<{ pulled: number; pushed: number } | null>;
}

export const useLocalBackupDirectory = (): UseLocalBackupDirectoryResult => {
  const t = useTranslations("dashboard.settings.syncDirectory");
  const updateResumeFromFile = useResumeStore(
    (state) => state.updateResumeFromFile
  );

  const [status, setStatus] = useState<LocalDirectoryStatus>("unconfigured");
  const [loading, setLoading] = useState(true);
  const [folderPath, setFolderPath] = useState("");
  const [saveMode, setSaveMode] = useState<LocalBackupSaveMode>("json-and-pdf");
  const [supportsDirectoryPicker, setSupportsDirectoryPicker] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const refresh = useCallback(async () => {
    const supported = isDirectoryPickerSupported();
    setSupportsDirectoryPicker(supported);
    const snapshot = await getLocalDirectorySnapshot();
    setStatus(snapshot.status);
    setFolderPath(snapshot.folderPath);
    setSaveMode(snapshot.saveMode);
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();

    const handleChange = () => {
      void refresh();
    };
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void refresh();
      }
    };

    window.addEventListener(LOCAL_BACKUP_CHANGE_EVENT, handleChange);
    window.addEventListener("focus", handleChange);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener(LOCAL_BACKUP_CHANGE_EVENT, handleChange);
      window.removeEventListener("focus", handleChange);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [refresh]);

  const syncNow = useCallback(async () => {
    setIsSyncing(true);
    try {
      const pullResult = await syncResumesFromDirectory(updateResumeFromFile, {
        interactive: true,
      });
      if (pullResult.permissionRequired) {
        toast.error(t("reauthorizeFailed"));
        await refresh();
        return null;
      }

      const latestResumes = useResumeStore.getState().resumes;
      const pushResult = await syncAllResumesToDirectory(latestResumes, {
        interactive: true,
      });
      if (pushResult.permissionRequired) {
        toast.error(t("reauthorizeFailed"));
        await refresh();
        return null;
      }

      await refresh();
      toast.success(
        t("syncDone", {
          pulled: pullResult.synced,
          pushed: pushResult.written,
        })
      );
      return { pulled: pullResult.synced, pushed: pushResult.written };
    } catch (error) {
      console.error("Error during folder sync:", error);
      toast.error(t("syncFailed"));
      return null;
    } finally {
      setIsSyncing(false);
    }
  }, [refresh, t, updateResumeFromFile]);

  const selectDirectory = useCallback(
    async (options?: {
      saveMode?: LocalBackupSaveMode;
      autoSync?: boolean;
    }): Promise<boolean> => {
      if (!isDirectoryPickerSupported()) {
        toast.error(t("unsupportedBrowser"));
        return false;
      }

      try {
        const picked = await selectLocalBackupDirectory({
          saveMode: options?.saveMode,
        });
        if (!picked) {
          return false;
        }

        await refresh();
        if (options?.autoSync !== false) {
          await syncNow();
        }
        return true;
      } catch (error) {
        if (error instanceof Error && error.message === "UNSUPPORTED_BROWSER") {
          toast.error(t("unsupportedBrowser"));
          return false;
        }
        console.error("Error selecting local backup directory:", error);
        toast.error(t("syncFailed"));
        return false;
      }
    },
    [refresh, syncNow, t]
  );

  const reauthorize = useCallback(
    async (options?: { autoSync?: boolean }): Promise<boolean> => {
      try {
        const result = await reauthorizeLocalBackupDirectory();
        await refresh();
        if (!result.granted) {
          toast.error(t("reauthorizeFailed"));
          return false;
        }

        if (options?.autoSync !== false) {
          await syncNow();
        } else {
          toast.success(t("reauthorized"));
        }
        return true;
      } catch (error) {
        console.error("Error reauthorizing local backup directory:", error);
        toast.error(t("reauthorizeFailed"));
        return false;
      }
    },
    [refresh, syncNow, t]
  );

  const removeDirectory = useCallback(async () => {
    try {
      await removeLocalBackupDirectory();
      await refresh();
      toast.success(t("folderRemoved"));
    } catch (error) {
      console.error("Error removing local backup directory:", error);
    }
  }, [refresh, t]);

  const updateSaveMode = useCallback(
    async (nextMode: LocalBackupSaveMode) => {
      try {
        setSaveMode(nextMode);
        await setLocalBackupSaveMode(nextMode);
      } catch (error) {
        console.error("Error updating local backup save mode:", error);
        await refresh();
      }
    },
    [refresh]
  );

  return {
    status,
    loading,
    folderPath,
    saveMode,
    supportsDirectoryPicker,
    isSyncing,
    refresh,
    selectDirectory,
    reauthorize,
    removeDirectory,
    updateSaveMode,
    syncNow,
  };
};
