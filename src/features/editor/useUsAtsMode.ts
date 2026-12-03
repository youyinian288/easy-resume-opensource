import { useCallback } from "react";
import { useLocale } from "@/i18n/LocaleProvider";
import { DEFAULT_FIELD_ORDER, DEFAULT_FIELD_ORDER_EN } from "@/config/constants";
import { buildUsAtsPatch, isUsAtsMode } from "@/lib/usAts";
import { useResumeStore } from "@/domain/resume/workspaceStore";

export function useUsAtsMode() {
  const locale = useLocale();
  const basic = useResumeStore((state) => state.activeResume?.basic);
  const updateBasicInfo = useResumeStore((state) => state.updateBasicInfo);
  const updateGlobalSettings = useResumeStore(
    (state) => state.updateGlobalSettings
  );

  const enabled = isUsAtsMode(basic ? { basic } : null);

  const onCheckedChange = useCallback(
    (checked: boolean) => {
      if (!basic) return;
      const fallbackOrder =
        locale === "en" ? DEFAULT_FIELD_ORDER_EN : DEFAULT_FIELD_ORDER;
      const patch = buildUsAtsPatch({ basic }, checked, fallbackOrder);
      updateBasicInfo(patch.basic);
      if (Object.keys(patch.globalSettings).length > 0) {
        updateGlobalSettings(patch.globalSettings);
      }
    },
    [basic, locale, updateBasicInfo, updateGlobalSettings]
  );

  return {
    available: Boolean(basic),
    enabled,
    onCheckedChange,
  };
}

export const useUsAtsToggle = useUsAtsMode;
