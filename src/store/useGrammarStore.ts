import { buildApiUrl } from "@/lib/api-config";
import { create } from "zustand";
import { toast } from "sonner";
import type Mark from "mark.js";
import { useAuthStore } from "@/store/useAuthStore";
import { cn } from "@/lib/utils";

const createMarker = async (element: HTMLElement) => {
  const { default: MarkCtor } = await import("mark.js");
  return new MarkCtor(element);
};

export interface GrammarError {
  context: string;
  text: string;
  suggestion: string;
  reason: string;
  type: "spelling" | "grammar";
}

export interface GrammarToastMessages {
  locale?: string;
  modelRequired?: string;
  invalidAuth?: string;
  noErrors?: string;
  parseFailed?: string;
  requestFailed?: string;
  invalidPayload?: string;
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
  checkGrammar: (text: string, messages?: GrammarToastMessages) => Promise<void>;
  clearErrors: () => void;
  selectError: (index: number) => void;
  dismissError: (index: number) => void;
}

const markSingleError = (
  marker: Mark,
  error: GrammarError,
  options?: { selected?: boolean; activeIndex?: number }
) => {
  const keyword = (error.text || "").trim();
  if (!keyword) return;

  let hasMarked = false;
  marker.mark(keyword, {
    separateWordSearch: false,
    acrossElements: true,
    className: cn(
      "grammar-error",
      error.type,
      options?.selected && options?.activeIndex !== undefined && `active-${options.activeIndex}`
    ),
    filter: () => {
      if (hasMarked) return false;
      hasMarked = true;
      return true;
    }
  });
};

const getPreviewScrollContainer = (element: HTMLElement): HTMLElement | null => {
  const containers = Array.from(
    document.querySelectorAll<HTMLElement>('[data-preview-scroll-container="true"]')
  );

  for (const container of containers) {
    if (container.contains(element)) {
      return container;
    }
  }

  let current: HTMLElement | null = element.parentElement;
  while (current) {
    const style = window.getComputedStyle(current);
    const canScrollY = /(auto|scroll)/.test(style.overflowY);
    if (canScrollY && current.scrollHeight > current.clientHeight) {
      return current;
    }
    current = current.parentElement;
  }

  return null;
};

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

  checkGrammar: async (text: string, messages?: GrammarToastMessages) => {
    const auth = useAuthStore.getState();
    if (!auth.session || !auth.entitlement.isPro || auth.entitlement.creditsRemaining <= 0) {
      toast.error(messages?.modelRequired ?? "Pro membership with AI credits is required");
      return;
    }

    const accessToken = await auth.getValidAccessToken();
    if (!accessToken) {
      toast.error(messages?.invalidAuth ?? "Session expired, please sign in again");
      return;
    }

    set({ isChecking: true });

    try {
      const response = await fetch(buildApiUrl("/api/grammar"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          content: text,
          ...(messages?.locale ? { locale: messages.locale } : {}),
        }),
      });

      if (!response.ok) {
        if (response.status === 401) {
          toast.error(messages?.invalidAuth ?? "Invalid API key or model ID");
        } else {
          toast.error(
            `${messages?.requestFailed ?? "API request failed"}: ${response.status}`
          );
        }
        throw new Error(`API request failed: ${response.status}`);
      }

      const data = await response.json();

      if (data.error?.code === "AuthenticationError") {
        toast.error(messages?.invalidAuth ?? "Invalid API key or model ID");
        throw new Error(data.error.message);
      }

      if (data.error) {
        toast.error(data.error.message);
        throw new Error(data.error.message);
      }

      const aiResponse = data.choices?.[0]?.message?.content;
      if (typeof aiResponse !== "string" || !aiResponse.trim()) {
        throw new Error(messages?.parseFailed ?? "Empty AI response");
      }

      try {
        const grammarErrors = JSON.parse(aiResponse);
        if (!Array.isArray(grammarErrors?.errors)) {
          throw new Error(
            messages?.invalidPayload ?? "Invalid grammar response payload"
          );
        }
        if (grammarErrors.errors.length === 0) {
          set({ errors: [] });
          toast.success(messages?.noErrors ?? "No grammar errors found");
          return;
        }
        set({ errors: grammarErrors.errors });

        const preview = document.getElementById("resume-preview");
        if (preview) {
          const marker = await createMarker(preview);
          marker.unmark();
          grammarErrors.errors.forEach((error: GrammarError) => {
            // 仅标注错误片段，避免整句/全局模糊匹配造成误高亮
            markSingleError(marker, error);
          });
        }
      } catch (parseError) {
        const prefix = messages?.parseFailed ?? "Failed to parse AI response";
        toast.error(`${prefix}: ${parseError}`);
        set({ errors: [] });
      }
    } catch (error) {
      set({ errors: [] });
    } finally {
      set({ isChecking: false });
    }
  },

  clearErrors: () => {
    const preview = document.getElementById("resume-preview");
    if (preview) {
      void createMarker(preview).then((marker) => marker.unmark());
    }
    set({ errors: [], selectedErrorIndex: null });
  },

  selectError: (index: number) => {
    const { errors } = get();
    const error = errors[index];
    if (!error) return;

    set({ selectedErrorIndex: index });

    const preview = document.getElementById("resume-preview");
    if (!preview) return;

    void createMarker(preview).then((marker) => {
      marker.unmark();

      errors.forEach((err, i) => {
        markSingleError(marker, err, {
          selected: i === index,
          activeIndex: index
        });
      });

      const marks = preview.querySelectorAll("mark");
      const selectedMark = marks[index];
      if (selectedMark) {
        const scrollContainer = getPreviewScrollContainer(selectedMark as HTMLElement);

        if (scrollContainer) {
          const containerRect = scrollContainer.getBoundingClientRect();
          const markRect = selectedMark.getBoundingClientRect();
          const currentTop = scrollContainer.scrollTop;
          const nextTop =
            currentTop +
            (markRect.top - containerRect.top) -
            scrollContainer.clientHeight / 2 +
            markRect.height / 2;
          const maxTop = Math.max(
            0,
            scrollContainer.scrollHeight - scrollContainer.clientHeight
          );

          scrollContainer.scrollTo({
            top: Math.max(0, Math.min(nextTop, maxTop)),
            behavior: "smooth"
          });
        }
      }
    });
  },
  dismissError: (index: number) => {
    set((state) => {
      const newErrors = [...state.errors];
      newErrors.splice(index, 1);
      
      const preview = document.getElementById("resume-preview");
      if (preview) {
        const selectedIdx = state.selectedErrorIndex;
        void createMarker(preview).then((marker) => {
          marker.unmark();
          newErrors.forEach((error, i) => {
            markSingleError(marker, error, {
              selected: selectedIdx === i,
              activeIndex: selectedIdx ?? undefined
            });
          });
        });
      }

      return { errors: newErrors, selectedErrorIndex: null };
    });
  },
}));
