import SectionIcon from "@/components/shared/SectionIcon";
import { useMemo } from "react";
import { motion } from "framer-motion";
import { Layout, Type, SpaceIcon, Palette, Zap } from "lucide-react";
import debounce from "lodash/debounce";
import { useLocale, useTranslations } from "@/i18n/compat/client";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import LayoutSetting from "./layout/LayoutSetting";
import { useShallow } from "zustand/react/shallow";
import { useResumeStore } from "@/store/useResumeStore";
import { useAIConfigStore } from "@/store/useAIConfigStore";
import { cn, normalizeDateFormat } from "@/lib/utils";
import {
  THEME_COLORS,
  MenuSection,
  REGIONAL_COMPLIANCE_MODES,
  RegionalComplianceMode,
  ResumeDateFormat,
  ResumePageSize,
} from "@/types/resume";
import { useRegionalCompliance } from "@/hooks/useRegionalCompliance";
import { normalizePageSize } from "@/utils/resumeLayout";
import { ColorPicker } from "@/components/ui/color-picker";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Plus } from "lucide-react";
import { STANDARD_MODULES } from "@/config/modules";
import { DEFAULT_TEMPLATES } from "@/config";
import { getFontOptions, normalizeFontFamily } from "@/utils/fonts";

function SettingCard({
  icon: Icon,
  title,
  action,
  children,
}: {
  icon: any;
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-3 rounded-2xl border border-black/[0.07] bg-white p-4 shadow-[0_1px_4px_rgba(0,0,0,0.03)] last:mb-0">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-serif text-[15px] font-medium text-foreground">
          <Icon className="h-4 w-4 text-muted-foreground" />
          <span>{title}</span>
        </h3>
        {action && <div className="ml-auto">{action}</div>}
      </div>
      <div>{children}</div>
    </section>
  );
}

