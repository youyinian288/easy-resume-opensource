import { useCallback } from "react";
import { useLocale } from "@/i18n/compat/client";
import { getDefaultFieldOrder } from "@/config/constants";
import { buildUsAtsPatch, isUsAtsMode } from "@/lib/usAts";
import { useResumeStore } from "@/store/useResumeStore";

export function useUsAtsToggle() {
  const locale = useLocale();
  const basic = useResumeStore((state) => state.activeResume?.basic);
  const updateBasicInfo = useResumeStore((state) => state.updateBasicInfo);
  const updateGlobalSettings = useResumeStore((state) => state.updateGlobalSettings);

  const enabled = isUsAtsMode(basic ? { basic } : null);

  const onCheckedChange = useCallback(
    (checked: boolean) => {
      if (!basic) return;
      const patch = buildUsAtsPatch(
        { basic },
        checked,
        getDefaultFieldOrder(locale)
      );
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
