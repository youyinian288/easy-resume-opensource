import { DEFAULT_TEMPLATES } from "@/features/resume-renderer/catalog";
import type { ResumeData } from "@/domain/resume/schema";

export const DEFAULT_HISTORY_LIMIT = 50;
const DEFAULT_COALESCE_WINDOW_MS = 1000;
const NON_RECORDABLE_FIELDS = new Set<string>([
  "updatedAt",
  "activeSection",
  "draggingProjectId",
]);

export interface DocumentEditOptions {
  recordHistory?: boolean;
}

interface CoalesceMarker {
  signature: string;
  recordedAt: number;
}

export function cloneDocument(doc: ResumeData): ResumeData {
  if (typeof structuredClone === "function") {
    return structuredClone(doc);
  }
  return JSON.parse(JSON.stringify(doc)) as ResumeData;
}

function resolveTemplateId(
  snapshot: ResumeData,
  current: ResumeData,
): string | null | undefined {
  if (DEFAULT_TEMPLATES.some((tpl) => tpl.id === snapshot.templateId)) {
    return snapshot.templateId;
  }
  if (DEFAULT_TEMPLATES.some((tpl) => tpl.id === current.templateId)) {
    return current.templateId;
  }
  return DEFAULT_TEMPLATES[0]?.id;
}

function resolveActiveSection(
  snapshot: ResumeData,
  current: ResumeData,
): string {
  const validIds = new Set(snapshot.menuSections.map((sec) => sec.id));
  if (validIds.has(current.activeSection)) return current.activeSection;
  if (validIds.has(snapshot.activeSection)) return snapshot.activeSection;
  return snapshot.menuSections[0]?.id ?? "basic";
}

/** Manages per-resume undo/redo snapshot stacks and burst-edit coalescing. */
export class DocumentTimeline {
  private lastMarkerByDoc = new Map<string, CoalesceMarker>();

  constructor(
    private readonly maxEntries = DEFAULT_HISTORY_LIMIT,
    private readonly coalesceWindowMs = DEFAULT_COALESCE_WINDOW_MS,
  ) {}

  classifyChange(
    patch: Partial<ResumeData>,
    options?: DocumentEditOptions,
  ): string | null {
    if (options?.recordHistory === false) return null;
    const keys = Object.keys(patch).filter((k) => !NON_RECORDABLE_FIELDS.has(k));
    return keys.length > 0 ? keys.sort().join("|") : null;
  }

  shouldCreateCheckpoint(resumeId: string, signature: string): boolean {
    const now = Date.now();
    const prev = this.lastMarkerByDoc.get(resumeId);
    const shouldPush =
      !prev ||
      prev.signature !== signature ||
      now - prev.recordedAt > this.coalesceWindowMs;

    if (shouldPush) {
      this.lastMarkerByDoc.set(resumeId, { signature, recordedAt: now });
    }
    return shouldPush;
  }

  pushCheckpoint(
    stacks: Record<string, ResumeData[]>,
    resumeId: string,
    snapshot: ResumeData,
  ): Record<string, ResumeData[]> {
    const existing = stacks[resumeId] ?? [];
    const next = [...existing, cloneDocument(snapshot)].slice(-this.maxEntries);
    return { ...stacks, [resumeId]: next };
  }

  prependFuture(
    stacks: Record<string, ResumeData[]>,
    resumeId: string,
    snapshot: ResumeData,
  ): Record<string, ResumeData[]> {
    const existing = stacks[resumeId] ?? [];
    const next = [cloneDocument(snapshot), ...existing].slice(0, this.maxEntries);
    return { ...stacks, [resumeId]: next };
  }

  restoreSnapshot(snapshot: ResumeData, current: ResumeData): ResumeData {
    return {
      ...cloneDocument(snapshot),
      templateId: resolveTemplateId(snapshot, current),
      updatedAt: new Date().toISOString(),
      activeSection: resolveActiveSection(snapshot, current),
      draggingProjectId: current.draggingProjectId,
    };
  }

  resetGrouping(resumeId: string): void {
    this.lastMarkerByDoc.delete(resumeId);
  }
}
