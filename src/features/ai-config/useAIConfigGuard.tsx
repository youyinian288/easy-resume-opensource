import { useCallback } from "react";
import { toast } from "sonner";
import { Button } from "@/design-system/Button";
import { useAIConfigStore } from "@/features/ai-config/aiConfigStore";
import { useTranslations } from "@/i18n/LocaleProvider";
import { useRouter } from "@/shared/utils/navigation";

export function useAIConfigGuard() {
  const router = useRouter();
  const t = useTranslations("previewDock.grammarCheck");
  const isConfigured = useAIConfigStore((state) => state.isConfigured);

  const checkConfiguration = useCallback(() => {
    if (isConfigured()) {
      return true;
    }

    toast.error(
      <>
        <span>{t("configurePrompt")}</span>
        <Button
          variant="link"
          className="ml-1 h-auto p-0 font-bold text-[#D97757] underline decoration-[#D97757]/30 underline-offset-4"
          onClick={() => router.push("/app/dashboard/ai")}
        >
          {t("configureButton")}
        </Button>
      </>
    );
    return false;
  }, [isConfigured, router, t]);

  return { checkConfiguration };
}

export const useAIConfiguration = useAIConfigGuard;
