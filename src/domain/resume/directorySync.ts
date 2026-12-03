import type { ResumeData } from "@/domain/resume/schema";
import { getFileHandle, verifyPermission } from "@/services/localDirectoryStore";

const SYNC_DEBOUNCE_MS = 1500;
const TIMESTAMP_SKEW_MS = 1000;

interface ScheduledWrite {
  timer: ReturnType<typeof setTimeout>;
  baseline?: ResumeData;
}

function toEpochMs(iso?: string): number | null {
  if (!iso) return null;
  const ms = new Date(iso).getTime();
  return Number.isFinite(ms) ? ms : null;
}

export function shouldAdoptExternalDocument(
  incoming: ResumeData,
  existing?: ResumeData,
  sourceModifiedAt?: number,
): boolean {
  if (!existing) return true;

  const incomingMs = toEpochMs(incoming.updatedAt);
  const existingMs = toEpochMs(existing.updatedAt);
  const fileMtime =
    typeof sourceModifiedAt === "number" && Number.isFinite(sourceModifiedAt)
      ? sourceModifiedAt
      : null;

  if (incomingMs !== null && existingMs !== null) {
    if (incomingMs !== existingMs) {
      return incomingMs > existingMs;
    }
    return fileMtime !== null && fileMtime > existingMs + TIMESTAMP_SKEW_MS;
  }

  if (incomingMs !== null) return true;
  if (existingMs !== null) {
    return fileMtime !== null && fileMtime > existingMs + TIMESTAMP_SKEW_MS;
  }
  return fileMtime !== null;
}

export function applyExternalTimestamp(
  doc: ResumeData,
  sourceModifiedAt?: number,
): ResumeData {
  if (
    typeof sourceModifiedAt !== "number" ||
    !Number.isFinite(sourceModifiedAt)
  ) {
    return doc;
  }
  const existingMs = toEpochMs(doc.updatedAt);
  if (existingMs !== null && existingMs >= sourceModifiedAt) {
    return doc;
  }
  return {
    ...doc,
    updatedAt: new Date(sourceModifiedAt).toISOString(),
  };
}

async function resolveAuthorizedSyncDir(): Promise<FileSystemDirectoryHandle | null> {
  if (typeof window === "undefined" || typeof indexedDB === "undefined") {
    return null;
  }
  const handle = await getFileHandle("syncDirectory");
  if (!handle) return null;
  const granted = await verifyPermission(handle);
  return granted ? (handle as FileSystemDirectoryHandle) : null;
}

/** Coordinates debounced File System Access API persistence per resume. */
export class DirectorySyncScheduler {
  private pending = new Map<string, ScheduledWrite>();

  cancel(resumeId: string): void {
    const entry = this.pending.get(resumeId);
    if (!entry) return;
    clearTimeout(entry.timer);
    this.pending.delete(resumeId);
  }

  async saveImmediately(
    doc: ResumeData,
    previous?: ResumeData,
  ): Promise<void> {
    try {
      const dir = await resolveAuthorizedSyncDir();
      if (!dir) return;

      if (previous && previous.id === doc.id && previous.title !== doc.title) {
        try {
          await dir.removeEntry(`${previous.title}.json`);
        } catch (err) {
          console.warn("Error deleting old file:", err);
        }
      }

      const fileHandle = await dir.getFileHandle(`${doc.title}.json`, {
        create: true,
      });
      const writable = await fileHandle.createWritable();
      await writable.write(JSON.stringify(doc, null, 2));
      await writable.close();
    } catch (err) {
      console.error("Error syncing resume to file:", err);
    }
  }

  scheduleSave(doc: ResumeData, previous?: ResumeData): void {
    const existing = this.pending.get(doc.id);
    if (existing) clearTimeout(existing.timer);

    const baseline = existing?.baseline ?? previous;
    const timer = setTimeout(() => {
      void this.saveImmediately(doc, baseline);
      this.pending.delete(doc.id);
    }, SYNC_DEBOUNCE_MS);

    this.pending.set(doc.id, { timer, baseline });
  }

  async removeDocumentFile(title: string): Promise<void> {
    try {
      const dir = await resolveAuthorizedSyncDir();
      if (!dir) return;
      try {
        await dir.removeEntry(`${title}.json`);
      } catch {
        // Ignore missing file on disk.
      }
    } catch (err) {
      console.error("Error deleting resume file:", err);
    }
  }
}
