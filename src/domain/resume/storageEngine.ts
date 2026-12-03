import type { PersistStorage, StorageValue } from "zustand/middleware";

export const RESUME_STORAGE_KEY = "resume-storage";
export const RESUME_INDEX_KEY = "lucky-resume-index";
export const RESUME_DOC_PREFIX = "lucky-resume-doc:";
export const LEGACY_MAGIC_INDEX_KEY = "magic-resume-index";
export const LEGACY_MAGIC_DOC_PREFIX = "magic-resume-doc:";

const IDB_NAME = "easy-resume-vault";
const IDB_STORE = "documents";

export type KeyValueStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export type VaultState<T> = { resumes: Record<string, T>; activeResumeId: string | null };
export interface VaultManifest {
  ids: string[];
  activeResumeId: string | null;
  version: number;
}

const EMPTY_MANIFEST: VaultManifest = { ids: [], activeResumeId: null, version: 0 };

function buildManifest<T>(snapshot: StorageValue<VaultState<T>>): VaultManifest {
  return {
    ids: Object.keys(snapshot.state.resumes),
    activeResumeId: snapshot.state.activeResumeId,
    version: snapshot.version ?? 0,
  };
}

function runSafely(
  key: string,
  onError: (key: string, error: unknown) => void,
  action: () => void,
): boolean {
  try {
    action();
    return true;
  } catch (error) {
    onError(key, error);
    return false;
  }
}

/** Atomically applies a multi-key write batch and rolls back on failure. */
class TransactionalMigrator {
  private snapshots = new Map<string, string | null>();

  stageWrite(store: KeyValueStorage, key: string, value: string): void {
    if (!this.snapshots.has(key)) {
      this.snapshots.set(key, store.getItem(key));
    }
    store.setItem(key, value);
  }

  rollback(
    store: KeyValueStorage,
    onError: (key: string, error: unknown) => void,
  ): void {
    for (const [key, prev] of Array.from(this.snapshots)) {
      if (prev === null) {
        runSafely(key, onError, () => store.removeItem(key));
      }
    }
    for (const [key, prev] of Array.from(this.snapshots)) {
      if (prev !== null) {
        runSafely(key, onError, () => store.setItem(key, prev));
      }
    }
  }
}

function canMirrorToBrowserIdb(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof indexedDB !== "undefined" &&
    typeof indexedDB.open === "function"
  );
}

function openMirrorDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function mirrorVaultToIndexedDB<T>(
  manifest: VaultManifest,
  resumes: Record<string, T>,
): Promise<void> {
  if (!canMirrorToBrowserIdb()) return;
  try {
    const db = await openMirrorDb();
    const tx = db.transaction(IDB_STORE, "readwrite");
    const store = tx.objectStore(IDB_STORE);
    store.put(manifest, "__manifest__");
    for (const [id, doc] of Object.entries(resumes)) {
      store.put(doc, id);
    }
    tx.oncomplete = () => db.close();
    tx.onerror = () => db.close();
  } catch {
    // Best-effort secondary mirror; primary storage remains authoritative.
  }
}

async function clearIndexedDBMirror(): Promise<void> {
  if (!canMirrorToBrowserIdb()) return;
  try {
    const db = await openMirrorDb();
    const tx = db.transaction(IDB_STORE, "readwrite");
    tx.objectStore(IDB_STORE).clear();
    tx.oncomplete = () => db.close();
    tx.onerror = () => db.close();
  } catch {
    // Ignore mirror cleanup failures.
  }
}

