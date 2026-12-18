import { useTranslations } from "@/i18n/compat/client";
import { useResumeStore } from "@/store/useResumeStore";
import { cn } from "@/lib/utils";
import Field from "../Field";
import LanguageSkillsCard from "../shared/LanguageSkillsCard";

const SkillPanel = () => {
  const t = useTranslations("workbench.skillPanel");
  const skillContent = useResumeStore(
    (state) => state.activeResume?.skillContent
  );
  const updateSkillContent = useResumeStore(
    (state) => state.updateSkillContent
  );
  const handleChange = (value: string) => {
    updateSkillContent(value);
  };

  return (
    <div className="space-y-4">
      <div
        className={cn(
          "rounded-lg border p-4",
          "bg-card",
          "border-border"
        )}
      >
        <Field
          value={skillContent ?? ""}
          onChange={handleChange}
          type="editor"
          placeholder={t("placeholder")}
        />
      </div>
      <LanguageSkillsCard />
    </div>
  );
};

export default SkillPanel;
