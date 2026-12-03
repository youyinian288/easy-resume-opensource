import React, { useRef, useState } from "react";
import { Languages, Loader2, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/design-system/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/design-system/Dialog";
import { Label } from "@/design-system/Label";
import { Switch } from "@/design-system/Switch";
import { Textarea } from "@/design-system/Textarea";
import {
  getTaskModel,
  isModelConfigured,
  toAIConnection,
} from "@/config/ai-models";
import { useResumeStore } from "@/domain/resume/workspaceStore";
import { useAIConfigStore } from "@/features/ai-config/aiConfigStore";
import { generateResumeMarkdown } from "@/features/export/markdownSerializer";
import { useTranslations } from "@/i18n/LocaleProvider";
import { navigateToWorkbench, useRouter } from "@/shared/utils/navigation";
import {
  pdfImportErrorMessage,
  requestResumeTranslateEn,
} from "@/services/aiClient";
import {
  ResumeImportError,
  validateResume,
} from "@/domain/resume/importSchema";
import { createTranslatedEnglishResume } from "@/lib/usAts";

export interface TranslateResumeModalProps {
  children?: React.ReactNode;
}

export function TranslateResumeModal({ children }: TranslateResumeModalProps) {
  const [open, setOpen] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [usAtsMode, setUsAtsMode] = useState(true);
  const [instructions, setInstructions] = useState("");
  const controllerRef = useRef<AbortController | null>(null);

  const t = useTranslations("aiTranslateDialog");
  const allTranslations = useTranslations();
  const router = useRouter();

  const activeResume = useResumeStore((state) => state.activeResume);
  const addResume = useResumeStore((state) => state.addResume);
  const setActiveResume = useResumeStore((state) => state.setActiveResume);
  const aiConfig = useAIConfigStore();

  const chosenModel =
    [getTaskModel(aiConfig, "text"), getTaskModel(aiConfig, "pdf")].find(
      (model) => model && isModelConfigured(model)
    ) ?? null;

  const handleDialogToggle = (nextOpen: boolean) => {
    if (!nextOpen && translating) {
      controllerRef.current?.abort();
      setTranslating(false);
    }
    setOpen(nextOpen);
  };

  const executeTranslation = async () => {
    if (!activeResume) return;

    if (!chosenModel) {
      toast.error(
        <>
          <span>{t("error.configRequired")}</span>
          <Button
            variant="link"
            className="ml-1 h-auto p-0 font-bold text-primary underline underline-offset-4"
            onClick={() => {
              setOpen(false);
              router.push("/app/dashboard/ai");
            }}
          >
            {t("error.configureButton")}
          </Button>
        </>
      );
      return;
    }

    const sourceMarkdown = generateResumeMarkdown(activeResume, {
      locale: "zh",
    });
    if (!sourceMarkdown.trim()) {
      toast.error(t("error.emptyResume"));
      return;
    }

    setTranslating(true);
    const controller = new AbortController();
    controllerRef.current = controller;

    try {
      const result = await requestResumeTranslateEn(
        toAIConnection(chosenModel),
        sourceMarkdown,
        instructions,
        controller.signal
      );

      if (!result?.resume) {
        throw new ResumeImportError("invalidOutput");
      }

      const validated = validateResume(result.resume);
      const created = createTranslatedEnglishResume(
        activeResume,
        validated.resume,
        { usAtsMode }
      );

      const newId = addResume(created);
      setActiveResume(newId);
      setOpen(false);
      toast.success(t("toast.success"));
      navigateToWorkbench(router, newId);
    } catch (error) {
      if (
        controller.signal.aborted ||
        (error instanceof ResumeImportError && error.code === "cancelled")
      ) {
        return;
      }
      console.error("AI resume translation failed:", error);
      toast.error(pdfImportErrorMessage(error, allTranslations));
    } finally {
      setTranslating(false);
      controllerRef.current = null;
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleDialogToggle}>
      <DialogTrigger asChild>
        {children ?? (
          <Button
            variant="outline"
            size="sm"
            className="flex h-9 items-center gap-1.5 rounded-xl border-primary/25 px-3 text-xs font-medium hover:border-primary/50 hover:bg-primary/5 sm:text-sm"
          >
            <Languages className="h-4 w-4 text-primary" />
            <span className="hidden sm:inline">{t("trigger")}</span>
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="gap-5 sm:max-w-lg">
        <DialogHeader className="space-y-1.5">
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Sparkles className="h-5 w-5 text-primary" />
            <span>{t("title")}</span>
          </DialogTitle>
          <DialogDescription className="text-sm leading-relaxed">
            {t("description")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5 rounded-xl border border-border bg-muted/30 p-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <Label
                  htmlFor="translate-us-ats-switch"
                  className="cursor-pointer text-sm font-medium"
                >
                  {t("usAtsLabel")}
                </Label>
              </div>
              <Switch
                id="translate-us-ats-switch"
                checked={usAtsMode}
                disabled={translating}
                onCheckedChange={setUsAtsMode}
              />
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {t("usAtsDesc")}
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="translate-custom-instructions" className="text-sm">
              {t("instructionsLabel")}
            </Label>
            <Textarea
              id="translate-custom-instructions"
              rows={3}
              disabled={translating}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder={t("instructionsPlaceholder")}
              className="resize-none text-sm"
            />
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => handleDialogToggle(false)}
          >
            {translating ? t("cancelTranslating") : t("cancel")}
          </Button>
          <Button
            type="button"
            onClick={executeTranslation}
            disabled={translating || !activeResume}
            className="gap-2"
          >
            {translating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{t("translating")}</span>
              </>
            ) : (
              <>
                <Languages className="h-4 w-4" />
                <span>{t("confirm")}</span>
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default TranslateResumeModal;
