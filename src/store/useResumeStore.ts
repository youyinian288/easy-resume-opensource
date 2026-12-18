import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  createResumePersistence,
  RESUME_DOC_PREFIX,
  RESUME_INDEX_KEY,
} from "./resumePersistence";
import { mergeResumeThreeWay } from "./multiTabMerge";
import { registerLocalDataWiper } from "@/utils/wipeLocalData";
import {
  getFileHandle,
  notifyLocalBackupChange,
  verifyPermission,
} from "@/utils/fileSystem";
import { sanitizeSyncFileName } from "@/utils/resumeFileSync";
import {
  clearLocalResumeDeletion,
  scheduleCloudResumeDelete,
  scheduleCloudResumePush,
} from "@/utils/cloudResumeSync";
import {
  BasicInfo,
  Education,
  Experience,
  GlobalSettings,
  LanguageSkill,
  Project,
  CustomItem,
  ResumeData,
  MenuSection,
  Certificate,
} from "../types/resume";
import { DEFAULT_TEMPLATES } from "@/config";
import {
  blankResumeState,
  blankResumeStateEn,
  blankResumeStateZhHant,
} from "@/config/initialResumeData";
import { getPreferredAppLocale } from "@/i18n/runtime";
import { toCoreLocale, type AppLocale } from "@/i18n/config";
import { getDefaultFieldOrder } from "@/config/constants";
import { getCachedLocaleMessages } from "@/i18n/messages";
import { createTranslator } from "@/i18n/compat/utils";
import {
  getRegionalSampleForTemplate,
  getSampleResumeForTemplateAndLocale,
} from "@/config/regionalResumeData";
import {
  buildRegionalCompliancePatch,
  defaultComplianceModeForLocale,
  defaultTemplateIdForLocale,
  inferComplianceModeFromTemplateId,
} from "@/lib/regionalCompliance";
import { generateUUID } from "@/utils/uuid";
import { removeDefaultResumeLogos } from "@/utils/logo";
import {
  HISTORY_LIMIT,
  type UpdateResumeOptions,
  cloneResume,
  getHistoryKey,
  shouldPushHistoryEntry,
  pushHistory,
  restoreResumeSnapshot,
  clearHistoryGroup,
} from "./resumeHistory";

interface PendingSync {
  timer: ReturnType<typeof setTimeout>;
  prevResume?: ResumeData;
}

export interface MultiTabAlert {
  kind: "synced" | "merged" | "conflict";
  resumeId: string;
  detectedAt: string;
  conflictingFields?: string[];
  remoteChangedFields?: string[];
  localSnapshot?: ResumeData;
  remoteSnapshot?: ResumeData;
}

interface ResumeStore {
  resumes: Record<string, ResumeData>;
  activeResumeId: string | null;
  activeResume: ResumeData | null;
  history: Record<string, ResumeData[]>;
  future: Record<string, ResumeData[]>;
  multiTabAlert: MultiTabAlert | null;
  dismissMultiTabAlert: () => void;
  resolveMultiTabConflict: (choice: "remote" | "local") => void;

  createResume: (templateId: string | null, isBlank?: boolean) => string;
  deleteResume: (resume: ResumeData) => void;
  duplicateResume: (resumeId: string) => string;
  updateResume: (
    resumeId: string,
    data: Partial<ResumeData>,
    options?: UpdateResumeOptions
  ) => void;
  setActiveResume: (resumeId: string) => void;
  updateResumeFromFile: (
    resume: ResumeData,
    sourceModifiedAt?: number,
    force?: boolean
  ) => boolean;
  removeResumeFromSync: (resumeId: string) => void;
  setResumeSyncedTimestamp: (
    resumeId: string,
    updatedAtIso: string,
    expectedLocalUpdatedAt?: string
  ) => void;
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;

  updateResumeTitle: (title: string) => void;
  updateBasicInfo: (data: Partial<BasicInfo>) => void;
  updateEducation: (data: Education) => void;
  updateEducationBatch: (educations: Education[]) => void;
  deleteEducation: (id: string) => void;
  updateExperience: (data: Experience) => void;
  updateExperienceBatch: (experiences: Experience[]) => void;
  deleteExperience: (id: string) => void;
  updateProjects: (project: Project) => void;
  updateProjectsBatch: (projects: Project[]) => void;
  deleteProject: (id: string) => void;
  setDraggingProjectId: (id: string | null) => void;
  updateSkillContent: (skillContent: string) => void;
  updateLanguages: (languages: LanguageSkill[]) => void;
  updateSelfEvaluationContent: (content: string) => void;
  reorderSections: (newOrder: ResumeData["menuSections"]) => void;
  toggleSectionVisibility: (sectionId: string) => void;
  setActiveSection: (sectionId: string) => void;
  updateMenuSections: (sections: ResumeData["menuSections"]) => void;
  createCustomSection: (section: MenuSection) => void;
  updateCustomData: (sectionId: string, items: CustomItem[]) => void;
  removeCustomData: (sectionId: string) => void;
  addCustomItem: (sectionId: string) => void;
  updateCustomItem: (
    sectionId: string,
    itemId: string,
    updates: Partial<CustomItem>
  ) => void;
  removeCustomItem: (sectionId: string, itemId: string) => void;
  updateGlobalSettings: (settings: Partial<GlobalSettings>) => void;
  setThemeColor: (color: string) => void;
  setTemplate: (templateId: string) => void;
  addResume: (resume: ResumeData) => string;
  addCertificate: (certificate: Certificate) => void;
  updateCertificate: (id: string, updates: Partial<Certificate>) => void;
  updateCertificatesBatch: (certificates: Certificate[]) => void;
  removeCertificate: (id: string) => void;
}

