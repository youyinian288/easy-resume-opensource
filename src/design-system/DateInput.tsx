import { useEffect, useState } from "react";
import { DateInput } from "@heroui/date-input";
import { HeroUIProvider } from "@heroui/react";
import { CalendarDate, parseDate } from "@internationalized/date";
import { useLocale } from "@/i18n/LocaleProvider";
import { cn } from "@/shared/utils/formatters";

export interface UnifiedDateInputProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  placeholder?: string;
  isRequired?: boolean;
  className?: string;
}

function toCalendarDate(raw: string): CalendarDate | null {
  if (!raw) return null;
  try {
    let iso = raw.replace(/[./]/g, "-");
    if (iso.length === 7) iso = `${iso}-01`;
    return parseDate(iso);
  } catch {
    return null;
  }
}

export function UnifiedDateInput({
  value,
  onChange,
  isRequired,
  className,
}: UnifiedDateInputProps) {
  const locale = useLocale();
  const dateLocale = locale === "en" ? "en-US" : "zh-CN";
  const present =
    value === "至今" ||
    value === "Present" ||
    value.includes("Present") ||
    value.includes("至今");

  const [selected, setSelected] = useState<CalendarDate | null>(() =>
    toCalendarDate(value)
  );

  useEffect(() => {
    setSelected(toCalendarDate(value));
  }, [value]);

  const handleSelect = (date: CalendarDate | null) => {
    setSelected(date);
    if (!date) {
      onChange("");
      return;
    }
    onChange(`${date.year}/${String(date.month).padStart(2, "0")}`);
  };

  return (
    <div className={className}>
      <HeroUIProvider locale={dateLocale}>
        <DateInput
          value={present ? null : selected}
          onChange={handleSelect}
          isRequired={isRequired}
          granularity={"month" as any}
          variant="bordered"
          labelPlacement="outside"
          shouldForceLeadingZeros
          isDisabled={present}
          className={cn(present && "opacity-50")}
          classNames={{
            inputWrapper:
              "bg-background shadow-sm hover:border-primary/50 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary",
          }}
        />
      </HeroUIProvider>
    </div>
  );
}
