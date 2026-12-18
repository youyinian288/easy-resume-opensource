import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { generateUUID } from "@/utils/uuid";
import { registerLocalDataWiper } from "@/utils/wipeLocalData";

const noopStorage: StateStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

const safeTrackerStorage = createJSONStorage(() => {
  if (
    typeof window !== "undefined" &&
    window.localStorage &&
    typeof window.localStorage.getItem === "function" &&
    typeof window.localStorage.setItem === "function" &&
    typeof window.localStorage.removeItem === "function"
  ) {
    return window.localStorage;
  }
  return noopStorage;
});

export type ApplicationStatus =
  | "saved"
  | "applied"
  | "interview"
  | "offer"
  | "rejected";

export interface JobApplicationRecord {
  id: string;
  company: string;
  role: string;
  appliedAt: string; // YYYY-MM-DD
  status: ApplicationStatus;
  resumeId: string;
  resumeTitle: string;
  jobUrl?: string;
  jdSnapshot?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

interface ApplicationTrackerState {
  records: JobApplicationRecord[];
  addRecord: (
    input: Omit<JobApplicationRecord, "id" | "createdAt" | "updatedAt">
  ) => JobApplicationRecord;
  updateRecord: (
    id: string,
    patch: Partial<Omit<JobApplicationRecord, "id" | "createdAt">>
  ) => void;
  deleteRecord: (id: string) => void;
  clearRecords: () => void;
}

export const useApplicationTrackerStore = create<ApplicationTrackerState>()(
  persist(
    (set) => ({
      records: [],
      addRecord: (input) => {
        const now = new Date().toISOString();
        const record: JobApplicationRecord = {
          ...input,
          id: generateUUID(),
          company: input.company.trim(),
          role: input.role.trim(),
          appliedAt: input.appliedAt || now.slice(0, 10),
          createdAt: now,
          updatedAt: now,
        };
        set((state) => ({
          records: [record, ...state.records],
        }));
        return record;
      },
      updateRecord: (id, patch) => {
        const now = new Date().toISOString();
        set((state) => ({
          records: state.records.map((item) =>
            item.id === id ? { ...item, ...patch, updatedAt: now } : item
          ),
        }));
      },
      deleteRecord: (id) => {
        set((state) => ({
          records: state.records.filter((item) => item.id !== id),
        }));
      },
      clearRecords: () => set({ records: [] }),
    }),
    {
      name: "easyresume-application-tracker-v1",
      storage: safeTrackerStorage,
      partialize: (state) => ({ records: state.records }),
    }
  )
);

registerLocalDataWiper(() => {
  useApplicationTrackerStore.setState({ records: [] });
  useApplicationTrackerStore.persist.clearStorage();
});

function escapeCsvCell(value?: string): string {
  const normalized = (value ?? "").replace(/\r?\n/g, " ");
  const trimmed = normalized.replace(/^ +| +$/g, "");
  const safe = /^[=+\-@\t\r]/.test(trimmed) ? `'${trimmed}` : trimmed;
  if (/[",\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

/**
 * Generates an Unemployment Insurance Work-Search Log CSV directly from local
 * application records — zero account, zero cloud upload.
 */
export function buildUnemploymentLogCsv(records: JobApplicationRecord[]): string {
  const header = [
    "Date Applied",
    "Company / Employer",
    "Job Title / Position",
    "Status",
    "Resume Version Sent",
    "Job URL / Method",
    "Notes",
  ].join(",");

  const rows = records.map((rec) =>
    [
      escapeCsvCell(rec.appliedAt),
      escapeCsvCell(rec.company),
      escapeCsvCell(rec.role),
      escapeCsvCell(rec.status),
      escapeCsvCell(rec.resumeTitle),
      escapeCsvCell(rec.jobUrl || "Online Application"),
      escapeCsvCell(rec.notes),
    ].join(",")
  );

  return [header, ...rows].join("\n");
}

/**
 * Builds a recruiter-friendly file stem like `Robin_Lin_Acme_Staff_Engineer`
 * when target company/role are provided, falling back to the resume title.
 */
export function buildApplicationFileStem(params: {
  candidateName?: string;
  resumeTitle?: string;
  company?: string;
  role?: string;
}): string {
  const clean = (s?: string) =>
    (s ?? "")
      .trim()
      .replace(/[\\/:*?"<>|]/g, "")
      .replace(/\s+/g, "_");

  const company = clean(params.company);
  const role = clean(params.role);
  const name = clean(params.candidateName);

  if (company || role) {
    return [name || clean(params.resumeTitle) || "Resume", company, role]
      .filter(Boolean)
      .join("_");
  }
  return (params.resumeTitle || "resume").trim() || "resume";
}