type PersistedResumeStore = Pick<ResumeStore, "resumes" | "activeResumeId">;

const STORE_FALLBACK_MESSAGES = {
  resumeStore: {
    untitledItem: "Untitled Item",
    copySuffix: "Copy",
    newResumeTitle: "New Resume",
  },
};

function getStoreTranslator(locale: AppLocale) {
  const messages = getCachedLocaleMessages(locale) ?? {};
  const fallbackMessages =
    (locale === "zh-hant"
      ? getCachedLocaleMessages("zh")
      : getCachedLocaleMessages("en")) ?? STORE_FALLBACK_MESSAGES;
  return createTranslator(messages, "resumeStore", fallbackMessages, locale);
}

const createDefaultCustomItem = (): CustomItem => {
  const pathname = typeof window !== "undefined" ? window.location.pathname : "/";
  const locale = getPreferredAppLocale(pathname);
  const t = getStoreTranslator(locale);
  return {
    id: generateUUID(),
    title: t("untitledItem"),
    subtitle: "",
    dateRange: "",
    description: "",
    visible: true,
  };
};

const warnedPersistFailures = new Set<string>();

const warnPersistFailure = (name: string, error: unknown) => {
  if (warnedPersistFailures.has(name)) {
    return;
  }

  warnedPersistFailures.add(name);
  console.warn(
    `[resume-store] Failed to persist "${name}" to localStorage. Changes remain available in memory for this session.`,
    error
  );
};

let pendingMultiTabConflictQueue: Array<() => void> = [];
let storeInitialized = false;

const schedulePostInit = (fn: () => void) => {
  if (storeInitialized) {
    fn();
  } else {
    pendingMultiTabConflictQueue.push(fn);
  }
};

const resumePersistence = createResumePersistence<ResumeData>({
  getStorage: () => typeof window === "undefined" ? undefined : window.localStorage,
  onError: warnPersistFailure,
  onExternalConflict: ({ id, base, disk, local }) => {
    const result = mergeResumeThreeWay(base, disk, local);
    const detectedAt = new Date().toISOString();

    if (result.conflictingFields.length === 0) {
      schedulePostInit(() => {
        useResumeStore.setState((state) => ({
          resumes: {
            ...state.resumes,
            [id]: result.merged,
          },
          activeResume:
            state.activeResumeId === id ? result.merged : state.activeResume,
          multiTabAlert: {
            kind: "merged",
            resumeId: id,
            detectedAt,
            remoteChangedFields: result.remoteChangedFields,
            localSnapshot: local,
            remoteSnapshot: disk,
          },
        }));
      });
      return { action: "write", value: result.merged };
    }

    schedulePostInit(() => {
      useResumeStore.setState((state) => ({
        multiTabAlert: {
          kind: "conflict",
          resumeId: id,
          detectedAt,
          conflictingFields: result.conflictingFields,
          remoteChangedFields: result.remoteChangedFields,
          localSnapshot: local,
          remoteSnapshot: disk,
        },
      }));
    });
    return { action: "abort" };
  },
});

export const flushResumePersistence = resumePersistence.flush;

if (typeof window !== "undefined") {
  const flushWhenHidden = () => {
    if (document.visibilityState === "hidden") flushResumePersistence();
  };
  window.addEventListener("pagehide", flushResumePersistence);
  document.addEventListener("visibilitychange", flushWhenHidden);
  import.meta.hot?.dispose(() => {
    flushResumePersistence();
    window.removeEventListener("pagehide", flushResumePersistence);
    document.removeEventListener("visibilitychange", flushWhenHidden);
  });
}

const parseTimestamp = (value?: string): number | null => {
  if (!value) {
    return null;
  }

  const timestamp = new Date(value).getTime();
  return Number.isFinite(timestamp) ? timestamp : null;
};

const nextMonotonicUpdatedAt = (prevUpdatedAt?: string): string => {
  const now = Date.now();
  const prev = parseTimestamp(prevUpdatedAt) ?? 0;
  return new Date(Math.max(now, prev + 1)).toISOString();
};

const shouldImportResumeFromFile = (
  fileResume: ResumeData,
  localResume?: ResumeData,
  sourceModifiedAt?: number
) => {
  if (!localResume) {
    return true;
  }

  const fileUpdatedAt = parseTimestamp(fileResume.updatedAt);
  const localUpdatedAt = parseTimestamp(localResume.updatedAt);
  const fileModifiedAt =
    typeof sourceModifiedAt === "number" && Number.isFinite(sourceModifiedAt)
      ? sourceModifiedAt
      : null;

  if (fileUpdatedAt !== null && localUpdatedAt !== null) {
    if (fileUpdatedAt !== localUpdatedAt) {
      return fileUpdatedAt > localUpdatedAt;
    }

    return fileModifiedAt !== null && fileModifiedAt > localUpdatedAt + 1000;
  }

  if (fileUpdatedAt !== null && localUpdatedAt === null) {
    return true;
  }

  if (fileUpdatedAt === null && localUpdatedAt !== null) {
    return fileModifiedAt !== null && fileModifiedAt > localUpdatedAt + 1000;
  }

  return fileModifiedAt !== null;
};

const normalizeImportedResume = (
  resume: ResumeData,
  sourceModifiedAt?: number
) => {
  if (
    typeof sourceModifiedAt !== "number" ||
    !Number.isFinite(sourceModifiedAt)
  ) {
    return resume;
  }

  const fileUpdatedAt = parseTimestamp(resume.updatedAt);
  if (fileUpdatedAt !== null && fileUpdatedAt >= sourceModifiedAt) {
    return resume;
  }

  return {
    ...resume,
    updatedAt: new Date(sourceModifiedAt).toISOString(),
  };
};

