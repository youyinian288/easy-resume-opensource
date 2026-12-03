import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type PersistStorage,
} from "zustand/middleware";
import {
  canModelParsePdf,
  getTaskModel,
  isModelConfigured,
  modelSupportsPdf,
  type AIModelProfile,
  type AISettingsData,
} from "@/config/ai-models";
import { migrateAISettings } from "./settingsNormalizer";

export interface AIConfigState extends AISettingsData {
  saveModel: (profile: AIModelProfile) => void;
  deleteModel: (id: string) => void;
  assignModel: (task: "text" | "pdf", id: string | null) => void;
  isConfigured: () => boolean;
}

export const createAIConfigStore = (
  storage?: PersistStorage<AISettingsData>,
) =>
  create<AIConfigState>()(
    persist<AIConfigState, [], [], AISettingsData>(
      (set, get) => ({
        models: [],
        textModelId: null,
        pdfModelId: null,

        saveModel: (profile) =>
          set((state) => {
            const normalized: AIModelProfile = {
              ...profile,
              name: profile.name.trim(),
              supportsPdf: modelSupportsPdf(profile.provider, profile.model),
            };
            const exists = state.models.some((m) => m.id === profile.id);
            return {
              models: exists
                ? state.models.map((m) => (m.id === profile.id ? normalized : m))
                : [...state.models, normalized],
              pdfModelId:
                state.pdfModelId === profile.id && !canModelParsePdf(normalized)
                  ? null
                  : state.pdfModelId,
            };
          }),

        deleteModel: (id) =>
          set((state) => ({
            models: state.models.filter((m) => m.id !== id),
            textModelId: state.textModelId === id ? null : state.textModelId,
            pdfModelId: state.pdfModelId === id ? null : state.pdfModelId,
          })),

        assignModel: (task, id) =>
          set((state) => {
            const target = state.models.find((m) => m.id === id);
            if (
              id !== null &&
              (!target ||
                !isModelConfigured(target) ||
                (task === "pdf" && !canModelParsePdf(target)))
            ) {
              return state;
            }
            return task === "pdf" ? { pdfModelId: id } : { textModelId: id };
          }),

        isConfigured: () => {
          const active = getTaskModel(get(), "text");
          return !!active && isModelConfigured(active);
        },
      }),
      {
        name: "ai-config-storage",
        version: 2,
        storage:
          storage ?? createJSONStorage<AISettingsData>(() => localStorage),
        partialize: ({ models, textModelId, pdfModelId }) => ({
          models,
          textModelId,
          pdfModelId,
        }),
        migrate: migrateAISettings,
        merge: (persisted, current) => ({
          ...current,
          ...migrateAISettings(persisted),
        }),
      },
    ),
  );

export const useAIConfigStore = createAIConfigStore();
