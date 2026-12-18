import { useCallback } from "react";
import { useShallow } from "zustand/react/shallow";
import { useLocale } from "@/i18n/compat/client";
import { getDefaultFieldOrder } from "@/config/constants";
import {
  buildRegionalCompliancePatch,
  resolveComplianceMode,
} from "@/lib/regionalCompliance";
import { useResumeStore } from "@/store/useResumeStore";
import type { RegionalComplianceMode } from "@/types/resume";

export function useRegionalCompliance() {
  const locale = useLocale();
  const { available, mode, templateId } = useResumeStore(
    useShallow((state) => ({
      available: Boolean(state.activeResume),
      mode: resolveComplianceMode(state.activeResume, locale),
      templateId: state.activeResume?.templateId ?? null,
    }))
  );
  const updateBasicInfo = useResumeStore((state) => state.updateBasicInfo);
  const updateGlobalSettings = useResumeStore(
    (state) => state.updateGlobalSettings
  );

  const setMode = useCallback(
    (nextMode: RegionalComplianceMode) => {
      const currentResume = useResumeStore.getState().activeResume;
      if (!currentResume) return;
      const patch = buildRegionalCompliancePatch(
        currentResume,
        nextMode,
        getDefaultFieldOrder(locale)
      );
      updateBasicInfo(patch.basic);
      updateGlobalSettings(patch.globalSettings);
    },
    [locale, updateBasicInfo, updateGlobalSettings]
  );

  return {
    available,
    mode,
    setMode,
    templateId,
  };
}
