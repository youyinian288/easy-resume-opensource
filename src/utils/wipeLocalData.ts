const STORAGE_KEY_PREFIXES = [
  "lucky-resume-",
  "magic-resume-",
  "easyresume-",
  "easyresume.",
];

const EXACT_STORAGE_KEYS = new Set([
  "resume-storage",
  "ai-config-storage",
  "grammar-storage",
  "easyresume-application-tracker-v1",
  "easyresume-auth-storage",
]);

const IDB_DATABASES = ["FileHandleDB"];

type LocalDataWiper = () => void | Promise<void>;

const registeredWipers = new Set<LocalDataWiper>();

/**
 * Registers an in-memory store cleanup hook without creating static imports
 * from public SEO/landing pages into the editor bundle.
 */
export function registerLocalDataWiper(wiper: LocalDataWiper): () => void {
  registeredWipers.add(wiper);
  return () => {
    registeredWipers.delete(wiper);
  };
}

export function shouldRemoveLocalStorageKey(key: string): boolean {
  if (EXACT_STORAGE_KEYS.has(key)) return true;
  return STORAGE_KEY_PREFIXES.some((prefix) => key.startsWith(prefix));
}

function deleteIndexedDb(name: string): Promise<void> {
  if (typeof indexedDB === "undefined") {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    try {
      const request = indexedDB.deleteDatabase(name);
      request.onsuccess = () => resolve();
      request.onerror = () => resolve();
      request.onblocked = () => resolve();
    } catch {
      resolve();
    }
  });
}

/**
 * Clears all local EasyResume data (resumes, AI config, grammar state,
 * application tracker, auth session, legacy keys, and FileHandleDB IndexedDB).
 */
export async function wipeAllLocalUserData(): Promise<void> {
  for (const wiper of Array.from(registeredWipers)) {
    try {
      await wiper();
    } catch {
      // Continue wiping remaining stores and storage keys.
    }
  }

  if (typeof window !== "undefined" && window.localStorage) {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && shouldRemoveLocalStorageKey(key)) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((key) => window.localStorage.removeItem(key));
  }

  await Promise.all(IDB_DATABASES.map((name) => deleteIndexedDb(name)));
}
