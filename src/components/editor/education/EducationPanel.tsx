import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { useResumeStore } from "@/store/useResumeStore";
import { Reorder } from "framer-motion";
import { Calculator, PlusCircle } from "lucide-react";
import { useLocale, useTranslations } from "@/i18n/compat/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import EducationItem from "./EducationItem";
import { Education } from "@/types/resume";
import { generateUUID } from "@/utils/uuid";
import { resolveComplianceMode } from "@/lib/regionalCompliance";
import {
  calculateJapaneseEducationTimeline,
  type JpEducationLevel,
} from "@/lib/jpHelpers";

const EducationPanel = () => {
  const t = useTranslations("workbench.educationPanel");
  const tJp = useTranslations("jpTools.gakureki");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const activeResume = useResumeStore((state) => state.activeResume);
  const education = activeResume?.education || [];
  const updateEducation = useResumeStore((state) => state.updateEducation);
  const updateEducationBatch = useResumeStore(
    (state) => state.updateEducationBatch
  );
  const complianceMode = resolveComplianceMode(activeResume, locale);
  const isJapaneseMode = complianceMode === "jp-jis" || locale === "ja";

  const [showAutoCalc, setShowAutoCalc] = useState(false);
  const [birthDate, setBirthDate] = useState(
    activeResume?.basic?.birthDate || "1998-04-15"
  );
  const [finalLevel, setFinalLevel] = useState<JpEducationLevel>("university4");
  const [roninYears, setRoninYears] = useState(0);
  const [repeatYears, setRepeatYears] = useState(0);
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);

  const tJpWithFallback = (
    key: string,
    fallback: string,
    values?: Record<string, string | number>
  ) => (tJp.raw(key) != null ? tJp(key, values) : fallback);

  useEffect(() => {
    setBirthDate(activeResume?.basic?.birthDate || "1998-04-15");
    setConfirmOverwrite(false);
  }, [activeResume?.id, activeResume?.basic?.birthDate]);

  const handleCreateProject = () => {
    const newEducation: Education = {
      id: generateUUID(),
      school: t("defaultProject.school"),
      major: t("defaultProject.major"),
      degree: t("defaultProject.degree"),
      startDate: isJapaneseMode ? "2018-04" : "2015-09-01",
      endDate: isJapaneseMode ? "2022-03" : "2019-06-30",
      description: "",
      visible: true,
    };
    updateEducation(newEducation);
  };

  const handleAutoGenerateEducation = (confirmed = false) => {
    const events = calculateJapaneseEducationTimeline(birthDate, {
      finalLevel,
      roninYears,
      repeatYears,
    });
    if (events.length === 0) {
      toast.error(tJp("invalidBirthDate"));
      return;
    }
    if (education.length > 0 && !confirmed) {
      setConfirmOverwrite(true);
      return;
    }
    const nextList: Education[] = events.map((ev) => ({
      id: generateUUID(),
      school: ev.defaultSchoolPlaceholder,
      major: "",
      degree: "",
      startDate: ev.startDate,
      endDate: ev.endDate,
      entryLabel: ev.entryLabel,
      exitLabel: ev.exitLabel,
      description: "",
      visible: true,
    }));
    updateEducationBatch(nextList);
    setConfirmOverwrite(false);
    setShowAutoCalc(false);
    toast.success(tJp("applied", { count: nextList.length }));
  };

  return (
    <div
      className={cn(
        "space-y-4 px-4 py-4 rounded-lg",
        "dark:bg-card/30"
      )}
    >
      {isJapaneseMode && (
        <div className="rounded-xl border border-border bg-card p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Calculator className="w-3.5 h-3.5 text-primary" />
              {tJp("title")}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-7 px-2.5 text-xs"
              onClick={() => {
                setConfirmOverwrite(false);
                setShowAutoCalc((prev) => !prev);
              }}
            >
              {showAutoCalc ? tJp("close") : tJp("open")}
            </Button>
          </div>
          {showAutoCalc && (
            <div className="space-y-2.5 pt-1 border-t border-border/60">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="space-y-1 min-w-0">
                  <label className="text-[11px] text-muted-foreground">
                    {tJp("birthDateLabel")}
                  </label>
                  <Input
                    type="date"
                    value={birthDate}
                    className="h-8 text-xs w-full min-w-0"
                    onChange={(e) => setBirthDate(e.target.value)}
                  />
                </div>
                <div className="space-y-1 min-w-0">
                  <label className="text-[11px] text-muted-foreground">
                    {tJp("finalLevelLabel")}
                  </label>
                  <Select
                    value={finalLevel}
                    onValueChange={(v) => setFinalLevel(v as JpEducationLevel)}
                  >
                    <SelectTrigger className="h-8 text-xs bg-background w-full min-w-0">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="highschool" className="text-xs">
                        {tJp("levels.highschool")}
                      </SelectItem>
                      <SelectItem value="vocational2" className="text-xs">
                        {tJp("levels.vocational2")}
                      </SelectItem>
                      <SelectItem value="juniorCollege2" className="text-xs">
                        {tJp("levels.juniorCollege2")}
                      </SelectItem>
                      <SelectItem value="university4" className="text-xs">
                        {tJp("levels.university4")}
                      </SelectItem>
                      <SelectItem value="master2" className="text-xs">
                        {tJp("levels.master2")}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] text-muted-foreground">
                    {tJp("roninLabel")}
                  </label>
                  <Input
                    type="number"
                    min={0}
                    max={5}
                    value={roninYears}
                    className="h-8 text-xs"
                    onChange={(e) => setRoninYears(Number(e.target.value) || 0)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-muted-foreground">
                    {tJp("repeatLabel")}
                  </label>
                  <Input
                    type="number"
                    min={0}
                    max={5}
                    value={repeatYears}
                    className="h-8 text-xs"
                    onChange={(e) => setRepeatYears(Number(e.target.value) || 0)}
                  />
                </div>
              </div>
              {confirmOverwrite ? (
                <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 space-y-2">
                  <p className="text-[11px] text-amber-900 dark:text-amber-200 leading-relaxed">
                    {tJpWithFallback(
                      "overwriteConfirmMessage",
                      `This will replace your existing ${education.length} education entries. Continue?`,
                      { count: education.length }
                    )}
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      className="flex-1 h-7 text-xs"
                      onClick={() => handleAutoGenerateEducation(true)}
                    >
                      {tJpWithFallback(
                        "overwriteConfirmAction",
                        "Replace Existing Entries"
                      )}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs"
                      onClick={() => setConfirmOverwrite(false)}
                    >
                      {tCommon("cancel")}
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  className="w-full h-8 text-xs"
                  onClick={() => handleAutoGenerateEducation(false)}
                >
                  {tJp("applyButton")}
                </Button>
              )}
            </div>
          )}
        </div>
      )}

      <Reorder.Group
        axis="y"
        values={education}
        onReorder={(newOrder) => {
          updateEducationBatch(newOrder);
        }}
        className="space-y-3"
      >
        {(education || []).map((edu) => (
          <EducationItem key={edu.id} education={edu} />
        ))}

        <Button onClick={handleCreateProject} className="w-full">
          <PlusCircle className="w-4 h-4 mr-2" />
          {t("addButton")}
        </Button>
      </Reorder.Group>
    </div>
  );
};

export default EducationPanel;
