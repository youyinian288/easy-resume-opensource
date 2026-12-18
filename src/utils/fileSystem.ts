import { registerLocalDataWiper } from "@/utils/wipeLocalData";

// 存储文件句柄和配置信息
const DB_NAME = "FileHandleDB";
const HANDLE_STORE = "handles";
const CONFIG_STORE = "config";
const DB_VERSION = 2;

let db: IDBDatabase | null = null;

registerLocalDataWiper(() => {
  if (db) {
    db.close();
    db = null;
  }
});

const initDB = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (db) {
      resolve();
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      db = request.result;
      resolve();
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(HANDLE_STORE)) {
        db.createObjectStore(HANDLE_STORE);
      }
      if (!db.objectStoreNames.contains(CONFIG_STORE)) {
        db.createObjectStore(CONFIG_STORE);
      }
    };
  });
};

export const storeFileHandle = async (
  key: string,
  handle: FileSystemHandle
): Promise<void> => {
  await initDB();
  const database = db;
  if (!database) throw new Error("Database not initialized");

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(HANDLE_STORE, "readwrite");
    const store = transaction.objectStore(HANDLE_STORE);
    const request = store.put(handle, key);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve();
  });
};

const hasExistingDatabase = async (): Promise<boolean> => {
  if (db) return true;
  if (typeof indexedDB === "undefined") return false;
  if (typeof indexedDB.databases === "function") {
    try {
      const list = await indexedDB.databases();
      return list.some((entry) => entry.name === DB_NAME);
    } catch {
      return true;
    }
  }
  return true;
};

export const getFileHandle = async (
  key: string
): Promise<FileSystemHandle | null> => {
  if (!(await hasExistingDatabase())) {
    return null;
  }
  await initDB();
  const database = db;
  if (!database) throw new Error("Database not initialized");

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(HANDLE_STORE, "readonly");
    const store = transaction.objectStore(HANDLE_STORE);
    const request = store.get(key);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
};

export const storeConfig = async (key: string, value: any): Promise<void> => {
  await initDB();
  const database = db;
  if (!database) throw new Error("Database not initialized");

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(CONFIG_STORE, "readwrite");
    const store = transaction.objectStore(CONFIG_STORE);
    const request = store.put(value, key);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve();
  });
};

export const getConfig = async (key: string): Promise<any> => {
  if (!(await hasExistingDatabase())) {
    return undefined;
  }
  await initDB();
  const database = db;
  if (!database) throw new Error("Database not initialized");

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(CONFIG_STORE, "readonly");
    const store = transaction.objectStore(CONFIG_STORE);
    const request = store.get(key);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
};

type PermissionMode = "read" | "readwrite";

export const LOCAL_BACKUP_CHANGE_EVENT = "easyresume-local-backup-change";

export const notifyLocalBackupChange = (): void => {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(LOCAL_BACKUP_CHANGE_EVENT));
};

interface PermissionCapableHandle extends FileSystemHandle {
  queryPermission?: (descriptor: { mode: PermissionMode }) => Promise<PermissionState>;
  requestPermission?: (descriptor: { mode: PermissionMode }) => Promise<PermissionState>;
}

export const queryPermissionState = async (
  handle: FileSystemHandle | null | undefined,
  mode: PermissionMode = "readwrite"
): Promise<PermissionState> => {
  if (!handle) {
    return "denied";
  }

  const permissionHandle = handle as PermissionCapableHandle;
  if (typeof permissionHandle.queryPermission === "function") {
    try {
      return await permissionHandle.queryPermission({ mode });
    } catch {
      return "prompt";
    }
  }

  return "granted";
};

export const verifyPermission = async (
  handle: FileSystemHandle,
  mode: PermissionMode = "readwrite",
  options: { interactive?: boolean } = {}
): Promise<boolean> => {
  if (!handle) {
    return false;
  }

  const { interactive = true } = options;
  const permissionHandle = handle as PermissionCapableHandle;
  const descriptor = { mode };

  if (typeof permissionHandle.queryPermission === "function") {
    try {
      if ((await permissionHandle.queryPermission(descriptor)) === "granted") {
        return true;
      }
    } catch {
      // Fall through to interactive check if allowed.
    }
  } else {
    return true;
  }

  if (!interactive) {
    return false;
  }

  if (typeof permissionHandle.requestPermission === "function") {
    try {
      return (await permissionHandle.requestPermission(descriptor)) === "granted";
    } catch {
      return false;
    }
  }

  return false;
};
