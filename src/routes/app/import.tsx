import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { AlertCircle, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import appCss from "@/app/globals.css?url";
import { Button } from "@/components/ui/button";
import { toPublicLocale, type AppLocale } from "@/i18n/config";
import { useLocale, useTranslations } from "@/i18n/compat/client";
import { useRouter } from "@/lib/navigation";
import { decodeResumeDraft } from "@/mcp/draftCodec";
import { useResumeStore } from "@/store/useResumeStore";
import type { ResumeData } from "@/types/resume";
import { normalizeImportedResumePayload } from "@/utils/resumeJsonImport";

export const Route = createFileRoute("/app/import")({
  head: () => ({
    meta: [{ name: "robots", content: "noindex,nofollow" }],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  ssr: false,
  component: AppImportPage,
});

function readDraftTokenFromLocation(): string {
  if (typeof window === "undefined") return "";
  if (window.location.hash) {
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const fromHash = hashParams.get("draft")?.trim();
    if (fromHash) return fromHash;
  }
  const searchParams = new URLSearchParams(window.location.search);
  return searchParams.get("draft")?.trim() ?? "";
}

function AppImportPage() {
  const router = useRouter();
  const handledRef = useRef(false);
  const locale: AppLocale = useLocale() ?? toPublicLocale("en");
  const t = useTranslations("importPage");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingResume, setPendingResume] = useState<ResumeData | null>(null);

  useEffect(() => {
    if (handledRef.current) return;
    handledRef.current = true;

    const parseDraft = async () => {
      const token = readDraftTokenFromLocation();
      if (!token) {
        setErrorMessage(t("missingDraft"));
        return;
      }

      try {
        const decoded = await decodeResumeDraft(token);
        const resume = normalizeImportedResumePayload(decoded, {
          locale,
          preserveId: false,
          allowEmpty: true,
        });
        setPendingResume(resume);
      } catch (error) {
        const detail = error instanceof Error ? error.message : "";
        const invalidMessage = t("invalidDraft");
        setErrorMessage(
          detail ? `${invalidMessage} (${detail})` : invalidMessage
        );
      }
    };

    void parseDraft();
  }, [locale, t]);

  const handleConfirmImport = () => {
    if (!pendingResume) return;
    useResumeStore.getState().addResume(pendingResume);
    window.history.replaceState({}, "", "/app/import");
    toast.success(t("success"));

    const targetPath = `/app/workbench/${pendingResume.id}`;
    router.replace({
      to: "/app/workbench/$id",
      params: { id: pendingResume.id },
    });
    requestAnimationFrame(() => {
      if (window.location.pathname !== targetPath) {
        window.location.replace(targetPath);
      }
    });
  };

  if (errorMessage) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 text-center shadow-sm">
          <AlertCircle className="mx-auto mb-3 h-8 w-8 text-destructive" />
          <h1 className="text-lg font-semibold text-foreground">
            {t("errorTitle")}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">{errorMessage}</p>
          <Button
            className="mt-5 w-full"
            onClick={() => router.replace("/app/dashboard/resumes")}
          >
            {t("backToResumes")}
          </Button>
        </div>
      </div>
    );
  }

  if (pendingResume) {
    const enabledSectionCount = pendingResume.menuSections.filter(
      (section) => section.enabled !== false
    ).length;

    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-foreground">
                {t("confirmTitle")}
              </h1>
              <p className="text-xs text-muted-foreground">
                {t("confirmDescription")}
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-2.5 rounded-xl border border-border bg-muted/50 p-4 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">{t("nameLabel")}</span>
              <span className="font-medium text-foreground truncate">
                {pendingResume.basic.name || pendingResume.title || t("unnamedDraft")}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">{t("templateLabel")}</span>
              <span className="font-medium text-foreground">
                {pendingResume.templateId}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">{t("sectionsLabel")}</span>
              <span className="font-medium text-foreground">
                {enabledSectionCount}
              </span>
            </div>
          </div>

          <div className="mt-5 flex gap-2.5">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => {
                window.history.replaceState({}, "", "/app/import");
                router.replace("/app/dashboard/resumes");
              }}
            >
              {t("cancelButton")}
            </Button>
            <Button className="flex-1" onClick={handleConfirmImport}>
              {t("confirmButton")}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="flex flex-col items-center gap-3 text-center">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">{t("loading")}</p>
      </div>
    </div>
  );
}
