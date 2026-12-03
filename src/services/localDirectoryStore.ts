import type { ResumeData } from "@/types/resume";

const VAULT_DB_NAME = "FileHandleDB";
const VAULT_DB_VERSION = 2;
const STORE_HANDLES = "handles" as const;
const STORE_CONFIG = "config" as const;

type VaultStoreName = typeof STORE_HANDLES | typeof STORE_CONFIG;

let dbInstance: IDBDatabase | null = null;
let dbOpening: Promise<IDBDatabase> | null = null;

function openVaultDb(): Promise<IDBDatabase> {
  if (dbInstance) {
    return Promise.resolve(dbInstance);
  }
  if (dbOpening) {
    return dbOpening;
  }

  dbOpening = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(VAULT_DB_NAME, VAULT_DB_VERSION);

    request.onupgradeneeded = () => {
      const upgraded = request.result;
      if (!upgraded.objectStoreNames.contains(STORE_HANDLES)) {
        upgraded.createObjectStore(STORE_HANDLES);
      }
      if (!upgraded.objectStoreNames.contains(STORE_CONFIG)) {
        upgraded.createObjectStore(STORE_CONFIG);
      }
    };

    request.onsuccess = () => {
      dbInstance = request.result;
      dbInstance.onclose = () => {
        dbInstance = null;
      };
      dbOpening = null;
      resolve(dbInstance);
    };

    request.onerror = () => {
      dbOpening = null;
      reject(request.error ?? new Error("Failed to open IndexedDB"));
    };
  });

  return dbOpening;
}

async function runVaultTransaction<T>(
  storeName: VaultStoreName,
  mode: IDBTransactionMode,
  executor: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const database = await openVaultDb();
  return new Promise<T>((resolve, reject) => {
    const tx = database.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    const request = executor(store);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function storeFileHandle(
  key: string,
  handle: FileSystemHandle
): Promise<void> {
  await runVaultTransaction(STORE_HANDLES, "readwrite", (store) =>
    store.put(handle, key)
  );
}

export async function getFileHandle(
  key: string
): Promise<FileSystemHandle | null> {
  const value = await runVaultTransaction<FileSystemHandle | undefined>(
    STORE_HANDLES,
    "readonly",
    (store) => store.get(key)
  );
  return value ?? null;
}

export async function storeConfig(key: string, value: unknown): Promise<void> {
  await runVaultTransaction(STORE_CONFIG, "readwrite", (store) =>
    store.put(value, key)
  );
}

export async function getConfig<T = any>(key: string): Promise<T> {
  return runVaultTransaction<T>(STORE_CONFIG, "readonly", (store) =>
    store.get(key)
  );
}

export async function verifyPermission(
  handle: FileSystemHandle,
  mode: FileSystemPermissionMode = "readwrite"
): Promise<boolean> {
  if (!handle) {
    return false;
  }

  const descriptor: FileSystemHandlePermissionDescriptor = { mode };
  if ((await handle.queryPermission(descriptor)) === "granted") {
    return true;
  }
  return (await handle.requestPermission(descriptor)) === "granted";
}

export interface DirectorySyncSummary {
  synced: number;
  skipped: number;
  failed: number;
}

function isValidResumeRecord(candidate: unknown): candidate is ResumeData {
  if (!candidate || typeof candidate !== "object") {
    return false;
  }
  const id = (candidate as { id?: unknown }).id;
  return typeof id === "string" && id.length > 0;
}

export async function syncResumesFromDirectory(
  reconcileResume: (resume: ResumeData, sourceModifiedAt?: number) => boolean
): Promise<DirectorySyncSummary> {
  const summary: DirectorySyncSummary = { synced: 0, skipped: 0, failed: 0 };

  if (typeof window === "undefined" || typeof indexedDB === "undefined") {
    return summary;
  }

  try {
    const dirHandle = await getFileHandle("syncDirectory");
    if (!dirHandle || dirHandle.kind !== "directory") {
      return summary;
    }

    const granted = await verifyPermission(dirHandle, "read");
    if (!granted) {
      return summary;
    }

    const iterator = (
      dirHandle as FileSystemDirectoryHandle & {
        values?: () => AsyncIterable<FileSystemHandle>;
      }
    ).values?.();
    if (!iterator) {
      return summary;
    }

    for await (const entry of iterator) {
      if (entry.kind !== "file" || !entry.name.endsWith(".json")) {
        summary.skipped += 1;
        continue;
      }

      try {
        const fileHandle = entry as FileSystemFileHandle;
        const file = await fileHandle.getFile();
        const parsed = JSON.parse(await file.text()) as unknown;

        if (!isValidResumeRecord(parsed)) {
          summary.skipped += 1;
          continue;
        }

        const updated = reconcileResume(parsed, file.lastModified);
        if (updated) {
          summary.synced += 1;
        } else {
          summary.skipped += 1;
        }
      } catch (err) {
        summary.failed += 1;
        console.error(`Failed to read synced resume "${entry.name}":`, err);
      }
    }
  } catch (err) {
    console.error("Directory resume sync error:", err);
  }

  return summary;
}
