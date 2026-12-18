import {
  CloudApiError,
  listCloudResumes,
  softDeleteCloudResume,
  upsertCloudResume,
  type CloudResumeRow,
} from "@/lib/cloud/client";
import { getCloudApiConfig } from "@/lib/cloud/config";
import {
  onAuthSignOut,
  useAuthStore,
  type CloudSyncConflict,
} from "@/store/useAuthStore";
import { useResumeStore } from "@/store/useResumeStore";
import type { ResumeData } from "@/types/resume";
import { normalizeImportedResumePayload } from "@/utils/resumeJsonImport";
import { generateUUID } from "@/utils/uuid";

export const LOCAL_DELETED_STORAGE_KEY = "easyresume.cloud.deleted_resumes";
export const SYNCED_TIMESTAMPS_STORAGE_KEY =
  "easyresume.cloud.synced_timestamps";
export const ACTIVE_CLOUD_OWNER_KEY = "easyresume.cloud.active_owner";
export const ACCOUNT_RESUMES_CACHE_PREFIX = "easyresume.cloud.account_cache:";
export const ACCOUNT_OWNED_IDS_PREFIX = "easyresume.cloud.owned_ids:";
export const GUEST_DRAFT_IDS_KEY = "easyresume.cloud.guest_draft_ids";

export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export interface PlannedCloudSync {
  toApplyLocally: Array<{ resume: ResumeData; remoteUpdatedAt: number }>;
  toDeleteLocally: string[];
  toPushRemotely: ResumeData[];
  toDeleteRemotely: Array<{ id: string; deletedAt: string }>;
  toClearLocalDeletedIds: string[];
  toConflict: CloudSyncConflict[];
  toConfirmGuestDrafts: ResumeData[];
}

function defaultStorage(): StorageLike | undefined {
  return typeof window !== "undefined" ? window.localStorage : undefined;
}

function readRecord(key: string, storage?: StorageLike): Record<string, string> {
  const target = storage ?? defaultStorage();
  if (!target) return {};
  try {
    const raw = target.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    const result: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof k === "string" && k && typeof v === "string" && v) {
        result[k] = v;
      }
    }
    return result;
  } catch {
    return {};
  }
}

function writeRecord(
  key: string,
  record: Record<string, string>,
  storage?: StorageLike
): void {
  const target = storage ?? defaultStorage();
  if (!target) return;
  try {
    if (Object.keys(record).length === 0) {
      target.removeItem(key);
    } else {
      target.setItem(key, JSON.stringify(record));
    }
  } catch {
    // Ignore quota or private mode storage errors
  }
}

function resolveScopedStorageKey(
  baseKey: string,
  storage?: StorageLike,
  explicitUserId?: string
): string {
  const userId =
    explicitUserId ??
    (storage ? undefined : useAuthStore.getState().session?.user?.id);
  return userId ? `${baseKey}:${userId}` : baseKey;
}

export function readLocalDeletedResumes(
  storage?: StorageLike,
  userId?: string
): Record<string, string> {
  return readRecord(
    resolveScopedStorageKey(LOCAL_DELETED_STORAGE_KEY, storage, userId),
    storage
  );
}

export function recordLocalResumeDeletion(
  resumeId: string,
  deletedAtIso: string = new Date().toISOString(),
  storage?: StorageLike,
  userId?: string
): string {
  const key = resolveScopedStorageKey(LOCAL_DELETED_STORAGE_KEY, storage, userId);
  const record = readRecord(key, storage);
  record[resumeId] = deletedAtIso;
  writeRecord(key, record, storage);
  return deletedAtIso;
}

export function clearLocalResumeDeletion(
  resumeId: string,
  storage?: StorageLike,
  userId?: string
): void {
  const key = resolveScopedStorageKey(LOCAL_DELETED_STORAGE_KEY, storage, userId);
  const record = readRecord(key, storage);
  if (!(resumeId in record)) return;
  delete record[resumeId];
  writeRecord(key, record, storage);
}

export function readLastSyncedTimestamps(
  storage?: StorageLike,
  userId?: string
): Record<string, string> {
  return readRecord(
    resolveScopedStorageKey(SYNCED_TIMESTAMPS_STORAGE_KEY, storage, userId),
    storage
  );
}

export function recordLastSyncedTimestamp(
  resumeId: string,
  updatedAtIso: string,
  storage?: StorageLike,
  userId?: string
): void {
  if (!updatedAtIso) return;
  const key = resolveScopedStorageKey(
    SYNCED_TIMESTAMPS_STORAGE_KEY,
    storage,
    userId
  );
  const record = readRecord(key, storage);
  record[resumeId] = updatedAtIso;
  writeRecord(key, record, storage);
}

export function clearLastSyncedTimestamp(
  resumeId: string,
  storage?: StorageLike,
  userId?: string
): void {
  const key = resolveScopedStorageKey(
    SYNCED_TIMESTAMPS_STORAGE_KEY,
    storage,
    userId
  );
  const record = readRecord(key, storage);
  if (!(resumeId in record)) return;
  delete record[resumeId];
  writeRecord(key, record, storage);
}

