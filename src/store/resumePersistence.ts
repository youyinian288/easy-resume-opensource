import type { PersistStorage, StorageValue } from "zustand/middleware";

export const RESUME_STORAGE_KEY = "resume-storage";
export const RESUME_INDEX_KEY = "lucky-resume-index";
export const RESUME_DOC_PREFIX = "lucky-resume-doc:";
export const LEGACY_MAGIC_INDEX_KEY = "magic-resume-index";
export const LEGACY_MAGIC_DOC_PREFIX = "magic-resume-doc:";

type LocalStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type ResumeState<T> = { resumes: Record<string, T>; activeResumeId: string | null };
type Index = { ids: string[]; activeResumeId: string | null; version: number };

export interface ExternalConflictContext<T> {
  id: string;
  base: T | undefined;
  disk: T;
  local: T;
}

export type ExternalConflictResolution<T> =
  | { action: "write"; value: T }
  | { action: "abort" };

/** A failed write must never advance the committed snapshot or discard a retry. */
export function createResumePersistence<T>({
  getStorage,
  onError,
  onExternalConflict,
  debounceMs = 200,
}: {
  getStorage: () => LocalStorage | undefined;
  onError: (key: string, error: unknown) => void;
  onExternalConflict?: (
    context: ExternalConflictContext<T>
  ) => ExternalConflictResolution<T>;
  debounceMs?: number;
}) {
  let committed: Record<string, T> = {};
  let committedRaw: Record<string, string> = {};
  let index: Index = { ids: [], activeResumeId: null, version: 0 };
  let knownIds = new Set<string>();
  let legacyMode = false;
  let legacyMagicMode = false;
  let pending: StorageValue<ResumeState<T>> | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const forceOverwriteIds = new Set<string>();

  const cancelTimer = () => {
    clearTimeout(timer);
    timer = undefined;
  };
  const attempt = (key: string, operation: () => void) => {
    try {
      operation();
      return true;
    } catch (error) {
      onError(key, error);
      return false;
    }
  };
  const indexFor = (value: StorageValue<ResumeState<T>>): Index => ({
    ids: Object.keys(value.state.resumes),
    activeResumeId: value.state.activeResumeId,
    version: value.version ?? 0,
  });

  const mergeExternalIndexIds = (local: LocalStorage, indexKey: string, next: Index): Index => {
    const rawDiskIndex = local.getItem(indexKey);
    if (!rawDiskIndex) return next;
    try {
      const diskIndex = JSON.parse(rawDiskIndex) as Index;
      if (!Array.isArray(diskIndex.ids)) return next;
      const mergedIds = [...next.ids];
      const existing = new Set(mergedIds);
      for (const diskId of diskIndex.ids) {
        // Keep IDs created by another tab that this tab never knew about.
        if (!knownIds.has(diskId) && !existing.has(diskId)) {
          mergedIds.push(diskId);
          existing.add(diskId);
          knownIds.add(diskId);
        }
      }
      return { ...next, ids: mergedIds };
    } catch {
      return next;
    }
  };

  const flush = (): boolean => {
    cancelTimer();
    if (!pending) return true;
    const value = pending;
    let success = true;
    const completed = attempt(RESUME_STORAGE_KEY, () => {
      const local = getStorage();
      if (!local) {
        success = false;
        return;
      }
      if (legacyMode) {
        // When migration cannot fit alongside the original, keep saving the
        // original atomically. A later visit can retry the migration.
        local.setItem(RESUME_STORAGE_KEY, JSON.stringify(value));
        return;
      }
      const docPrefix = legacyMagicMode ? LEGACY_MAGIC_DOC_PREFIX : RESUME_DOC_PREFIX;
      const indexKey = legacyMagicMode ? LEGACY_MAGIC_INDEX_KEY : RESUME_INDEX_KEY;
      const nextIndex = mergeExternalIndexIds(local, indexKey, indexFor(value));
      const writeIndex = (next: Index) => {
        if (JSON.stringify(index) === JSON.stringify(next)) return true;
        return attempt(indexKey, () => {
          local.setItem(indexKey, JSON.stringify(next));
          index = next;
        });
      };

      // Publish deletions before reclaiming their documents. This both avoids
      // dangling references and frees quota for previously failed edits.
      const retainedIds = index.ids.filter(id => id in value.state.resumes);
      if (retainedIds.length !== index.ids.length && !writeIndex({
        ...index,
        ids: retainedIds,
        activeResumeId: retainedIds.includes(index.activeResumeId ?? "")
          ? index.activeResumeId : null,
      })) {
        success = false;
        return;
      }
      for (const id of Array.from(knownIds)) {
        if (id in value.state.resumes) continue;
        if (attempt(docPrefix + id, () => local.removeItem(docPrefix + id))) {
          knownIds.delete(id);
          delete committed[id];
          delete committedRaw[id];
          forceOverwriteIds.delete(id);
        } else {
          success = false;
        }
      }
      let documentsSaved = true;
      for (const [id, resume] of Object.entries(value.state.resumes)) {
        if (committed[id] === resume && !forceOverwriteIds.has(id)) continue;

        let toWrite = resume;
        const shouldForce = forceOverwriteIds.has(id);
        const diskRaw = local.getItem(docPrefix + id);
        if (
          !shouldForce &&
          diskRaw !== null &&
          committedRaw[id] !== undefined &&
          diskRaw !== committedRaw[id] &&
          onExternalConflict
        ) {
          let diskDoc: T | undefined;
          try {
            diskDoc = JSON.parse(diskRaw) as T;
          } catch {
            diskDoc = undefined;
          }
          if (diskDoc !== undefined) {
            const resolution = onExternalConflict({
              id,
              base: committed[id],
              disk: diskDoc,
              local: resume,
            });
            if (resolution.action === "abort") {
              committed[id] = diskDoc;
              committedRaw[id] = diskRaw;
              knownIds.add(id);
              continue;
            }
            toWrite = resolution.value;
          }
        }

        const serialized = JSON.stringify(toWrite);
        if (attempt(docPrefix + id, () => {
          local.setItem(docPrefix + id, serialized);
        })) {
          committed[id] = toWrite;
          committedRaw[id] = serialized;
          knownIds.add(id);
          forceOverwriteIds.delete(id);
        } else {
          documentsSaved = false;
        }
      }
      // Never publish a new ID until its document has been saved successfully.
      success = documentsSaved && writeIndex(nextIndex) && success;
    });
    if (completed && success) pending = null;
    return completed && success;
  };

  const storage: PersistStorage<ResumeState<T>> = {
    getItem: () => {
      let result: StorageValue<ResumeState<T>> | null = null;
      attempt(RESUME_STORAGE_KEY, () => {
        const local = getStorage();
        if (!local) return;
        const rawLegacy = local.getItem(RESUME_STORAGE_KEY);
        if (rawLegacy) {
          const value = JSON.parse(rawLegacy) as StorageValue<ResumeState<T>>;
          if (!value.state?.resumes) throw new Error("Invalid resume storage");
          result = value;
          legacyMode = true;
          const nextIndex = indexFor(value);
          const backups = new Map<string, string | null>();
          const write = (key: string, data: string) => {
            backups.set(key, local.getItem(key));
            local.setItem(key, data);
          };
          const migrated = attempt(RESUME_STORAGE_KEY, () => {
            for (const [id, resume] of Object.entries(value.state.resumes)) {
              write(RESUME_DOC_PREFIX + id, JSON.stringify(resume));
            }
            write(RESUME_INDEX_KEY, JSON.stringify(nextIndex));
            // This is the commit point: all new data is durable before the
            // only original copy is removed.
            local.removeItem(RESUME_STORAGE_KEY);
          });
          if (!migrated) {
            // Reclaim temporary copies so the old format can still be edited.
            for (const [key, previous] of Array.from(backups)) {
              if (previous === null) attempt(key, () => local.removeItem(key));
            }
            for (const [key, previous] of Array.from(backups)) {
              if (previous !== null) attempt(key, () => local.setItem(key, previous));
            }
            return;
          }
          legacyMode = false;
          index = nextIndex;
          committed = { ...value.state.resumes };
          committedRaw = Object.fromEntries(
            Object.entries(value.state.resumes).map(([id, r]) => [id, JSON.stringify(r)])
          );
          knownIds = new Set(index.ids);
          return;
        }
        legacyMode = false;
        legacyMagicMode = false;
        let rawIndex = local.getItem(RESUME_INDEX_KEY);
        let readPrefix = RESUME_DOC_PREFIX;
        let migrateFromMagic = false;
        if (!rawIndex) {
          rawIndex = local.getItem(LEGACY_MAGIC_INDEX_KEY);
          if (rawIndex) {
            readPrefix = LEGACY_MAGIC_DOC_PREFIX;
            migrateFromMagic = true;
          }
        }
        if (!rawIndex) return;
        index = JSON.parse(rawIndex) as Index;
        const resumes: Record<string, T> = {};
        const loadedRaw: Record<string, string> = {};
        for (const id of index.ids) {
          attempt(readPrefix + id, () => {
            const raw = local.getItem(readPrefix + id) ?? local.getItem(RESUME_DOC_PREFIX + id);
            if (raw) {
              resumes[id] = JSON.parse(raw) as T;
              loadedRaw[id] = raw;
            }
          });
        }
        if (migrateFromMagic) {
          const nextIndex = index;
          const backups = new Map<string, string | null>();
          const write = (key: string, data: string) => {
            backups.set(key, local.getItem(key));
            local.setItem(key, data);
          };
          const migrated = attempt(RESUME_INDEX_KEY, () => {
            for (const [id, resume] of Object.entries(resumes)) {
              const serialized = JSON.stringify(resume);
              write(RESUME_DOC_PREFIX + id, serialized);
              loadedRaw[id] = serialized;
            }
            write(RESUME_INDEX_KEY, JSON.stringify(nextIndex));
            local.removeItem(LEGACY_MAGIC_INDEX_KEY);
            for (const id of index.ids) {
              local.removeItem(LEGACY_MAGIC_DOC_PREFIX + id);
            }
          });
          if (!migrated) {
            for (const [key, previous] of Array.from(backups)) {
              if (previous === null) attempt(key, () => local.removeItem(key));
            }
            for (const [key, previous] of Array.from(backups)) {
              if (previous !== null) attempt(key, () => local.setItem(key, previous));
            }
            legacyMagicMode = true;
            committed = { ...resumes };
            committedRaw = { ...loadedRaw };
            knownIds = new Set(index.ids);
            result = {
              state: { resumes, activeResumeId: index.activeResumeId },
              version: index.version,
            };
            return;
          }
          legacyMagicMode = false;
        }
        committed = { ...resumes };
        committedRaw = { ...loadedRaw };
        knownIds = new Set(index.ids);
        result = {
          state: { resumes, activeResumeId: index.activeResumeId },
          version: index.version,
        };
      });
      return result;
    },
    setItem: (_name, value) => {
      pending = value;
      cancelTimer();
      const next = indexFor(value);
      if (JSON.stringify(next) !== JSON.stringify(index)) {
        flush();
      } else {
        timer = setTimeout(flush, debounceMs);
      }
    },
    removeItem: () => {
      cancelTimer();
      pending = null;
      const local = getStorage();
      if (!local) return;
      local.removeItem(RESUME_STORAGE_KEY);
      local.removeItem(RESUME_INDEX_KEY);
      local.removeItem(LEGACY_MAGIC_INDEX_KEY);
      for (const id of Array.from(knownIds)) {
        local.removeItem(RESUME_DOC_PREFIX + id);
        local.removeItem(LEGACY_MAGIC_DOC_PREFIX + id);
      }
      committed = {};
      committedRaw = {};
      knownIds.clear();
      forceOverwriteIds.clear();
      index = { ids: [], activeResumeId: null, version: 0 };
      legacyMode = false;
      legacyMagicMode = false;
    },
  };

  const syncExternalDoc = (id: string, raw: string | null, doc?: T) => {
    if (raw === null || doc === undefined) {
      delete committed[id];
      delete committedRaw[id];
      knownIds.delete(id);
      forceOverwriteIds.delete(id);
      return;
    }
    committed[id] = doc;
    committedRaw[id] = raw;
    knownIds.add(id);
    forceOverwriteIds.delete(id);
  };

  const syncExternalIndex = (nextIndex: Index) => {
    index = nextIndex;
    knownIds = new Set(nextIndex.ids);
  };

  const getCommitted = (id: string): T | undefined => committed[id];

  const hasPendingWrite = (id?: string): boolean => {
    if (!pending) return false;
    if (!id) return true;
    const next = pending.state.resumes[id];
    return next !== undefined && committed[id] !== next;
  };

  const markForceOverwrite = (id: string) => {
    forceOverwriteIds.add(id);
  };

  return {
    storage,
    flush,
    syncExternalDoc,
    syncExternalIndex,
    getCommitted,
    hasPendingWrite,
    markForceOverwrite,
  };
}
