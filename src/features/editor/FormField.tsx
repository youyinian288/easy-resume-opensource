import React, { useCallback, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useTranslations } from "@/i18n/LocaleProvider";
import { cn } from "@/shared/utils/formatters";
import { Switch } from "@/design-system/Switch";
import { UnifiedDateInput } from "@/design-system/DateInput";
import { UnifiedDateRangeInput } from "@/design-system/DateRangeInput";
import { useAIConfiguration } from "@/features/ai-config/useAIConfigGuard";

const LazyRichEditor = React.lazy(
  () => import("@/features/rich-text/RichTextEditor"),
);
const LazyPolishDialog = React.lazy(
  () => import("@/features/ai-tools/PolishTextModal"),
);

export const preloadRichTextEditor = () =>
  import("@/features/rich-text/RichTextEditor");

export type FormFieldType = "text" | "textarea" | "date" | "editor" | "date-range";

export interface FormFieldProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  type?: FormFieldType;
  placeholder?: string;
  required?: boolean;
  className?: string;
  showPresentSwitch?: boolean;
}

const INPUT_BASE_CLASS =
  "block w-full rounded-md border-0 py-1.5 px-3 text-foreground bg-background shadow-sm ring-1 ring-inset ring-input placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary sm:text-sm sm:leading-6";

function FormFieldInner({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  required,
  className,
  showPresentSwitch,
}: FormFieldProps) {
  const t = useTranslations();
  const { checkConfiguration } = useAIConfiguration();
  const [polishOpen, setPolishOpen] = useState(false);

  const presentToken = t("field.toPresent");
  const isPresent = useMemo(
    () => value === presentToken || value.endsWith(` - ${presentToken}`),
    [value, presentToken],
  );

  const handleTogglePresent = useCallback(
    (checked: boolean) => {
      if (type === "date") {
        onChange(checked ? presentToken : "");
        return;
      }
      if (type === "date-range") {
        const [start] = value.split(" - ");
        onChange(
          checked ? [start, presentToken].filter(Boolean).join(" - ") : start || "",
        );
      }
    },
    [onChange, presentToken, type, value],
  );

  const handleRequestPolish = useCallback(() => {
    if (checkConfiguration()) {
      setPolishOpen(true);
    }
  }, [checkConfiguration]);

  const header = label ? (
    <div className="mb-1.5 flex items-center justify-between font-medium">
      <span className="text-sm text-foreground">{label}</span>
      {showPresentSwitch && (
        <div className="flex items-center gap-2">
          <Switch checked={isPresent} onCheckedChange={handleTogglePresent} />
          <span className="text-xs text-muted-foreground">{presentToken}</span>
        </div>
      )}
    </div>
  ) : null;

  const inputClass = cn(INPUT_BASE_CLASS, className);

  const renderControl = () => {
    switch (type) {
      case "date":
        return (
          <UnifiedDateInput
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            isRequired={required}
            className={className}
          />
        );
      case "date-range":
        return (
          <UnifiedDateRangeInput
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            className={className}
          />
        );
      case "textarea":
        return (
          <motion.textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className={inputClass}
            required={required}
            rows={4}
            whileHover={{ scale: 1.005 }}
            whileTap={{ scale: 0.995 }}
          />
        );
      case "editor":
        return (
          <>
            <div className="mt-1.5">
              <React.Suspense
                fallback={
                  <div className="min-h-[160px] rounded-lg border border-border bg-card/50" />
                }
              >
                <LazyRichEditor
                  content={value || ""}
                  onChange={onChange}
                  placeholder={placeholder}
                  onPolish={handleRequestPolish}
                />
              </React.Suspense>
            </div>
            {polishOpen && (
              <React.Suspense fallback={null}>
                <LazyPolishDialog
                  open={polishOpen}
                  onOpenChange={setPolishOpen}
                  content={value || ""}
                  onApply={onChange}
                />
              </React.Suspense>
            )}
          </>
        );
      default:
        return (
          <motion.input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className={inputClass}
            required={required}
            whileHover={{ scale: 1.005 }}
            whileTap={{ scale: 0.995 }}
          />
        );
    }
  };

  if (type === "text" || type === "textarea") {
    return (
      <label className="block">
        {header}
        {renderControl()}
      </label>
    );
  }

  return (
    <div className="block">
      {header}
      {renderControl()}
    </div>
  );
}

const FormField = React.memo(FormFieldInner);
export default FormField;
