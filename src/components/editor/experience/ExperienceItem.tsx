import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  AnimatePresence,
  motion,
  Reorder,
  useDragControls,
} from "framer-motion";
import { ChevronDown, Eye, EyeOff, GripVertical, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import Field from "../Field";
import { Experience } from "@/types/resume";
import ThemeModal from "@/components/shared/ThemeModal";
import { useResumeStore } from "@/store/useResumeStore";
import { useLocale, useTranslations } from "@/i18n/compat/client";
import LogoSelector from "@/components/shared/LogoSelector";
import { resolveComplianceMode } from "@/lib/regionalCompliance";
import { formatTagsInput, parseTagsInput } from "@/utils/masterResume";

interface ProjectEditorProps {
  experience: Experience;
  onSave: (experience: Experience) => void;
  onDelete: () => void;
  onCancel: () => void;
}

const ProjectEditor: React.FC<ProjectEditorProps> = ({
  experience,
  onSave,
}) => {
  const t = useTranslations("workbench.experienceItem");
  const tJp = useTranslations("jpTools.experienceLabels");
  const locale = useLocale();
  const activeResume = useResumeStore((state) => state.activeResume);
  const isJapaneseMode =
    resolveComplianceMode(activeResume, locale) === "jp-jis" || locale === "ja";

  const formattedTags = formatTagsInput(experience.tags);
  const [tagsDraft, setTagsDraft] = useState(formattedTags);

  useEffect(() => {
    setTagsDraft(formattedTags);
  }, [experience.id, formattedTags]);

  const commitTagsDraft = useCallback(() => {
    const parsed = parseTagsInput(tagsDraft);
    const normalized = formatTagsInput(parsed);
    setTagsDraft(normalized);
    if (normalized !== formattedTags) {
      onSave({
        ...experience,
        tags: parsed,
      });
    }
  }, [experience, formattedTags, onSave, tagsDraft]);

  const handleChange = (field: keyof Experience, value: string) => {
    onSave({
      ...experience,
      [field]: value,
    });
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-5">
        <div className="grid grid-cols-2 gap-4">
          <Field
            label={t("labels.company")}
            value={experience.company}
            onChange={(value) => handleChange("company", value)}
            placeholder={t("placeholders.company")}
          />
          <Field
            label={t("labels.position")}
            value={experience.position}
            onChange={(value) => handleChange("position", value)}
            placeholder={t("placeholders.position")}
          />
        </div>
        <div className="bg-card rounded-xl p-3 border border-border">
          <LogoSelector
            logo={experience.logo}
            config={experience.logoConfig}
            onLogoChange={(logo, config) => {
              onSave({
                ...experience,
                logo: logo || "",
                logoConfig: config,
              });
            }}
            onConfigChange={(config) => {
              onSave({
                ...experience,
                logoConfig: config,
              });
            }}
          />
        </div>
        <Field
          label={t("labels.date")}
          value={experience.date}
          onChange={(value) => handleChange("date", value)}
          type="date-range"
          placeholder={t("placeholders.date")}
          showPresentSwitch={true}
        />

        {isJapaneseMode && (
          <div className="space-y-3 rounded-lg border border-border/70 bg-muted/20 p-3">
            <div className="text-xs font-semibold text-foreground">
              {tJp("heading")}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field
                label={tJp("entryLabel")}
                value={experience.entryLabel ?? ""}
                onChange={(value) => handleChange("entryLabel", value)}
                placeholder={tJp("entryPlaceholder")}
              />
              <Field
                label={tJp("exitLabel")}
                value={experience.exitLabel ?? ""}
                onChange={(value) => handleChange("exitLabel", value)}
                placeholder={tJp("exitPlaceholder")}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field
                label={tJp("employmentType")}
                value={experience.employmentType ?? ""}
                onChange={(value) => handleChange("employmentType", value)}
                placeholder={tJp("employmentTypePlaceholder")}
              />
              <Field
                label={tJp("employees")}
                value={experience.companyEmployees ?? ""}
                onChange={(value) => handleChange("companyEmployees", value)}
                placeholder={tJp("employeesPlaceholder")}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field
                label={tJp("business")}
                value={experience.companyBusiness ?? ""}
                onChange={(value) => handleChange("companyBusiness", value)}
                placeholder={tJp("businessPlaceholder")}
              />
              <Field
                label={tJp("capital")}
                value={experience.companyCapital ?? ""}
                onChange={(value) => handleChange("companyCapital", value)}
                placeholder={tJp("capitalPlaceholder")}
              />
            </div>
            <Field
              label={tJp("techStack")}
              value={experience.techStack ?? ""}
              onChange={(value) => handleChange("techStack", value)}
              placeholder={tJp("techStackPlaceholder")}
            />
          </div>
        )}
        <div
          onBlur={commitTagsDraft}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) {
              e.preventDefault();
              commitTagsDraft();
            }
          }}
        >
          <Field
            label={t("labels.tags")}
            value={tagsDraft}
            onChange={setTagsDraft}
            placeholder={t("placeholders.tags")}
          />
        </div>
        <Field
          label={t("labels.details")}
          value={experience.details}
          onChange={(value) => handleChange("details", value)}
          type="editor"
          placeholder={t("placeholders.details")}
        />
      </div>
    </div>
  );
};

