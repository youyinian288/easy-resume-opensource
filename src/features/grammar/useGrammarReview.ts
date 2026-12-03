import { useGrammarStore } from "@/features/grammar/grammarStore";

export interface GrammarError {
  text: string;
  message: string;
  type: "spelling" | "grammar";
  suggestions: string[];
}

export function useGrammarReview() {
  const errors = useGrammarStore((state) => state.errors);
  const isChecking = useGrammarStore((state) => state.isChecking);
  const selectedErrorIndex = useGrammarStore(
    (state) => state.selectedErrorIndex
  );
  const checkGrammar = useGrammarStore((state) => state.checkGrammar);
  const clearErrors = useGrammarStore((state) => state.clearErrors);
  const selectError = useGrammarStore((state) => state.selectError);
  const dismissError = useGrammarStore((state) => state.dismissError);

  return {
    errors,
    isChecking,
    selectedErrorIndex,
    checkGrammar,
    clearErrors,
    selectError,
    dismissError,
  };
}

export const useGrammarCheck = useGrammarReview;