// 同步简历到文件系统
const syncResumeToFile = async (
  resumeData: ResumeData,
  prevResume?: ResumeData
) => {
  if (typeof window === "undefined" || typeof indexedDB === "undefined") {
    return;
  }

  try {
    const handle = await getFileHandle("syncDirectory");
    if (!handle) {
      return;
    }

    const hasPermission = await verifyPermission(handle, "readwrite", {
      interactive: false,
    });
    if (!hasPermission) {
      notifyLocalBackupChange();
      return;
    }

    const dirHandle = handle as FileSystemDirectoryHandle;

    if (
      prevResume &&
      prevResume.id === resumeData.id &&
      prevResume.title !== resumeData.title
    ) {
      const prevFileName = `${sanitizeSyncFileName(prevResume.title)}.json`;
      const nextFileName = `${sanitizeSyncFileName(resumeData.title)}.json`;
      if (prevFileName !== nextFileName) {
        try {
          await dirHandle.removeEntry(prevFileName);
        } catch (error) {
          console.warn("Error deleting old file:", error);
        }
      }
    }

    const fileName = `${sanitizeSyncFileName(resumeData.title)}.json`;
    const fileHandle = await dirHandle.getFileHandle(fileName, {
      create: true,
    });
    const writable = await fileHandle.createWritable();
    await writable.write(JSON.stringify(resumeData, null, 2));
    await writable.close();
  } catch (error) {
    console.error("Error syncing resume to file:", error);
  }
};

// 防抖同步：按简历合并高频写入，避免不同简历之间互相取消文件同步
const pendingSyncs = new Map<string, PendingSync>();

const clearPendingSync = (resumeId: string) => {
  const pendingSync = pendingSyncs.get(resumeId);
  if (!pendingSync) {
    return;
  }

  clearTimeout(pendingSync.timer);
  pendingSyncs.delete(resumeId);
};

const debouncedSyncToFile = (
  resumeData: ResumeData,
  prevResume?: ResumeData
) => {
  const pendingSync = pendingSyncs.get(resumeData.id);
  if (pendingSync) {
    clearTimeout(pendingSync.timer);
  }

  const prevResumeForSync = pendingSync?.prevResume ?? prevResume;
  const timer = setTimeout(() => {
    syncResumeToFile(resumeData, prevResumeForSync);
    pendingSyncs.delete(resumeData.id);
  }, 1500);

  pendingSyncs.set(resumeData.id, {
    timer,
    prevResume: prevResumeForSync,
  });
};

