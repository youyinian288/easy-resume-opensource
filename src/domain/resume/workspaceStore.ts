import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ResumeData } from "@/domain/resume/schema";
import { createDocumentCommands } from "@/domain/resume/documentCommands";
import { createResumePersistence } from "@/domain/resume/storageEngine";
import {
  DocumentTimeline,
  type DocumentEditOptions,
} from "@/domain/resume/historyTimeline";
import {
  DirectorySyncScheduler,
  applyExternalTimestamp,
  shouldAdoptExternalDocument,
} from "@/domain/resume/directorySync";
import { DEFAULT_TEMPLATES } from "@/features/resume-renderer/catalog";
import {
  blankResumeState,
  blankResumeStateEn,
  initialResumeState,
  initialResumeStateEn,
} from "@/config/initialResumeData";
import { generateUUID } from "@/services/idGenerator";
import { removeDefaultResumeLogos } from "@/services/imageCodec";

export interface ResumeStore extends ReturnType<typeof createDocumentCommands> {
  resumes: Record<string, ResumeData>;
  activeResumeId: string | null;
  activeResume: ResumeData | null;
  history: Record<string, ResumeData[]>;
  future: Record<string, ResumeData[]>;

  createResume: (templateId: string | null, isBlank?: boolean) => string;
  deleteResume: (resume: ResumeData) => void;
  duplicateResume: (resumeId: string) => string;
  updateResume: (
    resumeId: string,
    data: Partial<ResumeData>,
    options?: DocumentEditOptions,
  ) => void;
  setActiveResume: (resumeId: string) => void;
  updateResumeFromFile: (
    resume: ResumeData,
    sourceModifiedAt?: number,
  ) => boolean;
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
  addResume: (resume: ResumeData) => string;
}

type PersistedWorkspace = Pick<ResumeStore, "resumes" | "activeResumeId">;

const timeline = new DocumentTimeline();
const directorySync = new DirectorySyncScheduler();
const reportedPersistErrors = new Set<string>();

function warnOnceOnPersistError(name: string, error: unknown): void {
  if (reportedPersistErrors.has(name)) return;
  reportedPersistErrors.add(name);
  console.warn(
    `[resume-store] Failed to persist "${name}" to localStorage. Changes remain available in memory for this session.`,
    error,
  );
}

const persistence = createResumePersistence<ResumeData>({
  getStorage: () => (typeof window === "undefined" ? undefined : window.localStorage),
  onError: warnOnceOnPersistError,
});

export const flushResumePersistence = persistence.flush;

if (typeof window !== "undefined") {
  const onVisibilityChange = () => {
    if (document.visibilityState === "hidden") flushResumePersistence();
  };
  window.addEventListener("pagehide", flushResumePersistence);
  document.addEventListener("visibilitychange", onVisibilityChange);
  import.meta.hot?.dispose(() => {
    flushResumePersistence();
    window.removeEventListener("pagehide", flushResumePersistence);
    document.removeEventListener("visibilitychange", onVisibilityChange);
  });
}

function readPreferredLocale(): "en" | "zh" {
  if (typeof document === "undefined") return "zh";
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith("NEXT_LOCALE="))
    ?.split("=")[1];
  return match === "en" ? "en" : "zh";
}

function buildNewResumeDocument(
  templateId: string | null,
  isBlank: boolean,
  locale: "en" | "zh",
): ResumeData {
  const seed = isBlank
    ? locale === "en"
      ? blankResumeStateEn
      : blankResumeState
    : locale === "en"
      ? initialResumeStateEn
      : initialResumeState;

  const id = generateUUID();
  const template = templateId
    ? DEFAULT_TEMPLATES.find((t) => t.id === templateId)
    : DEFAULT_TEMPLATES[0];
  const now = new Date().toISOString();

  return {
    ...(seed as ResumeData),
    id,
    createdAt: now,
    updatedAt: now,
    templateId: template?.id,
    title: `${locale === "en" ? "New Resume" : "新建简历"} ${id.slice(0, 6)}`,
  };
}

