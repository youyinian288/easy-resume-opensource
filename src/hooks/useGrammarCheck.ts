import { useCallback } from "react";
import { useLocale, useTranslations } from "@/i18n/compat/client";
import { useGrammarStore } from "@/store/useGrammarStore";

export interface GrammarError {
  text: string;
  message: string;
  type: "spelling" | "grammar";
  suggestions: string[];
}

export const useGrammarCheck = () => {
  const t = useTranslations("grammarCheck");
  const locale = useLocale();
  const {
    errors,
    isChecking,
    selectedErrorIndex,
    checkGrammar: checkGrammarBase,
    clearErrors,
    selectError,
    dismissError,
  } = useGrammarStore();

  const checkGrammar = useCallback(
    (text: string) =>
      checkGrammarBase(text, {
        locale,
        modelRequired: t("errors.modelRequired"),
        invalidAuth: t("errors.invalidAuth"),
        noErrors: t("errors.noErrors"),
        parseFailed: t("errors.parseFailed"),
        requestFailed: t("errors.requestFailed"),
        invalidPayload: t("errors.invalidPayload"),
      }),
    [checkGrammarBase, locale, t]
  );

  return {
    errors,
    isChecking,
    selectedErrorIndex,
    checkGrammar,
    clearErrors,
    selectError,
    dismissError,
  };
};