function readIdSet(key: string, storage?: StorageLike): Set<string> {
  const target = storage ?? defaultStorage();
  if (!target) return new Set();
  try {
    const raw = target.getItem(key);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((v): v is string => typeof v === "string" && v.length > 0));
  } catch {
    return new Set();
  }
}

function writeIdSet(key: string, ids: Set<string>, storage?: StorageLike): void {
  const target = storage ?? defaultStorage();
  if (!target) return;
  try {
    if (ids.size === 0) {
      target.removeItem(key);
    } else {
      target.setItem(key, JSON.stringify(Array.from(ids)));
    }
  } catch {
    // Ignore quota or private mode storage errors
  }
}

export function markResumeOwnedByAccount(
  resumeId: string,
  userId: string,
  storage?: StorageLike
): void {
  if (!resumeId || !userId) return;
  const owned = readIdSet(`${ACCOUNT_OWNED_IDS_PREFIX}${userId}`, storage);
  if (!owned.has(resumeId)) {
    owned.add(resumeId);
    writeIdSet(`${ACCOUNT_OWNED_IDS_PREFIX}${userId}`, owned, storage);
  }
  const guestIds = readIdSet(GUEST_DRAFT_IDS_KEY, storage);
  if (guestIds.delete(resumeId)) {
    writeIdSet(GUEST_DRAFT_IDS_KEY, guestIds, storage);
  }
}

export function markResumeAsGuestDraft(
  resumeId: string,
  storage?: StorageLike
): void {
  if (!resumeId) return;
  const guestIds = readIdSet(GUEST_DRAFT_IDS_KEY, storage);
  if (!guestIds.has(resumeId)) {
    guestIds.add(resumeId);
    writeIdSet(GUEST_DRAFT_IDS_KEY, guestIds, storage);
  }
}

function saveAccountResumesCache(
  userId: string,
  resumes: Record<string, ResumeData>,
  storage?: StorageLike
): void {
  const target = storage ?? defaultStorage();
  if (!target || !userId) return;
  try {
    if (Object.keys(resumes).length === 0) {
      target.removeItem(`${ACCOUNT_RESUMES_CACHE_PREFIX}${userId}`);
    } else {
      target.setItem(
        `${ACCOUNT_RESUMES_CACHE_PREFIX}${userId}`,
        JSON.stringify(resumes)
      );
    }
  } catch {
    // Ignore quota errors
  }
}

