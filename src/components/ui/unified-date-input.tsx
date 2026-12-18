
import { DateInput } from "@heroui/date-input";
import { HeroUIProvider } from "@heroui/react";
import { CalendarDate, parseDate } from "@internationalized/date";
import { useState, useEffect } from "react";
import { cn, isPresentToken, toBcp47Locale } from "@/lib/utils";

import { useLocale } from "@/i18n/compat/client";

interface UnifiedDateInputProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  placeholder?: string;
  isRequired?: boolean;
  className?: string;
  granularity?: "day" | "month";
}

function valueHasDayComponent(input: string): boolean {
  const trimmed = (input || "").trim();
  if (!trimmed) return false;
  return /^\d{4}[./-]\d{1,2}[./-]\d{1,2}$/.test(trimmed);
}

export function UnifiedDateInput({
  value,
  onChange,
  label,
  isRequired,
  className,
  granularity,
}: UnifiedDateInputProps) {
  const currentLocale = useLocale();
  const dateLocale = toBcp47Locale(currentLocale);
  const effectiveGranularity: "day" | "month" =
    granularity ?? (valueHasDayComponent(value) ? "day" : "month");

  const parseValue = (input: string): CalendarDate | null => {
    if (!input) return null;
    try {
      const parts = input
        .trim()
        .replace(/[./]/g, "-")
        .split("-")
        .map((p) => p.trim());
      if (parts.length < 2) return null;
      const year = parts[0].padStart(4, "0");
      const month = parts[1].padStart(2, "0");
      const day = (parts[2] ?? "01").padStart(2, "0");
      return parseDate(`${year}-${month}-${day}`);
    } catch {
      return null;
    }
  };

  const isPresent = isPresentToken(value);

  const [selectedDate, setSelectedDate] = useState<CalendarDate | null>(() =>
    parseValue(value)
  );

  useEffect(() => {
    setSelectedDate(parseValue(value));
  }, [value]);

  const handleDateChange = (date: CalendarDate | null) => {
    setSelectedDate(date);
    if (!date) {
      onChange("");
      return;
    }
    const month = date.month.toString().padStart(2, "0");
    if (effectiveGranularity === "day") {
      const day = date.day.toString().padStart(2, "0");
      onChange(`${date.year}-${month}-${day}`);
      return;
    }
    onChange(`${date.year}/${month}`);
  };

  return (
    <div className={cn("w-full min-w-0", className)}>
      <HeroUIProvider locale={dateLocale}>
        <DateInput
          value={isPresent ? null : selectedDate}
          onChange={handleDateChange}
          isRequired={isRequired}
          granularity={effectiveGranularity as any}
          variant="bordered"
          labelPlacement="outside"
          shouldForceLeadingZeros
          isDisabled={isPresent}
          className={cn("w-full min-w-0", isPresent && "opacity-50")}
          classNames={{
            base: "w-full min-w-0",
            inputWrapper:
              "min-w-0 px-2 shadow-sm hover:border-primary/50 focus-within:ring-2 focus-within:ring-primary focus-within:border-primary bg-background",
          }}
        />
      </HeroUIProvider>
    </div>
  );
}