export function SidePanel({
  onSectionCreated,
  onSelectSection,
}: {
  onSelectSection?: () => void;
  onSectionCreated?: () => void;
} = {}) {
  const {
    menuSections = [],
    globalSettings = {},
    activeSection,
    customData = {},
    templateId,
    setActiveSection,
    toggleSectionVisibility,
    updateGlobalSettings,
    updateMenuSections,
    setThemeColor,
    reorderSections,
    createCustomSection,
    removeCustomData,
  } = useResumeStore(
    useShallow((state) => ({
      menuSections: state.activeResume?.menuSections,
      globalSettings: state.activeResume?.globalSettings,
      activeSection: state.activeResume?.activeSection,
      customData: state.activeResume?.customData,
      templateId: state.activeResume?.templateId,
      setActiveSection: state.setActiveSection,
      toggleSectionVisibility: state.toggleSectionVisibility,
      updateGlobalSettings: state.updateGlobalSettings,
      updateMenuSections: state.updateMenuSections,
      setThemeColor: state.setThemeColor,
      reorderSections: state.reorderSections,
      createCustomSection: state.createCustomSection,
      removeCustomData: state.removeCustomData,
    }))
  );
  const compliance = useRegionalCompliance();
  const zeroAiMode = useAIConfigStore((state) => state.zeroAiMode);
  const setZeroAiMode = useAIConfigStore((state) => state.setZeroAiMode);
  const t = useTranslations("workbench.sidePanel");
  const locale = useLocale();

  const applySectionPreset = (orderIds: string[]) => {
    const orderRank = new Map(orderIds.map((id, idx) => [id, idx]));
    const existingIds = new Set(menuSections.map((section) => section.id));
    const addedSections: MenuSection[] = [];
    for (const id of orderIds) {
      if (!existingIds.has(id)) {
        const standardModule = STANDARD_MODULES[id];
        if (standardModule) {
          addedSections.push({
            id: standardModule.id,
            title: t(`layout.standardSections.${standardModule.titleKey}`),
            icon: standardModule.icon,
            enabled: true,
            order: menuSections.length + addedSections.length,
          });
        }
      }
    }
    const nextSections = [...menuSections, ...addedSections]
      .sort((a, b) => {
        if (a.id === "basic") return -1;
        if (b.id === "basic") return 1;
        const rankA = orderRank.get(a.id) ?? 99 + a.order;
        const rankB = orderRank.get(b.id) ?? 99 + b.order;
        return rankA - rankB;
      })
      .map((section, idx) => ({
        ...section,
        order: idx,
        enabled:
          section.id === "basic" || orderRank.has(section.id)
            ? true
            : section.enabled,
      }));
    reorderSections(nextSections);
  };

  const applyDensityPreset = (preset: "compact" | "balanced" | "spacious") => {
    if (preset === "compact") {
      updateGlobalSettings({
        baseFontSize: 13,
        lineHeight: 1.3,
        sectionSpacing: 12,
        paragraphSpacing: 6,
        pagePadding: 24,
      });
    } else if (preset === "balanced") {
      updateGlobalSettings({
        baseFontSize: 14,
        lineHeight: 1.5,
        sectionSpacing: 18,
        paragraphSpacing: 10,
        pagePadding: 32,
      });
    } else {
      updateGlobalSettings({
        baseFontSize: 15,
        lineHeight: 1.6,
        sectionSpacing: 24,
        paragraphSpacing: 14,
        pagePadding: 40,
      });
    }
  };

  const { themeColor = THEME_COLORS[0] } = globalSettings;

  const dateFormatOptions: { value: ResumeDateFormat; label: string }[] = [
    { value: "YYYY/MM", label: "2024/06 (YYYY/MM)" },
    { value: "YYYY.MM", label: "2024.06 (YYYY.MM)" },
    { value: "YYYY-MM", label: "2024-06 (YYYY-MM)" },
    { value: "MM/YYYY", label: "06/2024 (MM/YYYY)" },
    { value: "short-month", label: t("mode.dateFormat.shortMonth") },
  ];

  const currentTemplate = DEFAULT_TEMPLATES.find(
    (t) => t.id === templateId
  ) ?? DEFAULT_TEMPLATES[0];

  const availableModules = useMemo(() => {
    return (
      currentTemplate?.availableSections
        ?.map((id) => STANDARD_MODULES[id])
        .filter(Boolean) || []
    );
  }, [currentTemplate]);

  // 过滤掉 menuSections 中已存在的模块，避免重复添加和 key 冲突
  const filteredModules = useMemo(() => {
    const existingIds = new Set(menuSections.map((s: MenuSection) => s.id));
    return availableModules.filter((m) => !existingIds.has(m.id));
  }, [availableModules, menuSections]);

  const fontOptions = getFontOptions((key) => t(`typography.font.${key}`));
  const selectedFontFamily = normalizeFontFamily(globalSettings?.fontFamily);

  const lineHeightOptions = [
    { value: "normal", label: t("typography.lineHeight.normal") },
    { value: "relaxed", label: t("typography.lineHeight.relaxed") },
    { value: "loose", label: t("typography.lineHeight.loose") },
  ];

  const debouncedSetColor = useMemo(
    () =>
      debounce((value: string) => {
        setThemeColor(value);
      }, 100),
    []
  );

  const generateCustomSectionId = (
    menuSections: MenuSection[],
    customData: Record<string, unknown>
  ) => {
    const usedIds = new Set([
      ...menuSections.map((section) => section.id),
      ...Object.keys(customData),
    ]);

    let nextNum = 1;
    while (usedIds.has(`custom-${nextNum}`)) {
      nextNum += 1;
    }

    return `custom-${nextNum}`;
  };

  const handleCreateSection = () => {
    const sectionId = generateCustomSectionId(menuSections, customData);
    const newSection = {
      id: sectionId,
      title: sectionId,
      icon: "➕",
      enabled: true,
      order: menuSections.length,
    };

    createCustomSection(newSection);
    onSectionCreated?.();
  };
  return (
    <motion.div
      className={cn(
        "w-full min-w-0 overflow-y-auto",
        "bg-background border-border"
      )}
      initial={{ x: -100, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
    >
      <div className="p-4 space-y-5">
        <SettingCard icon={Layout} title={t("layout.title")}>
          <LayoutSetting
            menuSections={menuSections}
            activeSection={activeSection || ""}
            setActiveSection={(id) => { setActiveSection(id); onSelectSection?.(); }}
            toggleSectionVisibility={toggleSectionVisibility}
            updateMenuSections={updateMenuSections}
            removeCustomData={removeCustomData}
            reorderSections={reorderSections}
          />

          <div className="space-y-2 pt-3">
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="flex justify-center w-full rounded items-center gap-2 py-2 px-3 text-sm font-medium text-foreground bg-transparent border border-dashed border-border hover:border-foreground/50 hover:bg-muted/50 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  {t("layout.addCustomSection")}
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-1" align="center">
                <div className="flex flex-col gap-1">
                  {/* Standard Sections Library */}
                  {filteredModules.map((section) => (
                    <button
                      key={section.id}
                      onClick={() => {
                        const newSection = {
                          id: section.id,
                          title: t(`layout.standardSections.${section.titleKey}`),
                          icon: section.icon,
                          enabled: true,
                          order: menuSections.length,
                        };
                        updateMenuSections([...menuSections, newSection]);
                        setActiveSection(section.id);
                        onSectionCreated?.();
                      }}
                      className="flex items-center gap-2 px-3 py-2 text-sm rounded-md hover:bg-accent transition-colors text-left"
                    >
                      <span className="text-lg"><SectionIcon icon={section.icon} /></span>
                      <span>{t(`layout.standardSections.${section.titleKey}`)}</span>
                    </button>
                  ))}

                  {/* Divider for Custom Section */}
                  {filteredModules.length > 0 && (
                    <div className="h-px bg-border my-1" />
                  )}

                  {/* Add Custom Section */}
                  <button
                    onClick={handleCreateSection}
                    className="flex items-center gap-2 px-3 py-2 text-sm rounded-md hover:bg-accent transition-colors text-left text-muted-foreground italic"
                  >
                    <Plus className="w-4 h-4" />
                    {t("layout.addCustomSectionOption")}
                  </button>
                </div>
              </PopoverContent>
            </Popover>

            <div className="pt-2 space-y-1.5">
              <div className="text-[11px] font-medium text-muted-foreground">
                {t("layout.structurePresets.title")}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    applySectionPreset(["education", "projects", "experience", "skills"])
                  }
                  className="rounded border border-border bg-muted/40 px-2 py-1.5 text-[11px] font-medium text-foreground hover:bg-accent transition-colors"
                >
                  {t("layout.structurePresets.freshGrad")}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    applySectionPreset([
                      "selfEvaluation",
                      "skills",
                      "projects",
                      "experience",
                      "education",
                    ])
                  }
                  className="rounded border border-border bg-muted/40 px-2 py-1.5 text-[11px] font-medium text-foreground hover:bg-accent transition-colors"
                >
                  {t("layout.structurePresets.careerChange")}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    applySectionPreset(["experience", "skills", "projects", "education"])
                  }
                  className="rounded border border-border bg-muted/40 px-2 py-1.5 text-[11px] font-medium text-foreground hover:bg-accent transition-colors"
                >
                  {t("layout.structurePresets.experienced")}
                </button>
              </div>
            </div>
          </div>
        </SettingCard>

        {/* 主题色设置  */}
        <SettingCard
          icon={Palette}
          title={t("theme.title")}
          action={
            <ColorPicker
              value={themeColor}
              onChange={(value) => debouncedSetColor(value)}
              className={cn(
                "h-7 w-auto px-3 py-0 rounded-full border shadow-none transition-all flex items-center gap-1.5 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 focus:ring-offset-background",
                !THEME_COLORS.includes(themeColor)
                  ? "border-primary/40 text-primary bg-primary/5 hover:bg-primary/10 hover:border-primary/60"
                  : "border-border text-muted-foreground bg-transparent hover:bg-accent/50 hover:text-foreground"
              )}
              style={{ backgroundColor: "transparent" }}
              title={t("theme.custom")}
            >
              <Palette className="w-3.5 h-3.5" />
              <span className="text-xs font-medium">{t("theme.custom")}</span>

              {!THEME_COLORS.includes(themeColor) && (
                <div
                  className="w-2.5 h-2.5 rounded-full ml-0.5 border border-primary/20 shadow-sm"
                  style={{ backgroundColor: themeColor }}
                />
              )}
            </ColorPicker>
          }
        >
          <div className="flex flex-wrap gap-2.5 pt-1">
            {THEME_COLORS.map((presetTheme) => (
              <button
                key={presetTheme}
                className={cn(
                  "relative group w-6 h-6 rounded-full overflow-hidden transition-all duration-200 focus:outline-none",
                  themeColor === presetTheme
                    ? "ring-2 ring-primary ring-offset-2 ring-offset-background"
                    : "ring-1 ring-border hover:ring-primary/50 hover:scale-110"
                )}
                onClick={() => setThemeColor(presetTheme)}
                title={presetTheme}
              >
                <div
                  className="absolute inset-0"
                  style={{ backgroundColor: presetTheme }}
                />
              </button>
            ))}
          </div>
        </SettingCard>

        {/* 排版设置 */}
        <SettingCard icon={Type} title={t("typography.title")}>
          <div className="space-y-6">
            <div className="space-y-2">
              <Label className="text-muted-foreground">
                {t('typography.font.title')}
              </Label>
              <Select
                value={selectedFontFamily}
                onValueChange={(value) =>
                  updateGlobalSettings?.({ fontFamily: value })
                }
              >
                <motion.div
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                >
                  <SelectTrigger className="border border-input bg-background transition-colors">
                    <SelectValue />
                  </SelectTrigger>
                </motion.div>
                <SelectContent
                  className={cn(
                    "bg-popover border-border"
                  )}
                >
                  {fontOptions.map((font) => (
                    <SelectItem
                      key={font.value}
                      value={font.value}
                      className="cursor-pointer transition-colors hover:bg-accent focus:bg-accent"
                    >
                      {font.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs leading-5 text-muted-foreground">
                {t("typography.font.note")}
              </p>
            </div>

            {/* 行高选择 */}
            <div className="space-y-2">
              <Label className="text-muted-foreground">
                {t("typography.lineHeight.title")}
              </Label>
              <div className="flex items-center gap-4">
                <Slider
                  value={[globalSettings?.lineHeight || 1.5]}
                  min={1}
                  max={2}
                  step={0.1}
                  onValueChange={([value]) =>
                    updateGlobalSettings?.({ lineHeight: value })
                  }
                />
                <span className="min-w-[3ch] text-sm text-muted-foreground">
                  {globalSettings?.lineHeight}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-muted-foreground">
                {t("typography.baseFontSize.title")}
              </Label>
              <Select
                value={globalSettings?.baseFontSize?.toString()}
                onValueChange={(value) =>
                  updateGlobalSettings?.({ baseFontSize: parseInt(value) })
                }
              >
                <motion.div
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                >
                  <SelectTrigger className="border border-input bg-background transition-colors">
                    <SelectValue />
                  </SelectTrigger>
                </motion.div>
                <SelectContent
                  className={cn(
                    "bg-popover border-border"
                  )}
                >
                  {[12, 13, 14, 15, 16, 18, 20, 24].map((size) => (
                    <SelectItem
                      key={size}
                      value={size.toString()}
                      className="cursor-pointer transition-colors hover:bg-accent focus:bg-accent"
                    >
                      {size}px
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-muted-foreground">
                {t("typography.headerSize.title")}
              </Label>
              <Select
                value={globalSettings?.headerSize?.toString()}
                onValueChange={(value) =>
                  updateGlobalSettings?.({ headerSize: parseInt(value) })
                }
              >
                <motion.div
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                >
                  <SelectTrigger className="border border-input bg-background transition-colors">
                    <SelectValue />
                  </SelectTrigger>
                </motion.div>
                <SelectContent
                  className={cn(
                    "bg-popover border-border"
                  )}
                >
                  {[12, 13, 14, 15, 16, 18, 20, 24].map((size) => (
                    <SelectItem
                      key={size}
                      value={size.toString()}
                      className="cursor-pointer transition-colors hover:bg-accent focus:bg-accent"
                    >
                      {size}px
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-muted-foreground">
                {t("typography.subheaderSize.title")}
              </Label>
              <Select
                value={globalSettings?.subheaderSize?.toString()}
                onValueChange={(value) =>
                  updateGlobalSettings?.({ subheaderSize: parseInt(value) })
                }
              >
                <motion.div
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                >
                  <SelectTrigger className="border border-input bg-background transition-colors">
                    <SelectValue />
                  </SelectTrigger>
                </motion.div>
                <SelectContent
                  className={cn(
                    "bg-popover border-border"
                  )}
                >
                  {[12, 13, 14, 15, 16, 18, 20, 24].map((size) => (
                    <SelectItem
                      key={size}
                      value={size.toString()}
                      className="cursor-pointer transition-colors hover:bg-accent focus:bg-accent"
                    >
                      {size}px
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </SettingCard>

        {/* 间距设置 */}
        <SettingCard icon={SpaceIcon} title={t("spacing.title")}>
          <div className="space-y-6">
            <div className="space-y-2">
              <Label className="text-muted-foreground">
                {t("spacing.pagePadding.title")}
              </Label>
              <div className="flex items-center gap-4">
                <Slider
                  value={[globalSettings?.pagePadding || 0]}
                  min={0}
                  max={100}
                  step={1}
                  onValueChange={([value]) =>
                    updateGlobalSettings?.({ pagePadding: value })
                  }
                  className="flex-1"
                />
                <div className="flex items-center">
                  <div className="flex h-8 w-20 overflow-hidden rounded-md border border-input">
                    <Input
                      type="number"
                      min={1}
                      max={100}
                      step={1}
                      value={globalSettings?.pagePadding || 0}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                        const value = Number(e.target.value);
                        if (!isNaN(value) && value >= 0 && value <= 100) {
                          updateGlobalSettings?.({ pagePadding: value });
                        }
                      }}
                      className="h-full w-12 border-0 text-center focus-visible:ring-0 focus-visible:ring-offset-0 no-spinner"
                    />
                    <div className="flex flex-col border-l border-input">
                      <button
                        type="button"
                        className="flex h-4 w-8 items-center justify-center border-b border-input bg-transparent text-muted-foreground hover:bg-accent"
                        onClick={() => {
                          const currentValue = globalSettings?.pagePadding || 0;
                          if (currentValue < 100) {
                            updateGlobalSettings?.({
                              pagePadding: currentValue + 1,
                            });
                          }
                        }}
                      >
                        <span className="sr-only">{t("layout.pageMarginIncrease")}</span>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="12"
                          height="12"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="m18 15-6-6-6 6" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        className="flex h-4 w-8 items-center justify-center bg-transparent text-muted-foreground hover:bg-accent"
                        onClick={() => {
                          const currentValue = globalSettings?.pagePadding || 0;
                          if (currentValue > 0) {
                            updateGlobalSettings?.({
                              pagePadding: currentValue - 1,
                            });
                          }
                        }}
                      >
                        <span className="sr-only">{t("layout.pageMarginDecrease")}</span>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="12"
                          height="12"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="m6 9 6 6 6-6" />
                        </svg>
                      </button>
                    </div>
                  </div>
                  <span className="ml-1 text-sm text-muted-foreground">
                    px
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-muted-foreground">
                {t("spacing.sectionSpacing.title")}
              </Label>
              <div className="flex items-center gap-4">
                <Slider
                  value={[globalSettings?.sectionSpacing || 0]}
                  min={1}
                  max={100}
                  step={1}
                  onValueChange={([value]) =>
                    updateGlobalSettings?.({ sectionSpacing: value })
                  }
                  className="flex-1"
                />
                <div className="flex items-center">
                  <div className="flex h-8 w-20 overflow-hidden rounded-md border border-input">
                    <Input
                      type="number"
                      min={1}
                      max={100}
                      step={1}
                      value={globalSettings?.sectionSpacing || 0}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                        const value = Number(e.target.value);
                        if (!isNaN(value) && value >= 1 && value <= 100) {
                          updateGlobalSettings?.({ sectionSpacing: value });
                        }
                      }}
                      className="h-full w-12 border-0 text-center focus-visible:ring-0 focus-visible:ring-offset-0 no-spinner"
                    />
                    <div className="flex flex-col border-l border-input">
                      <button
                        type="button"
                        className="flex h-4 w-8 items-center justify-center border-b border-input bg-transparent text-muted-foreground hover:bg-accent"
                        onClick={() => {
                          const currentValue =
                            globalSettings?.sectionSpacing || 0;
                          if (currentValue < 100) {
                            updateGlobalSettings?.({
                              sectionSpacing: currentValue + 1,
                            });
                          }
                        }}
                      >
                        <span className="sr-only">{t("layout.pageMarginIncrease")}</span>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="12"
                          height="12"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="m18 15-6-6-6 6" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        className="flex h-4 w-8 items-center justify-center bg-transparent text-muted-foreground hover:bg-accent"
                        onClick={() => {
                          const currentValue =
                            globalSettings?.sectionSpacing || 0;
                          if (currentValue > 1) {
                            updateGlobalSettings?.({
                              sectionSpacing: currentValue - 1,
                            });
                          }
                        }}
                      >
                        <span className="sr-only">{t("layout.pageMarginDecrease")}</span>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="12"
                          height="12"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="m6 9 6 6 6-6" />
                        </svg>
                      </button>
                    </div>
                  </div>
                  <span className="ml-1 text-sm text-muted-foreground">
                    px
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-muted-foreground">
                {t("spacing.paragraphSpacing.title")}
              </Label>
              <div className="flex items-center gap-4">
                <Slider
                  value={[globalSettings?.paragraphSpacing || 0]}
                  min={1}
                  max={50}
                  step={1}
                  onValueChange={([value]) =>
                    updateGlobalSettings?.({ paragraphSpacing: value })
                  }
                  className="flex-1"
                />
                <div className="flex items-center">
                  <div className="flex h-8 w-20 overflow-hidden rounded-md border border-input">
                    <Input
                      type="number"
                      min={1}
                      max={100}
                      step={1}
                      value={globalSettings?.paragraphSpacing || 0}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                        const value = Number(e.target.value);
                        if (!isNaN(value) && value >= 1) {
                          updateGlobalSettings?.({ paragraphSpacing: value });
                        }
                      }}
                      className="h-full w-12 border-0 text-center focus-visible:ring-0 focus-visible:ring-offset-0 no-spinner"
                    />
                    <div className="flex flex-col border-l border-input">
                      <button
                        type="button"
                        className="flex h-4 w-8 items-center justify-center border-b border-input bg-transparent text-muted-foreground hover:bg-accent"
                        onClick={() => {
                          const currentValue =
                            globalSettings?.paragraphSpacing || 0;
                          if (currentValue < 100) {
                            updateGlobalSettings?.({
                              paragraphSpacing: currentValue + 1,
                            });
                          }
                        }}
                      >
                        <span className="sr-only">{t("layout.pageMarginIncrease")}</span>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="12"
                          height="12"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="m18 15-6-6-6 6" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        className="flex h-4 w-8 items-center justify-center bg-transparent text-muted-foreground hover:bg-accent"
                        onClick={() => {
                          const currentValue =
                            globalSettings?.paragraphSpacing || 0;
                          if (currentValue > 1) {
                            updateGlobalSettings?.({
                              paragraphSpacing: currentValue - 1,
                            });
                          }
                        }}
                      >
                        <span className="sr-only">{t("layout.pageMarginDecrease")}</span>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="12"
                          height="12"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="m6 9 6 6 6-6" />
                        </svg>
                      </button>
                    </div>
                  </div>
                  <span className="ml-1 text-sm text-muted-foreground">
                    px
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-2 space-y-1.5">
              <Label className="text-xs text-muted-foreground">
                {t("spacing.densityPresets.title")}
              </Label>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => applyDensityPreset("compact")}
                  className="rounded border border-border bg-muted/40 px-2 py-1.5 text-[11px] font-medium text-foreground hover:bg-accent transition-colors"
                >
                  {t("spacing.densityPresets.compact")}
                </button>
                <button
                  type="button"
                  onClick={() => applyDensityPreset("balanced")}
                  className="rounded border border-border bg-muted/40 px-2 py-1.5 text-[11px] font-medium text-foreground hover:bg-accent transition-colors"
                >
                  {t("spacing.densityPresets.balanced")}
                </button>
                <button
                  type="button"
                  onClick={() => applyDensityPreset("spacious")}
                  className="rounded border border-border bg-muted/40 px-2 py-1.5 text-[11px] font-medium text-foreground hover:bg-accent transition-colors"
                >
                  {t("spacing.densityPresets.spacious")}
                </button>
              </div>
            </div>
          </div>
        </SettingCard>

        {/* 模式设置 */}
        <SettingCard icon={Zap} title={t("mode.title")}>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="text-muted-foreground">
                {t("mode.pageSize.title")}
              </Label>
              <Select
                value={normalizePageSize(
                  globalSettings?.pageSize ??
                    (compliance.mode === "us-ats" || compliance.mode === "ca-resume"
                      ? "LETTER"
                      : undefined)
                )}
                onValueChange={(value) =>
                  updateGlobalSettings({
                    pageSize: value as ResumePageSize,
                  })
                }
              >
                <motion.div
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                >
                  <SelectTrigger
                    aria-label={t("mode.pageSize.title")}
                    className="border border-input bg-background transition-colors"
                  >
                    <SelectValue />
                  </SelectTrigger>
                </motion.div>
                <SelectContent className="bg-popover border-border">
                  <SelectItem
                    value="A4"
                    className="cursor-pointer transition-colors hover:bg-accent focus:bg-accent"
                  >
                    {t("mode.pageSize.a4")}
                  </SelectItem>
                  <SelectItem
                    value="LETTER"
                    className="cursor-pointer transition-colors hover:bg-accent focus:bg-accent"
                  >
                    {t("mode.pageSize.letter")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {compliance.available && (
              <div className="space-y-2 rounded-lg border border-border/70 bg-muted p-3">
                <Label className="text-sm font-medium text-foreground">
                  {t("mode.complianceMode.title")}
                </Label>
                <Select
                  value={compliance.mode}
                  onValueChange={(value) =>
                    compliance.setMode(value as RegionalComplianceMode)
                  }
                >
                  <SelectTrigger
                    aria-label={t("mode.complianceMode.title")}
                    className="border border-input bg-background transition-colors"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border">
                    {REGIONAL_COMPLIANCE_MODES.map((modeKey) => (
                      <SelectItem
                        key={modeKey}
                        value={modeKey}
                        className="cursor-pointer transition-colors hover:bg-accent focus:bg-accent"
                      >
                        {t(`mode.complianceMode.options.${modeKey}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {t(`mode.complianceMode.descriptions.${compliance.mode}`)}
                </p>
              </div>
            )}

            <div className="space-y-2">
              <Label className="text-muted-foreground">
                {t("mode.useIconMode.title")}
              </Label>
              <div className="flex items-center gap-4">
                <Switch
                  checked={globalSettings.useIconMode}
                  onCheckedChange={(checked) =>
                    updateGlobalSettings({
                      useIconMode: checked,
                    })
                  }
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-muted-foreground">
                {t("mode.centerSubtitle.title")}
              </Label>
              <div className="flex items-center gap-4">
                <Switch
                  checked={globalSettings.centerSubtitle}
                  onCheckedChange={(checked) =>
                    updateGlobalSettings({
                      centerSubtitle: checked,
                    })
                  }
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-muted-foreground">
                {t("mode.flexibleHeaderLayout.title")}
              </Label>
              <div className="flex items-center gap-4">
                <Switch
                  checked={globalSettings.flexibleHeaderLayout}
                  onCheckedChange={(checked) =>
                    updateGlobalSettings({
                      flexibleHeaderLayout: checked,
                    })
                  }
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-muted-foreground">
                {t("mode.zeroAiMode.title")}
              </Label>
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-muted-foreground">
                  {t("mode.zeroAiMode.description")}
                </span>
                <Switch
                  checked={zeroAiMode}
                  onCheckedChange={setZeroAiMode}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-muted-foreground">
                {t("mode.dateFormat.title")}
              </Label>
              <Select
                value={
                  normalizeDateFormat(globalSettings?.dateFormat) ??
                  (compliance.mode === "us-ats"
                    ? "short-month"
                    : compliance.mode === "de-din" || compliance.mode === "fr-cv"
                      ? "MM/YYYY"
                      : locale === "en"
                        ? "MM/YYYY"
                        : "YYYY/MM")
                }
                onValueChange={(value) =>
                  updateGlobalSettings({
                    dateFormat: value as ResumeDateFormat,
                  })
                }
              >
                <motion.div
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                >
                  <SelectTrigger
                    aria-label={t("mode.dateFormat.title")}
                    className="border border-input bg-background transition-colors"
                  >
                    <SelectValue />
                  </SelectTrigger>
                </motion.div>
                <SelectContent className="bg-popover border-border">
                  {dateFormatOptions.map((option) => (
                    <SelectItem
                      key={option.value}
                      value={option.value}
                      className="cursor-pointer transition-colors hover:bg-accent focus:bg-accent"
                    >
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </SettingCard>
      </div>
    </motion.div>
  );
}
