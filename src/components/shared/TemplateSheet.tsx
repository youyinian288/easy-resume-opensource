import React, { Suspense, useState } from "react";
import { PanelsLeftBottom } from "lucide-react";
import { Sheet, SheetTrigger } from "@/components/ui/sheet-no-overlay";

const loadTemplateSheetContent = () => import("./TemplateSheetContent");
const TemplateSheetContent = React.lazy(loadTemplateSheetContent);

const TemplateSheet = () => {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label="Switch Template"
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded text-inherit hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onPointerEnter={() => void loadTemplateSheetContent()}
          onFocus={() => void loadTemplateSheetContent()}
        >
          <PanelsLeftBottom size={20} />
        </button>
      </SheetTrigger>
      {open && (
        <Suspense fallback={null}>
          <TemplateSheetContent />
        </Suspense>
      )}
    </Sheet>
  );
};

export default TemplateSheet;
