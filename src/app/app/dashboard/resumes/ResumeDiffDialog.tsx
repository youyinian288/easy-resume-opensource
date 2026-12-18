import React, { useMemo, useState } from "react";
import { GitCompareArrows } from "lucide-react";
import { useTranslations } from "@/i18n/compat/client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { extractResumeRawLinearText } from "@/lib/atsAudit";
import type { ResumeData } from "@/types/resume";
import { computeDocumentDiff } from "@/utils/aiDiff";

interface ResumeDiffDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  resumes: ResumeData[];
  initialBaseId?: string;
  initialTargetId?: string;
}

function resolveValidDiffIds(
  resumes: ResumeData[],
  preferredBaseId?: string,
  preferredTargetId?: string
): { baseId: string; targetId: string } {
  const hasId = (id?: string): id is string =>
    Boolean(id) && resumes.some((r) => r.id === id);

  const targetId = hasId(preferredTargetId)
    ? preferredTargetId
    : resumes[0]?.id ?? "";

  const baseId = hasId(preferredBaseId)
    ? preferredBaseId
    : resumes.find((r) => r.id !== targetId)?.id ?? resumes[0]?.id ?? "";

  return { baseId, targetId };
}

export const ResumeDiffDialog: React.FC<ResumeDiffDialogProps> = ({
  open,
  onOpenChange,
  resumes,
  initialBaseId,
  initialTargetId,
}) => {
  const t = useTranslations("dashboard.resumes.diffDialog");
  const initialIds = resolveValidDiffIds(resumes, initialBaseId, initialTargetId);
  const [baseId, setBaseId] = useState<string>(initialIds.baseId);
  const [targetId, setTargetId] = useState<string>(initialIds.targetId);
  const resumesRef = React.useRef(resumes);
  resumesRef.current = resumes;

  React.useEffect(() => {
    if (!open) return;
    const next = resolveValidDiffIds(
      resumesRef.current,
      initialBaseId,
      initialTargetId
    );
    setBaseId(next.baseId);
    setTargetId(next.targetId);
  }, [open, initialBaseId, initialTargetId]);

  const baseResume = resumes.find((r) => r.id === baseId) ?? resumes[0];
  const targetResume = resumes.find((r) => r.id === targetId) ?? resumes[0];

  const diffTokens = useMemo(() => {
    if (!baseResume || !targetResume) return [];
    const baseText = extractResumeRawLinearText(baseResume);
    const targetText = extractResumeRawLinearText(targetResume);
    return computeDocumentDiff(baseText, targetText);
  }, [baseResume, targetResume]);

  const stats = useMemo(() => {
    let added = 0;
    let removed = 0;
    for (const tok of diffTokens) {
      if (tok.type === "added" && tok.text.trim()) added += 1;
      if (tok.type === "removed" && tok.text.trim()) removed += 1;
    }
    return { added, removed };
  }, [diffTokens]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[88dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <GitCompareArrows className="h-5 w-5 text-primary" />
            <span>{t("title")}</span>
          </DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">{t("baseLabel")}</Label>
            <Select value={baseResume?.id ?? ""} onValueChange={setBaseId}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {resumes.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.title || r.basic.name || r.id.slice(0, 8)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">{t("targetLabel")}</Label>
            <Select value={targetResume?.id ?? ""} onValueChange={setTargetId}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {resumes.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.title || r.basic.name || r.id.slice(0, 8)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs pt-1">
          <span className="rounded-full bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-0.5 font-medium text-emerald-700 dark:text-emerald-300">
            +{stats.added} {t("addedLabel")}
          </span>
          <span className="rounded-full bg-red-500/10 border border-red-500/30 px-2.5 py-0.5 font-medium text-red-700 dark:text-red-300">
            -{stats.removed} {t("removedLabel")}
          </span>
          {targetResume?.targetCompany && (
            <span className="text-muted-foreground">
              {targetResume.targetRole ? `${targetResume.targetRole} @ ` : ""}
              {targetResume.targetCompany}
            </span>
          )}
        </div>

        <div className="rounded-xl border border-border bg-muted/30 p-4 max-h-[420px] overflow-auto font-mono text-xs leading-relaxed whitespace-pre-wrap">
          {stats.added === 0 && stats.removed === 0 ? (
            <span className="text-muted-foreground">{t("identical")}</span>
          ) : (
            diffTokens.map((tok, index) => {
              if (tok.type === "added") {
                return (
                  <span
                    key={index}
                    className="bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 font-medium rounded-sm px-0.5"
                  >
                    {tok.text}
                  </span>
                );
              }
              if (tok.type === "removed") {
                return (
                  <span
                    key={index}
                    className="bg-red-500/15 text-red-700 dark:text-red-300 line-through rounded-sm px-0.5"
                  >
                    {tok.text}
                  </span>
                );
              }
              return <span key={index}>{tok.text}</span>;
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
