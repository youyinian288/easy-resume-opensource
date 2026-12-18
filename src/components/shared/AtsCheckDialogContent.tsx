import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Eye,
  FileSearch,
  ShieldAlert,
  Sparkles,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { useLocale, useTranslations } from "@/i18n/compat/client";
import { Button } from "@/components/ui/button";
import {
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { DEFAULT_TEMPLATES } from "@/config";
import { getDefaultFieldOrder } from "@/config/constants";
import { runAtsAudit } from "@/lib/atsAudit";
import { runJapaneseResumeAudit } from "@/lib/jpHelpers";
import {
  buildRegionalCompliancePatch,
  resolveComplianceMode,
} from "@/lib/regionalCompliance";
import { cn } from "@/lib/utils";
import { useResumeStore } from "@/store/useResumeStore";

export default function AtsCheckDialogContent() {
  const [jobDescription, setJobDescription] = useState("");
  const t = useTranslations("atsCheckDialog");
  const tJpCheck = useTranslations("jpTools.selfCheck");
  const locale = useLocale();

  const activeResume = useResumeStore((state) => state.activeResume);
  const setTemplate = useResumeStore((state) => state.setTemplate);
  const updateBasicInfo = useResumeStore((state) => state.updateBasicInfo);
  const updateGlobalSettings = useResumeStore(
    (state) => state.updateGlobalSettings
  );

  const currentTemplate = useMemo(
    () =>
      DEFAULT_TEMPLATES.find((tpl) => tpl.id === activeResume?.templateId) ??
      DEFAULT_TEMPLATES[0],
    [activeResume?.templateId]
  );

  const audit = useMemo(() => {
    if (!activeResume) return null;
    return runAtsAudit(activeResume, currentTemplate, jobDescription);
  }, [activeResume, currentTemplate, jobDescription]);

  const complianceMode = resolveComplianceMode(activeResume, locale);
  const isJapaneseMode =
    complianceMode === "jp-jis" ||
    Boolean(activeResume?.templateId?.startsWith("jp-")) ||
    locale === "ja";

  const jpAudit = useMemo(() => {
    if (!activeResume || !isJapaneseMode) return null;
    return runJapaneseResumeAudit(activeResume);
  }, [activeResume, isJapaneseMode]);

  const handleFix = (action?: "switchToClassic" | "applyUsAts") => {
    if (!activeResume || !action) return;
    if (action === "switchToClassic") {
      setTemplate("classic");
      return;
    }
    const targetMode =
      complianceMode === "uk-cv" ||
      complianceMode === "au-resume" ||
      complianceMode === "sg-resume"
        ? complianceMode
        : "us-ats";
    const patch = buildRegionalCompliancePatch(
      activeResume,
      targetMode,
      getDefaultFieldOrder(locale)
    );
    updateBasicInfo(patch.basic);
    updateGlobalSettings(patch.globalSettings);
  };

  const handleCopyRawText = async () => {
    if (!audit?.rawLinearText) return;
    try {
      await navigator.clipboard.writeText(audit.rawLinearText);
      toast.success(t("rawTextCopied"));
    } catch {
      toast.error(t("rawTextCopyFailed"));
    }
  };

  const translateWithFallback = (
    key: string,
    fallback: string,
    values?: Record<string, string | number>
  ) => {
    const raw = t.raw(key);
    if (typeof raw === "string") {
      return t(key, values);
    }
    return fallback;
  };

  return (
    <DialogContent className="sm:max-w-3xl max-h-[88dvh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <FileSearch className="w-5 h-5 text-primary" />
          <span>{t("title")}</span>
        </DialogTitle>
        <DialogDescription>{t("description")}</DialogDescription>
      </DialogHeader>

      {audit && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-border bg-muted/50 p-3">
              <div className="text-xs text-muted-foreground">{t("overallScore")}</div>
              <div className="text-2xl font-bold text-foreground mt-0.5">
                {audit.overallScore}/100
              </div>
            </div>
            <div className="rounded-xl border border-border bg-muted/50 p-3">
              <div className="text-xs text-muted-foreground">{t("structuralScore")}</div>
              <div className="text-2xl font-bold text-foreground mt-0.5">
                {audit.structuralScore}/100
              </div>
            </div>
            <div className="rounded-xl border border-border bg-muted/50 p-3">
              <div className="text-xs text-muted-foreground">{t("keywordScore")}</div>
              <div className="text-2xl font-bold text-foreground mt-0.5">
                {audit.keywordScore !== null ? `${audit.keywordScore}%` : "—"}
              </div>
            </div>
            <div className="rounded-xl border border-border bg-muted/50 p-3">
              <div className="text-xs text-muted-foreground">{t("deAiCountLabel")}</div>
              <div
                className={cn(
                  "text-2xl font-bold mt-0.5",
                  audit.aiCliches.length === 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-amber-600 dark:text-amber-400"
                )}
              >
                {audit.aiCliches.length}
              </div>
            </div>
          </div>

          <Tabs defaultValue="audit" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="audit" className="text-xs sm:text-sm gap-1.5">
                <FileSearch className="w-3.5 h-3.5" />
                <span>{t("tabs.audit")}</span>
              </TabsTrigger>
              <TabsTrigger value="recruiter" className="text-xs sm:text-sm gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{t("tabs.recruiter")}</span>
              </TabsTrigger>
              <TabsTrigger value="rawText" className="text-xs sm:text-sm gap-1.5">
                <Eye className="w-3.5 h-3.5" />
                <span>{t("tabs.rawText")}</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="audit" className="space-y-4 mt-4">
              {jpAudit && (
                <div className="space-y-2 rounded-xl border border-primary/25 bg-primary/5 p-3">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-semibold text-foreground">
                      {tJpCheck("title")}
                    </div>
                    <span className="text-xs font-bold text-primary">
                      {jpAudit.score}/100
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {jpAudit.checks.map((check) => (
                      <div
                        key={check.id}
                        className="flex items-start gap-2 rounded-lg border border-border bg-card px-2.5 py-2"
                      >
                        {check.status === "pass" ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : check.status === "warn" ? (
                          <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                        ) : (
                          <ShieldAlert className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-foreground">
                            {tJpCheck(`checks.${check.id}.title`)}
                            {check.detail ? ` (${check.detail})` : ""}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {tJpCheck(`checks.${check.id}.${check.status}`)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  {t("checklistTitle")}
                </div>
                <div className="space-y-2">
                  {audit.checks.map((check) => {
                    const copyKey = check.copyKey ?? check.id;
                    return (
                      <div
                        key={check.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-3 py-2.5"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          {check.status === "pass" ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          ) : check.status === "warn" ? (
                            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                          ) : (
                            <ShieldAlert className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
                          )}
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-foreground">
                              {t(`checks.${copyKey}.title`)}
                              {check.detail ? ` (${check.detail})` : ""}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {t(`checks.${copyKey}.${check.status}`)}
                            </div>
                          </div>
                        </div>
                        {check.fixAction && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 px-2.5 text-xs shrink-0 gap-1"
                            onClick={() => handleFix(check.fixAction)}
                          >
                            <Wrench className="w-3 h-3" />
                            {t(`fix.${check.fixAction}`)}
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  {translateWithFallback(
                    "parserDiagnostics.title",
                    "ATS Parser Diagnostics"
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="rounded-xl border border-border bg-card px-3 py-2.5">
                    <div className="text-[11px] text-muted-foreground">
                      {translateWithFallback(
                        "parserDiagnostics.tenureLabel",
                        "Parsed Tenure"
                      )}
                    </div>
                    <div className="text-base font-semibold text-foreground mt-0.5">
                      {audit.parserDiagnostics.estimatedTenureYears !== null
                        ? translateWithFallback(
                            "parserDiagnostics.tenureYears",
                            `${audit.parserDiagnostics.estimatedTenureYears} yrs`,
                            { years: audit.parserDiagnostics.estimatedTenureYears }
                          )
                        : "—"}
                    </div>
                  </div>
                  <div className="rounded-xl border border-border bg-card px-3 py-2.5">
                    <div className="text-[11px] text-muted-foreground">
                      {translateWithFallback(
                        "parserDiagnostics.unparseableDatesLabel",
                        "Unparseable Dates"
                      )}
                    </div>
                    <div
                      className={cn(
                        "text-base font-semibold mt-0.5",
                        audit.parserDiagnostics.unparseableDatesCount === 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-amber-600 dark:text-amber-400"
                      )}
                    >
                      {audit.parserDiagnostics.unparseableDatesCount}
                    </div>
                    {audit.parserDiagnostics.unparseableDatesCount > 0 && (
                      <div className="text-[10px] text-muted-foreground mt-0.5 leading-snug">
                        {translateWithFallback(
                          "parserDiagnostics.unparseableDatesWarn",
                          "Use YYYY-MM - YYYY-MM"
                        )}
                      </div>
                    )}
                  </div>
                  <div className="rounded-xl border border-border bg-card px-3 py-2.5">
                    <div className="text-[11px] text-muted-foreground">
                      {translateWithFallback(
                        "parserDiagnostics.emDashLabel",
                        "Em-Dashes (—)"
                      )}
                    </div>
                    <div
                      className={cn(
                        "text-base font-semibold mt-0.5",
                        audit.parserDiagnostics.emDashCount === 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-amber-600 dark:text-amber-400"
                      )}
                    >
                      {audit.parserDiagnostics.emDashCount}
                    </div>
                    {audit.parserDiagnostics.emDashCount > 0 && (
                      <div className="text-[10px] text-muted-foreground mt-0.5 leading-snug">
                        {translateWithFallback(
                          "parserDiagnostics.emDashWarn",
                          "Prefer standard hyphens"
                        )}
                      </div>
                    )}
                  </div>
                  <div className="rounded-xl border border-border bg-card px-3 py-2.5">
                    <div className="text-[11px] text-muted-foreground">
                      {translateWithFallback(
                        "parserDiagnostics.iconBulletLabel",
                        "Icon Bullets"
                      )}
                    </div>
                    <div
                      className={cn(
                        "text-base font-semibold mt-0.5",
                        audit.parserDiagnostics.iconBulletCount === 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-amber-600 dark:text-amber-400"
                      )}
                    >
                      {audit.parserDiagnostics.iconBulletCount}
                    </div>
                    {audit.parserDiagnostics.iconBulletCount > 0 && (
                      <div className="text-[10px] text-muted-foreground mt-0.5 leading-snug">
                        {translateWithFallback(
                          "parserDiagnostics.iconBulletWarn",
                          "Use plain bullet points"
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="ats-jd-input" className="text-sm font-medium">
                  {t("jdLabel")}
                </Label>
                <Textarea
                  id="ats-jd-input"
                  rows={4}
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder={t("jdPlaceholder")}
                  className="text-xs"
                />
              </div>

              {audit.keywordScore !== null && (
                <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-3.5">
                  {audit.parserDiagnostics.overAlignedWarning && (
                    <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 text-xs text-amber-900 dark:text-amber-200">
                      <span className="font-semibold">{t("overAlignedTitle")}: </span>
                      <span>{t("overAlignedDesc")}</span>
                    </div>
                  )}

                  {audit.parserDiagnostics.headlineMatched === false &&
                    audit.parserDiagnostics.jdHeadline && (
                      <div className="rounded-lg border border-blue-500/30 bg-blue-500/5 p-2.5 text-xs text-blue-800 dark:text-blue-200">
                        <span className="font-semibold">{t("headlineGapTitle")}: </span>
                        <span>
                          {t("headlineGapDesc", {
                            targetTitle: audit.parserDiagnostics.jdHeadline,
                          })}
                        </span>
                      </div>
                    )}

                  {audit.synonymAlerts.length > 0 && (
                    <div className="space-y-1.5 rounded-lg border border-blue-500/30 bg-blue-500/5 p-2.5">
                      <div className="text-xs font-semibold text-blue-700 dark:text-blue-300">
                        {t("synonymAlertTitle", { count: audit.synonymAlerts.length })}
                      </div>
                      <ul className="space-y-1 text-xs text-muted-foreground">
                        {audit.synonymAlerts.map((alert) => (
                          <li key={`${alert.jdTerm}-${alert.foundAlias}`}>
                            {t("synonymAlertItem", {
                              jdTerm: alert.jdTerm,
                              foundAlias: alert.foundAlias,
                            })}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {audit.missingKeywords.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                        {t("missingKeywords", { count: audit.missingKeywords.length })}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {audit.missingKeywords.map((kw) => (
                          <span
                            key={kw}
                            className={cn(
                              "px-2 py-0.5 rounded-md text-xs border",
                              "bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300"
                            )}
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {audit.matchedKeywords.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        {t("matchedKeywords", { count: audit.matchedKeywords.length })}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {audit.matchedKeywords.map((kw) => (
                          <span
                            key={kw}
                            className={cn(
                              "px-2 py-0.5 rounded-md text-xs border",
                              "bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-300"
                            )}
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </TabsContent>

            <TabsContent value="recruiter" className="space-y-4 mt-4">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  {t("recruiterScanTitle")}
                </div>
                <div className="space-y-2">
                  {audit.recruiterScan.map((item) => (
                    <div
                      key={item.category}
                      className="flex items-start gap-2.5 rounded-xl border border-border bg-card px-3.5 py-3"
                    >
                      {item.severity === "pass" ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : item.severity === "warn" ? (
                        <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      ) : (
                        <ShieldAlert className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-sm font-medium text-foreground">
                          {translateWithFallback(
                            `recruiterScan.${item.key}.title`,
                            item.title,
                            item.params
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground leading-relaxed">
                          {translateWithFallback(
                            `recruiterScan.${item.key}.detail`,
                            item.detail,
                            item.params
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  {t("deAiSectionTitle")}
                </div>
                {audit.aiCliches.length === 0 ? (
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-3.5 py-3 text-xs text-emerald-800 dark:text-emerald-300">
                    {t("deAiClean")}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {audit.aiCliches.map((cliche) => (
                      <div
                        key={cliche.phrase}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 px-3.5 py-2.5 text-xs"
                      >
                        <span className="font-semibold text-amber-800 dark:text-amber-300">
                          {cliche.phrase}
                        </span>
                        <span className="text-muted-foreground">
                          {t("deAiSuggestionPrefix")}: {cliche.suggestion}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="rawText" className="space-y-3 mt-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">
                  {t("rawTextHint")}
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleCopyRawText}
                  className="h-7 px-2.5 text-xs shrink-0 gap-1"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{t("copyRawText")}</span>
                </Button>
              </div>
              <pre className="max-h-[340px] overflow-auto rounded-xl border border-border bg-muted/40 p-3.5 text-xs font-mono leading-relaxed whitespace-pre-wrap text-foreground/90">
                {audit.rawLinearText || t("rawTextEmpty")}
              </pre>
            </TabsContent>
          </Tabs>
        </div>
      )}
    </DialogContent>
  );
}
