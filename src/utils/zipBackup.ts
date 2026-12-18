import type { ResumeData } from "@/types/resume";
import { getSafeFileName } from "@/utils/export";
import { generateResumeMarkdown } from "@/utils/markdown";
import { normalizeImportedResumePayload } from "@/utils/resumeJsonImport";
import { createZipBytes, decodeUtf8, readZipEntries, type ZipInputEntry } from "@/utils/zip";

export function buildAllResumesZipBlob(
  resumes: Record<string, ResumeData>,
  locale = "en"
): Blob {
  const entries: ZipInputEntry[] = [];
  const usedNames = new Set<string>();
  const list = Object.values(resumes);

  const manifest = {
    app: "EasyResume",
    exportedAt: new Date().toISOString(),
    count: list.length,
    resumes: list.map((r) => ({
      id: r.id,
      title: r.title,
      templateId: r.templateId,
      updatedAt: r.updatedAt,
    })),
  };
  entries.push({
    name: "manifest.json",
    data: JSON.stringify(manifest, null, 2),
  });

  for (const resume of list) {
    const rawBase = getSafeFileName(resume.title || resume.basic.name || resume.id);
    let base = rawBase;
    let suffix = 2;
    while (usedNames.has(base)) {
      base = `${rawBase}-${suffix}`;
      suffix += 1;
    }
    usedNames.add(base);

    entries.push({
      name: `json/${base}.json`,
      data: JSON.stringify(resume, null, 2),
    });
    entries.push({
      name: `markdown/${base}.md`,
      data: generateResumeMarkdown(resume, { locale }),
    });
  }

  const zipBytes = createZipBytes(entries);
  const copy = new Uint8Array(zipBytes.length);
  copy.set(zipBytes);
  return new Blob([copy.buffer], { type: "application/zip" });
}

export interface ZipRestoredEntry {
  originalId: string;
  fileName: string;
  resume: ResumeData;
}

export interface ZipRestoreInspection {
  entries: ZipRestoredEntry[];
  resumes: ResumeData[];
  manifestCount: number | null;
  invalidFiles: string[];
  integrityWarnings: string[];
}

export type ZipDuplicateStrategy = "skip" | "overwrite" | "copy";

export interface ZipRestorePlan {
  toAdd: ResumeData[];
  toOverwrite: ResumeData[];
  skippedCount: number;
  duplicateCount: number;
  duplicateTitles: string[];
}

function resumeMatchFingerprint(resume: ResumeData): string {
  return [
    (resume.title ?? "").trim().toLowerCase(),
    (resume.basic?.name ?? "").trim().toLowerCase(),
    (resume.basic?.title ?? "").trim().toLowerCase(),
    (resume.templateId ?? "").trim().toLowerCase(),
  ].join("\0");
}

export async function inspectAndRestoreResumesFromZipBuffer(
  buffer: ArrayBuffer | Uint8Array,
  locale = "en"
): Promise<ZipRestoreInspection> {
  const entries = await readZipEntries(buffer);
  const restoredEntries: ZipRestoredEntry[] = [];
  const idMap = new Map<string, string>();
  const invalidFiles: string[] = [];
  const integrityWarnings: string[] = [];

  let manifestCount: number | null = null;
  const manifestRaw = entries.get("manifest.json");
  if (manifestRaw) {
    try {
      const parsedManifest = JSON.parse(decodeUtf8(manifestRaw)) as {
        count?: unknown;
      };
      if (typeof parsedManifest?.count === "number" && Number.isFinite(parsedManifest.count)) {
        manifestCount = parsedManifest.count;
      }
    } catch {
      integrityWarnings.push("manifest.json could not be parsed");
    }
  }

  for (const [name, data] of entries.entries()) {
    if (!name.endsWith(".json") || name === "manifest.json") continue;
    try {
      const text = decodeUtf8(data);
      const parsed: unknown = JSON.parse(text);
      const originalId =
        parsed &&
        typeof parsed === "object" &&
        !Array.isArray(parsed) &&
        typeof (parsed as Record<string, unknown>).id === "string"
          ? ((parsed as Record<string, unknown>).id as string).trim()
          : "";
      const normalized = normalizeImportedResumePayload(parsed, {
        locale,
        preserveId: false,
        preserveOriginalFormat: true,
        allowEmpty: true,
      });
      if (originalId) {
        idMap.set(originalId, normalized.id);
      }
      restoredEntries.push({
        originalId,
        fileName: name,
        resume: normalized,
      });
    } catch {
      invalidFiles.push(name);
    }
  }

  for (const entry of restoredEntries) {
    if (entry.resume.parentResumeId) {
      const remappedParentId = idMap.get(entry.resume.parentResumeId);
      if (remappedParentId) {
        entry.resume.parentResumeId = remappedParentId;
      }
    }
  }

  if (invalidFiles.length > 0) {
    integrityWarnings.push(
      `Skipped ${invalidFiles.length} invalid or corrupted JSON file(s): ${invalidFiles.join(", ")}`
    );
  }
  if (manifestCount !== null && manifestCount !== restoredEntries.length) {
    integrityWarnings.push(
      `Manifest expected ${manifestCount} resume(s), but ${restoredEntries.length} valid resume(s) were restored`
    );
  }

  return {
    entries: restoredEntries,
    resumes: restoredEntries.map((e) => e.resume),
    manifestCount,
    invalidFiles,
    integrityWarnings,
  };
}

export function planZipRestore(
  inspection: ZipRestoreInspection,
  existingResumes: Record<string, ResumeData>,
  strategy: ZipDuplicateStrategy
): ZipRestorePlan {
  const existingByFingerprint = new Map<string, ResumeData>();
  for (const existing of Object.values(existingResumes)) {
    const fp = resumeMatchFingerprint(existing);
    if (!existingByFingerprint.has(fp)) {
      existingByFingerprint.set(fp, existing);
    }
  }

  const toAdd: ResumeData[] = [];
  const toOverwrite: ResumeData[] = [];
  const duplicateTitles: string[] = [];
  let skippedCount = 0;
  let duplicateCount = 0;

  for (const entry of inspection.entries) {
    const matchedById =
      entry.originalId && existingResumes[entry.originalId]
        ? existingResumes[entry.originalId]
        : undefined;
    const matched =
      matchedById ?? existingByFingerprint.get(resumeMatchFingerprint(entry.resume));

    if (!matched) {
      toAdd.push(entry.resume);
      continue;
    }

    duplicateCount += 1;
    duplicateTitles.push(entry.resume.title || entry.resume.basic.name || entry.fileName);

    if (strategy === "skip") {
      skippedCount += 1;
    } else if (strategy === "overwrite") {
      toOverwrite.push({
        ...entry.resume,
        id: matched.id,
        createdAt: matched.createdAt,
        updatedAt: new Date().toISOString(),
      });
    } else {
      toAdd.push(entry.resume);
    }
  }

  return {
    toAdd,
    toOverwrite,
    skippedCount,
    duplicateCount,
    duplicateTitles,
  };
}

export async function restoreResumesFromZipBuffer(
  buffer: ArrayBuffer | Uint8Array,
  locale = "en"
): Promise<ResumeData[]> {
  const inspection = await inspectAndRestoreResumesFromZipBuffer(buffer, locale);
  return inspection.resumes;
}