const ExperienceItem = ({ experience }: { experience: Experience }) => {
  const t = useTranslations("workbench.experienceItem");
  const dragControls = useDragControls();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const updateExperience = useResumeStore((state) => state.updateExperience);
  const deleteExperience = useResumeStore((state) => state.deleteExperience);
  const [isUpdating, setIsUpdating] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const handleVisibilityToggle = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();

      if (isUpdating) return;

      setIsUpdating(true);
      setTimeout(() => {
        updateExperience({
          ...experience,
          hiddenByTag: undefined,
          visible: experience.visible === false,
        });
        setIsUpdating(false);
      }, 10);
    },
    [experience, updateExperience, isUpdating]
  );

  return (
    <Reorder.Item
      id={experience.id}
      value={experience}
      dragListener={false}
      dragControls={dragControls}
      className={cn(
        "rounded-lg border overflow-hidden flex group",
        "bg-card hover:border-primary/20",
        "border-border"
      )}
    >
      <div
        onPointerDown={(event) => {
          if (expandedId === experience.id) return;
          dragControls.start(event);
        }}
        className={cn(
          "w-12 flex items-center justify-center border-r shrink-0 touch-none",
          "border-border",
          expandedId === experience.id
            ? "cursor-not-allowed"
            : "cursor-grab hover:bg-muted/50"
        )}
      >
        <GripVertical
          className={cn(
            "w-4 h-4",
            "text-muted-foreground",
            expandedId === experience.id && "opacity-50",
            "transform transition-transform group-hover:scale-110"
          )}
        />
      </div>

      <div className="flex-1 min-w-0">
        <div
          className={cn(
            "px-4 py-4 flex items-center justify-between",
            expandedId === experience.id && "bg-muted",
            "cursor-pointer select-none"
          )}
          onClick={(e) => {
            if (expandedId === experience.id) {
              setExpandedId(null);
            } else {
              setExpandedId(experience.id);
            }
          }}
        >
          <div className="flex-1 min-w-0">
            <h3
              className={cn(
                "font-medium truncate",
                "text-foreground"
              )}
            >
              {experience.company || t("untitled")}
            </h3>
          </div>
          <div className="flex items-center gap-2 ml-4 shrink-0">
            <Button
              variant="ghost"
              size="sm"
              disabled={isUpdating}
              className={cn(
                "text-sm",
                experience.visible
                  ? "hover:bg-gray-100 text-gray-500 dark:hover:bg-secondary dark:text-muted-foreground"
                  : "hover:bg-gray-100 text-gray-400 dark:hover:bg-secondary dark:text-muted-foreground"
              )}
              onClick={handleVisibilityToggle}
            >
              {experience.visible ? (
                <Eye className="w-4 h-4 text-primary" />
              ) : (
                <EyeOff className="w-4 h-4" />
              )}
            </Button>

            <Button
              variant="ghost"
              size="sm"
              className={cn(
                "text-sm",
                "hover:bg-destructive-soft text-destructive-text"
              )}
              onClick={(e) => {
                e.stopPropagation();
                setDeleteDialogOpen(true);
              }}
            >
              <Trash2 className="w-4 h-4" />
            </Button>
            <ThemeModal
              isOpen={deleteDialogOpen}
              title={experience.company}
              onClose={() => setDeleteDialogOpen(false)}
              onConfirm={() => {
                deleteExperience(experience.id);
                setExpandedId(null);
                setDeleteDialogOpen(false);
              }}
            />

            <motion.div
              initial={false}
              animate={{
                rotate: expandedId === experience.id ? 180 : 0,
              }}
            >
              <ChevronDown
                className={cn("w-5 h-5", "text-muted-foreground")}
              />
            </motion.div>
          </div>
        </div>
        <AnimatePresence>
          {expandedId === experience.id && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div
                className={cn(
                  "px-4 pb-4 space-y-4",
                  "border-border"
                )}
                onClick={(e) => e.stopPropagation()}
              >
                <div
                  className={cn(
                    "h-px w-full",
                    "bg-border"
                  )}
                />
                <ProjectEditor
                  experience={experience}
                  onSave={updateExperience}
                  onDelete={() => {
                    deleteExperience(experience.id);
                    setExpandedId(null);
                  }}
                  onCancel={() => setExpandedId(null)}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Reorder.Item>
  );
};

export default ExperienceItem;
