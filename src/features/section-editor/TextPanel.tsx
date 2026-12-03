import FormField from "@/features/editor/FormField";
import { useResumeStore } from "@/store/useResumeStore";

export default function TextPanel({ sectionId }: { sectionId: string }) {
  const skills = sectionId === "skills";
  const value = useResumeStore(s => s.activeResume?.[skills ? "skillContent" : "selfEvaluationContent"] ?? "");
  const change = useResumeStore(s => skills ? s.updateSkillContent : s.updateSelfEvaluationContent);
  return (
    <div className="rounded-lg border bg-card p-4">
      <FormField type="editor" value={value} onChange={change} placeholder={skills ? "描述你的技能、专长等..." : "描述你的自我评价..."} />
    </div>
  );
}
