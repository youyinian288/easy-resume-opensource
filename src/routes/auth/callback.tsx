import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Loader2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import appCss from "@/app/globals.css?url";
import { useRouter } from "@/lib/navigation";
import { useTranslations } from "@/i18n/compat/client";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/store/useAuthStore";
import { syncAllResumesWithCloud } from "@/utils/cloudResumeSync";

export const Route = createFileRoute("/auth/callback")({
  head: () => ({
    meta: [{ name: "robots", content: "noindex,nofollow" }],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  ssr: false,
  component: AuthCallbackPage,
});

function AuthCallbackPage() {
  const router = useRouter();
  const t = useTranslations("dashboard.settings.cloudAccount");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const handledCodeRef = useRef<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauthError = params.get("error_description") || params.get("error");
    if (oauthError) {
      setErrorMessage(oauthError);
      return;
    }

    const code = params.get("code")?.trim() ?? "";
    if (!code) {
      setErrorMessage(t("callbackMissingCode"));
      return;
    }

    if (handledCodeRef.current === code) {
      return;
    }
    handledCodeRef.current = code;

    const handleCallback = async () => {
      try {
        const { returnTo } = await useAuthStore
          .getState()
          .completeAuthCallback(code);
        if (useAuthStore.getState().entitlement.isPro) {
          await syncAllResumesWithCloud().catch(() => {});
        }
        toast.success(t("signInSuccess"));
        router.replace(returnTo || "/app/dashboard/settings");
      } catch (error) {
        setErrorMessage(
          error instanceof Error ? error.message : t("signInFailed")
        );
      }
    };

    void handleCallback();
  }, [router, t]);

  if (errorMessage) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 text-center shadow-sm">
          <AlertCircle className="mx-auto mb-3 h-8 w-8 text-destructive" />
          <h1 className="text-lg font-semibold text-foreground">
            {t("signInFailedTitle")}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">{errorMessage}</p>
          <Button
            className="mt-5 w-full"
            onClick={() => router.replace("/app/dashboard/settings")}
          >
            {t("backToSettings")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="flex flex-col items-center gap-3 text-center">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">{t("completingSignIn")}</p>
      </div>
    </div>
  );
}
