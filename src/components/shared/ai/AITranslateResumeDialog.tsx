import React, { Suspense, useRef, useState } from "react";
import { Languages } from "lucide-react";
import { useTranslations } from "@/i18n/compat/client";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { ResumeData } from "@/types/resume";

const loadTranslateContent = () => import("./AITranslateResumeDialogContent");
const AITranslateResumeDialogContent = React.lazy(loadTranslateContent);

/**
 * Strip direct personal identifiers and contact details before sending resume
 * content to the cloud AI translation endpoint; these fields are restored
 * locally on the device after translation returns.
 */
export function sanitizeResumeForTranslation(resume: ResumeData): ResumeData {
  return {
    ...resume,
    basic: {
      ...resume.basic,
      name: "",
      email: "",
      phone: "",
      birthDate: "",
      photo: "",
      signatureImage: undefined,
      customFields: [],
      furigana: undefined,
      nearestStation: undefined,
      commuteTime: undefined,
      dependentsCount: undefined,
      hasSpouse: undefined,
      birthPlace: undefined,
      nationality: undefined,
      drivingLicense: undefined,
      githubKey: "",
      githubUseName: "",
      workAuthorization: undefined,
    },
  };
}

interface AITranslateResumeDialogProps {
  children?: React.ReactNode;
}

export function AITranslateResumeDialog({
  children,
}: AITranslateResumeDialogProps) {
  const [open, setOpen] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const t = useTranslations("aiTranslateDialog");

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && isTranslating) {
      abortControllerRef.current?.abort();
      setIsTranslating(false);
    }
    setOpen(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {children ?? (
          <Button
            variant="outline"
            size="sm"
            onPointerEnter={() => void loadTranslateContent()}
            onFocus={() => void loadTranslateContent()}
            className="h-9 px-3 rounded-xl text-xs sm:text-sm font-medium flex items-center gap-1.5 border-primary/25 hover:border-primary/50 hover:bg-primary/5"
          >
            <Languages className="w-4 h-4 text-primary" />
            <span className="hidden sm:inline">{t("trigger")}</span>
          </Button>
        )}
      </DialogTrigger>

      {(open || isTranslating) && (
        <Suspense fallback={null}>
          <AITranslateResumeDialogContent
            open={open}
            isTranslating={isTranslating}
            setIsTranslating={setIsTranslating}
            abortControllerRef={abortControllerRef}
            onRequestClose={() => handleOpenChange(false)}
          />
        </Suspense>
      )}
    </Dialog>
  );
}

export default AITranslateResumeDialog;
