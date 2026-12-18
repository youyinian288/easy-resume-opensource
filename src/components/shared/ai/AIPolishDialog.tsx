import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  Crown,
  Loader2,
  Pencil,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useLocale, useTranslations } from "@/i18n/compat/client";
import { createMarkdownExit } from "markdown-exit";
import TurndownService from "turndown";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { redactPiiForAi, restorePiiFromAi } from "@/lib/piiRedaction";
import { useAuthStore } from "@/store/useAuthStore";
import { useResumeStore } from "@/store/useResumeStore";
import {
  maskSensitiveJapaneseText,
  unmaskSensitiveText,
} from "@/lib/jpHelpers";
import { isCloudSyncConfigured } from "@/lib/cloud/config";
import { HAS_IOS_APP_STORE, IOS_APP_STORE_URL } from "@/config/brand";
import { buildApiUrl } from "@/lib/api-config";
import { sanitizeRichTextHtml } from "@/lib/richText";
import {
  applyBulletDiffItems,
  buildBulletDiffItems,
  detectAiCliches,
  type BulletDiffItem,
} from "@/utils/aiDiff";
import { cn } from "@/lib/utils";
import { getPolishOutputLanguageInstruction as getOutputLanguageInstruction } from "@/lib/regionalTranslation";

interface AIPolishDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  content: string;
  onApply: (content: string) => void;
}

const md = createMarkdownExit({
  html: false,
  breaks: true,
  linkify: false,
});

const mdPreview = createMarkdownExit({
  html: false,
  breaks: true,
  linkify: false,
});

const MARKDOWN_PREVIEW_CLASS =
  "max-w-none text-sm leading-relaxed [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-1 [&_p]:my-2 [&_h1]:text-lg [&_h1]:font-semibold [&_h2]:text-base [&_h2]:font-semibold [&_h3]:font-semibold [&_strong]:font-semibold";

const turndownService = new TurndownService({
  headingStyle: "atx",
  bulletListMarker: "-",
});

const ZERO_HALLUCINATION_GUARDRAIL = [
  "STRICT ANTI-HALLUCINATION & HUMAN-VOICE RULES:",
  "1. NEVER invent numbers, percentages, employers, skills, or outcomes not present in the original text.",
  "2. If a bullet lacks a concrete metric, insert a clear placeholder like [X%] or [N users] so the candidate fills their own real number.",
  "3. Avoid robotic AI clichés ('delve', 'tapestry', 'spearheaded synergy', 'leveraged', 'results-driven', 'passionate', 'cutting-edge', 'seamlessly').",
  "4. Preserve the original Markdown structure (keep bullet lists as '- ...', numbered lists as '1. ...', headings as '### ...', and paragraphs as plain paragraphs) so the user can review each line via red/green diff.",
  "5. NEVER use em-dashes (—) and NEVER rewrite or distort legitimate domain/technical terminology.",
].join("\n");

type PolishPresetMode = "light" | "star" | "pivot";

interface ActivePolishRestoreMaps {
  jpReplacements: Array<{ token: string; original: string }>;
  genericTokenMap: Record<string, string>;
}

const EMPTY_RESTORE_MAPS: ActivePolishRestoreMaps = {
  jpReplacements: [],
  genericTokenMap: {},
};

function isJapaneseResumeContext(
  resume:
    | {
        templateId?: string | null;
        globalSettings?: { complianceMode?: string | null };
      }
    | null
    | undefined,
  text: string,
  locale?: string
): boolean {
  return (
    locale === "ja" ||
    resume?.globalSettings?.complianceMode === "jp-jis" ||
    Boolean(resume?.templateId?.startsWith("jp-")) ||
    /[\u3040-\u309f\u30a0-\u30ff]/.test(text)
  );
}

function restorePolishOutput(
  text: string,
  maps: ActivePolishRestoreMaps
): string {
  let restored = text;
  if (Object.keys(maps.genericTokenMap).length > 0) {
    restored = restorePiiFromAi(restored, maps.genericTokenMap);
  }
  if (maps.jpReplacements.length > 0) {
    restored = unmaskSensitiveText(restored, maps.jpReplacements);
  }
  return restored;
}

