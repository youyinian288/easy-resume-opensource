import React, { Suspense, useState } from "react";
import { FileSearch } from "lucide-react";
import { useTranslations } from "@/i18n/compat/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";

const loadAtsCheckDialogContent = () => import("./AtsCheckDialogContent");
const AtsCheckDialogContent = React.lazy(loadAtsCheckDialogContent);

interface AtsCheckDialogProps {
  children?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export const AtsCheckDialog: React.FC<AtsCheckDialogProps> = ({
  children,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
}) => {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = controlledOnOpenChange ?? setUncontrolledOpen;
  const t = useTranslations("atsCheckDialog");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {children ? (
        <DialogTrigger asChild onPointerEnter={() => void loadAtsCheckDialogContent()}>
          {children}
        </DialogTrigger>
      ) : controlledOpen === undefined ? (
        <DialogTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label={t("trigger")}
            title={t("trigger")}
            onPointerEnter={() => void loadAtsCheckDialogContent()}
            onFocus={() => void loadAtsCheckDialogContent()}
            className="h-9 px-2.5 sm:px-3 rounded-xl text-xs sm:text-sm font-medium flex items-center gap-1.5"
          >
            <FileSearch className="w-4 h-4 text-primary shrink-0" />
            <span className="hidden sm:inline">{t("trigger")}</span>
          </Button>
        </DialogTrigger>
      ) : null}

      {open && (
        <Suspense fallback={null}>
          <AtsCheckDialogContent />
        </Suspense>
      )}
    </Dialog>
  );
};

export default AtsCheckDialog;
