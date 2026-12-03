import { motion, Reorder, useDragControls } from "framer-motion";
import { Eye, EyeOff, GripVertical, Layout, Plus, Trash2 } from "lucide-react";
import type { MenuSection } from "@/domain/resume/schema";
import { cn } from "@/shared/utils/formatters";
import { useTranslations } from "@/i18n/LocaleProvider";
import { STANDARD_MODULES } from "@/config/modules";
import SectionIcon from "@/features/common/SectionGlyph";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/design-system/AlertDialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/design-system/Popover";
import { preloadEditorPanel } from "../SectionEditorHost";
import { ControlCard } from "./ControlCard";

interface SectionRowProps {
  section: MenuSection;
  isActive: boolean;
  onSelect: (id: string) => void;
  onToggleVisibility: (id: string) => void;
  onDelete: (section: MenuSection) => void;
}

function DraggableSectionRow({
  section,
  isActive,
  onSelect,
  onToggleVisibility,
  onDelete,
}: SectionRowProps) {
  const dragControls = useDragControls();
  const tCommon = useTranslations("common");

  return (
    <Reorder.Item
      id={section.id}
      value={section}
      dragListener={false}
      dragControls={dragControls}
      className={cn(
        "group flex overflow-hidden rounded-lg border border-border bg-card transition-colors hover:border-primary/50",
        isActive && "border-primary text-primary ring-1 ring-primary",
      )}
      whileHover={{ scale: 1.01 }}
      whileDrag={{ scale: 1.02 }}
    >
      <div
        onPointerDown={(e) => dragControls.start(e)}
        className="flex w-8 shrink-0 cursor-grab touch-none items-center justify-center border-border hover:bg-muted/50"
      >
        <GripVertical className="h-4 w-4 text-muted-foreground transition-transform group-hover:scale-110" />
      </div>

      <div
        className="flex flex-1 cursor-pointer select-none items-center space-x-3 p-3"
        onPointerEnter={() => preloadEditorPanel(section.id)}
        onFocus={() => preloadEditorPanel(section.id)}
        onClick={() => onSelect(section.id)}
      >
        <div className="flex flex-1 items-center">
          <span className="mr-2 text-lg text-muted-foreground transition-colors group-hover:text-foreground">
            <SectionIcon icon={section.icon} />
          </span>
          <span className="flex-1 text-sm">{section.title}</span>

          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={(e) => {
              e.stopPropagation();
              onToggleVisibility(section.id);
            }}
            className="mr-2 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            {section.enabled ? (
              <Eye className="h-4 w-4 text-primary" />
            ) : (
              <EyeOff className="h-4 w-4" />
            )}
          </motion.button>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={(e) => e.stopPropagation()}
                className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="h-4 w-4 text-red-400" />
              </motion.button>
            </AlertDialogTrigger>
            <AlertDialogContent onClick={(e) => e.stopPropagation()}>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {tCommon("delete")} {section.title}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {tCommon("deleteModuleConfirm")}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel onClick={(e) => e.stopPropagation()}>
                  {tCommon("cancel")}
                </AlertDialogCancel>
                <AlertDialogAction
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(section);
                  }}
                  className="border-0 bg-gradient-to-r from-rose-500 to-orange-400 text-white shadow-sm hover:from-rose-600 hover:to-orange-500"
                >
                  {tCommon("confirm")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </Reorder.Item>
  );
}

export interface SectionOrderPanelProps {
  menuSections: MenuSection[];
  activeSection: string;
  availableSectionIds: string[];
  customData: Record<string, unknown>;
  onSelectSection: (id: string) => void;
  onToggleVisibility: (id: string) => void;
  onUpdateSections: (sections: MenuSection[]) => void;
  onReorderSections: (sections: MenuSection[]) => void;
  onRemoveCustomData: (id: string) => void;
  onCreateCustomSection: (section: MenuSection) => void;
  onSectionCreated?: () => void;
}

function nextCustomSectionId(
  sections: MenuSection[],
  customData: Record<string, unknown>,
): string {
  const occupied = new Set([
    ...sections.map((s) => s.id),
    ...Object.keys(customData),
  ]);
  let seq = 1;
  while (occupied.has(`custom-${seq}`)) seq += 1;
  return `custom-${seq}`;
}

