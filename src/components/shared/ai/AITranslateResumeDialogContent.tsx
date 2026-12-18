import React, { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Crown,
  Languages,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { useLocale, useTranslations } from "@/i18n/compat/client";
import { navigateToWorkbench, useRouter } from "@/lib/navigation";
import {
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { HAS_IOS_APP_STORE, IOS_APP_STORE_URL } from "@/config/brand";
import { buildApiUrl } from "@/lib/api-config";
import { isCloudSyncConfigured } from "@/lib/cloud/config";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/useAuthStore";
import { useResumeStore } from "@/store/useResumeStore";
import { pdfImportErrorMessage } from "@/lib/pdf-import-client";
import {
  ResumeImportError,
  parseJsonPayload,
  validateResume,
} from "@/lib/resume-import-schema";
import {
  TRANSLATION_TARGETS,
  buildRegionalTranslateSystemPrompt,
  buildTranslationInstructions,
  createTranslatedRegionalResume,
  getTranslationOperation,
  type TranslationTarget,
} from "@/lib/regionalTranslation";
import { generateResumeMarkdown } from "@/utils/markdown";
import type { ResumeData } from "@/types/resume";
import { sanitizeResumeForTranslation } from "./AITranslateResumeDialog";

interface AITranslateResumeDialogContentProps {
  open: boolean;
  isTranslating: boolean;
  setIsTranslating: (value: boolean) => void;
  abortControllerRef: React.MutableRefObject<AbortController | null>;
  onRequestClose: () => void;
}

export default function AITranslateResumeDialogContent({
  open,
  isTranslating,
  setIsTranslating,
  abortControllerRef,
  onRequestClose,
}: AITranslateResumeDialogContentProps) {
  const [target, setTarget] = useState<TranslationTarget>("en-us");
  const [usAtsMode, setUsAtsMode] = useState(true);
  const [customInstructions, setCustomInstructions] = useState("");

  const t = useTranslations("aiTranslateDialog");
  const tPolish = useTranslations("aiPolishDialog");
  const tIosApp = useTranslations("iosApp");
  const currentLocale = useLocale();
  const allTranslations = useTranslations();
  const router = useRouter();

  const activeResume = useResumeStore((state) => state.activeResume);
  const addResume = useResumeStore((state) => state.addResume);
  const setActiveResume = useResumeStore((state) => state.setActiveResume);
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

  const hasProCloud =
    Boolean(session) &&
    entitlement.isPro &&
    entitlement.creditsRemaining > 0 &&
    cloudSyncConfigured;

  useEffect(() => {
    if (open && session) {
      void useAuthStore.getState().refreshEntitlement().catch(() => {});
    }
  }, [open, session]);

  const handleTranslate = async () => {
    if (!activeResume) return;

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

    const sanitizedResume = sanitizeResumeForTranslation(activeResume);
    const markdown = generateResumeMarkdown(sanitizedResume, {
      locale: currentLocale,
    });
    if (!markdown.trim()) {
      toast.error(t("error.emptyResume"));
      return;
    }

    setIsTranslating(true);
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const combinedInstructions = buildTranslationInstructions(
        target,
        customInstructions
      );
      const systemPrompt = buildRegionalTranslateSystemPrompt(target);
      const operation = getTranslationOperation(target);
      const response = await fetch(buildApiUrl("/api/polish"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
          "X-Idempotency-Key":
            typeof crypto !== "undefined" && "randomUUID" in crypto
              ? crypto.randomUUID()
              : `${Date.now()}-${Math.random()}`,
        },
        body: JSON.stringify({
          locale: currentLocale,
          targetLanguage: target,
          messages: [
            { role: "system", content: systemPrompt },
            {
              role: "user",
              content: JSON.stringify({
                document: markdown,
                sourceLocale: currentLocale,
                targetLanguage: target,
                ...(combinedInstructions
                  ? { customInstructions: combinedInstructions }
                  : {}),
              }),
            },
          ],
          operation,
          platform: "web",
          temperature: 0.3,
        }),
        signal: controller.signal,
      });

      const creditsHeader = response.headers.get("X-Credits-Remaining");
      if (creditsHeader !== null) {
        const parsedCredits = Number(creditsHeader);
        if (Number.isFinite(parsedCredits)) {
          setCreditsRemaining(parsedCredits);
        }
      }

      if (!response.ok) {
        const rawText = await response.text().catch(() => "");
        if (rawText) {
          try {
            const errData = JSON.parse(rawText) as {
              code?: string;
              creditsRemaining?: number;
              error?: string | { message?: string };
              message?: string;
            };
            if (typeof errData.creditsRemaining === "number") {
              setCreditsRemaining(errData.creditsRemaining);
            }
            if (errData.code === "insufficientCredits") {
              toast.error(tPolish("error.insufficientCredits"));
              return;
            }
            if (errData.code === "proRequired") {
              toast.error(tPolish("error.proRequired"));
              return;
            }
            if (errData.code === "unauthorized") {
              toast.error(tPolish("error.sessionExpired"));
              return;
            }
            if (errData.code === "rateLimited") {
              toast.error(tPolish("error.rateLimited"));
              return;
            }
          } catch {
            // Fall through to generic error
          }
        }
        throw new ResumeImportError("upstreamError", response.status);
      }

      if (!response.body) {
        throw new ResumeImportError("invalidOutput");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let collected = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        collected += decoder.decode(value, { stream: true });
      }
      collected += decoder.decode();

      const payload = parseJsonPayload(collected);
      const parsed = validateResume(payload);
      const translatedBase = createTranslatedRegionalResume(
        activeResume,
        parsed.resume,
        { target, applyRegionalCompliance: usAtsMode }
      );
      const translatedResume: ResumeData = {
        ...translatedBase,
        basic: {
          ...translatedBase.basic,
          name: activeResume.basic.name,
          email: activeResume.basic.email,
          phone: activeResume.basic.phone,
          birthDate: activeResume.basic.birthDate,
          customFields: activeResume.basic.customFields
            ? structuredClone(activeResume.basic.customFields)
            : [],
        },
      };

      const newId = addResume(translatedResume);
      setActiveResume(newId);
      onRequestClose();
      toast.success(t("toast.success"));
      navigateToWorkbench(router, newId);
    } catch (error) {
      if (
        controller.signal.aborted ||
        (error instanceof ResumeImportError && error.code === "cancelled") ||
        (error instanceof Error && error.name === "AbortError")
      ) {
        return;
      }
      console.error("AI resume translation failed:", error);
      toast.error(pdfImportErrorMessage(error, allTranslations));
    } finally {
      setIsTranslating(false);
      abortControllerRef.current = null;
    }
  };

  return (
    <DialogContent className="sm:max-w-lg gap-5">
      <DialogHeader className="space-y-1.5">
        <DialogTitle className="flex items-center gap-2 text-lg">
          <Sparkles className="w-5 h-5 text-primary" />
          <span>{t("title")}</span>
        </DialogTitle>
        <DialogDescription className="text-sm leading-relaxed">
          {t("description")}
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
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

        <div className="space-y-2">
          <Label htmlFor="translate-target-select" className="text-sm">
            {t("targetLabel")}
          </Label>
          <Select
            value={target}
            disabled={isTranslating}
            onValueChange={(value) => setTarget(value as TranslationTarget)}
          >
            <SelectTrigger id="translate-target-select" className="text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TRANSLATION_TARGETS.map((code) => (
                <SelectItem key={code} value={code}>
                  {t(`targets.${code}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="rounded-xl border border-border bg-muted p-3.5 space-y-1.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-status-success shrink-0" />
              <Label
                htmlFor="translate-us-ats-switch"
                className="text-sm font-medium cursor-pointer"
              >
                {t("usAtsLabel")}
              </Label>
            </div>
            <Switch
              id="translate-us-ats-switch"
              checked={usAtsMode}
              disabled={isTranslating}
              onCheckedChange={setUsAtsMode}
            />
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {t(`targetComplianceDesc.${target}`)}
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="translate-custom-instructions" className="text-sm">
            {t("instructionsLabel")}
          </Label>
          <Textarea
            id="translate-custom-instructions"
            rows={3}
            disabled={isTranslating}
            value={customInstructions}
            onChange={(e) => setCustomInstructions(e.target.value)}
            placeholder={t("instructionsPlaceholder")}
            className="resize-none text-sm"
          />
        </div>

        <p className="text-xs text-muted-foreground leading-relaxed">
          {t("privacyNote")}
        </p>
      </div>

      <DialogFooter className="gap-2 sm:gap-2">
        <Button
          type="button"
          variant="ghost"
          onClick={onRequestClose}
        >
          {isTranslating ? t("cancelTranslating") : t("cancel")}
        </Button>
        <Button
          type="button"
          onClick={handleTranslate}
          disabled={isTranslating || !activeResume || !hasProCloud}
          className="gap-2"
        >
          {isTranslating ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{t("translating")}</span>
            </>
          ) : (
            <>
              <Languages className="w-4 h-4" />
              <span>{t("confirm")}</span>
            </>
          )}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}