export default function AIPolishDialog({
  open,
  onOpenChange,
  content,
  onApply,
}: AIPolishDialogProps) {
  const t = useTranslations("aiPolishDialog");
  const tJpMask = useTranslations("jpTools.aiMask");
  const tIosApp = useTranslations("iosApp");
  const locale = useLocale();
  const activeResume = useResumeStore((state) => state.activeResume);
  const [isPolishing, setIsPolishing] = useState(false);
  const [polishedContent, setPolishedContent] = useState("");
  const [customInstructions, setCustomInstructions] = useState("");
  const [presetMode, setPresetMode] = useState<PolishPresetMode>("light");
  const [targetPivotRole, setTargetPivotRole] = useState("");
  const [guidedScope, setGuidedScope] = useState("");
  const [guidedOutcome, setGuidedOutcome] = useState("");
  const [autoMaskPii, setAutoMaskPii] = useState(true);
  const activeRestoreMapsRef = useRef<ActivePolishRestoreMaps>(EMPTY_RESTORE_MAPS);
  const [diffItems, setDiffItems] = useState<BulletDiffItem[]>([]);
  const [editingBulletId, setEditingBulletId] = useState<string | null>(null);
  const [proCloudPolishConfigured, setProCloudPolishConfigured] = useState(
    () => isCloudSyncConfigured()
  );

  const session = useAuthStore((state) => state.session);
  const entitlement = useAuthStore((state) => state.entitlement);
  const isRefreshingEntitlement = useAuthStore(
    (state) => state.isRefreshingEntitlement
  );
  const getValidAccessToken = useAuthStore((state) => state.getValidAccessToken);
  const setCreditsRemaining = useAuthStore((state) => state.setCreditsRemaining);
  const startAppleSignIn = useAuthStore((state) => state.startAppleSignIn);
  const refreshEntitlement = useAuthStore((state) => state.refreshEntitlement);

  const abortControllerRef = useRef<AbortController | null>(null);
  const polishedContentRef = useRef<HTMLDivElement>(null);

  const originalMarkdown = useMemo(
    () => turndownService.turndown(content || ""),
    [content]
  );

  const originalCliches = useMemo(
    () => detectAiCliches(originalMarkdown),
    [originalMarkdown]
  );

  const hasProCloudCredits =
    Boolean(session) &&
    entitlement.isPro &&
    entitlement.creditsRemaining > 0 &&
    proCloudPolishConfigured;

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetch(buildApiUrl("/api/polish"), { method: "GET" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { proCloudPolishConfigured?: boolean } | null) => {
        if (!cancelled && data && typeof data.proCloudPolishConfigured === "boolean") {
          setProCloudPolishConfigured(data.proCloudPolishConfigured);
        }
      })
      .catch(() => {});
    if (session) {
      void useAuthStore.getState().refreshEntitlement().catch(() => {});
    }
    return () => {
      cancelled = true;
    };
  }, [open, session]);

  useEffect(() => {
    if (!isPolishing && polishedContent.trim()) {
      setDiffItems(buildBulletDiffItems(originalMarkdown, polishedContent));
    } else if (!polishedContent.trim()) {
      setDiffItems([]);
    }
  }, [isPolishing, originalMarkdown, polishedContent]);

  const getPolishErrorMessage = async (response: Response) => {
    const fallback = `${t("error.polishFailed")} (${response.status})`;

    try {
      const contentType = response.headers.get("content-type") || "";
      const rawText = await response.text();
      if (!rawText) {
        return response.status === 401 ? t("error.invalidApiKey") : fallback;
      }

      if (contentType.includes("application/json") || rawText.startsWith("{")) {
        const data = JSON.parse(rawText) as {
          code?: string;
          creditsRemaining?: number;
          error?: string | { code?: string; message?: string };
          message?: string;
        };

        if (typeof data.creditsRemaining === "number") {
          setCreditsRemaining(data.creditsRemaining);
        }
        if (data.code === "missingApiKey") return t("error.missingApiKey");
        if (data.code === "invalidApiKey") return t("error.invalidApiKey");
        if (data.code === "rateLimited") return t("error.rateLimited");
        if (data.code === "insufficientCredits") return t("error.insufficientCredits");
        if (data.code === "proRequired") return t("error.proRequired");
        if (data.code === "unauthorized") return t("error.sessionExpired");
        if (typeof data.error === "string" && data.error.trim()) return data.error.trim();
        if (typeof data.error === "object" && data.error?.message?.trim()) {
          return data.error.message.trim();
        }
        if (data.message?.trim()) return data.message.trim();
      } else if (rawText.trim()) {
        return rawText.trim();
      }
    } catch {
      // Ignore parse fallback errors
    }

    return response.status === 401 ? t("error.invalidApiKey") : fallback;
  };

  const handlePolish = async () => {
    if (!session || !entitlement.isPro) {
      toast.error(t("error.proRequired"));
      return;
    }

    if (entitlement.creditsRemaining <= 0) {
      toast.error(t("error.insufficientCredits"));
      return;
    }

    const accessToken = await getValidAccessToken();
    if (!accessToken) {
      toast.error(t("error.sessionExpired"));
      return;
    }

    try {
      setIsPolishing(true);
      setPolishedContent("");
      setDiffItems([]);
      setEditingBulletId(null);
      activeRestoreMapsRef.current = EMPTY_RESTORE_MAPS;

      abortControllerRef.current = new AbortController();

      const modePrompt =
        presetMode === "light"
          ? "MODE: Light Polish — Preserve the author's natural tone and wording. Fix only clarity, conciseness, and grammar."
          : presetMode === "star"
            ? "MODE: STAR / XYZ Impact — Structure each bullet as Action + Scope + Outcome. Use [X%] / [N] placeholders whenever real metrics are absent."
            : `MODE: Career Pivot Translator — Translate prior-industry jargon into concrete transferable skills and business evidence for the target role${targetPivotRole.trim() ? `: "${targetPivotRole.trim()}"` : ""}. Do not invent credentials.`;

      const guidedFacts = [
        guidedScope.trim() ? `Candidate-provided real scope/scale: ${guidedScope.trim()}` : "",
        guidedOutcome.trim() ? `Candidate-provided real outcome/metric: ${guidedOutcome.trim()}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      const combinedInstructions = [
        ZERO_HALLUCINATION_GUARDRAIL,
        getOutputLanguageInstruction(locale),
        modePrompt,
        guidedFacts,
        customInstructions.trim()
          ? `USER TARGET INSTRUCTIONS:\n${customInstructions.trim()}`
          : "",
      ]
        .filter(Boolean)
        .join("\n\n");

      const shouldMaskForRequest = autoMaskPii;
      const shouldUseJpMask =
        shouldMaskForRequest &&
        isJapaneseResumeContext(activeResume, originalMarkdown, locale);

      const jpMaskedResult = shouldUseJpMask
        ? maskSensitiveJapaneseText(originalMarkdown, activeResume)
        : { maskedText: originalMarkdown, replacements: [] };

      const genericMasked = shouldMaskForRequest
        ? redactPiiForAi(jpMaskedResult.maskedText, activeResume?.basic?.name)
        : { redactedText: jpMaskedResult.maskedText, tokenMap: {}, redactedCount: 0 };

      const requestRestoreMaps: ActivePolishRestoreMaps = {
        jpReplacements: jpMaskedResult.replacements,
        genericTokenMap: genericMasked.tokenMap,
      };
      activeRestoreMapsRef.current = requestRestoreMaps;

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
          content: genericMasked.redactedText,
          customInstructions: combinedInstructions,
          locale,
        }),
        signal: abortControllerRef.current.signal,
      });

      const creditsHeader = response.headers.get("X-Credits-Remaining");
      if (creditsHeader !== null) {
        const parsed = Number(creditsHeader);
        if (Number.isFinite(parsed)) {
          setCreditsRemaining(parsed);
        }
      }

      if (!response.ok) {
        const errorMessage = await getPolishErrorMessage(response);
        throw new Error(errorMessage);
      }

      if (!response.body) {
        throw new Error("No response body");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let rawAccumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        rawAccumulated += chunk;
        setPolishedContent(restorePolishOutput(rawAccumulated, requestRestoreMaps));
      }
      const tail = decoder.decode();
      if (tail) {
        rawAccumulated += tail;
      }
      setPolishedContent(restorePolishOutput(rawAccumulated, requestRestoreMaps));
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        return;
      }
      console.error("Polish error:", error);
      toast.error(
        error instanceof Error ? error.message : t("error.polishFailed")
      );
    } finally {
      setIsPolishing(false);
    }
  };

  useEffect(() => {
    if (polishedContent && polishedContentRef.current) {
      const container = polishedContentRef.current;
      requestAnimationFrame(() => {
        container.scrollTop = container.scrollHeight;
      });
    }
  }, [polishedContent]);

  useEffect(() => {
    if (!open) {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
      setPolishedContent("");
      setCustomInstructions("");
      setDiffItems([]);
      setEditingBulletId(null);
      activeRestoreMapsRef.current = EMPTY_RESTORE_MAPS;
    }
  }, [open]);

  const handleClose = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    onOpenChange(false);
    setPolishedContent("");
    setDiffItems([]);
    activeRestoreMapsRef.current = EMPTY_RESTORE_MAPS;
  };

  const updateBulletDecision = (
    id: string,
    decision: "accepted" | "rejected"
  ) => {
    setDiffItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, decision } : item))
    );
  };

  const updateBulletText = (id: string, nextText: string) => {
    setDiffItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, editedText: nextText, decision: "accepted" } : item
      )
    );
  };

  const handleApply = () => {
    let finalMarkdown =
      diffItems.length > 0
        ? applyBulletDiffItems(originalMarkdown, diffItems)
        : polishedContent;

    // Always restore using the maps captured for this polish run (independent of
    // any subsequent toggles of autoMaskPii) so placeholders can never leak.
    finalMarkdown = restorePolishOutput(finalMarkdown, activeRestoreMapsRef.current);
    const htmlContent = sanitizeRichTextHtml(md.render(finalMarkdown));
    onApply(htmlContent);
    handleClose();
    toast.success(t("error.applied"));
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && !isPolishing) {
      onOpenChange(nextOpen);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className={cn(
          "sm:max-w-[1040px] max-h-[92dvh] overflow-y-auto",
          "bg-white dark:bg-popover",
          "border-neutral-200 dark:border-border",
          "rounded-2xl shadow-2xl dark:shadow-none"
        )}
        onPointerDownOutside={(e) => {
          e.preventDefault();
        }}
        onEscapeKeyDown={(e) => {
          e.preventDefault();
        }}
        onInteractOutside={(e) => {
          e.preventDefault();
        }}
      >
        <DialogHeader className="pb-3">
          <DialogTitle
            className={cn(
              "flex flex-wrap items-center gap-2 text-xl sm:text-2xl",
              "text-neutral-800 dark:text-foreground"
            )}
          >
            <Sparkles className="h-6 w-6 text-primary" />
            {t("title")}
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="h-3 w-3" />
              {t("honestBadge")}
            </span>
            {entitlement.isPro && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">
                <Crown className="h-3 w-3" />
                {t("proCreditsBadge", {
                  remaining: entitlement.creditsRemaining,
                  total: entitlement.creditsTotal || 20,
                })}
              </span>
            )}
          </DialogTitle>
          <DialogDescription
            className={cn(
              "text-sm sm:text-base",
              "text-neutral-600 dark:text-muted-foreground"
            )}
          >
            {isPolishing
              ? t("description.polishing")
              : polishedContent
                ? t("description.finished")
                : t("description.ready")}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-3.5 py-2">
          <div className="flex items-center gap-2 text-xs text-foreground">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{tJpMask("label")}</span>
          </div>
          <Switch
            checked={autoMaskPii}
            onCheckedChange={setAutoMaskPii}
            aria-label={tJpMask("label")}
          />
        </div>

        {originalCliches.length > 0 && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
            <div>
              {t("clicheWarning", {
                phrases: originalCliches.map((c) => c.phrase).join(", "),
              })}
            </div>
          </div>
        )}

        {!session && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/25 bg-amber-500/5 px-3.5 py-2.5">
            <div className="flex items-center gap-2 text-xs text-foreground">
              <Crown className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>{t("proSignInPrompt")}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {HAS_IOS_APP_STORE && (
                <Button
                  asChild
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-8 rounded-lg text-xs text-muted-foreground hover:text-foreground"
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
              {proCloudPolishConfigured && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 rounded-lg text-xs"
                  onClick={() => {
                    void startAppleSignIn(window.location.pathname).catch((err) => {
                      toast.error(
                        err instanceof Error ? err.message : t("error.polishFailed")
                      );
                    });
                  }}
                >
                  {t("signInWithApple")}
                </Button>
              )}
            </div>
          </div>
        )}

        {session && !entitlement.isPro && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5">
            <div className="flex items-center gap-2 text-xs text-amber-900 dark:text-amber-200">
              <Crown className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>{t("error.proRequired")}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {HAS_IOS_APP_STORE && (
                <Button
                  asChild
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 rounded-lg text-xs"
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
                className="h-8 rounded-lg text-xs"
                onClick={() => {
                  void refreshEntitlement().catch((err) => {
                    toast.error(
                      err instanceof Error ? err.message : t("error.polishFailed")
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
                {t("refreshStatus")}
              </Button>
            </div>
          </div>
        )}

        {hasProCloudCredits && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/20 bg-primary/5 px-3.5 py-2.5">
            <span className="text-xs text-foreground">
              {t("usingProCreditsMode", {
                remaining: entitlement.creditsRemaining,
                total: entitlement.creditsTotal || 20,
              })}
            </span>
          </div>
        )}

        {session && entitlement.isPro && entitlement.creditsRemaining === 0 && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200">
            {t("proCreditsExhaustedNotice")}
          </div>
        )}

        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(["light", "star", "pivot"] as const).map((mode) => (
              <Button
                key={mode}
                type="button"
                size="sm"
                variant={presetMode === mode ? "default" : "outline"}
                disabled={isPolishing}
                onClick={() => setPresetMode(mode)}
                className="h-7 rounded-full px-3 text-xs"
              >
                {t(`modes.${mode}`)}
              </Button>
            ))}
          </div>

          {presetMode === "pivot" && (
            <Input
              value={targetPivotRole}
              onChange={(e) => setTargetPivotRole(e.target.value)}
              disabled={isPolishing}
              placeholder={t("modes.pivotRolePlaceholder")}
              className="h-8 text-xs rounded-xl"
            />
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <Input
              value={guidedScope}
              onChange={(e) => setGuidedScope(e.target.value)}
              disabled={isPolishing}
              placeholder={t("guidedQuestions.scopePlaceholder")}
              className="h-8 text-xs rounded-xl"
            />
            <Input
              value={guidedOutcome}
              onChange={(e) => setGuidedOutcome(e.target.value)}
              disabled={isPolishing}
              placeholder={t("guidedQuestions.outcomePlaceholder")}
              className="h-8 text-xs rounded-xl"
            />
          </div>

          <div className="space-y-2">
            <Label
              htmlFor="custom-instructions"
              className="text-sm font-medium text-neutral-600 dark:text-muted-foreground"
            >
              {t("customInstructions")}
            </Label>
            <Textarea
              id="custom-instructions"
              placeholder={t("customInstructionsPlaceholder")}
              value={customInstructions}
              onChange={(e) => setCustomInstructions(e.target.value)}
              disabled={isPolishing}
              rows={2}
              className={cn(
                "resize-none rounded-xl border",
                "bg-neutral-50 dark:bg-secondary/50",
                "border-neutral-200 dark:border-border",
                "text-neutral-700 dark:text-foreground/85"
              )}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2 px-2">
              <div className="w-1.5 h-1.5 rounded-full bg-neutral-500 dark:bg-muted-foreground" />
              <span className="text-sm font-medium text-neutral-600 dark:text-muted-foreground">
                {t("content.original")}
              </span>
            </div>
            <div className="relative rounded-xl border bg-neutral-50 dark:bg-secondary/50 border-neutral-200 dark:border-border p-5 h-[340px] overflow-auto shadow-sm">
              <div
                className={cn(
                  MARKDOWN_PREVIEW_CLASS,
                  "text-neutral-700 dark:text-foreground/85"
                )}
                dangerouslySetInnerHTML={{
                  __html: mdPreview.render(originalMarkdown),
                }}
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 px-2">
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                <span className="text-sm font-medium text-primary">
                  {diffItems.length > 0 ? t("diffReviewTitle") : t("content.polished")}
                </span>
              </div>
              {diffItems.length > 0 && (
                <span className="text-[11px] text-muted-foreground">
                  {t("diffReviewHint")}
                </span>
              )}
            </div>
            <div
              ref={polishedContentRef}
              className="relative rounded-xl border bg-primary/[0.02] dark:bg-secondary/50 border-primary/20 dark:border-border p-4 h-[340px] overflow-auto shadow-sm scroll-smooth"
            >
              {isPolishing || diffItems.length === 0 ? (
                <div
                  className={cn(
                    MARKDOWN_PREVIEW_CLASS,
                    "text-neutral-800 dark:text-foreground p-1"
                  )}
                  dangerouslySetInnerHTML={{
                    __html: mdPreview.render(polishedContent),
                  }}
                />
              ) : (
                <div className="space-y-3">
                  {diffItems.map((item) => {
                    const isRejected = item.decision === "rejected";
                    const isEditing = editingBulletId === item.id;
                    return (
                      <div
                        key={item.id}
                        className={cn(
                          "rounded-xl border p-3 text-xs leading-relaxed transition-colors",
                          isRejected
                            ? "border-border/60 bg-muted/40 opacity-65"
                            : "border-emerald-500/30 bg-card"
                        )}
                      >
                        {isEditing ? (
                          <Textarea
                            rows={3}
                            value={item.editedText}
                            onChange={(e) => updateBulletText(item.id, e.target.value)}
                            className="text-xs mb-2"
                          />
                        ) : (
                          <div className="whitespace-pre-wrap">
                            {item.editedText !== item.proposed ? (
                              <span className="text-foreground">{item.editedText}</span>
                            ) : (
                              item.tokens.map((tok, idx) => {
                                if (tok.type === "removed") {
                                  return (
                                    <span
                                      key={idx}
                                      className="bg-red-500/15 text-red-700 dark:text-red-300 line-through px-0.5 rounded-sm"
                                    >
                                      {tok.text}
                                    </span>
                                  );
                                }
                                if (tok.type === "added") {
                                  return (
                                    <span
                                      key={idx}
                                      className="bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 font-medium px-0.5 rounded-sm"
                                    >
                                      {tok.text}
                                    </span>
                                  );
                                }
                                return <span key={idx}>{tok.text}</span>;
                              })
                            )}
                          </div>
                        )}

                        {item.hasMissingMetricPlaceholder && (
                          <div className="mt-2 rounded-md bg-blue-500/10 border border-blue-500/25 px-2 py-1 text-[11px] text-blue-800 dark:text-blue-300">
                            {t("metricFollowUpPrompt")}
                          </div>
                        )}

                        <div className="mt-2.5 flex items-center justify-end gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant={item.decision === "accepted" ? "default" : "outline"}
                            className="h-6 px-2 text-[11px] gap-1"
                            onClick={() => updateBulletDecision(item.id, "accepted")}
                          >
                            <Check className="h-3 w-3" />
                            <span>{t("diffAccept")}</span>
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-6 px-2 text-[11px] gap-1"
                            onClick={() =>
                              setEditingBulletId(isEditing ? null : item.id)
                            }
                          >
                            <Pencil className="h-3 w-3" />
                            <span>{t("diffEdit")}</span>
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant={isRejected ? "destructive" : "outline"}
                            className="h-6 px-2 text-[11px] gap-1"
                            onClick={() => updateBulletDecision(item.id, "rejected")}
                          >
                            <X className="h-3 w-3" />
                            <span>{t("diffReject")}</span>
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        <DialogFooter className="mt-4 flex items-center gap-3">
          <Button
            onClick={handlePolish}
            disabled={isPolishing || !hasProCloudCredits}
            variant="secondary"
            className="flex-1 h-11"
          >
            {isPolishing ? (
              <div className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                {t("button.generating")}
              </div>
            ) : !polishedContent ? (
              t("button.start")
            ) : (
              t("button.regenerate")
            )}
          </Button>

          <Button
            onClick={handleApply}
            disabled={!polishedContent || isPolishing}
            className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground h-11"
          >
            {t("button.apply")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
