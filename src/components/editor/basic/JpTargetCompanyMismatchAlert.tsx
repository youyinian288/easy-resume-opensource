import React from "react";
import { AlertTriangle, Replace } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "@/i18n/compat/client";
import { Button } from "@/components/ui/button";
import { useResumeStore } from "@/store/useResumeStore";
import {
  buildReplaceMismatchedCompaniesPatch,
  findJapaneseTargetCompanyMismatches,
} from "@/lib/jpHelpers";

interface JpTargetCompanyMismatchAlertProps {
  compact?: boolean;
  className?: string;
}

export const JpTargetCompanyMismatchAlert: React.FC<
  JpTargetCompanyMismatchAlertProps
> = ({ compact = false, className }) => {
  const t = useTranslations("jpTools.editor");
  const activeResume = useResumeStore((state) => state.activeResume);
  const updateBasicInfo = useResumeStore((state) => state.updateBasicInfo);
  const updateSelfEvaluationContent = useResumeStore(
    (state) => state.updateSelfEvaluationContent
  );

  const report = findJapaneseTargetCompanyMismatches(activeResume);
  if (!activeResume || report.uniqueWrongCompanies.length === 0) {
    return null;
  }

  const handleReplaceAll = () => {
    const patch = buildReplaceMismatchedCompaniesPatch(activeResume);
    if (!patch) return;
    if (Object.keys(patch.basic).length > 0) {
      updateBasicInfo(patch.basic);
    }
    if (patch.selfEvaluationContent !== undefined) {
      updateSelfEvaluationContent(patch.selfEvaluationContent);
    }
    toast.success(
      t("companyMismatchFixed", { target: report.targetCompany })
    );
  };

  return (
    <div
      role="alert"
      data-testid="jp-company-mismatch-warning"
      className={`rounded-lg border border-red-300 bg-red-50 text-red-950 ${
        compact ? "px-3 py-2 text-xs" : "px-3.5 py-3 text-xs"
      } ${className ?? ""}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-2">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <div className="min-w-0 space-y-0.5">
            <p className="font-semibold text-red-900">
              {t("companyMismatchTitle")}
            </p>
            <p className="leading-relaxed text-red-900/90">
              {t("companyMismatchDesc", {
                found: report.uniqueWrongCompanies.join("・"),
                target: report.targetCompany,
              })}
            </p>
          </div>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={handleReplaceAll}
          className="h-7 shrink-0 border-red-300 bg-white px-2.5 text-xs font-medium text-red-900 hover:bg-red-100"
        >
          <Replace className="mr-1 h-3.5 w-3.5" />
          {t("companyMismatchReplaceAction", {
            target: report.targetCompany,
          })}
        </Button>
      </div>
    </div>
  );
};
