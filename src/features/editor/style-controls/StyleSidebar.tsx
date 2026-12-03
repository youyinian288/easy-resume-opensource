import { motion } from "framer-motion";
import { useShallow } from "zustand/react/shallow";
import { THEME_COLORS } from "@/domain/resume/schema";
import { DEFAULT_TEMPLATES } from "@/features/resume-renderer/catalog";
import { useResumeStore } from "@/store/useResumeStore";
import { SectionOrderPanel } from "./SectionOrderPanel";
import { ModeSettingsCard, ThemeColorCard } from "./ThemeAndModeCard";
import { TypographyCard } from "./TypographyCard";
import { SpacingAndPageCard } from "./SpacingAndPageCard";

export interface StyleSidebarProps {
  onSelectSection?: () => void;
  onSectionCreated?: () => void;
}

export function StyleSidebar({
  onSectionCreated,
  onSelectSection,
}: StyleSidebarProps = {}) {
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
    useShallow((s) => ({
      menuSections: s.activeResume?.menuSections,
      globalSettings: s.activeResume?.globalSettings,
      activeSection: s.activeResume?.activeSection,
      customData: s.activeResume?.customData,
      templateId: s.activeResume?.templateId,
      setActiveSection: s.setActiveSection,
      toggleSectionVisibility: s.toggleSectionVisibility,
      updateGlobalSettings: s.updateGlobalSettings,
      updateMenuSections: s.updateMenuSections,
      setThemeColor: s.setThemeColor,
      reorderSections: s.reorderSections,
      createCustomSection: s.createCustomSection,
      removeCustomData: s.removeCustomData,
    })),
  );

  const template =
    DEFAULT_TEMPLATES.find((tpl) => tpl.id === templateId) ??
    DEFAULT_TEMPLATES[0];

  const themeColor = globalSettings.themeColor ?? THEME_COLORS[0];

  return (
    <motion.div
      className="w-[80] overflow-y-auto border-border bg-background"
      initial={{ x: -100, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
    >
      <div className="space-y-4 p-4">
        <SectionOrderPanel
          menuSections={menuSections}
          activeSection={activeSection || ""}
          availableSectionIds={template?.availableSections ?? []}
          customData={customData}
          onSelectSection={(id) => {
            setActiveSection(id);
            onSelectSection?.();
          }}
          onToggleVisibility={toggleSectionVisibility}
          onUpdateSections={updateMenuSections}
          onReorderSections={reorderSections}
          onRemoveCustomData={removeCustomData}
          onCreateCustomSection={createCustomSection}
          onSectionCreated={onSectionCreated}
        />

        <ThemeColorCard
          themeColor={themeColor}
          onSelectColor={setThemeColor}
        />

        <TypographyCard
          globalSettings={globalSettings}
          onUpdateSettings={updateGlobalSettings}
        />

        <SpacingAndPageCard
          globalSettings={globalSettings}
          onUpdateSettings={updateGlobalSettings}
        />

        <ModeSettingsCard
          globalSettings={globalSettings}
          onUpdateSettings={updateGlobalSettings}
        />
      </div>
    </motion.div>
  );
}

export { StyleSidebar as SidePanel };