function readAccountResumesCache(
  userId: string,
  storage?: StorageLike
): Record<string, ResumeData> {
  const target = storage ?? defaultStorage();
  if (!target || !userId) return {};
  try {
    const raw = target.getItem(`${ACCOUNT_RESUMES_CACHE_PREFIX}${userId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    return parsed as Record<string, ResumeData>;
  } catch {
    return {};
  }
}

function isolateSignedOutAccountResumes(storage?: StorageLike): void {
  const target = storage ?? defaultStorage();
  if (!target) return;
  const prevOwner = target.getItem(ACTIVE_CLOUD_OWNER_KEY);
  if (!prevOwner) return;

  const guestIds = readIdSet(GUEST_DRAFT_IDS_KEY, target);
  const currentResumes = useResumeStore.getState().resumes;
  const toArchive: Record<string, ResumeData> = {};
  for (const [id, resume] of Object.entries(currentResumes)) {
    if (!guestIds.has(id)) {
      toArchive[id] = resume;
    }
  }
  saveAccountResumesCache(prevOwner, toArchive, target);
  for (const id of Object.keys(toArchive)) {
    useResumeStore.getState().removeResumeFromSync(id);
  }
  target.removeItem(ACTIVE_CLOUD_OWNER_KEY);
}

function parseIsoMs(value?: string | null): number {
  if (!value) return 0;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : 0;
}

function normalizeRemoteResume(
  remote: CloudResumeRow,
  resumeId: string,
  localTitle?: string
): ResumeData | null {
  try {
    const normalized = normalizeImportedResumePayload(remote.payload, {
      preserveId: true,
      fallbackId: resumeId,
      allowEmpty: true,
    });
    return {
      ...normalized,
      id: resumeId,
      title: normalized.title || remote.title || localTitle || "Resume",
      updatedAt:
        remote.updated_at || normalized.updatedAt || new Date().toISOString(),
    };
  } catch (error) {
    console.warn(
      `[cloud-sync] Skipped invalid remote resume "${resumeId}":`,
      error
    );
    return null;
  }
}

export function planCloudResumeSync(
  localResumes: Record<string, ResumeData>,
  remoteRows: CloudResumeRow[],
  localDeleted: ReadonlySet<string> | Record<string, string> = {},
  lastSyncedAtById: Record<string, string> = {},
  options?: {
    guestDraftIds?: ReadonlySet<string>;
  }
): PlannedCloudSync {
  const toApplyLocally: PlannedCloudSync["toApplyLocally"] = [];
  const toDeleteLocally: string[] = [];
  const toPushRemotely: ResumeData[] = [];
  const toDeleteRemotely: Array<{ id: string; deletedAt: string }> = [];
  const toClearLocalDeletedIds: string[] = [];
  const toConflict: CloudSyncConflict[] = [];
  const toConfirmGuestDrafts: ResumeData[] = [];
  const guestDraftIds = options?.guestDraftIds;

  const deletedMap = new Map<string, { deletedAt: string; deletedMs: number }>();
  if (localDeleted instanceof Set) {
    const fallbackIso = new Date().toISOString();
    for (const id of localDeleted) {
      if (id) {
        deletedMap.set(id, {
          deletedAt: fallbackIso,
          deletedMs: Number.POSITIVE_INFINITY,
        });
      }
    }
  } else {
    for (const [id, deletedAt] of Object.entries(localDeleted)) {
      if (!id) continue;
      const ms = parseIsoMs(deletedAt);
      deletedMap.set(id, {
        deletedAt: deletedAt || new Date().toISOString(),
        deletedMs: ms > 0 ? ms : Number.POSITIVE_INFINITY,
      });
    }
  }

  const remoteById = new Map<string, CloudResumeRow>();
  for (const row of remoteRows) {
    if (!row?.client_resume_id) continue;
    const prev = remoteById.get(row.client_resume_id);
    const rowEffMs = Math.max(
      parseIsoMs(row.updated_at),
      parseIsoMs(row.deleted_at)
    );
    const prevEffMs = prev
      ? Math.max(parseIsoMs(prev.updated_at), parseIsoMs(prev.deleted_at))
      : -1;
    if (!prev || rowEffMs >= prevEffMs) {
      remoteById.set(row.client_resume_id, row);
    }
  }

  for (const [resumeId, remote] of Array.from(remoteById.entries())) {
    const local = localResumes[resumeId];
    const remoteUpdatedMs = parseIsoMs(remote.updated_at);
    const localUpdatedMs = local ? parseIsoMs(local.updatedAt) : 0;

    if (remote.deleted_at) {
      const deletedMs = Math.max(parseIsoMs(remote.deleted_at), remoteUpdatedMs);
      if (deletedMap.has(resumeId)) {
        toClearLocalDeletedIds.push(resumeId);
      }
      if (local) {
        const baseMs = parseIsoMs(lastSyncedAtById[resumeId]);
        const hasUnsyncedLocalEdits =
          baseMs > 0 && localUpdatedMs > baseMs;
        if (localUpdatedMs > deletedMs) {
          toPushRemotely.push(local);
        } else if (hasUnsyncedLocalEdits) {
          toConflict.push({
            id: resumeId,
            title: local.title || remote.title || "Resume",
            kind: "remoteDeleted",
            local,
            remote: null,
            remoteUpdatedAt: remote.deleted_at || remote.updated_at || "",
            remoteDeletedAt: remote.deleted_at || remote.updated_at || "",
            remoteSourcePlatform: remote.source_platform || "ios",
          });
        } else {
          toDeleteLocally.push(resumeId);
        }
      }
      continue;
    }

    const deletedEntry = deletedMap.get(resumeId);
    if (!local && deletedEntry) {
      if (deletedEntry.deletedMs >= remoteUpdatedMs) {
        toDeleteRemotely.push({
          id: resumeId,
          deletedAt: deletedEntry.deletedAt,
        });
        continue;
      }
      // Remote was edited after local deletion -> resurrect from remote & clear tombstone
      toClearLocalDeletedIds.push(resumeId);
    } else if (local && deletedEntry) {
      toClearLocalDeletedIds.push(resumeId);
    }

    const baseMs = parseIsoMs(lastSyncedAtById[resumeId]);
    const isConflict =
      Boolean(local) &&
      baseMs > 0 &&
      remoteUpdatedMs > baseMs &&
      localUpdatedMs > baseMs;

    if (isConflict && local) {
      const merged = normalizeRemoteResume(remote, resumeId, local.title);
      if (merged) {
        toConflict.push({
          id: resumeId,
          title: merged.title || local.title || "Resume",
          local,
          remote: merged,
          remoteUpdatedAt: remote.updated_at || merged.updatedAt,
          remoteSourcePlatform: remote.source_platform || "ios",
        });
      }
      continue;
    }

    const shouldPull =
      !local ||
      (baseMs > 0
        ? remoteUpdatedMs > baseMs && localUpdatedMs <= baseMs
        : remoteUpdatedMs > localUpdatedMs);

    if (shouldPull) {
      const merged = normalizeRemoteResume(remote, resumeId, local?.title);
      if (merged) {
        toApplyLocally.push({
          resume: merged,
          remoteUpdatedAt: remoteUpdatedMs || Date.now(),
        });
      }
      continue;
    }

    const shouldPush =
      baseMs > 0
        ? localUpdatedMs > baseMs && remoteUpdatedMs <= baseMs
        : localUpdatedMs > remoteUpdatedMs;

    if (shouldPush && local) {
      toPushRemotely.push(local);
    }
  }

  for (const [resumeId, local] of Object.entries(localResumes)) {
    if (remoteById.has(resumeId)) continue;
    const deletedEntry = deletedMap.get(resumeId);
    if (deletedEntry && deletedEntry.deletedMs >= parseIsoMs(local.updatedAt)) {
      continue;
    }
    if (guestDraftIds?.has(resumeId)) {
      toConfirmGuestDrafts.push(local);
      continue;
    }
    toPushRemotely.push(local);
  }

  for (const resumeId of Array.from(deletedMap.keys())) {
    if (!remoteById.has(resumeId) && !(resumeId in localResumes)) {
      toClearLocalDeletedIds.push(resumeId);
    }
  }

  return {
    toApplyLocally,
    toDeleteLocally,
    toPushRemotely,
    toDeleteRemotely,
    toClearLocalDeletedIds,
    toConflict,
    toConfirmGuestDrafts,
  };
}

const pendingCloudPushTimers = new Map<string, ReturnType<typeof setTimeout>>();
let activeFullSyncPromise: Promise<{
  pulled: number;
  pushed: number;
  deleted: number;
  conflicts: number;
}> | null = null;

export function clearPendingCloudResumePush(resumeId: string) {
  const timer = pendingCloudPushTimers.get(resumeId);
  if (timer) {
    clearTimeout(timer);
    pendingCloudPushTimers.delete(resumeId);
  }
}

export function clearAllPendingCloudResumePushes() {
  for (const timer of Array.from(pendingCloudPushTimers.values())) {
    clearTimeout(timer);
  }
  pendingCloudPushTimers.clear();
}

onAuthSignOut(() => {
  clearAllPendingCloudResumePushes();
  isolateSignedOutAccountResumes();
});

export function scheduleCloudResumePush(resume: ResumeData) {
  clearLocalResumeDeletion(resume.id);
  if (typeof window === "undefined") return;

  const auth = useAuthStore.getState();
  const scheduledUserId = auth.session?.user?.id;
  if (!scheduledUserId) {
    markResumeAsGuestDraft(resume.id);
    return;
  }
  markResumeOwnedByAccount(resume.id, scheduledUserId);

  const config = getCloudApiConfig();
  if (!config) return;
  if (!auth.entitlement.isPro) return;
  if (auth.syncConflicts.some((c) => c.id === resume.id)) return;

  clearPendingCloudResumePush(resume.id);
  const timer = setTimeout(async () => {
    pendingCloudPushTimers.delete(resume.id);
    try {
      const latestAuth = useAuthStore.getState();
      if (
        !latestAuth.session ||
        latestAuth.session.user.id !== scheduledUserId ||
        !latestAuth.entitlement.isPro
      ) {
        return;
      }
      if (latestAuth.syncConflicts.some((c) => c.id === resume.id)) return;
      const token = await latestAuth.getValidAccessToken();
      if (!token) return;

      const latestResume = useResumeStore.getState().resumes[resume.id];
      if (!latestResume) return;
      const pushedUpdatedAt =
        latestResume.updatedAt || new Date().toISOString();
      const baseUpdatedAt = readLastSyncedTimestamps(
        undefined,
        scheduledUserId
      )[latestResume.id];

      latestAuth.setSyncState("syncing");
      const res = await upsertCloudResume(config, token, {
        client_resume_id: latestResume.id,
        title: latestResume.title || "Untitled Resume",
        payload: latestResume,
        updated_at: pushedUpdatedAt,
        base_updated_at: baseUpdatedAt,
      });
      if (res.stale) {
        void syncAllResumesWithCloud().catch(() => {});
        return;
      }
      const confirmedIso = res.updated_at || pushedUpdatedAt;
      const currentAfterPush = useResumeStore.getState().resumes[latestResume.id];
      if (currentAfterPush && currentAfterPush.updatedAt === pushedUpdatedAt) {
        recordLastSyncedTimestamp(
          latestResume.id,
          confirmedIso,
          undefined,
          scheduledUserId
        );
        if (res.updated_at && res.updated_at !== pushedUpdatedAt) {
          useResumeStore
            .getState()
            .setResumeSyncedTimestamp(
              latestResume.id,
              res.updated_at,
              pushedUpdatedAt
            );
        }
      } else if (currentAfterPush) {
        scheduleCloudResumePush(currentAfterPush);
      }
      useAuthStore.getState().setSyncState("synced", {
        syncedAt: new Date().toISOString(),
        error: null,
      });
    } catch (error) {
      if (
        error instanceof CloudApiError &&
        error.status === 409 &&
        error.code !== "quotaExceeded"
      ) {
        void syncAllResumesWithCloud().catch(() => {});
        return;
      }
      const message =
        error instanceof Error ? error.message : "Cloud resume push failed";
      useAuthStore.getState().setSyncState("error", { error: message });
    }
  }, 2000);

  pendingCloudPushTimers.set(resume.id, timer);
}

export function scheduleCloudResumeDelete(resumeId: string) {
  clearPendingCloudResumePush(resumeId);
  const deletedAtIso = recordLocalResumeDeletion(resumeId);
  clearLastSyncedTimestamp(resumeId);
  useAuthStore.getState().removeSyncConflict(resumeId);

  if (typeof window === "undefined") return;

  const config = getCloudApiConfig();
  if (!config) return;
  const auth = useAuthStore.getState();
  if (!auth.session || !auth.entitlement.isPro) return;

  void (async () => {
    try {
      const token = await auth.getValidAccessToken();
      if (!token) return;
      await softDeleteCloudResume(config, token, resumeId, deletedAtIso);
      clearLocalResumeDeletion(resumeId);
      useAuthStore.getState().setSyncState("synced", {
        syncedAt: new Date().toISOString(),
        error: null,
      });
    } catch (error) {
      if (error instanceof CloudApiError && error.status === 404) {
        clearLocalResumeDeletion(resumeId);
        useAuthStore.getState().setSyncState("synced", {
          syncedAt: new Date().toISOString(),
          error: null,
        });
        return;
      }
      const message =
        error instanceof Error ? error.message : "Cloud resume delete failed";
      useAuthStore.getState().setSyncState("error", { error: message });
    }
  })();
}

export async function syncAllResumesWithCloud(): Promise<{
  pulled: number;
  pushed: number;
  deleted: number;
  conflicts: number;
}> {
  if (activeFullSyncPromise) {
    return activeFullSyncPromise;
  }

  activeFullSyncPromise = (async () => {
    const config = getCloudApiConfig();
    const auth = useAuthStore.getState();
    if (!config || !auth.session) {
      return { pulled: 0, pushed: 0, deleted: 0, conflicts: 0 };
    }

    auth.setSyncState("syncing");
    try {
      const entitlement = await auth.refreshEntitlement();
      const activeUserId = useAuthStore.getState().session?.user?.id;
      if (!entitlement.isPro || !activeUserId) {
        useAuthStore.getState().setSyncConflicts([]);
        auth.setSyncState("idle");
        return { pulled: 0, pushed: 0, deleted: 0, conflicts: 0 };
      }

      const token = await auth.getValidAccessToken();
      if (!token) {
        auth.setSyncState("idle");
        return { pulled: 0, pushed: 0, deleted: 0, conflicts: 0 };
      }

      const remoteRows = await listCloudResumes(config, token);
      const remoteById = new Map<string, CloudResumeRow>();
      for (const row of remoteRows) {
        if (!row?.client_resume_id) continue;
        const prev = remoteById.get(row.client_resume_id);
        const rowMs = Math.max(
          parseIsoMs(row.updated_at),
          parseIsoMs(row.deleted_at)
        );
        const prevMs = prev
          ? Math.max(parseIsoMs(prev.updated_at), parseIsoMs(prev.deleted_at))
          : -1;
        if (!prev || rowMs >= prevMs) {
          remoteById.set(row.client_resume_id, row);
        }
      }

      const storage = defaultStorage();
      const prevOwner = storage?.getItem(ACTIVE_CLOUD_OWNER_KEY);
      if (prevOwner && prevOwner !== activeUserId) {
        const guestIds = readIdSet(GUEST_DRAFT_IDS_KEY, storage);
        const prevResumes = useResumeStore.getState().resumes;
        const toArchive: Record<string, ResumeData> = {};
        for (const [id, resume] of Object.entries(prevResumes)) {
          if (!guestIds.has(id)) {
            toArchive[id] = resume;
          }
        }
        saveAccountResumesCache(prevOwner, toArchive, storage);
        for (const id of Object.keys(toArchive)) {
          useResumeStore.getState().removeResumeFromSync(id);
        }
      }

      const localDeleted = readLocalDeletedResumes(undefined, activeUserId);
      const lastSynced = readLastSyncedTimestamps(undefined, activeUserId);
      const ownedByActive = readIdSet(
        `${ACCOUNT_OWNED_IDS_PREFIX}${activeUserId}`,
        storage
      );

      const cachedForActive = readAccountResumesCache(activeUserId, storage);
      for (const [id, cachedResume] of Object.entries(cachedForActive)) {
        if (
          !(id in useResumeStore.getState().resumes) &&
          !(id in localDeleted)
        ) {
          useResumeStore
            .getState()
            .updateResumeFromFile(cachedResume, undefined, true);
        }
      }

      const resumeState = useResumeStore.getState();
      const guestDraftIds = new Set<string>(
        readIdSet(GUEST_DRAFT_IDS_KEY, storage)
      );
      for (const id of Object.keys(resumeState.resumes)) {
        if (remoteById.has(id) || id in lastSynced || ownedByActive.has(id)) {
          ownedByActive.add(id);
          guestDraftIds.delete(id);
        } else {
          guestDraftIds.add(id);
        }
      }
      writeIdSet(`${ACCOUNT_OWNED_IDS_PREFIX}${activeUserId}`, ownedByActive, storage);
      writeIdSet(GUEST_DRAFT_IDS_KEY, guestDraftIds, storage);
      storage?.setItem(ACTIVE_CLOUD_OWNER_KEY, activeUserId);

      const plan = planCloudResumeSync(
        resumeState.resumes,
        remoteRows,
        localDeleted,
        lastSynced,
        { guestDraftIds }
      );
      useAuthStore.getState().setPendingGuestDrafts(plan.toConfirmGuestDrafts);

      let pulled = 0;
      for (const item of plan.toApplyLocally) {
        clearPendingCloudResumePush(item.resume.id);
        const plannedLocal = resumeState.resumes[item.resume.id];
        const currentLocal = useResumeStore.getState().resumes[item.resume.id];
        if (currentLocal?.updatedAt !== plannedLocal?.updatedAt) {
          continue;
        }
        if (
          useResumeStore
            .getState()
            .updateResumeFromFile(item.resume, item.remoteUpdatedAt, true)
        ) {
          pulled += 1;
          recordLastSyncedTimestamp(
            item.resume.id,
            item.resume.updatedAt,
            undefined,
            activeUserId
          );
          markResumeOwnedByAccount(item.resume.id, activeUserId);
          clearLocalResumeDeletion(item.resume.id, undefined, activeUserId);
        }
      }

      let deleted = 0;
      for (const resumeId of plan.toDeleteLocally) {
        clearPendingCloudResumePush(resumeId);
        useResumeStore.getState().removeResumeFromSync(resumeId);
        clearLastSyncedTimestamp(resumeId, undefined, activeUserId);
        clearLocalResumeDeletion(resumeId, undefined, activeUserId);
        deleted += 1;
      }

      for (const resumeId of plan.toClearLocalDeletedIds) {
        clearLocalResumeDeletion(resumeId, undefined, activeUserId);
      }

      const conflicts: CloudSyncConflict[] = [...plan.toConflict];
      let firstError: unknown = null;
      let pushed = 0;

      for (const item of plan.toDeleteRemotely) {
        try {
          await softDeleteCloudResume(config, token, item.id, item.deletedAt);
          clearLocalResumeDeletion(item.id, undefined, activeUserId);
          clearLastSyncedTimestamp(item.id, undefined, activeUserId);
          deleted += 1;
        } catch (error) {
          if (error instanceof CloudApiError && error.status === 404) {
            clearLocalResumeDeletion(item.id, undefined, activeUserId);
            clearLastSyncedTimestamp(item.id, undefined, activeUserId);
            deleted += 1;
          } else if (!firstError) {
            firstError = error;
          }
        }
      }

      for (const localResume of plan.toPushRemotely) {
        const currentBeforePush =
          useResumeStore.getState().resumes[localResume.id] ?? localResume;
        const pushedUpdatedAt =
          currentBeforePush.updatedAt || new Date().toISOString();
        try {
          const res = await upsertCloudResume(config, token, {
            client_resume_id: currentBeforePush.id,
            title: currentBeforePush.title || "Untitled Resume",
            payload: currentBeforePush,
            updated_at: pushedUpdatedAt,
            base_updated_at: lastSynced[currentBeforePush.id],
          });
          if (res.stale) {
            let latestRemoteRow = remoteById.get(currentBeforePush.id);
            try {
              const refreshed = await listCloudResumes(config, token);
              const match = refreshed.find(
                (r) => r.client_resume_id === currentBeforePush.id
              );
              if (match) latestRemoteRow = match;
            } catch {
              // Use cached remote row if refresh fails
            }
            if (latestRemoteRow?.deleted_at) {
              conflicts.push({
                id: currentBeforePush.id,
                title: currentBeforePush.title || latestRemoteRow.title || "Resume",
                kind: "remoteDeleted",
                local: currentBeforePush,
                remote: null,
                remoteUpdatedAt:
                  latestRemoteRow.deleted_at || latestRemoteRow.updated_at || "",
                remoteDeletedAt:
                  latestRemoteRow.deleted_at || latestRemoteRow.updated_at || "",
                remoteSourcePlatform: latestRemoteRow.source_platform || "ios",
              });
            } else if (latestRemoteRow) {
              const normalized = normalizeRemoteResume(
                latestRemoteRow,
                currentBeforePush.id,
                currentBeforePush.title
              );
              if (normalized) {
                conflicts.push({
                  id: currentBeforePush.id,
                  title: normalized.title || currentBeforePush.title || "Resume",
                  kind: "version",
                  local: currentBeforePush,
                  remote: normalized,
                  remoteUpdatedAt:
                    latestRemoteRow.updated_at || normalized.updatedAt,
                  remoteSourcePlatform:
                    latestRemoteRow.source_platform || "ios",
                });
              }
            } else if (!firstError) {
              firstError = new Error("Cloud rejected stale resume update");
            }
            continue;
          }
          const confirmedIso = res.updated_at || pushedUpdatedAt;
          const currentAfterPush =
            useResumeStore.getState().resumes[currentBeforePush.id];
          if (currentAfterPush && currentAfterPush.updatedAt === pushedUpdatedAt) {
            recordLastSyncedTimestamp(
              currentBeforePush.id,
              confirmedIso,
              undefined,
              activeUserId
            );
            if (res.updated_at && res.updated_at !== pushedUpdatedAt) {
              useResumeStore
                .getState()
                .setResumeSyncedTimestamp(
                  currentBeforePush.id,
                  res.updated_at,
                  pushedUpdatedAt
                );
            }
          } else if (currentAfterPush) {
            scheduleCloudResumePush(currentAfterPush);
          }
          pushed += 1;
        } catch (error) {
          if (
            error instanceof CloudApiError &&
            error.status === 409 &&
            error.code !== "quotaExceeded"
          ) {
            let latestRemoteRow = remoteById.get(currentBeforePush.id);
            try {
              const refreshed = await listCloudResumes(config, token);
              const match = refreshed.find(
                (r) => r.client_resume_id === currentBeforePush.id
              );
              if (match) latestRemoteRow = match;
            } catch {
              // Use cached remote row if refresh fails
            }
            if (latestRemoteRow && !latestRemoteRow.deleted_at) {
              const normalized = normalizeRemoteResume(
                latestRemoteRow,
                currentBeforePush.id,
                currentBeforePush.title
              );
              if (normalized) {
                conflicts.push({
                  id: currentBeforePush.id,
                  title:
                    normalized.title || currentBeforePush.title || "Resume",
                  local: currentBeforePush,
                  remote: normalized,
                  remoteUpdatedAt:
                    latestRemoteRow.updated_at || normalized.updatedAt,
                  remoteSourcePlatform:
                    latestRemoteRow.source_platform || "ios",
                });
              }
            } else if (latestRemoteRow?.deleted_at) {
              conflicts.push({
                id: currentBeforePush.id,
                title:
                  currentBeforePush.title || latestRemoteRow.title || "Resume",
                kind: "remoteDeleted",
                local: currentBeforePush,
                remote: null,
                remoteUpdatedAt:
                  latestRemoteRow.deleted_at || latestRemoteRow.updated_at || "",
                remoteDeletedAt:
                  latestRemoteRow.deleted_at || latestRemoteRow.updated_at || "",
                remoteSourcePlatform: latestRemoteRow.source_platform || "ios",
              });
            } else if (!firstError) {
              firstError = error;
            }
          } else if (!firstError) {
            firstError = error;
          }
        }
      }

      useAuthStore.getState().setSyncConflicts(conflicts);

      if (firstError) {
        const message =
          firstError instanceof Error ? firstError.message : "Cloud sync failed";
        useAuthStore.getState().setSyncState("error", { error: message });
        throw firstError;
      }

      useAuthStore
        .getState()
        .setSyncState(conflicts.length > 0 ? "conflict" : "synced", {
          syncedAt: new Date().toISOString(),
          error: null,
        });
      return { pulled, pushed, deleted, conflicts: conflicts.length };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Cloud sync failed";
      useAuthStore.getState().setSyncState("error", { error: message });
      throw error;
    }
  })().finally(() => {
    activeFullSyncPromise = null;
  });

  return activeFullSyncPromise;
}

export function resolveCloudSyncConflictWithCloud(resumeId: string): void {
  const auth = useAuthStore.getState();
  const conflict = auth.syncConflicts.find((c) => c.id === resumeId);
  if (!conflict) return;

  clearPendingCloudResumePush(resumeId);
  if (conflict.kind === "remoteDeleted" || !conflict.remote) {
    useResumeStore.getState().removeResumeFromSync(resumeId);
    clearLastSyncedTimestamp(resumeId);
    clearLocalResumeDeletion(resumeId);
    auth.removeSyncConflict(resumeId);
    return;
  }
  useResumeStore
    .getState()
    .updateResumeFromFile(
      conflict.remote,
      parseIsoMs(conflict.remoteUpdatedAt) || undefined,
      true
    );
  recordLastSyncedTimestamp(resumeId, conflict.remoteUpdatedAt);
  auth.removeSyncConflict(resumeId);
}

export async function resolveCloudSyncConflictWithLocal(
  resumeId: string
): Promise<void> {
  const auth = useAuthStore.getState();
  const conflict = auth.syncConflicts.find((c) => c.id === resumeId);
  if (!conflict) return;

  const config = getCloudApiConfig();
  if (!config || !auth.session || !auth.entitlement.isPro) {
    throw new Error("Cloud sync is not configured or requires Pro");
  }
  const token = await auth.getValidAccessToken();
  if (!token) {
    throw new Error("Missing valid access token");
  }

  const latestLocal =
    useResumeStore.getState().resumes[resumeId] ?? conflict.local;
  const minMs = Math.max(
    Date.now(),
    parseIsoMs(latestLocal.updatedAt) + 1,
    parseIsoMs(conflict.remoteUpdatedAt) + 1000
  );
  const forcedIso = new Date(minMs).toISOString();
  const forcedResume: ResumeData = {
    ...latestLocal,
    updatedAt: forcedIso,
  };

  clearPendingCloudResumePush(resumeId);
  auth.setSyncState("syncing");
  try {
    const res = await upsertCloudResume(config, token, {
      client_resume_id: resumeId,
      title: forcedResume.title || "Untitled Resume",
      payload: forcedResume,
      updated_at: forcedIso,
    });
    if (res.stale) {
      throw new Error("Cloud rejected stale resume overwrite");
    }
    const confirmedIso = res.updated_at || forcedIso;
    useResumeStore
      .getState()
      .setResumeSyncedTimestamp(resumeId, confirmedIso, latestLocal.updatedAt);
    recordLastSyncedTimestamp(resumeId, confirmedIso);
    useAuthStore.getState().removeSyncConflict(resumeId);
    const remaining = useAuthStore.getState().syncConflicts.length;
    useAuthStore.getState().setSyncState(remaining > 0 ? "conflict" : "synced", {
      syncedAt: new Date().toISOString(),
      error: null,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to overwrite cloud resume";
    useAuthStore.getState().setSyncState("error", { error: message });
    throw error;
  }
}

export async function resolveCloudSyncConflictKeepBoth(
  resumeId: string
): Promise<void> {
  const auth = useAuthStore.getState();
  const conflict = auth.syncConflicts.find((c) => c.id === resumeId);
  if (!conflict) return;

  const latestLocal =
    useResumeStore.getState().resumes[resumeId] ?? conflict.local;
  const nowIso = new Date().toISOString();
  const copyId = generateUUID();
  const copyTitle = `${latestLocal.title || "Resume"} (Local)`;
  const localCopy: ResumeData = {
    ...latestLocal,
    id: copyId,
    title: copyTitle,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  useResumeStore.getState().addResume(localCopy);
  resolveCloudSyncConflictWithCloud(resumeId);

  const config = getCloudApiConfig();
  const token = config ? await auth.getValidAccessToken() : null;
  if (config && token && auth.entitlement.isPro) {
    clearPendingCloudResumePush(copyId);
    try {
      const res = await upsertCloudResume(config, token, {
        client_resume_id: copyId,
        title: copyTitle,
        payload: localCopy,
        updated_at: nowIso,
      });
      if (res.stale) {
        throw new Error("Cloud rejected stale local copy");
      }
      const confirmedIso = res.updated_at || nowIso;
      recordLastSyncedTimestamp(copyId, confirmedIso);
      if (res.updated_at && res.updated_at !== nowIso) {
        useResumeStore
          .getState()
          .setResumeSyncedTimestamp(copyId, res.updated_at, nowIso);
      }
      useAuthStore.getState().setSyncState("synced", {
        syncedAt: new Date().toISOString(),
        error: null,
      });
    } catch (error) {
      scheduleCloudResumePush(localCopy);
      const message =
        error instanceof Error ? error.message : "Failed to push local copy";
      useAuthStore.getState().setSyncState("error", { error: message });
      throw error;
    }
  }
}

export async function resolveCloudSyncConflictKeepAsNew(
  resumeId: string
): Promise<void> {
  const auth = useAuthStore.getState();
  const conflict = auth.syncConflicts.find((c) => c.id === resumeId);
  if (!conflict) return;

  const latestLocal =
    useResumeStore.getState().resumes[resumeId] ?? conflict.local;
  const nowIso = new Date().toISOString();
  const newId = generateUUID();
  const newTitle = latestLocal.title || "Resume";
  const newResume: ResumeData = {
    ...latestLocal,
    id: newId,
    title: newTitle,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  useResumeStore.getState().addResume(newResume);
  useResumeStore.getState().removeResumeFromSync(resumeId);
  clearLastSyncedTimestamp(resumeId);
  clearLocalResumeDeletion(resumeId);
  auth.removeSyncConflict(resumeId);

  const activeUserId = auth.session?.user?.id;
  if (activeUserId) {
    markResumeOwnedByAccount(newId, activeUserId);
  }

  const config = getCloudApiConfig();
  const token = config ? await auth.getValidAccessToken() : null;
  if (config && token && auth.entitlement.isPro) {
    clearPendingCloudResumePush(newId);
    try {
      const res = await upsertCloudResume(config, token, {
        client_resume_id: newId,
        title: newTitle,
        payload: newResume,
        updated_at: nowIso,
      });
      if (res.stale) {
        throw new Error("Cloud rejected stale resume copy");
      }
      const confirmedIso = res.updated_at || nowIso;
      recordLastSyncedTimestamp(newId, confirmedIso);
      if (res.updated_at && res.updated_at !== nowIso) {
        useResumeStore
          .getState()
          .setResumeSyncedTimestamp(newId, res.updated_at, nowIso);
      }
      const remaining = useAuthStore.getState().syncConflicts.length;
      useAuthStore
        .getState()
        .setSyncState(remaining > 0 ? "conflict" : "synced", {
          syncedAt: new Date().toISOString(),
          error: null,
        });
    } catch (error) {
      scheduleCloudResumePush(newResume);
      const message =
        error instanceof Error ? error.message : "Failed to push new resume";
      useAuthStore.getState().setSyncState("error", { error: message });
      throw error;
    }
  }
}

export async function confirmImportGuestDrafts(
  resumeIds?: string[]
): Promise<void> {
  const auth = useAuthStore.getState();
  const activeUserId = auth.session?.user?.id;
  if (!activeUserId) return;

  const targetIds = new Set(
    resumeIds ?? auth.pendingGuestDrafts.map((d) => d.id)
  );
  if (targetIds.size === 0) return;

  for (const id of Array.from(targetIds)) {
    markResumeOwnedByAccount(id, activeUserId);
    auth.removePendingGuestDraft(id);
  }

  await syncAllResumesWithCloud();
}

export function dismissGuestDrafts(resumeIds?: string[]): void {
  const auth = useAuthStore.getState();
  const targetIds = new Set(
    resumeIds ?? auth.pendingGuestDrafts.map((d) => d.id)
  );
  if (targetIds.size === 0) return;

  const storage = defaultStorage();
  const guestIds = readIdSet(GUEST_DRAFT_IDS_KEY, storage);
  for (const id of Array.from(targetIds)) {
    guestIds.delete(id);
    useResumeStore.getState().removeResumeFromSync(id);
    auth.removePendingGuestDraft(id);
  }
  writeIdSet(GUEST_DRAFT_IDS_KEY, guestIds, storage);
}
