import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Crown,
  FileText,
  Loader2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { useLocale, useTranslations } from "@/i18n/compat/client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { HAS_IOS_APP_STORE, IOS_APP_STORE_URL } from "@/config/brand";
import { buildApiUrl } from "@/lib/api-config";
import { isCloudSyncConfigured } from "@/lib/cloud/config";
import {
  buildCoverLetterAIPromptInstructions,
  buildDefaultEnglishCoverLetterParagraphs,
  buildDefaultFrenchCoverLetterParagraphs,
  buildDefaultGermanCoverLetterParagraphs,
  buildDefaultJapaneseCoverLetterParagraphs,
  type CoverLetterRegion,
} from "@/lib/coverLetter";
import { cn } from "@/lib/utils";
import { useAIConfigStore } from "@/store/useAIConfigStore";
import { useAuthStore } from "@/store/useAuthStore";
import { useResumeStore } from "@/store/useResumeStore";
import { generateResumeMarkdown } from "@/utils/markdown";
import { JpTargetCompanyMismatchAlert } from "./JpTargetCompanyMismatchAlert";

interface CoverLetterEditorCardProps {
  region: CoverLetterRegion;
}

export const CoverLetterEditorCard: React.FC<CoverLetterEditorCardProps> = ({
  region,
}) => {
  const t = useTranslations("workbench.basicPanel.coverLetter");
  const tPolish = useTranslations("aiPolishDialog");
  const tIosApp = useTranslations("iosApp");
  const locale = useLocale();
  const activeResume = useResumeStore((state) => state.activeResume);
  const updateBasicInfo = useResumeStore((state) => state.updateBasicInfo);
  const zeroAiMode = useAIConfigStore((state) => state.zeroAiMode);
  const tWithFallback = (key: string, fallback: string) =>
    t.raw(key) != null ? t(key) : fallback;

  const [aiDialogOpen, setAiDialogOpen] = useState(false);
  const [jobDescription, setJobDescription] = useState("");
  const [generatedBody, setGeneratedBody] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, []);

  const session = useAuthStore((state) => state.session);
  const entitlement = useAuthStore((state) => state.entitlement);
  const isRefreshingEntitlement = useAuthStore(
    (state) => state.isRefreshingEntitlement
  );
  const getValidAccessToken = useAuthStore((state) => state.getValidAccessToken);
  const setCreditsRemaining = useAuthStore((state) => state.setCreditsRemaining);
  const startAppleSignIn = useAuthStore((state) => state.startAppleSignIn);
  const refreshEntitlement = useAuthStore((state) => state.refreshEntitlement);
  const cloudSyncConfigured = isCloudSyncConfigured();

  if (!activeResume) return null;

  const { basic } = activeResume;
  const hasProCloud =
    Boolean(session) &&
    entitlement.isPro &&
    entitlement.creditsRemaining > 0 &&
    cloudSyncConfigured;

  const handleInsertDefaultDraft = () => {
    const paragraphs =
      region === "de"
        ? buildDefaultGermanCoverLetterParagraphs(activeResume)
        : region === "fr"
          ? buildDefaultFrenchCoverLetterParagraphs(activeResume)
          : region === "jp"
            ? buildDefaultJapaneseCoverLetterParagraphs(activeResume)
            : buildDefaultEnglishCoverLetterParagraphs(activeResume);
    updateBasicInfo({ coverLetterContent: paragraphs.join("\n\n") });
    toast.success(t("draftInserted"));
  };

  const handleResetToAuto = () => {
    updateBasicInfo({
      coverLetterSubject: "",
      coverLetterSalutation: "",
      coverLetterContent: "",
    });
    toast.success(t("resetDone"));
  };

  const handleGenerate = async () => {
    if (!session || !entitlement.isPro) {
      toast.error(tPolish("error.proRequired"));
      return;
    }
    if (entitlement.creditsRemaining <= 0) {
      toast.error(tPolish("error.insufficientCredits"));
      return;
    }

    const accessToken = await getValidAccessToken();
    if (!accessToken) {
      toast.error(tPolish("error.sessionExpired"));
      return;
    }

    const markdown = generateResumeMarkdown(activeResume, {
      locale,
    });
    if (!markdown.trim()) {
      toast.error(t("emptyResume"));
      return;
    }

    setIsGenerating(true);
    setGeneratedBody("");
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
        "X-Idempotency-Key":
          typeof crypto !== "undefined" && "randomUUID" in crypto
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random()}`,
      };

      const customInstructions = buildCoverLetterAIPromptInstructions(
        activeResume,
        region,
        jobDescription
      );

      const response = await fetch(buildApiUrl("/api/polish"), {
        method: "POST",
        headers,
        body: JSON.stringify({
          content: markdown,
          customInstructions,
          locale,
        }),
        signal: controller.signal,
      });

      const creditsHeader = response.headers.get("X-Credits-Remaining");
      if (creditsHeader !== null) {
        const parsed = Number(creditsHeader);
        if (Number.isFinite(parsed)) setCreditsRemaining(parsed);
      }

      if (!response.ok || !response.body) {
        const rawText = await response.text().catch(() => "");
        let friendlyMessage = `${tPolish("error.polishFailed")} (${response.status})`;
        if (rawText) {
          try {
            const parsed = JSON.parse(rawText) as {
              code?: string;
              creditsRemaining?: number;
              error?: string | { message?: string };
              message?: string;
            };
            if (typeof parsed.creditsRemaining === "number") {
              setCreditsRemaining(parsed.creditsRemaining);
            }
            if (parsed.code === "missingApiKey") friendlyMessage = tPolish("error.missingApiKey");
            else if (parsed.code === "invalidApiKey") friendlyMessage = tPolish("error.invalidApiKey");
            else if (parsed.code === "rateLimited") friendlyMessage = tPolish("error.rateLimited");
            else if (parsed.code === "insufficientCredits") friendlyMessage = tPolish("error.insufficientCredits");
            else if (parsed.code === "proRequired") friendlyMessage = tPolish("error.proRequired");
            else if (parsed.code === "unauthorized") friendlyMessage = tPolish("error.sessionExpired");
            else if (typeof parsed.error === "string" && parsed.error.trim()) friendlyMessage = parsed.error.trim();
            else if (typeof parsed.error === "object" && parsed.error?.message?.trim()) friendlyMessage = parsed.error.message.trim();
            else if (parsed.message?.trim()) friendlyMessage = parsed.message.trim();
          } catch {
            if (rawText.trim()) friendlyMessage = rawText.trim();
          }
        }
        throw new Error(friendlyMessage);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        setGeneratedBody((prev) => prev + chunk);
      }
      const tail = decoder.decode();
      if (tail) setGeneratedBody((prev) => prev + tail);
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      toast.error(
        error instanceof Error ? error.message : tPolish("error.polishFailed")
      );
    } finally {
      setIsGenerating(false);
      abortRef.current = null;
    }
  };

  const handleApplyGenerated = () => {
    const cleaned = generatedBody
      .trim()
      .replace(/^```[^\n]*\n/, "")
      .replace(/\n?```$/, "")
      .trim();
    if (!cleaned) return;
    updateBasicInfo({ coverLetterContent: cleaned });
    setAiDialogOpen(false);
    toast.success(t("aiApplied"));
  };

  return (
    <div className="bg-card rounded-xl p-3.5 border border-border space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="w-4 h-4 text-primary shrink-0" />
          <h3 className="text-sm font-medium text-foreground">
            {region === "de"
              ? t("titleDe")
              : region === "fr"
                ? t("titleFr")
                : region === "jp"
                  ? t("titleJp")
                  : t("titleEn")}
          </h3>
        </div>
        {!zeroAiMode && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 px-2.5 text-xs gap-1"
            onClick={() => setAiDialogOpen(true)}
          >
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            {t("aiButton")}
          </Button>
        )}
      </div>

      <p className="text-xs text-muted-foreground leading-relaxed">
        {t("description")}
      </p>

      <JpTargetCompanyMismatchAlert compact />

      <div className="space-y-2.5">
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">{t("subjectLabel")}</Label>
          <Input
            value={basic.coverLetterSubject ?? ""}
            placeholder={
              region === "de"
                ? t("subjectPlaceholderDe")
                : region === "fr"
                  ? t("subjectPlaceholderFr")
                  : region === "jp"
                    ? tWithFallback(
                        "subjectPlaceholderJp",
                        "Leave blank for automatic cover letter subject"
                      )
                    : tWithFallback(
                        "subjectPlaceholderEn",
                        "Application for [Position Title]"
                      )
            }
            onChange={(e) =>
              updateBasicInfo({ coverLetterSubject: e.target.value })
            }
          />
        </div>

        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">{t("salutationLabel")}</Label>
          <Input
            value={basic.coverLetterSalutation ?? ""}
            placeholder={
              region === "de"
                ? t("salutationPlaceholderDe")
                : region === "fr"
                  ? t("salutationPlaceholderFr")
                  : region === "jp"
                    ? tWithFallback(
                        "salutationPlaceholderJp",
                        "Hiring Manager / Recruitment Team"
                      )
                    : tWithFallback(
                        "salutationPlaceholderEn",
                        "Dear Hiring Manager,"
                      )
            }
            onChange={(e) =>
              updateBasicInfo({ coverLetterSalutation: e.target.value })
            }
          />
        </div>

        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">{t("bodyLabel")}</Label>
          <Textarea
            rows={5}
            value={basic.coverLetterContent ?? ""}
            placeholder={t("bodyPlaceholder")}
            onChange={(e) =>
              updateBasicInfo({ coverLetterContent: e.target.value })
            }
            className="text-xs leading-relaxed"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="h-8 text-xs gap-1"
          onClick={handleInsertDefaultDraft}
        >
          <Wand2 className="w-3.5 h-3.5" />
          {t("insertDraft")}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 text-xs gap-1 text-muted-foreground"
          onClick={handleResetToAuto}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {t("resetAuto")}
        </Button>
      </div>

      <Dialog
        open={aiDialogOpen}
        onOpenChange={(next) => {
          if (!next && isGenerating) {
            abortRef.current?.abort();
            setIsGenerating(false);
          }
          setAiDialogOpen(next);
        }}
      >
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              {t("aiDialogTitle")}
            </DialogTitle>
            <DialogDescription>{t("aiDialogDesc")}</DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            {!session && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/25 bg-amber-500/5 px-3 py-2">
                <div className="flex items-center gap-2 text-xs text-foreground">
                  <Crown className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>{tPolish("proSignInPrompt")}</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {HAS_IOS_APP_STORE && (
                    <Button
                      asChild
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-7 rounded-lg text-xs text-muted-foreground hover:text-foreground"
                    >
                      <a
                        href={IOS_APP_STORE_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {tIosApp("downloadCta")}
                        <ArrowUpRight className="ml-1 h-3 w-3" />
                      </a>
                    </Button>
                  )}
                  {cloudSyncConfigured && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 rounded-lg text-xs"
                      onClick={() => {
                        void startAppleSignIn(window.location.pathname).catch(
                          (err) => {
                            toast.error(
                              err instanceof Error
                                ? err.message
                                : tPolish("error.polishFailed")
                            );
                          }
                        );
                      }}
                    >
                      {tPolish("signInWithApple")}
                    </Button>
                  )}
                </div>
              </div>
            )}

            {session && !entitlement.isPro && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2">
                <div className="flex items-center gap-2 text-xs text-amber-900 dark:text-amber-200">
                  <Crown className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>{tPolish("error.proRequired")}</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {HAS_IOS_APP_STORE && (
                    <Button
                      asChild
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 rounded-lg text-xs"
                    >
                      <a
                        href={IOS_APP_STORE_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {tIosApp("proGateCta")}
                        <ArrowUpRight className="ml-1 h-3 w-3" />
                      </a>
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={isRefreshingEntitlement}
                    className="h-7 rounded-lg text-xs"
                    onClick={() => {
                      void refreshEntitlement().catch((err) => {
                        toast.error(
                          err instanceof Error
                            ? err.message
                            : tPolish("error.polishFailed")
                        );
                      });
                    }}
                  >
                    <RefreshCw
                      className={cn(
                        "mr-1 h-3 w-3",
                        isRefreshingEntitlement && "animate-spin"
                      )}
                    />
                    {tPolish("refreshStatus")}
                  </Button>
                </div>
              </div>
            )}

            {hasProCloud && (
              <div className="rounded-xl border border-primary/20 bg-primary/5 px-3 py-2 text-xs text-foreground">
                {tPolish("usingProCreditsMode", {
                  remaining: entitlement.creditsRemaining,
                  total: entitlement.creditsTotal || 20,
                })}
              </div>
            )}

            {session && entitlement.isPro && entitlement.creditsRemaining === 0 && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
                {tPolish("proCreditsExhaustedNotice")}
              </div>
            )}

            <div className="space-y-1">
              <Label className="text-xs">{t("jdLabel")}</Label>
              <Textarea
                rows={4}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder={t("jdPlaceholder")}
                disabled={isGenerating}
              />
            </div>

            {generatedBody && (
              <div className="space-y-1">
                <Label className="text-xs">{t("previewLabel")}</Label>
                <Textarea
                  rows={6}
                  value={generatedBody}
                  onChange={(e) => setGeneratedBody(e.target.value)}
                  className="text-xs leading-relaxed"
                />
              </div>
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={isGenerating || !hasProCloud}
              onClick={handleGenerate}
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                  {t("generating")}
                </>
              ) : (
                t("generateAction")
              )}
            </Button>
            <Button
              type="button"
              disabled={!generatedBody.trim() || isGenerating}
              onClick={handleApplyGenerated}
            >
              {t("applyAction")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CoverLetterEditorCard;
