import { useCallback, useEffect, useRef, useState } from "react";
import { ShieldCheck } from "lucide-react";
import type { BasicFieldType, CustomFieldType } from "@/domain/resume/schema";
import { useLocale, useTranslations } from "@/i18n/LocaleProvider";
import { DEFAULT_FIELD_ORDER, DEFAULT_FIELD_ORDER_EN } from "@/config/constants";
import { useUsAtsToggle } from "@/features/editor/useUsAtsMode";
import { useResumeStore } from "@/store/useResumeStore";
import { generateUUID } from "@/services/idGenerator";
import { Switch } from "@/design-system/Switch";
import PhotoSelector from "@/features/media/AvatarField";
import { HeaderAlignControl } from "./HeaderAlignControl";
import { StandardFieldsEditor } from "./StandardFieldsEditor";
import { CustomFieldsEditor } from "./CustomFieldsEditor";
import { GithubWidgetCard } from "./GithubWidgetCard";

function withDefaultVisibility<T extends { visible?: boolean }>(
  items: T[],
): (T & { visible: boolean })[] {
  return items.map((item) => ({ ...item, visible: item.visible ?? true }));
}

export default function BasicInfoPanel() {
  const t = useTranslations("workbench.basicPanel");
  const locale = useLocale();
  const basic = useResumeStore((s) => s.activeResume?.basic);
  const updateBasicInfo = useResumeStore((s) => s.updateBasicInfo);
  const usAtsToggle = useUsAtsToggle();

  const defaultOrder =
    locale === "en" ? DEFAULT_FIELD_ORDER_EN : DEFAULT_FIELD_ORDER;

  const [basicFields, setBasicFields] = useState<BasicFieldType[]>(() =>
    withDefaultVisibility(basic?.fieldOrder ?? defaultOrder),
  );
  const [customFields, setCustomFields] = useState<CustomFieldType[]>(() =>
    withDefaultVisibility(basic?.customFields ?? []),
  );

  const basicFieldsRef = useRef(basicFields);
  const customFieldsRef = useRef(customFields);

  useEffect(() => {
    const next = withDefaultVisibility(basic?.fieldOrder ?? defaultOrder);
    basicFieldsRef.current = next;
    setBasicFields(next);
  }, [basic?.fieldOrder, defaultOrder]);

  useEffect(() => {
    const next = withDefaultVisibility(basic?.customFields ?? []);
    customFieldsRef.current = next;
    setCustomFields(next);
  }, [basic?.customFields]);

  const handleReorderBasic = useCallback((next: BasicFieldType[]) => {
    basicFieldsRef.current = next;
    setBasicFields(next);
  }, []);

  const commitBasicOrder = useCallback(() => {
    updateBasicInfo({ fieldOrder: basicFieldsRef.current });
  }, [updateBasicInfo]);

  const handleFieldValue = useCallback(
    (key: BasicFieldType["key"], value: string) => {
      updateBasicInfo({ [key]: value });
    },
    [updateBasicInfo],
  );

  const handleFieldIcon = useCallback(
    (key: BasicFieldType["key"], icon: string) => {
      const icons = useResumeStore.getState().activeResume?.basic?.icons ?? {};
      updateBasicInfo({ icons: { ...icons, [key]: icon } });
    },
    [updateBasicInfo],
  );

  const handleToggleEmailUnderline = useCallback(() => {
    const current =
      useResumeStore.getState().activeResume?.basic?.emailUnderline ?? false;
    updateBasicInfo({ emailUnderline: !current });
  }, [updateBasicInfo]);

  const handleToggleFieldVisible = useCallback(
    (fieldId: string, visible: boolean) => {
      const next = basicFieldsRef.current.map((f) =>
        f.id === fieldId ? { ...f, visible } : f,
      );
      basicFieldsRef.current = next;
      setBasicFields(next);
      updateBasicInfo({ fieldOrder: next });
    },
    [updateBasicInfo],
  );

  const handleDeleteBasicField = useCallback(
    (fieldId: string) => {
      const target = basicFieldsRef.current.find((f) => f.id === fieldId);
      if (target && (target.key === "name" || target.key === "title")) return;
      const next = basicFieldsRef.current.filter((f) => f.id !== fieldId);
      basicFieldsRef.current = next;
      setBasicFields(next);
      updateBasicInfo({ fieldOrder: next });
    },
    [updateBasicInfo],
  );

  const handleReorderCustom = useCallback((next: CustomFieldType[]) => {
    customFieldsRef.current = next;
    setCustomFields(next);
  }, []);

  const commitCustomOrder = useCallback(() => {
    updateBasicInfo({ customFields: customFieldsRef.current });
  }, [updateBasicInfo]);

  const handleAddCustom = useCallback(() => {
    const created: CustomFieldType = {
      id: generateUUID(),
      label: "",
      value: "",
      icon: "User",
      visible: true,
      displayLabel: false,
    };
    const next = [...customFieldsRef.current, created];
    customFieldsRef.current = next;
    setCustomFields(next);
    updateBasicInfo({ customFields: next });
  }, [updateBasicInfo]);

  const handleUpdateCustom = useCallback(
    (updated: CustomFieldType) => {
      const next = customFieldsRef.current.map((f) =>
        f.id === updated.id ? updated : f,
      );
      customFieldsRef.current = next;
      setCustomFields(next);
      updateBasicInfo({ customFields: next });
    },
    [updateBasicInfo],
  );

  const handleDeleteCustom = useCallback(
    (id: string) => {
      const next = customFieldsRef.current.filter((f) => f.id !== id);
      customFieldsRef.current = next;
      setCustomFields(next);
      updateBasicInfo({ customFields: next });
    },
    [updateBasicInfo],
  );

  return (
    <div className="space-y-6 p-6">
      <div className="space-y-2">
        <h2 className="text-lg font-medium">{t("layout")}</h2>
        <div className="rounded-lg bg-card">
          <HeaderAlignControl
            value={basic?.layout || "left"}
            onChange={(layout) => updateBasicInfo({ layout })}
          />
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-medium">{t("title")}</h2>

        <div className="space-y-6">
          {usAtsToggle.available && (
            <div className="space-y-1.5 rounded-xl border border-border bg-card p-3.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
                  <span className="text-sm font-medium">
                    {t("usAtsMode.title")}
                  </span>
                </div>
                <Switch
                  aria-label={t("usAtsMode.title")}
                  checked={usAtsToggle.enabled}
                  onCheckedChange={usAtsToggle.onCheckedChange}
                />
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {t("usAtsMode.description")}
              </p>
            </div>
          )}

          <div className="rounded-xl border border-border bg-card p-3">
            <PhotoSelector />
          </div>

          <StandardFieldsEditor
            fields={basicFields}
            basic={basic}
            onReorder={handleReorderBasic}
            onCommitReorder={commitBasicOrder}
            onChangeValue={handleFieldValue}
            onChangeIcon={handleFieldIcon}
            onToggleEmailUnderline={handleToggleEmailUnderline}
            onToggleVisible={handleToggleFieldVisible}
            onRemove={handleDeleteBasicField}
          />

          <CustomFieldsEditor
            fields={customFields}
            onReorder={handleReorderCustom}
            onCommitReorder={commitCustomOrder}
            onUpdate={handleUpdateCustom}
            onDelete={handleDeleteCustom}
            onAdd={handleAddCustom}
          />

          <GithubWidgetCard
            visible={basic?.githubContributionsVisible ?? false}
            token={basic?.githubKey ?? ""}
            username={basic?.githubUseName ?? ""}
            onPatch={(patch) => updateBasicInfo(patch)}
          />
        </div>
      </div>
    </div>
  );
}
