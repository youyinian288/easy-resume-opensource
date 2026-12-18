import type { ResumeData } from "@/types/resume";
import {
  getConfig,
  getFileHandle,
  notifyLocalBackupChange,
  queryPermissionState,
  storeConfig,
  storeFileHandle,
  verifyPermission,
} from "@/utils/fileSystem";
import {
  parseAndNormalizeResumeJson,
  ResumeJsonImportError,
} from "@/utils/resumeJsonImport";

export type LocalBackupSaveMode = "json" | "json-and-pdf";

export type LocalDirectoryStatus =
  | "unsupported"
  | "unconfigured"
  | "needs-permission"
  | "ready";

export interface LocalDirectorySnapshot {
  status: LocalDirectoryStatus;
  handle: FileSystemDirectoryHandle | null;
  folderPath: string;
  saveMode: LocalBackupSaveMode;
}

export interface SavePdfToDirectoryResult {
  saved: boolean;
  reason?:
    | "unsupported"
    | "unconfigured"
    | "disabled"
    | "permission-required"
    | "error";
  folderPath?: string;
  fileName?: string;
  relativePath?: string;
}

export type SyncResult = {
  synced: number;
  skipped: number;
  failed: number;
  permissionRequired?: boolean;
};

export type PushSyncResult = {
  written: number;
  failed: number;
  permissionRequired?: boolean;
};

export const PDF_SUBDIRECTORY_NAME = "pdf";
const SYNC_DIRECTORY_KEY = "syncDirectory";
const SYNC_DIRECTORY_PATH_KEY = "syncDirectoryPath";
const SYNC_SAVE_MODE_KEY = "syncSaveMode";

const INVALID_FILE_NAME_CHAR_REGEX = /[\\/:*?"<>|]/g;

export const isDirectoryPickerSupported = (): boolean =>
  typeof window !== "undefined" && typeof window.showDirectoryPicker === "function";

export const normalizeLocalBackupSaveMode = (
  value: unknown
): LocalBackupSaveMode => (value === "json" ? "json" : "json-and-pdf");

export const sanitizeSyncFileName = (title?: string): string => {
  const normalized = (title || "resume")
    .trim()
    .replace(INVALID_FILE_NAME_CHAR_REGEX, "_")
    .replace(/\s+/g, " ");
  return normalized || "resume";
};

export const sanitizePdfFileName = (fileName?: string): string => {
  const raw = (fileName || "resume.pdf").trim();
  const withoutExt = raw.toLowerCase().endsWith(".pdf") ? raw.slice(0, -4) : raw;
  const safeStem = sanitizeSyncFileName(withoutExt);
  return `${safeStem}.pdf`;
};

export const getLocalBackupSaveMode = async (): Promise<LocalBackupSaveMode> => {
  if (typeof window === "undefined" || typeof indexedDB === "undefined") {
    return "json-and-pdf";
  }

  try {
    const raw = await getConfig(SYNC_SAVE_MODE_KEY);
    return normalizeLocalBackupSaveMode(raw);
  } catch {
    return "json-and-pdf";
  }
};

export const setLocalBackupSaveMode = async (
  mode: LocalBackupSaveMode
): Promise<void> => {
  if (typeof window === "undefined" || typeof indexedDB === "undefined") {
    return;
  }

  await storeConfig(SYNC_SAVE_MODE_KEY, normalizeLocalBackupSaveMode(mode));
  notifyLocalBackupChange();
};

export const getLocalDirectorySnapshot =
  async (): Promise<LocalDirectorySnapshot> => {
    const supported = isDirectoryPickerSupported();
    if (!supported) {
      return {
        status: "unsupported",
        handle: null,
        folderPath: "",
        saveMode: "json-and-pdf",
      };
    }

    if (typeof indexedDB === "undefined") {
      return {
        status: "unconfigured",
        handle: null,
        folderPath: "",
        saveMode: "json-and-pdf",
      };
    }

    try {
      const [handle, savedPath, rawSaveMode] = await Promise.all([
        getFileHandle(SYNC_DIRECTORY_KEY),
        getConfig(SYNC_DIRECTORY_PATH_KEY),
        getConfig(SYNC_SAVE_MODE_KEY),
      ]);

      const saveMode = normalizeLocalBackupSaveMode(rawSaveMode);

      if (!handle || handle.kind !== "directory") {
        return {
          status: "unconfigured",
          handle: null,
          folderPath: "",
          saveMode,
        };
      }

      const dirHandle = handle as FileSystemDirectoryHandle;
      const folderPath =
        (typeof savedPath === "string" && savedPath.trim()) || dirHandle.name || "";
      const permission = await queryPermissionState(dirHandle, "readwrite");

      return {
        status: permission === "granted" ? "ready" : "needs-permission",
        handle: dirHandle,
        folderPath,
        saveMode,
      };
    } catch (error) {
      console.error("Error loading local backup directory snapshot:", error);
      return {
        status: "unconfigured",
        handle: null,
        folderPath: "",
        saveMode: "json-and-pdf",
      };
    }
  };

export const selectLocalBackupDirectory = async (options?: {
  saveMode?: LocalBackupSaveMode;
}): Promise<{
  handle: FileSystemDirectoryHandle;
  folderPath: string;
  saveMode: LocalBackupSaveMode;
} | null> => {
  if (!isDirectoryPickerSupported()) {
    throw new Error("UNSUPPORTED_BROWSER");
  }

  try {
    const handle = await window.showDirectoryPicker({
      id: "easyresume-local-backup",
      mode: "readwrite",
    });

    const hasPermission = await verifyPermission(handle, "readwrite", {
      interactive: true,
    });
    if (!hasPermission) {
      return null;
    }

    const folderPath = handle.name;
    const nextMode = options?.saveMode
      ? normalizeLocalBackupSaveMode(options.saveMode)
      : await getLocalBackupSaveMode();

    await storeFileHandle(SYNC_DIRECTORY_KEY, handle);
    await storeConfig(SYNC_DIRECTORY_PATH_KEY, folderPath);
    await storeConfig(SYNC_SAVE_MODE_KEY, nextMode);
    notifyLocalBackupChange();

    return { handle, folderPath, saveMode: nextMode };
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return null;
    }
    throw error;
  }
};

