import type { ResumeData } from "@/types/resume";

const EPHEMERAL_KEYS = new Set(["activeSection", "draggingProjectId", "updatedAt"]);

const NESTED_OBJECT_KEYS = new Set<keyof ResumeData>([
  "basic",
  "globalSettings",
  "customData",
]);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function stableEquals(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) {
      return false;
    }
    for (let i = 0; i < a.length; i += 1) {
      if (!stableEquals(a[i], b[i])) return false;
    }
    return true;
  }
  if (isPlainRecord(a) && isPlainRecord(b)) {
    const keysA = Object.keys(a).filter((k) => a[k] !== undefined);
    const keysB = Object.keys(b).filter((k) => b[k] !== undefined);
    if (keysA.length !== keysB.length) return false;
    for (const key of keysA) {
      if (!stableEquals(a[key], b[key])) return false;
    }
    return true;
  }
  return false;
}

export interface ThreeWayMergeResult {
  merged: ResumeData;
  conflictingFields: string[];
  remoteChangedFields: string[];
  localChangedFields: string[];
}

function mergeRecordLevel(
  prefix: string,
  base: Record<string, unknown>,
  remote: Record<string, unknown>,
  local: Record<string, unknown>,
  conflictingFields: string[],
  remoteChangedFields: string[],
  localChangedFields: string[]
): Record<string, unknown> {
  const keys = new Set([
    ...Object.keys(base),
    ...Object.keys(remote),
    ...Object.keys(local),
  ]);
  const out: Record<string, unknown> = {};

  for (const key of keys) {
    const baseVal = base[key];
    const remoteVal = remote[key];
    const localVal = local[key];
    const path = `${prefix}.${key}`;

    const localChanged = !stableEquals(localVal, baseVal);
    const remoteChanged = !stableEquals(remoteVal, baseVal);

    if (!localChanged) {
      if (remoteVal !== undefined) out[key] = remoteVal;
      if (remoteChanged) remoteChangedFields.push(path);
    } else if (!remoteChanged) {
      if (localVal !== undefined) out[key] = localVal;
      localChangedFields.push(path);
    } else if (stableEquals(localVal, remoteVal)) {
      if (localVal !== undefined) out[key] = localVal;
      remoteChangedFields.push(path);
      localChangedFields.push(path);
    } else {
      // Both sides changed the same sub-field differently.
      // Preserve the already-saved remote value to avoid silent data loss,
      // and record a conflict so the UI prompts the user.
      if (remoteVal !== undefined) out[key] = remoteVal;
      conflictingFields.push(path);
      remoteChangedFields.push(path);
      localChangedFields.push(path);
    }
  }

  return out;
}

function maxIsoTimestamp(a?: string, b?: string): string {
  const ta = a ? Date.parse(a) : NaN;
  const tb = b ? Date.parse(b) : NaN;
  const maxMs = Math.max(
    Date.now(),
    Number.isFinite(ta) ? ta + 1 : 0,
    Number.isFinite(tb) ? tb + 1 : 0
  );
  return new Date(maxMs).toISOString();
}

/**
 * Performs a deterministic 3-way merge of a resume edited concurrently across tabs.
 * Non-overlapping edits (e.g. Tab A edits basic.name, Tab B edits basic.title) are
 * cleanly combined without losing either edit. Overlapping edits on the same field
 * preserve the saved remote value and report the field in `conflictingFields`.
 */
export function mergeResumeThreeWay(
  base: ResumeData | undefined,
  remote: ResumeData,
  local: ResumeData
): ThreeWayMergeResult {
  const conflictingFields: string[] = [];
  const remoteChangedFields: string[] = [];
  const localChangedFields: string[] = [];

  if (!base) {
    if (stableEquals(remote, local)) {
      return {
        merged: {
          ...remote,
          activeSection: local.activeSection,
          draggingProjectId: local.draggingProjectId,
        },
        conflictingFields,
        remoteChangedFields,
        localChangedFields,
      };
    }
    return {
      merged: {
        ...remote,
        activeSection: local.activeSection,
        draggingProjectId: local.draggingProjectId,
      },
      conflictingFields: ["resume"],
      remoteChangedFields: ["resume"],
      localChangedFields: ["resume"],
    };
  }

  const baseRec = base as unknown as Record<string, unknown>;
  const remoteRec = remote as unknown as Record<string, unknown>;
  const localRec = local as unknown as Record<string, unknown>;
  const keys = new Set([
    ...Object.keys(baseRec),
    ...Object.keys(remoteRec),
    ...Object.keys(localRec),
  ]);

  const mergedRec: Record<string, unknown> = {};

  for (const key of keys) {
    if (EPHEMERAL_KEYS.has(key)) continue;

    const baseVal = baseRec[key];
    const remoteVal = remoteRec[key];
    const localVal = localRec[key];

    if (
      NESTED_OBJECT_KEYS.has(key as keyof ResumeData) &&
      isPlainRecord(baseVal) &&
      isPlainRecord(remoteVal) &&
      isPlainRecord(localVal)
    ) {
      mergedRec[key] = mergeRecordLevel(
        key,
        baseVal,
        remoteVal,
        localVal,
        conflictingFields,
        remoteChangedFields,
        localChangedFields
      );
      continue;
    }

    const localChanged = !stableEquals(localVal, baseVal);
    const remoteChanged = !stableEquals(remoteVal, baseVal);

    if (!localChanged) {
      if (remoteVal !== undefined) mergedRec[key] = remoteVal;
      if (remoteChanged) remoteChangedFields.push(key);
    } else if (!remoteChanged) {
      if (localVal !== undefined) mergedRec[key] = localVal;
      localChangedFields.push(key);
    } else if (stableEquals(localVal, remoteVal)) {
      if (localVal !== undefined) mergedRec[key] = localVal;
      remoteChangedFields.push(key);
      localChangedFields.push(key);
    } else {
      if (remoteVal !== undefined) mergedRec[key] = remoteVal;
      conflictingFields.push(key);
      remoteChangedFields.push(key);
      localChangedFields.push(key);
    }
  }

  mergedRec.activeSection = local.activeSection;
  mergedRec.draggingProjectId = local.draggingProjectId;
  mergedRec.updatedAt = maxIsoTimestamp(remote.updatedAt, local.updatedAt);

  return {
    merged: mergedRec as unknown as ResumeData,
    conflictingFields,
    remoteChangedFields,
    localChangedFields,
  };
}
