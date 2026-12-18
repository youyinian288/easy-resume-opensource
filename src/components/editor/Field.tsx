import React, { useState, useMemo, useCallback } from "react";
import { useTranslations } from "@/i18n/compat/client";

import { cn, isPresentToken } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { useAIConfiguration } from "@/hooks/useAIConfiguration";

const UnifiedDateInput = React.lazy(() =>
  import("../ui/unified-date-input").then((m) => ({
    default: m.UnifiedDateInput,
  }))
);
const UnifiedDateRangeInput = React.lazy(() =>
  import("../ui/unified-date-range-input").then((m) => ({
    default: m.UnifiedDateRangeInput,
  }))
);
const RichTextEditor = React.lazy(
  () => import("../shared/rich-editor/RichEditor")
);
const AIPolishDialog = React.lazy(
  () => import("../shared/ai/AIPolishDialog")
);

export const preloadRichTextEditor = () =>
  import("../shared/rich-editor/RichEditor");

interface FieldProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "textarea" | "date" | "editor" | "date-range";
  placeholder?: string;
  required?: boolean;
  className?: string;
  showPresentSwitch?: boolean;
  dateGranularity?: "day" | "month";
}

const Field = ({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  required,
  className,
  showPresentSwitch,
  dateGranularity,
}: FieldProps) => {
  const [showPolishDialog, setShowPolishDialog] = useState(false);
  const { checkConfiguration } = useAIConfiguration();
  const t = useTranslations();

  const isPresentValue = useMemo(() => {
    const trimmed = (value || "").trim();
    if (!trimmed) return false;
    if (trimmed === t("field.toPresent") || isPresentToken(trimmed)) return true;
    const parts = trimmed.split(/\s*(?:\s-\s|–|—|~|～)\s*/);
    if (parts.length >= 2) {
      const endPart = parts[parts.length - 1].trim();
      return endPart === t("field.toPresent") || isPresentToken(endPart);
    }
    return false;
  }, [value, t]);

  const handlePresentToggle = (checked: boolean) => {
    if (type === "date") {
      onChange(checked ? t("field.toPresent") : "");
    } else if (type === "date-range") {
      const trimmed = (value || "").trim();
      const parts = trimmed.split(/\s*(?:\s-\s|–|—|~|～)\s*/);
      const rawStart = parts[0]?.trim() || "";
      const start = isPresentToken(rawStart) || rawStart === t("field.toPresent") ? "" : rawStart;
      onChange(
        checked
          ? [start, t("field.toPresent")].filter(Boolean).join(" - ")
          : start || ""
      );
    }
  };

  const renderLabel = () => {
    if (!label) return null;
    return (
      <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1.5 font-medium">
        <span className="text-sm text-foreground min-w-0">{label}</span>
        {showPresentSwitch && (
          <div className="flex items-center gap-2">
            <Switch
              checked={isPresentValue}
              onCheckedChange={handlePresentToggle}
            />
            <span className="text-xs text-muted-foreground">
              {t("field.toPresent")}
            </span>
          </div>
        )}
      </div>
    );
  };

  const inputStyles = cn(
    "block w-full rounded-md border-0 py-1.5 px-3",
    "text-foreground bg-background",
    "shadow-sm ring-1 ring-inset ring-input",
    "placeholder:text-muted-foreground",
    "focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary",
    "sm:text-sm sm:leading-6",
    className
  );

  if (type === "date") {
    return (
      <div className="block">
        {renderLabel()}
        <React.Suspense
          fallback={<div className="h-9 w-full rounded-md bg-muted/50" />}
        >
          <UnifiedDateInput
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            isRequired={required}
            className={className}
            granularity={dateGranularity}
          />
        </React.Suspense>
      </div>
    );
  }

  if (type === "date-range") {
    return (
      <div className="block">
        {renderLabel()}
        <React.Suspense
          fallback={<div className="h-9 w-full rounded-md bg-muted/50" />}
        >
          <UnifiedDateRangeInput
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            className={className}
          />
        </React.Suspense>
      </div>
    );
  }

  if (type === "textarea") {
    return (
      <label className="block">
        {renderLabel()}
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={inputStyles}
          required={required}
          rows={4}
        />
      </label>
    );
  }

  const handlePolish = useCallback(() => {
    if (checkConfiguration()) {
      setShowPolishDialog(true);
    }
  }, [checkConfiguration]);

  if (type === "editor") {
    return (
      <div className="block">
        {renderLabel()}
        <div className="mt-1.5">
          <React.Suspense
            fallback={
              <div className="min-h-[160px] rounded-lg border border-border bg-card/50" />
            }
          >
            <RichTextEditor
              content={value || ""}
              onChange={onChange}
              placeholder={placeholder}
              onPolish={handlePolish}
            />
          </React.Suspense>
        </div>

        {showPolishDialog && (
          <React.Suspense fallback={null}>
            <AIPolishDialog
              open={showPolishDialog}
              onOpenChange={setShowPolishDialog}
              content={value || ""}
              onApply={(content) => {
                onChange(content);
              }}
            />
          </React.Suspense>
        )}
      </div>
    );
  }

  return (
    <label className="block">
      {renderLabel()}
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={inputStyles}
        required={required}
      />
    </label>
  );
};

export default React.memo(Field);