export const reauthorizeLocalBackupDirectory = async (): Promise<{
  granted: boolean;
  handle: FileSystemDirectoryHandle | null;
  folderPath: string;
}> => {
  if (typeof window === "undefined" || typeof indexedDB === "undefined") {
    return { granted: false, handle: null, folderPath: "" };
  }

  const handle = await getFileHandle(SYNC_DIRECTORY_KEY);
  const savedPath = await getConfig(SYNC_DIRECTORY_PATH_KEY);
  if (!handle || handle.kind !== "directory") {
    notifyLocalBackupChange();
    return { granted: false, handle: null, folderPath: "" };
  }

  const dirHandle = handle as FileSystemDirectoryHandle;
  const folderPath =
    (typeof savedPath === "string" && savedPath.trim()) || dirHandle.name || "";
  const granted = await verifyPermission(dirHandle, "readwrite", {
    interactive: true,
  });

  notifyLocalBackupChange();
  return { granted, handle: dirHandle, folderPath };
};

export const removeLocalBackupDirectory = async (): Promise<void> => {
  if (typeof window === "undefined" || typeof indexedDB === "undefined") {
    return;
  }

  await storeFileHandle(SYNC_DIRECTORY_KEY, null as unknown as FileSystemHandle);
  await storeConfig(SYNC_DIRECTORY_PATH_KEY, "");
  notifyLocalBackupChange();
};

export const writePdfBlobToDirectoryHandle = async (
  dirHandle: FileSystemDirectoryHandle,
  blob: Blob,
  fileName: string,
  options: { interactive?: boolean; subDir?: string } = {}
): Promise<SavePdfToDirectoryResult> => {
  const folderPath = dirHandle.name || "";
  const hasPermission = await verifyPermission(dirHandle, "readwrite", {
    interactive: options.interactive ?? false,
  });

  if (!hasPermission) {
    notifyLocalBackupChange();
    return {
      saved: false,
      reason: "permission-required",
      folderPath,
    };
  }

  try {
    const safeFileName = sanitizePdfFileName(fileName);
    const subDir = options.subDir ?? PDF_SUBDIRECTORY_NAME;
    const targetDir = subDir
      ? await dirHandle.getDirectoryHandle(subDir, { create: true })
      : dirHandle;

    const fileHandle = await targetDir.getFileHandle(safeFileName, {
      create: true,
    });
    const writable = await fileHandle.createWritable();
    await writable.write(blob);
    await writable.close();

    return {
      saved: true,
      folderPath,
      fileName: safeFileName,
      relativePath: subDir ? `${subDir}/${safeFileName}` : safeFileName,
    };
  } catch (error) {
    console.error("Error writing PDF to local directory:", error);
    return {
      saved: false,
      reason: "error",
      folderPath,
    };
  }
};

