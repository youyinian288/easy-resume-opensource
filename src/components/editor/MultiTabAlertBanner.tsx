import React from "react";
import { AlertTriangle, RefreshCw, X } from "lucide-react";
import { useTranslations } from "@/i18n/compat/client";
import { useResumeStore } from "@/store/useResumeStore";

export function MultiTabAlertBanner() {
  const alert = useResumeStore((s) => s.multiTabAlert);
  const activeResumeId = useResumeStore((s) => s.activeResumeId);
  const dismissMultiTabAlert = useResumeStore((s) => s.dismissMultiTabAlert);
  const resolveMultiTabConflict = useResumeStore(
    (s) => s.resolveMultiTabConflict
  );
  const t = useTranslations("workbench.multiTab");

  if (!alert || (activeResumeId && alert.resumeId !== activeResumeId)) {
    return null;
  }

  const isConflict = alert.kind === "conflict";
  const isMerged = alert.kind === "merged";

  return (
    <div
      role="alert"
      data-testid="multi-tab-alert"
      data-alert-kind={alert.kind}
      className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-xs ${
        isConflict
          ? "border-amber-300 bg-amber-50 text-amber-950"
          : "border-amber-200 bg-amber-50/80 text-amber-900"
      }`}
    >
      <div className="flex min-w-0 items-center gap-2">
        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
        <span className="leading-snug">
          {isConflict
            ? t("conflictMessage")
            : isMerged
              ? t("mergedMessage")
              : t("syncedMessage")}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {isConflict ? (
          <>
            <button
              type="button"
              onClick={() => resolveMultiTabConflict("remote")}
              className="inline-flex items-center gap-1 rounded border border-amber-400 bg-white px-2.5 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100"
            >
              <RefreshCw className="h-3 w-3" />
              {t("useLatest")}
            </button>
            <button
              type="button"
              onClick={() => resolveMultiTabConflict("local")}
              className="rounded border border-amber-300 bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-950 hover:bg-amber-200"
            >
              {t("keepMine")}
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={dismissMultiTabAlert}
            aria-label={t("dismiss")}
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-amber-800 hover:bg-amber-100"
          >
            <X className="h-3.5 w-3.5" />
            <span>{t("dismiss")}</span>
          </button>
        )}
      </div>
    </div>
  );
}
