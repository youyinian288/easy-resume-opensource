import React from "react";
import { Eye, EyeOff, Languages, PlusCircle, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "@/i18n/compat/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCefrLevelLabel } from "@/lib/regionalCompliance";
import { useResumeStore } from "@/store/useResumeStore";
import { CEFR_LEVELS, type CefrLevel, type LanguageSkill } from "@/types/resume";
import { generateUUID } from "@/utils/uuid";

export const LanguageSkillsCard: React.FC = () => {
  const t = useTranslations("workbench.basicPanel.languages");
  const locale = useLocale();
  const languages = useResumeStore(
    (state) => state.activeResume?.languages ?? []
  );
  const updateLanguages = useResumeStore((state) => state.updateLanguages);

  const handleAdd = () => {
    const next: LanguageSkill[] = [
      ...languages,
      {
        id: generateUUID(),
        name: "",
        level: "B2",
        note: "",
        visible: true,
      },
    ];
    updateLanguages(next);
  };

  const handleUpdate = (id: string, patch: Partial<LanguageSkill>) => {
    updateLanguages(
      languages.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const handleDelete = (id: string) => {
    updateLanguages(languages.filter((item) => item.id !== id));
  };

  return (
    <div className="bg-card rounded-xl p-3.5 border border-border space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Languages className="w-4 h-4 text-primary shrink-0" />
          <h3 className="text-sm font-medium text-foreground">{t("title")}</h3>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-7 px-2.5 text-xs gap-1"
          onClick={handleAdd}
        >
          <PlusCircle className="w-3.5 h-3.5" />
          {t("addButton")}
        </Button>
      </div>

      <p className="text-xs text-muted-foreground leading-relaxed">
        {t("description")}
      </p>

      {languages.length > 0 && (
        <div className="space-y-2.5">
          {languages.map((lang) => (
            <div
              key={lang.id}
              className="rounded-lg border border-border/80 bg-background/60 p-2.5 space-y-2"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Input
                  value={lang.name}
                  placeholder={t("namePlaceholder")}
                  className="flex-1 min-w-0 h-8 text-xs"
                  onChange={(e) =>
                    handleUpdate(lang.id, { name: e.target.value })
                  }
                />
                <Select
                  value={lang.level}
                  onValueChange={(value) =>
                    handleUpdate(lang.id, { level: value as CefrLevel })
                  }
                >
                  <SelectTrigger className="w-[106px] shrink-0 min-w-0 h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CEFR_LEVELS.map((lvl) => (
                      <SelectItem key={lvl} value={lvl} className="text-xs">
                        {formatCefrLevelLabel(lvl, locale)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 shrink-0"
                  onClick={() =>
                    handleUpdate(lang.id, { visible: lang.visible === false })
                  }
                >
                  {lang.visible === false ? (
                    <EyeOff className="w-3.5 h-3.5 text-muted-foreground" />
                  ) : (
                    <Eye className="w-3.5 h-3.5 text-primary" />
                  )}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 shrink-0 text-destructive hover:text-destructive"
                  onClick={() => handleDelete(lang.id)}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
              <Input
                value={lang.note ?? ""}
                placeholder={t("notePlaceholder")}
                className="h-8 text-xs"
                onChange={(e) =>
                  handleUpdate(lang.id, { note: e.target.value })
                }
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default LanguageSkillsCard;