export function SectionOrderPanel({
  menuSections,
  activeSection,
  availableSectionIds,
  customData,
  onSelectSection,
  onToggleVisibility,
  onUpdateSections,
  onReorderSections,
  onRemoveCustomData,
  onCreateCustomSection,
  onSectionCreated,
}: SectionOrderPanelProps) {
  const t = useTranslations("workbench.sidePanel");

  const basicSection = menuSections.find((s) => s.id === "basic");
  const draggableSections = menuSections.filter((s) => s.id !== "basic");
  const existingIds = new Set(menuSections.map((s) => s.id));
  const addableStandardModules = availableSectionIds
    .map((id) => STANDARD_MODULES[id])
    .filter((mod) => Boolean(mod) && !existingIds.has(mod.id));

  const handleDeleteSection = (target: MenuSection) => {
    const remaining = menuSections.filter((s) => s.id !== target.id);
    const idx = menuSections.findIndex((s) => s.id === target.id);
    const fallback = menuSections[idx - 1] ?? remaining[0];
    onUpdateSections(remaining);
    if (target.id.startsWith("custom")) {
      onRemoveCustomData(target.id);
    }
    if (fallback) {
      onSelectSection(fallback.id);
    }
  };

  const handleAddCustom = () => {
    const id = nextCustomSectionId(menuSections, customData);
    onCreateCustomSection({
      id,
      title: id,
      icon: "➕",
      enabled: true,
      order: menuSections.length,
    });
    onSectionCreated?.();
  };

  return (
    <ControlCard icon={Layout} title={t("layout.title")}>
      <div className="space-y-4 rounded-lg dark:bg-card/30">
        {basicSection && (
          <div
            className={cn(
              "group mb-2 rounded-lg border border-border bg-card transition-colors hover:border-primary/50",
              activeSection === basicSection.id &&
                "border-primary text-primary ring-1 ring-primary",
            )}
            onClick={() => onSelectSection(basicSection.id)}
          >
            <div className="flex items-center space-x-3 p-3 pl-[32px]">
              <span className="ml-[12px] text-lg text-muted-foreground transition-colors group-hover:text-foreground">
                <SectionIcon icon={basicSection.icon} />
              </span>
              <span className="flex-1 cursor-pointer text-sm">
                {basicSection.title}
              </span>
            </div>
          </div>
        )}

        <Reorder.Group
          axis="y"
          values={draggableSections}
          onReorder={(reordered) => {
            onReorderSections([
              ...menuSections.filter((s) => s.id === "basic"),
              ...reordered,
            ]);
          }}
          className="space-y-2"
        >
          {draggableSections.map((sec) => (
            <DraggableSectionRow
              key={sec.id}
              section={sec}
              isActive={activeSection === sec.id}
              onSelect={onSelectSection}
              onToggleVisibility={onToggleVisibility}
              onDelete={handleDeleteSection}
            />
          ))}
        </Reorder.Group>
      </div>

      <div className="space-y-2 py-4">
        <Popover>
          <PopoverTrigger asChild>
            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.9 }}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-primary/20 bg-primary/5 px-3 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/10"
            >
              <Plus className="h-4 w-4" />
              {t("layout.addCustomSection")}
            </motion.button>
          </PopoverTrigger>
          <PopoverContent
            className="w-[var(--radix-popover-trigger-width)] p-1"
            align="center"
          >
            <div className="flex flex-col gap-1">
              {addableStandardModules.map((mod) => (
                <button
                  key={mod.id}
                  onClick={() => {
                    onUpdateSections([
                      ...menuSections,
                      {
                        id: mod.id,
                        title: t(`layout.standardSections.${mod.titleKey}`),
                        icon: mod.icon,
                        enabled: true,
                        order: menuSections.length,
                      },
                    ]);
                    onSelectSection(mod.id);
                    onSectionCreated?.();
                  }}
                  className="flex items-center gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-accent"
                >
                  <span className="text-lg">
                    <SectionIcon icon={mod.icon} />
                  </span>
                  <span>{t(`layout.standardSections.${mod.titleKey}`)}</span>
                </button>
              ))}

              {addableStandardModules.length > 0 && (
                <div className="my-1 h-px bg-border" />
              )}

              <button
                onClick={handleAddCustom}
                className="flex items-center gap-2 rounded-md px-3 py-2 text-left text-sm italic text-muted-foreground transition-colors hover:bg-accent"
              >
                <Plus className="h-4 w-4" />
                {t("layout.addCustomSectionOption")}
              </button>
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </ControlCard>
  );
}