export const savePdfToLocalDirectory = async (
  blob: Blob,
  fileName: string,
  options: {
    interactive?: boolean;
    force?: boolean;
    directoryHandle?: FileSystemDirectoryHandle;
    subDir?: string;
  } = {}
): Promise<SavePdfToDirectoryResult> => {
  if (options.directoryHandle) {
    return writePdfBlobToDirectoryHandle(
      options.directoryHandle,
      blob,
      fileName,
      options
    );
  }

  if (!isDirectoryPickerSupported()) {
    return { saved: false, reason: "unsupported" };
  }

  if (typeof indexedDB === "undefined") {
    return { saved: false, reason: "unconfigured" };
  }

  try {
    const [handle, savedPath, rawSaveMode] = await Promise.all([
      getFileHandle(SYNC_DIRECTORY_KEY),
      getConfig(SYNC_DIRECTORY_PATH_KEY),
      getConfig(SYNC_SAVE_MODE_KEY),
    ]);

    if (!handle || handle.kind !== "directory") {
      return { saved: false, reason: "unconfigured" };
    }

    const folderPath =
      (typeof savedPath === "string" && savedPath.trim()) || handle.name || "";

    const saveMode = normalizeLocalBackupSaveMode(rawSaveMode);
    if (!options.force && saveMode !== "json-and-pdf") {
      return { saved: false, reason: "disabled", folderPath };
    }

    const result = await writePdfBlobToDirectoryHandle(
      handle as FileSystemDirectoryHandle,
      blob,
      fileName,
      options
    );

    return {
      ...result,
      folderPath: folderPath || result.folderPath,
    };
  } catch (error) {
    console.error("Error saving PDF to local directory:", error);
    return { saved: false, reason: "error" };
  }
};

export const syncResumesFromDirectory = async (
  updateResumeFromFile: (
    resume: ResumeData,
    sourceModifiedAt?: number
  ) => boolean,
  options: { interactive?: boolean } = {}
): Promise<SyncResult> => {
  const result: SyncResult = {
    synced: 0,
    skipped: 0,
    failed: 0,
  };

  if (typeof window === "undefined" || typeof indexedDB === "undefined") {
    return result;
  }

  try {
    const handle = await getFileHandle(SYNC_DIRECTORY_KEY);
    if (!handle || handle.kind !== "directory") {
      return result;
    }

    const hasPermission = await verifyPermission(handle, "read", {
      interactive: options.interactive ?? false,
    });
    if (!hasPermission) {
      result.permissionRequired = true;
      notifyLocalBackupChange();
      return result;
    }

    const dirHandle = handle as FileSystemDirectoryHandle;
    const entries = (dirHandle as any).values?.();
    if (!entries) {
      return result;
    }

    for await (const entry of entries) {
      if (entry.kind !== "file" || !entry.name.endsWith(".json")) {
        result.skipped += 1;
        continue;
      }

      try {
        const file = await entry.getFile();
        const content = await file.text();
        const resumeData = parseAndNormalizeResumeJson(content, {
          preserveId: true,
          fallbackId: `file:${entry.name}`,
        });

        const imported = updateResumeFromFile(resumeData, file.lastModified);
        if (imported) {
          result.synced += 1;
        } else {
          result.skipped += 1;
        }
      } catch (error) {
        if (
          error instanceof ResumeJsonImportError &&
          error.code === "emptyResume"
        ) {
          result.skipped += 1;
          continue;
        }
        result.failed += 1;
        console.error(`Error reading resume file "${entry.name}":`, error);
      }
    }
  } catch (error) {
    console.error("Error syncing resumes from files:", error);
  }

  return result;
};

export const syncAllResumesToDirectory = async (
  resumes: Record<string, ResumeData>,
  options: { interactive?: boolean } = {}
): Promise<PushSyncResult> => {
  const result: PushSyncResult = { written: 0, failed: 0 };

  if (typeof window === "undefined" || typeof indexedDB === "undefined") {
    return result;
  }

  try {
    const handle = await getFileHandle(SYNC_DIRECTORY_KEY);
    if (!handle || handle.kind !== "directory") {
      return result;
    }

    const hasPermission = await verifyPermission(handle, "readwrite", {
      interactive: options.interactive ?? false,
    });
    if (!hasPermission) {
      result.permissionRequired = true;
      notifyLocalBackupChange();
      return result;
    }

    const dirHandle = handle as FileSystemDirectoryHandle;
    for (const resume of Object.values(resumes)) {
      try {
        const fileName = `${sanitizeSyncFileName(resume.title)}.json`;
        const fileHandle = await dirHandle.getFileHandle(fileName, {
          create: true,
        });
        const writable = await fileHandle.createWritable();
        await writable.write(JSON.stringify(resume, null, 2));
        await writable.close();
        result.written += 1;
      } catch (error) {
        result.failed += 1;
        console.error(`Error writing resume "${resume.title}":`, error);
      }
    }
  } catch (error) {
    console.error("Error writing resumes to directory:", error);
  }

  return result;
};
