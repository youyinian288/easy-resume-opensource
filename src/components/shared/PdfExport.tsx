import React, { Suspense, useCallback, useState } from "react";
import { useTranslations } from "@/i18n/compat/client";
import { Download, Loader2, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";

const loadPdfExportDialogContent = () => import("./PdfExportDialogContent");
const PdfExportDialogContent = React.lazy(loadPdfExportDialogContent);

const PdfExport = ({ children }: { children?: React.ReactNode }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingText, setLoadingText] = useState("");
  const t = useTranslations("pdfExport");

  const handleLoadingChange = useCallback((loading: boolean, text: string) => {
    setIsLoading(loading);
    setLoadingText(text);
  }, []);

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(val) => {
        if (isLoading) return; // 导出中不允许关闭，以防止打断流程或丢失提示
        setIsOpen(val);
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("resume-export-dialog-change", {
              detail: { open: val },
            })
          );
        }
      }}
    >
      <DialogTrigger asChild>
        {children ? (
          children
        ) : (
          <Button
            onPointerEnter={() => void loadPdfExportDialogContent()}
            onFocus={() => void loadPdfExportDialogContent()}
            className="px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 transition-all hover:shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{loadingText}</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>{t("button.export")}</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-60 ml-0.5" />
              </>
            )}
          </Button>
        )}
      </DialogTrigger>

      {(isOpen || isLoading) && (
        <Suspense fallback={null}>
          <PdfExportDialogContent onLoadingChange={handleLoadingChange} />
        </Suspense>
      )}
    </Dialog>
  );
};

export default PdfExport;
