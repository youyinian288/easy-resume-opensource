import { create } from "zustand";
import { toast } from "sonner";
import { fetchAIClient } from "@/services/aiClient";
import { useAIConfigStore } from "@/features/ai-config/aiConfigStore";
import {
  getTaskModel,
  isModelConfigured,
  toAIConnection,
} from "@/config/ai-models";
import { PreviewHighlighter } from "./previewHighlighter";

export interface GrammarError {
  context: string;
  text: string;
  suggestion: string;
  reason: string;
  type: "spelling" | "grammar";
}

interface GrammarStore {
  isChecking: boolean;
  errors: GrammarError[];
  selectedErrorIndex: number | null;
  highlightKey: number;
  setErrors: (errors: GrammarError[]) => void;
  setIsChecking: (isChecking: boolean) => void;
  setSelectedErrorIndex: (index: number | null) => void;
  incrementHighlightKey: () => void;
  checkGrammar: (text: string) => Promise<void>;
  clearErrors: () => void;
  selectError: (index: number) => void;
  dismissError: (index: number) => void;
}

const highlighter = new PreviewHighlighter();

export const useGrammarStore = create<GrammarStore>((set, get) => ({
  isChecking: false,
  errors: [],
  selectedErrorIndex: null,
  highlightKey: 0,

  setErrors: (errors) => set({ errors }),
  setIsChecking: (isChecking) => set({ isChecking }),
  setSelectedErrorIndex: (selectedErrorIndex) => set({ selectedErrorIndex }),
  incrementHighlightKey: () =>
    set((state) => ({ highlightKey: state.highlightKey + 1 })),

  checkGrammar: async (text) => {
    const model = getTaskModel(useAIConfigStore.getState(), "text");
    if (!isModelConfigured(model)) {
      toast.error("请先在 AI 设置中选择文字助手模型");
      return;
    }

    set({ isChecking: true });
    try {
      const response = await fetchAIClient(model, "/api/grammar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: text,
          connection: toAIConnection(model),
        }),
      });

      if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
      }

      const payload = await response.json();
      if (payload.error) {
        toast.error(
          payload.error.code === "AuthenticationError"
            ? "ApiKey 或 模型Id 不正确"
            : payload.error.message,
        );
        throw new Error(payload.error.message);
      }

      const content = payload.choices?.[0]?.message?.content;
      try {
        const parsed = JSON.parse(content) as { errors?: GrammarError[] };
        const issues = parsed.errors ?? [];
        if (issues.length === 0) {
          set({ errors: [] });
          toast.success("无语法错误");
          return;
        }
        set({ errors: issues });
        await highlighter.highlightAll(issues);
      } catch (parseError) {
        toast.error(`解析AI响应失败: ${parseError}`);
        set({ errors: [] });
      }
    } catch {
      set({ errors: [] });
    } finally {
      set({ isChecking: false });
    }
  },

  clearErrors: () => {
    void highlighter.clear();
    set({ errors: [], selectedErrorIndex: null });
  },

  selectError: (index) => {
    const { errors } = get();
    if (!errors[index]) return;
    set({ selectedErrorIndex: index });
    void highlighter.highlightAll(errors, index).then((preview) => {
      if (preview) highlighter.scrollToIssue(preview, index);
    });
  },

  dismissError: (index) => {
    set((state) => {
      const remaining = state.errors.filter((_, idx) => idx !== index);
      void highlighter.highlightAll(remaining, state.selectedErrorIndex);
      return { errors: remaining, selectedErrorIndex: null };
    });
  },
}));
