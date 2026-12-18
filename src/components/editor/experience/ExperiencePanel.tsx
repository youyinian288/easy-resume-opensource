import { cn } from "@/lib/utils";
import { Reorder } from "framer-motion";
import { PlusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslations } from "@/i18n/compat/client";
import ExperienceItem from "./ExperienceItem";
import { Experience } from "@/types/resume";
import { useResumeStore } from "@/store/useResumeStore";
import { generateUUID } from "@/utils/uuid";

const ExperiencePanel = () => {
  const t = useTranslations("workbench.experiencePanel");
  const experience = useResumeStore(
    (state) => state.activeResume?.experience || []
  );
  const updateExperience = useResumeStore((state) => state.updateExperience);
  const updateExperienceBatch = useResumeStore(
    (state) => state.updateExperienceBatch
  );
  const handleCreateProject = () => {
    const newProject: Experience = {
      id: generateUUID(),
      company: t("defaultProject.company"),
      position: t("defaultProject.position"),
      date: t("defaultProject.date"),
      details: t("defaultProject.details"),
      visible: true,
    };
    updateExperience(newProject);
  };

  const handleCreateCareerBreak = () => {
    const careerBreak: Experience = {
      id: generateUUID(),
      company: t("careerBreakDefaults.title"),
      position: t("careerBreakDefaults.subtitle"),
      date: t("careerBreakDefaults.date"),
      details: t("careerBreakDefaults.details"),
      visible: true,
      entryType: "career-break",
    };
    updateExperience(careerBreak);
  };

  return (
    <div
      className={cn(
        "space-y-4 px-4 py-4 rounded-lg",
        "bg-card border-border"
      )}
    >
      <Reorder.Group
        axis="y"
        values={experience}
        onReorder={(newOrder) => {
          updateExperienceBatch(newOrder);
        }}
        className="space-y-3"
      >
        {experience.map((item) => (
          <ExperienceItem key={item.id} experience={item}></ExperienceItem>
        ))}

        <div className="flex flex-col gap-2">
          <Button onClick={handleCreateProject} className="w-full">
            <PlusCircle className="w-4 h-4 mr-2 shrink-0" />
            {t("addButton")}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={handleCreateCareerBreak}
            className="w-full"
          >
            <PlusCircle className="w-4 h-4 mr-2 shrink-0" />
            {t("addCareerBreakButton")}
          </Button>
        </div>
      </Reorder.Group>
    </div>
  );
};

export default ExperiencePanel;