export class DocumentVault<T> {
  private committed: Record<string, T> = {};
  private manifest: VaultManifest = { ...EMPTY_MANIFEST };
  private trackedIds = new Set<string>();
  private legacyBlobMode = false;
  private legacyMagicMode = false;
  private queued: StorageValue<VaultState<T>> | null = null;
  private flushTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly getStorage: () => KeyValueStorage | undefined,
    private readonly onError: (key: string, error: unknown) => void,
    private readonly debounceMs = 200,
  ) {}

  private clearTimer(): void {
    if (this.flushTimer !== undefined) {
      clearTimeout(this.flushTimer);
      this.flushTimer = undefined;
    }
  }

  private commitManifest(
    store: KeyValueStorage,
    indexKey: string,
    next: VaultManifest,
  ): boolean {
    if (JSON.stringify(this.manifest) === JSON.stringify(next)) {
      return true;
    }
    return runSafely(indexKey, this.onError, () => {
      store.setItem(indexKey, JSON.stringify(next));
      this.manifest = next;
    });
  }

  private activeKeys(): { indexKey: string; docPrefix: string } {
    return this.legacyMagicMode
      ? { indexKey: LEGACY_MAGIC_INDEX_KEY, docPrefix: LEGACY_MAGIC_DOC_PREFIX }
      : { indexKey: RESUME_INDEX_KEY, docPrefix: RESUME_DOC_PREFIX };
  }

  readonly flush = (): boolean => {
    this.clearTimer();
    if (!this.queued) return true;
    const snapshot = this.queued;
    let allSucceeded = true;

    const batchRan = runSafely(RESUME_STORAGE_KEY, this.onError, () => {
      const store = this.getStorage();
      if (!store) {
        allSucceeded = false;
        return;
      }

      if (this.legacyBlobMode) {
        store.setItem(RESUME_STORAGE_KEY, JSON.stringify(snapshot));
        return;
      }

      const { indexKey, docPrefix } = this.activeKeys();
      const nextManifest = buildManifest(snapshot);

      // Publish deletions in manifest before deleting document keys to avoid dangling IDs.
      const survivingIds = this.manifest.ids.filter(
        (id) => id in snapshot.state.resumes,
      );
      if (survivingIds.length !== this.manifest.ids.length) {
        const prunedManifest: VaultManifest = {
          ...this.manifest,
          ids: survivingIds,
          activeResumeId: survivingIds.includes(this.manifest.activeResumeId ?? "")
            ? this.manifest.activeResumeId
            : null,
        };
        if (!this.commitManifest(store, indexKey, prunedManifest)) {
          allSucceeded = false;
          return;
        }
      }

      for (const id of Array.from(this.trackedIds)) {
        if (id in snapshot.state.resumes) continue;
        if (runSafely(docPrefix + id, this.onError, () => store.removeItem(docPrefix + id))) {
          this.trackedIds.delete(id);
          delete this.committed[id];
        } else {
          allSucceeded = false;
        }
      }

      let docsOk = true;
      for (const [id, resume] of Object.entries(snapshot.state.resumes)) {
        if (this.committed[id] === resume) continue;
        if (
          runSafely(docPrefix + id, this.onError, () => {
            store.setItem(docPrefix + id, JSON.stringify(resume));
          })
        ) {
          this.committed[id] = resume;
          this.trackedIds.add(id);
        } else {
          docsOk = false;
        }
      }

      allSucceeded =
        docsOk && this.commitManifest(store, indexKey, nextManifest) && allSucceeded;

      if (allSucceeded) {
        void mirrorVaultToIndexedDB(nextManifest, snapshot.state.resumes);
      }
    });

    if (batchRan && allSucceeded) {
      this.queued = null;
    }
    return batchRan && allSucceeded;
  };

  readonly storage: PersistStorage<VaultState<T>> = {
    getItem: () => {
      let hydrated: StorageValue<VaultState<T>> | null = null;
      runSafely(RESUME_STORAGE_KEY, this.onError, () => {
        const store = this.getStorage();
        if (!store) return;

        const rawLegacyBlob = store.getItem(RESUME_STORAGE_KEY);
        if (rawLegacyBlob) {
          const parsed = JSON.parse(rawLegacyBlob) as StorageValue<VaultState<T>>;
          if (!parsed.state?.resumes) throw new Error("Invalid resume storage");
          hydrated = parsed;
          this.legacyBlobMode = true;

          const nextManifest = buildManifest(parsed);
          const migrator = new TransactionalMigrator();
          const ok = runSafely(RESUME_STORAGE_KEY, this.onError, () => {
            for (const [id, doc] of Object.entries(parsed.state.resumes)) {
              migrator.stageWrite(store, RESUME_DOC_PREFIX + id, JSON.stringify(doc));
            }
            migrator.stageWrite(store, RESUME_INDEX_KEY, JSON.stringify(nextManifest));
            store.removeItem(RESUME_STORAGE_KEY);
          });

          if (!ok) {
            migrator.rollback(store, this.onError);
            return;
          }

          this.legacyBlobMode = false;
          this.manifest = nextManifest;
          this.committed = { ...parsed.state.resumes };
          this.trackedIds = new Set(nextManifest.ids);
          return;
        }

        this.legacyBlobMode = false;
        this.legacyMagicMode = false;

        let rawManifest = store.getItem(RESUME_INDEX_KEY);
        let readPrefix = RESUME_DOC_PREFIX;
        let migratingFromMagic = false;

        if (!rawManifest) {
          rawManifest = store.getItem(LEGACY_MAGIC_INDEX_KEY);
          if (rawManifest) {
            readPrefix = LEGACY_MAGIC_DOC_PREFIX;
            migratingFromMagic = true;
          }
        }
        if (!rawManifest) return;

        this.manifest = JSON.parse(rawManifest) as VaultManifest;
        const resumes: Record<string, T> = {};
        for (const id of this.manifest.ids) {
          runSafely(readPrefix + id, this.onError, () => {
            const raw =
              store.getItem(readPrefix + id) ?? store.getItem(RESUME_DOC_PREFIX + id);
            if (raw) resumes[id] = JSON.parse(raw) as T;
          });
        }

        if (migratingFromMagic) {
          const migrator = new TransactionalMigrator();
          const ok = runSafely(RESUME_INDEX_KEY, this.onError, () => {
            for (const [id, doc] of Object.entries(resumes)) {
              migrator.stageWrite(store, RESUME_DOC_PREFIX + id, JSON.stringify(doc));
            }
            migrator.stageWrite(store, RESUME_INDEX_KEY, JSON.stringify(this.manifest));
            store.removeItem(LEGACY_MAGIC_INDEX_KEY);
            for (const id of this.manifest.ids) {
              store.removeItem(LEGACY_MAGIC_DOC_PREFIX + id);
            }
          });

          if (!ok) {
            migrator.rollback(store, this.onError);
            this.legacyMagicMode = true;
          } else {
            this.legacyMagicMode = false;
          }
        }

        this.committed = { ...resumes };
        this.trackedIds = new Set(this.manifest.ids);
        hydrated = {
          state: { resumes, activeResumeId: this.manifest.activeResumeId },
          version: this.manifest.version,
        };
      });
      return hydrated;
    },

    setItem: (_name, value) => {
      this.queued = value;
      this.clearTimer();
      const nextManifest = buildManifest(value);
      if (JSON.stringify(nextManifest) !== JSON.stringify(this.manifest)) {
        this.flush();
      } else {
        this.flushTimer = setTimeout(this.flush, this.debounceMs);
      }
    },

    removeItem: () => {
      this.clearTimer();
      this.queued = null;
      const store = this.getStorage();
      if (!store) return;

      store.removeItem(RESUME_STORAGE_KEY);
      store.removeItem(RESUME_INDEX_KEY);
      store.removeItem(LEGACY_MAGIC_INDEX_KEY);
      for (const id of Array.from(this.trackedIds)) {
        store.removeItem(RESUME_DOC_PREFIX + id);
        store.removeItem(LEGACY_MAGIC_DOC_PREFIX + id);
      }
      this.committed = {};
      this.trackedIds.clear();
      this.manifest = { ...EMPTY_MANIFEST };
      this.legacyBlobMode = false;
      this.legacyMagicMode = false;
      void clearIndexedDBMirror();
    },
  };
}

export function createResumePersistence<T>({
  getStorage,
  onError,
  debounceMs = 200,
}: {
  getStorage: () => KeyValueStorage | undefined;
  onError: (key: string, error: unknown) => void;
  debounceMs?: number;
}) {
  const vault = new DocumentVault<T>(getStorage, onError, debounceMs);
  return { storage: vault.storage, flush: vault.flush };
}
