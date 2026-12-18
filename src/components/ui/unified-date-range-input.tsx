
import { DateInput } from "@heroui/date-input";
import { HeroUIProvider } from "@heroui/react";
import { CalendarDate, parseDate } from "@internationalized/date";
import { useEffect, useState } from "react";
import { cn, isPresentToken, toBcp47Locale } from "@/lib/utils";

import { useLocale, useTranslations } from "@/i18n/compat/client";

interface UnifiedDateRangeInputProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  placeholder?: string;
  className?: string;
}

const SEPARATOR = " - ";

const parsePart = (part: string): CalendarDate | null => {
  if (!part) return null;
  const cleanPart = part.trim();
  if (isPresentToken(cleanPart)) return null;

  try {
    // Support European MM/YYYY or MM.YYYY formats (e.g. "07/2021", "07.2021")
    const mmYyyy = cleanPart.match(/^(\d{1,2})[./-](\d{4})$/);
    if (mmYyyy) {
      const month = Number(mmYyyy[1]);
      const year = Number(mmYyyy[2]);
      if (month >= 1 && month <= 12 && year >= 1900 && year <= 2100) {
        return parseDate(`${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-01`);
      }
    }
    const parts = cleanPart.replace(/[./]/g, "-").split("-").map((p) => p.trim());
    if (parts.length === 1 && /^\d{4}$/.test(parts[0])) {
      return parseDate(`${parts[0]}-01-01`);
    }
    if (parts.length >= 2 && /^\d{4}$/.test(parts[0])) {
      const year = parts[0];
      const month = parts[1].padStart(2, "0");
      const day = (parts[2] ?? "01").padStart(2, "0");
      return parseDate(`${year}-${month}-${day}`);
    }
    return null;
  } catch {
    return null;
  }
};

const splitRangeParts = (rangeValue: string): { startStr: string; endStr: string } => {
  if (!rangeValue) return { startStr: "", endStr: "" };
  const trimmed = rangeValue.trim();
  if (trimmed.includes(SEPARATOR)) {
    const idx = trimmed.indexOf(SEPARATOR);
    return {
      startStr: trimmed.slice(0, idx).trim(),
      endStr: trimmed.slice(idx + SEPARATOR.length).trim(),
    };
  }
  const match = trimmed.match(/^(.+?)\s*(?:\s-\s|–|—|~|～)\s*(.+)$/);
  if (match) {
    return { startStr: match[1].trim(), endStr: match[2].trim() };
  }
  return { startStr: trimmed, endStr: "" };
};

const parseRange = (rangeValue: string) => {
  const { startStr, endStr } = splitRangeParts(rangeValue);
  return { start: parsePart(startStr), end: parsePart(endStr) };
};

export function UnifiedDateRangeInput({
  value,
  onChange,
  className,
}: UnifiedDateRangeInputProps) {
  const currentLocale = useLocale();
  const t = useTranslations("dateRangeInput");
  const dateLocale = toBcp47Locale(currentLocale);

  const [range, setRange] = useState<{ start: CalendarDate | null; end: CalendarDate | null }>(
    () => parseRange(value)
  );

  useEffect(() => {
    setRange(parseRange(value));
  }, [value]);

  const { startStr: rawStartStr, endStr: rawEndStr } = splitRangeParts(value);
  const isPresent = isPresentToken(rawEndStr) || isPresentToken(value);

  const updateValue = (
    newStart: CalendarDate | null,
    newEnd: CalendarDate | null
  ) => {
    const format = (d: CalendarDate) =>
      `${d.year}/${d.month.toString().padStart(2, "0")}`;

    const startStr = newStart ? format(newStart) : rawStartStr;
    const endStr = isPresent
      ? t("present")
      : (newEnd ? format(newEnd) : "");

    if (!startStr && !endStr) {
      onChange("");
      return;
    }

    if (startStr && !endStr) {
      onChange(startStr);
      return;
    }

    onChange(`${startStr}${SEPARATOR}${endStr}`);
  };

  const handleStartChange = (newStart: CalendarDate | null) => {
    setRange((prev) => {
      const next = { start: newStart, end: prev.end };
      updateValue(next.start, next.end);
      return next;
    });
  };

  const handleEndChange = (newEnd: CalendarDate | null) => {
    setRange((prev) => {
      const next = { start: prev.start, end: newEnd };
      updateValue(next.start, next.end);
      return next;
    });
  };

  return (
    <div className={cn("w-full", className)}>
      <HeroUIProvider locale={dateLocale}>
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <DateInput
              value={range.start}
              onChange={handleStartChange}
              variant="bordered"
              granularity={"month" as any}
              shouldForceLeadingZeros
              aria-label={t("startDate")}
              classNames={{
                inputWrapper:
                  "bg-background hover:bg-muted h-9 min-h-0 py-0 px-3 shadow-sm ring-1 ring-inset ring-input border-0",
                innerWrapper: "pb-0",
              }}
            />
          </div>
          <span className="text-muted-foreground">-</span>
          <div className="flex-1 relative">
            <DateInput
              value={isPresent ? null : range.end}
              onChange={handleEndChange}
              variant="bordered"
              granularity={"month" as any}
              shouldForceLeadingZeros
              aria-label={t("endDate")}
              isDisabled={isPresent}
              className={cn(isPresent && "opacity-50")}
              classNames={{
                inputWrapper:
                  "bg-background hover:bg-muted h-9 min-h-0 py-0 px-3 shadow-sm ring-1 ring-inset ring-input border-0",
                innerWrapper: "pb-0",
              }}
            />
          </div>
        </div>
      </HeroUIProvider>
    </div>
  );

}