export const useResumeStore = create(
  persist<ResumeStore, [], [], PersistedResumeStore>(
    (set, get) => ({
      resumes: {},
      activeResumeId: null,
      activeResume: null,
      history: {},
      future: {},
      multiTabAlert: null,

      dismissMultiTabAlert: () => {
        set({ multiTabAlert: null });
      },

      resolveMultiTabConflict: (choice) => {
        const alert = get().multiTabAlert;
        if (!alert) return;
        const { resumeId, remoteSnapshot, localSnapshot } = alert;
        if (choice === "remote" && remoteSnapshot) {
          const clean = removeDefaultResumeLogos(remoteSnapshot);
          resumePersistence.syncExternalDoc(
            resumeId,
            JSON.stringify(clean),
            clean
          );
          set((state) => ({
            resumes: {
              ...state.resumes,
              [resumeId]: clean,
            },
            activeResume:
              state.activeResumeId === resumeId ? clean : state.activeResume,
            multiTabAlert: null,
          }));
          return;
        }
        if (choice === "local" && localSnapshot) {
          resumePersistence.markForceOverwrite(resumeId);
          const stamped: ResumeData = {
            ...localSnapshot,
            updatedAt: nextMonotonicUpdatedAt(
              remoteSnapshot?.updatedAt ?? localSnapshot.updatedAt
            ),
          };
          set((state) => ({
            resumes: {
              ...state.resumes,
              [resumeId]: stamped,
            },
            activeResume:
              state.activeResumeId === resumeId ? stamped : state.activeResume,
            multiTabAlert: null,
          }));
          flushResumePersistence();
          return;
        }
        set({ multiTabAlert: null });
      },

      createResume: (templateId = null, isBlank = false) => {
        const locale = getPreferredAppLocale("/app");
        const resolvedTemplateId =
          templateId ?? defaultTemplateIdForLocale(locale);
        const template =
          DEFAULT_TEMPLATES.find((t) => t.id === resolvedTemplateId) ??
          DEFAULT_TEMPLATES[0];

        const regionalSample = !isBlank
          ? getRegionalSampleForTemplate(template?.id)
          : null;

        let initialResumeData: any;
        const normalizedLocale = locale.toLowerCase();
        const isZhHant =
          normalizedLocale === "zh-hant" ||
          normalizedLocale.startsWith("zh-tw") ||
          normalizedLocale.startsWith("zh-hk") ||
          normalizedLocale.startsWith("zh-mo");
        const isZhCore = toCoreLocale(locale) === "zh";
        if (isBlank) {
          const baseBlank = structuredClone(
            isZhHant
              ? blankResumeStateZhHant
              : isZhCore
                ? blankResumeState
                : blankResumeStateEn
          );
          const localizedSample = getSampleResumeForTemplateAndLocale(
            template?.id,
            locale
          );
          const titleBySectionId = new Map(
            (localizedSample.menuSections ?? []).map((s) => [s.id, s.title])
          );
          initialResumeData = {
            ...baseBlank,
            basic: {
              ...baseBlank.basic,
              fieldOrder: getDefaultFieldOrder(locale),
            },
            menuSections: (baseBlank.menuSections ?? []).map((s) => ({
              ...s,
              title: titleBySectionId.get(s.id) ?? s.title,
            })),
          };
        } else {
          initialResumeData = structuredClone(
            getSampleResumeForTemplateAndLocale(template?.id, locale)
          );
        }

        const id = generateUUID();

        const targetMode = template?.region
          ? template.region === "jp"
            ? "jp-jis"
            : template.region === "de"
              ? "de-din"
              : "fr-cv"
          : isBlank || locale.toLowerCase().startsWith("en")
            ? defaultComplianceModeForLocale(locale)
            : null;

        const compliancePatch = targetMode
          ? buildRegionalCompliancePatch(
              initialResumeData,
              targetMode,
              getDefaultFieldOrder(locale)
            )
          : null;

        const newResumeTitlePrefix = getStoreTranslator(locale)("newResumeTitle");

        const newResume: ResumeData = {
          ...initialResumeData,
          id,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          templateId: template?.id,
          title: regionalSample
            ? `${regionalSample.title} (${id.slice(0, 4)})`
            : `${newResumeTitlePrefix} ${id.slice(0, 6)}`,
          ...(compliancePatch
            ? {
                basic: {
                  ...initialResumeData.basic,
                  ...compliancePatch.basic,
                },
                globalSettings: {
                  ...initialResumeData.globalSettings,
                  ...compliancePatch.globalSettings,
                },
              }
            : {}),
        };

        set((state) => ({
          resumes: {
            ...state.resumes,
            [id]: newResume,
          },
          activeResumeId: id,
          activeResume: newResume,
          history: {
            ...state.history,
            [id]: [],
          },
          future: {
            ...state.future,
            [id]: [],
          },
        }));

        syncResumeToFile(newResume);
        scheduleCloudResumePush(newResume);

        return id;
      },

      updateResume: (resumeId, data, options) => {
        set((state) => {
          const resume = state.resumes[resumeId];
          if (!resume) return state;

          const historyKey = getHistoryKey(data, options);
          const shouldPushHistory =
            !!historyKey && shouldPushHistoryEntry(resumeId, historyKey);
          const shouldClearFuture = !!historyKey;
          const shouldSync = options?.sync !== false;
          const updatedResume = {
            ...resume,
            ...data,
            updatedAt: shouldSync
              ? nextMonotonicUpdatedAt(resume.updatedAt)
              : resume.updatedAt,
          };

          if (shouldSync) {
            debouncedSyncToFile(updatedResume, resume);
            scheduleCloudResumePush(updatedResume);
          }

          return {
            resumes: {
              ...state.resumes,
              [resumeId]: updatedResume,
            },
            activeResume:
              state.activeResumeId === resumeId
                ? updatedResume
                : state.activeResume,
            history: shouldPushHistory
              ? pushHistory(state.history, resumeId, resume)
              : state.history,
            future: shouldClearFuture
              ? {
                  ...state.future,
                  [resumeId]: [],
                }
              : state.future,
          };
        });
      },

      // 从文件更新，直接更新resumes
      updateResumeFromFile: (resume, sourceModifiedAt, force = false) => {
        const localResume = get().resumes[resume.id];
        if (
          !force &&
          !shouldImportResumeFromFile(resume, localResume, sourceModifiedAt)
        ) {
          return false;
        }

        const importedResume = normalizeImportedResume(resume, sourceModifiedAt);
        clearLocalResumeDeletion(importedResume.id);
        clearHistoryGroup(importedResume.id);
        clearPendingSync(importedResume.id);

        set((state) => ({
          resumes: {
            ...state.resumes,
            [importedResume.id]: importedResume,
          },
          activeResume:
            state.activeResumeId === importedResume.id
              ? importedResume
              : state.activeResume,
          history: {
            ...state.history,
            [importedResume.id]: [],
          },
          future: {
            ...state.future,
            [importedResume.id]: [],
          },
        }));

        return true;
      },

      setResumeSyncedTimestamp: (
        resumeId,
        updatedAtIso,
        expectedLocalUpdatedAt
      ) => {
        set((state) => {
          const current = state.resumes[resumeId];
          if (!current) return state;
          if (
            expectedLocalUpdatedAt &&
            current.updatedAt !== expectedLocalUpdatedAt
          ) {
            return state;
          }
          if (current.updatedAt === updatedAtIso) {
            return state;
          }
          const nextResume: ResumeData = {
            ...current,
            updatedAt: updatedAtIso,
          };
          return {
            resumes: {
              ...state.resumes,
              [resumeId]: nextResume,
            },
            activeResume:
              state.activeResumeId === resumeId
                ? nextResume
                : state.activeResume,
          };
        });
      },

      removeResumeFromSync: (resumeId) => {
        clearHistoryGroup(resumeId);
        clearPendingSync(resumeId);
        set((state) => {
          if (!state.resumes[resumeId]) return state;
          const { [resumeId]: _, ...rest } = state.resumes;
          const { [resumeId]: __, ...historyRest } = state.history;
          const { [resumeId]: ___, ...futureRest } = state.future;
          const nextActiveId =
            state.activeResumeId === resumeId ? null : state.activeResumeId;
          return {
            resumes: rest,
            activeResumeId: nextActiveId,
            activeResume: nextActiveId ? rest[nextActiveId] ?? null : null,
            history: historyRest,
            future: futureRest,
          };
        });
      },

      undo: () => {
        const { activeResumeId } = get();
        if (!activeResumeId) return;

        set((state) => {
          const currentResume = state.resumes[activeResumeId];
          const resumeHistory = state.history[activeResumeId] ?? [];
          const previousResume = resumeHistory[resumeHistory.length - 1];
          if (!currentResume || !previousResume) return state;

          const restoredResume = restoreResumeSnapshot(
            previousResume,
            currentResume,
            nextMonotonicUpdatedAt(currentResume.updatedAt)
          );
          clearHistoryGroup(activeResumeId);

          debouncedSyncToFile(restoredResume, currentResume);
          scheduleCloudResumePush(restoredResume);

          return {
            resumes: {
              ...state.resumes,
              [activeResumeId]: restoredResume,
            },
            activeResume: restoredResume,
            history: {
              ...state.history,
              [activeResumeId]: resumeHistory.slice(0, -1),
            },
            future: {
              ...state.future,
              [activeResumeId]: [
                cloneResume(currentResume),
                ...(state.future[activeResumeId] ?? []),
              ].slice(0, HISTORY_LIMIT),
            },
          };
        });
      },

      redo: () => {
        const { activeResumeId } = get();
        if (!activeResumeId) return;

        set((state) => {
          const currentResume = state.resumes[activeResumeId];
          const resumeFuture = state.future[activeResumeId] ?? [];
          const nextResume = resumeFuture[0];
          if (!currentResume || !nextResume) return state;

          const restoredResume = restoreResumeSnapshot(
            nextResume,
            currentResume,
            nextMonotonicUpdatedAt(currentResume.updatedAt)
          );
          clearHistoryGroup(activeResumeId);

          debouncedSyncToFile(restoredResume, currentResume);
          scheduleCloudResumePush(restoredResume);

          return {
            resumes: {
              ...state.resumes,
              [activeResumeId]: restoredResume,
            },
            activeResume: restoredResume,
            history: pushHistory(state.history, activeResumeId, currentResume),
            future: {
              ...state.future,
              [activeResumeId]: resumeFuture.slice(1),
            },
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

      updateResumeTitle: (title) => {
        const { activeResumeId } = get();
        if (activeResumeId) {
          get().updateResume(activeResumeId, { title });
        }
      },

      deleteResume: (resume) => {
        const resumeId = resume.id;
        clearHistoryGroup(resumeId);
        clearPendingSync(resumeId);
        scheduleCloudResumeDelete(resumeId);
        set((state) => {
          const { [resumeId]: _, ...rest } = state.resumes;
          const { [resumeId]: __, ...historyRest } = state.history;
          const { [resumeId]: ___, ...futureRest } = state.future;
          const isDeletingActive = state.activeResumeId === resumeId;
          return {
            resumes: rest,
            activeResumeId: isDeletingActive ? null : state.activeResumeId,
            activeResume: isDeletingActive ? null : state.activeResume,
            history: historyRest,
            future: futureRest,
          };
        });

        (async () => {
          if (typeof window === "undefined" || typeof indexedDB === "undefined") {
            return;
          }
          try {
            const handle = await getFileHandle("syncDirectory");
            if (!handle) return;

            const hasPermission = await verifyPermission(handle, "readwrite", {
              interactive: false,
            });
            if (!hasPermission) {
              notifyLocalBackupChange();
              return;
            }

            const dirHandle = handle as FileSystemDirectoryHandle;
            try {
              await dirHandle.removeEntry(
                `${sanitizeSyncFileName(resume.title)}.json`
              );
            } catch (error) {}
          } catch (error) {
            console.error("Error deleting resume file:", error);
          }
        })();
      },

      duplicateResume: (resumeId) => {
        const newId = generateUUID();
        const originalResume = get().resumes[resumeId];
        if (!originalResume) {
          return "";
        }

        const pathname = typeof window !== "undefined" ? window.location.pathname : "/";
        const locale = getPreferredAppLocale(pathname);

        const copySuffix = getStoreTranslator(locale)("copySuffix");
        const duplicatedResume = {
          ...structuredClone(originalResume),
          id: newId,
          title: `${originalResume.title} (${copySuffix})`,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        set((state) => ({
          resumes: {
            ...state.resumes,
            [newId]: duplicatedResume,
          },
          activeResumeId: newId,
          activeResume: duplicatedResume,
          history: {
            ...state.history,
            [newId]: [],
          },
          future: {
            ...state.future,
            [newId]: [],
          },
        }));

        syncResumeToFile(duplicatedResume);
        scheduleCloudResumePush(duplicatedResume);

        return newId;
      },

      setActiveResume: (resumeId) => {
        const { resumes, activeResume, activeResumeId } = get();
        const nextResume = resumes[resumeId] ?? null;

        if (activeResumeId === resumeId && activeResume === nextResume) {
          return;
        }

        set({ activeResume: nextResume, activeResumeId: resumeId });
      },

      updateBasicInfo: (data) => {
        const { activeResumeId, activeResume } = get();
        if (activeResumeId && activeResume) {
          get().updateResume(activeResumeId, {
            basic: {
              ...activeResume.basic,
              ...data,
            },
          });
        }
      },

      updateEducation: (education) => {
        const { activeResumeId, resumes } = get();
        if (!activeResumeId) return;

        const currentResume = resumes[activeResumeId];
        const newEducation = currentResume.education.some(
          (e) => e.id === education.id
        )
          ? currentResume.education.map((e) =>
              e.id === education.id ? education : e
            )
          : [...currentResume.education, education];

        get().updateResume(activeResumeId, { education: newEducation });
      },

      updateEducationBatch: (educations) => {
        const { activeResumeId } = get();
        if (activeResumeId) {
          get().updateResume(activeResumeId, { education: educations });
        }
      },

      deleteEducation: (id) => {
        const { activeResumeId } = get();
        if (activeResumeId) {
          const resume = get().resumes[activeResumeId];
          const updatedEducation = resume.education.filter((e) => e.id !== id);
          get().updateResume(activeResumeId, { education: updatedEducation });
        }
      },

      updateExperience: (experience) => {
        const { activeResumeId, resumes } = get();
        if (!activeResumeId) return;

        const currentResume = resumes[activeResumeId];
        const newExperience = currentResume.experience.find(
          (e) => e.id === experience.id
        )
          ? currentResume.experience.map((e) =>
              e.id === experience.id ? experience : e
            )
          : [...currentResume.experience, experience];

        get().updateResume(activeResumeId, { experience: newExperience });
      },

      updateExperienceBatch: (experiences: Experience[]) => {
        const { activeResumeId } = get();
        if (activeResumeId) {
          const updateData = { experience: experiences };
          get().updateResume(activeResumeId, updateData);
        }
      },
      deleteExperience: (id) => {
        const { activeResumeId, resumes } = get();
        if (!activeResumeId) return;

        const currentResume = resumes[activeResumeId];
        const updatedExperience = currentResume.experience.filter(
          (e) => e.id !== id
        );

        get().updateResume(activeResumeId, { experience: updatedExperience });
      },

      updateProjects: (project) => {
        const { activeResumeId, resumes } = get();
        if (!activeResumeId) return;
        const currentResume = resumes[activeResumeId];
        const newProjects = currentResume.projects.some(
          (p) => p.id === project.id
        )
          ? currentResume.projects.map((p) =>
              p.id === project.id ? project : p
            )
          : [...currentResume.projects, project];

        get().updateResume(activeResumeId, { projects: newProjects });
      },

      updateProjectsBatch: (projects: Project[]) => {
        const { activeResumeId } = get();
        if (activeResumeId) {
          const updateData = { projects };
          get().updateResume(activeResumeId, updateData);
        }
      },

      deleteProject: (id) => {
        const { activeResumeId } = get();
        if (!activeResumeId) return;
        const currentResume = get().resumes[activeResumeId];
        const updatedProjects = currentResume.projects.filter(
          (p) => p.id !== id
        );
        get().updateResume(activeResumeId, { projects: updatedProjects });
      },

      setDraggingProjectId: (id: string | null) => {
        const { activeResumeId } = get();
        if (activeResumeId) {
          get().updateResume(
            activeResumeId,
            { draggingProjectId: id },
            { recordHistory: false, sync: false }
          );
        }
      },

      updateSkillContent: (skillContent) => {
        const { activeResumeId } = get();
        if (activeResumeId) {
          get().updateResume(activeResumeId, { skillContent });
        }
      },

      updateLanguages: (languages) => {
        const { activeResumeId } = get();
        if (activeResumeId) {
          get().updateResume(activeResumeId, { languages });
        }
      },

      updateSelfEvaluationContent: (selfEvaluationContent) => {
        const { activeResumeId } = get();
        if (activeResumeId) {
          get().updateResume(activeResumeId, { selfEvaluationContent });
        }
      },

      reorderSections: (newOrder) => {
        const { activeResumeId, resumes } = get();
        if (activeResumeId) {
          const currentResume = resumes[activeResumeId];
          const basicInfoSection = currentResume.menuSections.find(
            (section) => section.id === "basic"
          );
          const reorderedSections = [
            basicInfoSection,
            ...newOrder.filter((section) => section.id !== "basic"),
          ].map((section, index) => ({
            ...section,
            order: index,
          }));
          get().updateResume(activeResumeId, {
            menuSections: reorderedSections as MenuSection[],
          });
        }
      },

      toggleSectionVisibility: (sectionId) => {
        const { activeResumeId, resumes } = get();
        if (activeResumeId) {
          const currentResume = resumes[activeResumeId];
          const updatedSections = currentResume.menuSections.map((section) =>
            section.id === sectionId
              ? { ...section, enabled: !section.enabled }
              : section
          );
          get().updateResume(activeResumeId, { menuSections: updatedSections });
        }
      },

      setActiveSection: (sectionId) => {
        const { activeResumeId } = get();
        if (activeResumeId) {
          get().updateResume(
            activeResumeId,
            { activeSection: sectionId },
            { recordHistory: false, sync: false }
          );
        }
      },

      updateMenuSections: (sections) => {
        const { activeResumeId } = get();
        if (activeResumeId) {
          get().updateResume(activeResumeId, { menuSections: sections });
        }
      },

      createCustomSection: (section) => {
        const { activeResumeId } = get();
        if (!activeResumeId) return;

        const currentResume = get().resumes[activeResumeId];
        get().updateResume(activeResumeId, {
          menuSections: [...currentResume.menuSections, section],
          customData: {
            ...currentResume.customData,
            [section.id]: [createDefaultCustomItem()],
          },
          activeSection: section.id,
        });
      },

      updateCustomData: (sectionId, items) => {
        const { activeResumeId } = get();
        if (activeResumeId) {
          const currentResume = get().resumes[activeResumeId];
          const updatedCustomData = {
            ...currentResume.customData,
            [sectionId]: items,
          };
          get().updateResume(activeResumeId, { customData: updatedCustomData });
        }
      },

      removeCustomData: (sectionId) => {
        const { activeResumeId } = get();
        if (activeResumeId) {
          const currentResume = get().resumes[activeResumeId];
          const { [sectionId]: _, ...rest } = currentResume.customData;
          get().updateResume(activeResumeId, { customData: rest });
        }
      },

      addCustomItem: (sectionId) => {
        const { activeResumeId } = get();
        if (activeResumeId) {
          const currentResume = get().resumes[activeResumeId];
          const updatedCustomData = {
            ...currentResume.customData,
            [sectionId]: [
              ...(currentResume.customData[sectionId] || []),
              createDefaultCustomItem(),
            ],
          };
          get().updateResume(activeResumeId, { customData: updatedCustomData });
        }
      },

      updateCustomItem: (sectionId, itemId, updates) => {
        const { activeResumeId } = get();
        if (activeResumeId) {
          const currentResume = get().resumes[activeResumeId];
          const updatedCustomData = {
            ...currentResume.customData,
            [sectionId]: currentResume.customData[sectionId].map((item) =>
              item.id === itemId ? { ...item, ...updates } : item
            ),
          };
          get().updateResume(activeResumeId, { customData: updatedCustomData });
        }
      },

      removeCustomItem: (sectionId, itemId) => {
        const { activeResumeId } = get();
        if (activeResumeId) {
          const currentResume = get().resumes[activeResumeId];
          const updatedCustomData = {
            ...currentResume.customData,
            [sectionId]: currentResume.customData[sectionId].filter(
              (item) => item.id !== itemId
            ),
          };
          get().updateResume(activeResumeId, { customData: updatedCustomData });
        }
      },

      addCertificate: (certificate) => {
        const { activeResumeId, resumes } = get();
        if (!activeResumeId) return;

        const currentResume = resumes[activeResumeId];
        const newCertificates = currentResume.certificates.some(
          (c) => c.id === certificate.id
        )
          ? currentResume.certificates.map((c) =>
              c.id === certificate.id ? certificate : c
            )
          : [...currentResume.certificates, certificate];

        get().updateResume(activeResumeId, { certificates: newCertificates });
      },

      updateCertificate: (id, updates) => {
        const { activeResumeId, resumes } = get();
        if (!activeResumeId) return;

        const currentResume = resumes[activeResumeId];
        const newCertificates = currentResume.certificates.map((c) =>
          c.id === id ? { ...c, ...updates } : c
        );

        get().updateResume(activeResumeId, { certificates: newCertificates });
      },

      updateCertificatesBatch: (certificates) => {
        const { activeResumeId } = get();
        if (activeResumeId) {
          get().updateResume(activeResumeId, { certificates });
        }
      },

      removeCertificate: (id) => {
        const { activeResumeId, resumes } = get();
        if (!activeResumeId) return;

        const currentResume = resumes[activeResumeId];
        const updatedCertificates = currentResume.certificates.filter(
          (c) => c.id !== id
        );

        get().updateResume(activeResumeId, { certificates: updatedCertificates });
      },

      updateGlobalSettings: (settings: Partial<GlobalSettings>) => {
        const { activeResumeId, updateResume, activeResume } = get();
        if (activeResumeId) {
          updateResume(activeResumeId, {
            globalSettings: {
              ...activeResume?.globalSettings,
              ...settings,
            },
          });
        }
      },

      setThemeColor: (color) => {
        const { activeResumeId, updateResume } = get();
        if (activeResumeId) {
          updateResume(activeResumeId, {
            globalSettings: {
              ...get().activeResume?.globalSettings,
              themeColor: color,
            },
          });
        }
      },

      setTemplate: (templateId) => {
        const { activeResumeId, resumes } = get();
        if (!activeResumeId) return;

        const template = DEFAULT_TEMPLATES.find((t) => t.id === templateId);
        if (!template) return;

        const current = resumes[activeResumeId];
        if (!current) return;

        const inferredMode = inferComplianceModeFromTemplateId(templateId);
        const compliancePatch =
          inferredMode && current.globalSettings?.complianceMode !== inferredMode
            ? buildRegionalCompliancePatch(current, inferredMode)
            : null;
        const preservedPageSize =
          compliancePatch?.globalSettings?.pageSize ??
          current.globalSettings?.pageSize ??
          (current.globalSettings?.complianceMode === "us-ats" ||
          current.globalSettings?.complianceMode === "ca-resume"
            ? "LETTER"
            : undefined);

        get().updateResume(activeResumeId, {
          templateId,
          globalSettings: {
            ...current.globalSettings,
            ...(compliancePatch?.globalSettings ?? {}),
            ...(preservedPageSize ? { pageSize: preservedPageSize } : {}),
            themeColor: template.colorScheme.primary,
            sectionSpacing: template.spacing.sectionGap,
            paragraphSpacing: template.spacing.itemGap,
            pagePadding: template.spacing.contentPadding,
          },
          basic: {
            ...current.basic,
            ...(compliancePatch?.basic ?? {}),
            layout: template.basic.layout,
          },
        });
      },
      addResume: (resume: ResumeData) => {
        set((state) => ({
          resumes: {
            ...state.resumes,
            [resume.id]: resume,
          },
          activeResumeId: resume.id,
          activeResume: resume,
          history: {
            ...state.history,
            [resume.id]: [],
          },
          future: {
            ...state.future,
            [resume.id]: [],
          },
        }));

        syncResumeToFile(resume);
        scheduleCloudResumePush(resume);
        return resume.id;
      },
    }),
    {
      name: "resume-storage",
      storage: resumePersistence.storage,
      partialize: (state): PersistedResumeStore => ({
        resumes: state.resumes,
        activeResumeId: state.activeResumeId,
      }),
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<PersistedResumeStore>;
        const resumes = Object.fromEntries(
          Object.entries(persisted.resumes ?? currentState.resumes).map(
            ([id, resume]) => [id, removeDefaultResumeLogos(resume)]
          )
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
    }
  )
);

registerLocalDataWiper(() => {
  for (const id of Array.from(pendingSyncs.keys())) {
    clearPendingSync(id);
  }
  useResumeStore.setState({
    resumes: {},
    activeResumeId: null,
    activeResume: null,
    history: {},
    future: {},
    multiTabAlert: null,
  });
  useResumeStore.persist.clearStorage();
});

storeInitialized = true;
if (pendingMultiTabConflictQueue.length > 0) {
  const queued = pendingMultiTabConflictQueue;
  pendingMultiTabConflictQueue = [];
  for (const fn of queued) fn();
}

export function handleCrossTabStorageEvent(event: Pick<StorageEvent, "key" | "newValue">): void {
  if (!event.key) return;

  if (event.key.startsWith(RESUME_DOC_PREFIX)) {
    const id = event.key.slice(RESUME_DOC_PREFIX.length);
    if (!id) return;

    if (event.newValue === null) {
      resumePersistence.syncExternalDoc(id, null);
      useResumeStore.setState((state) => {
        if (!(id in state.resumes)) return state;
        const { [id]: _removed, ...rest } = state.resumes;
        const nextActiveId =
          state.activeResumeId === id ? Object.keys(rest)[0] ?? null : state.activeResumeId;
        return {
          resumes: rest,
          activeResumeId: nextActiveId,
          activeResume: nextActiveId ? rest[nextActiveId] ?? null : null,
        };
      });
      return;
    }

    let remoteDoc: ResumeData;
    try {
      remoteDoc = removeDefaultResumeLogos(JSON.parse(event.newValue) as ResumeData);
    } catch {
      return;
    }

    const state = useResumeStore.getState();
    const localDoc = state.resumes[id];
    const baseDoc = resumePersistence.getCommitted(id);
    const hasUnsavedLocalEdit =
      Boolean(localDoc) && resumePersistence.hasPendingWrite(id);
    const detectedAt = new Date().toISOString();

    if (!localDoc || !hasUnsavedLocalEdit) {
      const mergedRemote: ResumeData = localDoc
        ? {
            ...remoteDoc,
            activeSection: localDoc.activeSection,
            draggingProjectId: localDoc.draggingProjectId,
          }
        : remoteDoc;

      const changedFields = baseDoc
        ? mergeResumeThreeWay(baseDoc, remoteDoc, baseDoc).remoteChangedFields
        : [];
      resumePersistence.syncExternalDoc(id, event.newValue, mergedRemote);

      useResumeStore.setState((prev) => ({
        resumes: {
          ...prev.resumes,
          [id]: mergedRemote,
        },
        activeResume:
          prev.activeResumeId === id ? mergedRemote : prev.activeResume,
        multiTabAlert:
          prev.activeResumeId === id &&
          (changedFields.length > 0 ||
            !localDoc ||
            remoteDoc.updatedAt !== localDoc.updatedAt)
            ? {
                kind: "synced",
                resumeId: id,
                detectedAt,
                remoteChangedFields: changedFields,
                remoteSnapshot: mergedRemote,
              }
            : prev.multiTabAlert,
      }));
      return;
    }

    // Tab has unsaved local edits in flight while another tab wrote to disk.
    const mergeResult = mergeResumeThreeWay(baseDoc, remoteDoc, localDoc);
    if (mergeResult.conflictingFields.length === 0) {
      resumePersistence.syncExternalDoc(id, event.newValue, remoteDoc);
      useResumeStore.setState((prev) => ({
        resumes: {
          ...prev.resumes,
          [id]: mergeResult.merged,
        },
        activeResume:
          prev.activeResumeId === id ? mergeResult.merged : prev.activeResume,
        multiTabAlert: {
          kind: "merged",
          resumeId: id,
          detectedAt,
          remoteChangedFields: mergeResult.remoteChangedFields,
          localSnapshot: localDoc,
          remoteSnapshot: remoteDoc,
        },
      }));
    } else {
      resumePersistence.syncExternalDoc(id, event.newValue, remoteDoc);
      useResumeStore.setState({
        multiTabAlert: {
          kind: "conflict",
          resumeId: id,
          detectedAt,
          conflictingFields: mergeResult.conflictingFields,
          remoteChangedFields: mergeResult.remoteChangedFields,
          localSnapshot: localDoc,
          remoteSnapshot: remoteDoc,
        },
      });
    }
    return;
  }

  if (event.key === RESUME_INDEX_KEY && event.newValue) {
    try {
      const nextIndex = JSON.parse(event.newValue) as {
        ids: string[];
        activeResumeId: string | null;
        version: number;
      };
      if (!Array.isArray(nextIndex.ids)) return;
      resumePersistence.syncExternalIndex(nextIndex);
      const local = window.localStorage;
      const current = useResumeStore.getState();
      const updatedResumes = { ...current.resumes };
      let changed = false;

      for (const id of nextIndex.ids) {
        if (id in updatedResumes) continue;
        const raw = local.getItem(RESUME_DOC_PREFIX + id);
        if (!raw) continue;
        try {
          const parsed = removeDefaultResumeLogos(JSON.parse(raw) as ResumeData);
          updatedResumes[id] = parsed;
          resumePersistence.syncExternalDoc(id, raw, parsed);
          changed = true;
        } catch {
          // Ignore malformed doc
        }
      }
      const idSet = new Set(nextIndex.ids);
      for (const id of Object.keys(updatedResumes)) {
        if (!idSet.has(id) && !resumePersistence.hasPendingWrite(id)) {
          delete updatedResumes[id];
          resumePersistence.syncExternalDoc(id, null);
          changed = true;
        }
      }
      if (changed) {
        const nextActiveId =
          current.activeResumeId && current.activeResumeId in updatedResumes
            ? current.activeResumeId
            : Object.keys(updatedResumes)[0] ?? null;
        useResumeStore.setState({
          resumes: updatedResumes,
          activeResumeId: nextActiveId,
          activeResume: nextActiveId ? updatedResumes[nextActiveId] ?? null : null,
        });
      }
    } catch {
      // Ignore malformed index
    }
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", handleCrossTabStorageEvent);
  import.meta.hot?.dispose(() => {
    window.removeEventListener("storage", handleCrossTabStorageEvent);
  });
}