export const useResumeStore = create(
  persist<ResumeStore, [], [], PersistedWorkspace>(
    (set, get) => ({
      resumes: {},
      activeResumeId: null,
      activeResume: null,
      history: {},
      future: {},

      createResume: (templateId = null, isBlank = false) => {
        const locale = readPreferredLocale();
        const doc = buildNewResumeDocument(templateId, isBlank, locale);

        set((state) => ({
          resumes: { ...state.resumes, [doc.id]: doc },
          activeResumeId: doc.id,
          activeResume: doc,
          history: { ...state.history, [doc.id]: [] },
          future: { ...state.future, [doc.id]: [] },
        }));

        void directorySync.saveImmediately(doc);
        return doc.id;
      },

      updateResume: (resumeId, data, options) => {
        set((state) => {
          const current = state.resumes[resumeId];
          if (!current) return state;

          const signature = timeline.classifyChange(data, options);
          const recordCheckpoint =
            !!signature && timeline.shouldCreateCheckpoint(resumeId, signature);
          const nextDoc: ResumeData = {
            ...current,
            ...data,
            updatedAt: new Date().toISOString(),
          };

          directorySync.scheduleSave(nextDoc, current);

          return {
            resumes: { ...state.resumes, [resumeId]: nextDoc },
            activeResume:
              state.activeResumeId === resumeId ? nextDoc : state.activeResume,
            history: recordCheckpoint
              ? timeline.pushCheckpoint(state.history, resumeId, current)
              : state.history,
            future: signature
              ? { ...state.future, [resumeId]: [] }
              : state.future,
          };
        });
      },

      updateResumeFromFile: (resume, sourceModifiedAt) => {
        const existing = get().resumes[resume.id];
        if (!shouldAdoptExternalDocument(resume, existing, sourceModifiedAt)) {
          return false;
        }

        const imported = applyExternalTimestamp(resume, sourceModifiedAt);
        timeline.resetGrouping(imported.id);
        directorySync.cancel(imported.id);

        set((state) => ({
          resumes: { ...state.resumes, [imported.id]: imported },
          activeResume:
            state.activeResumeId === imported.id ? imported : state.activeResume,
          history: { ...state.history, [imported.id]: [] },
          future: { ...state.future, [imported.id]: [] },
        }));

        return true;
      },

      undo: () => {
        const { activeResumeId } = get();
        if (!activeResumeId) return;

        set((state) => {
          const current = state.resumes[activeResumeId];
          const stack = state.history[activeResumeId] ?? [];
          const previous = stack[stack.length - 1];
          if (!current || !previous) return state;

          const restored = timeline.restoreSnapshot(previous, current);
          timeline.resetGrouping(activeResumeId);
          directorySync.scheduleSave(restored, current);

          return {
            resumes: { ...state.resumes, [activeResumeId]: restored },
            activeResume: restored,
            history: { ...state.history, [activeResumeId]: stack.slice(0, -1) },
            future: timeline.prependFuture(state.future, activeResumeId, current),
          };
        });
      },

      redo: () => {
        const { activeResumeId } = get();
        if (!activeResumeId) return;

        set((state) => {
          const current = state.resumes[activeResumeId];
          const redoStack = state.future[activeResumeId] ?? [];
          const next = redoStack[0];
          if (!current || !next) return state;

          const restored = timeline.restoreSnapshot(next, current);
          timeline.resetGrouping(activeResumeId);
          directorySync.scheduleSave(restored, current);

          return {
            resumes: { ...state.resumes, [activeResumeId]: restored },
            activeResume: restored,
            history: timeline.pushCheckpoint(state.history, activeResumeId, current),
            future: { ...state.future, [activeResumeId]: redoStack.slice(1) },
          };
        });
      },

      canUndo: () => {
        const { activeResumeId, history } = get();
        return !!activeResumeId && (history[activeResumeId]?.length ?? 0) > 0;
      },

      canRedo: () => {
        const { activeResumeId, future } = get();
        return !!activeResumeId && (future[activeResumeId]?.length ?? 0) > 0;
      },

      deleteResume: (resume) => {
        const targetId = resume.id;
        timeline.resetGrouping(targetId);
        directorySync.cancel(targetId);

        set((state) => {
          const { [targetId]: _removed, ...remainingResumes } = state.resumes;
          const { [targetId]: _h, ...remainingHistory } = state.history;
          const { [targetId]: _f, ...remainingFuture } = state.future;
          return {
            resumes: remainingResumes,
            activeResumeId: null,
            activeResume: null,
            history: remainingHistory,
            future: remainingFuture,
          };
        });

        void directorySync.removeDocumentFile(resume.title);
      },

      duplicateResume: (resumeId) => {
        const source = get().resumes[resumeId];
        if (!source) return "";

        const newId = generateUUID();
        const locale = readPreferredLocale();
        const now = new Date().toISOString();
        const copy: ResumeData = {
          ...structuredClone(source),
          id: newId,
          title: `${source.title} (${locale === "en" ? "Copy" : "复制"})`,
          createdAt: now,
          updatedAt: now,
        };

        set((state) => ({
          resumes: { ...state.resumes, [newId]: copy },
          activeResumeId: newId,
          activeResume: copy,
          history: { ...state.history, [newId]: [] },
          future: { ...state.future, [newId]: [] },
        }));

        return newId;
      },

      setActiveResume: (resumeId) => {
        const { resumes, activeResume, activeResumeId } = get();
        const target = resumes[resumeId] ?? null;
        if (activeResumeId === resumeId && activeResume === target) return;
        set({ activeResume: target, activeResumeId: resumeId });
      },

      ...createDocumentCommands((change, options) => {
        const { activeResumeId, resumes, updateResume } = get();
        const doc = activeResumeId && resumes[activeResumeId];
        if (doc) updateResume(doc.id, change(doc), options);
      }),

      addResume: (resume) => {
        set((state) => ({
          resumes: { ...state.resumes, [resume.id]: resume },
          activeResumeId: resume.id,
          activeResume: resume,
          history: { ...state.history, [resume.id]: [] },
          future: { ...state.future, [resume.id]: [] },
        }));
        void directorySync.saveImmediately(resume);
        return resume.id;
      },
    }),
    {
      name: "resume-storage",
      storage: persistence.storage,
      partialize: (state): PersistedWorkspace => ({
        resumes: state.resumes,
        activeResumeId: state.activeResumeId,
      }),
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<PersistedWorkspace>;
        const resumes = Object.fromEntries(
          Object.entries(persisted.resumes ?? currentState.resumes).map(
            ([id, resume]) => [id, removeDefaultResumeLogos(resume)],
          ),
        );
        const activeResumeId =
          persisted.activeResumeId ?? currentState.activeResumeId;

        return {
          ...currentState,
          ...persisted,
          resumes,
          activeResumeId,
          activeResume: activeResumeId ? resumes[activeResumeId] ?? null : null,
        };
      },
    },
  ),
);
