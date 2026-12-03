import { useState } from "react";
import { DateInput } from "@heroui/date-input";
import { HeroUIProvider } from "@heroui/react";
import { CalendarDate, parseDate } from "@internationalized/date";
import { useLocale } from "@/i18n/LocaleProvider";
import { cn } from "@/shared/utils/formatters";

export interface UnifiedDateRangeInputProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  placeholder?: string;
  className?: string;
}

const RANGE_SEPARATOR = " - ";
const ONGOING_MARKERS = new Set(["至今", "Present", "Now"]);

function parseDatePart(raw: string): CalendarDate | null {
  const token = raw.trim();
  if (!token || ONGOING_MARKERS.has(token)) return null;

  try {
    let iso = token.replace(/[./]/g, "-");
    if (iso.length === 7) iso += "-01";
    if (iso.length === 4) iso += "-01-01";
    return parseDate(iso);
  } catch {
    return null;
  }
}

function splitDateRange(rawRange: string): {
  start: CalendarDate | null;
  end: CalendarDate | null;
} {
  if (!rawRange) return { start: null, end: null };

  let startToken = "";
  let endToken = "";

  if (rawRange.includes(RANGE_SEPARATOR)) {
    [startToken, endToken] = rawRange.split(RANGE_SEPARATOR);
  } else {
    const match = /^([^\s]+)\s*(?:-|–|—)\s*([^\s]+)$/.exec(rawRange);
    if (match) {
      startToken = match[1];
      endToken = match[2];
    } else {
      startToken = rawRange;
    }
  }

  return {
    start: parseDatePart(startToken),
    end: parseDatePart(endToken),
  };
}

function formatYearMonth(date: CalendarDate): string {
  return `${date.year}/${String(date.month).padStart(2, "0")}`;
}

export function UnifiedDateRangeInput({
  value,
  onChange,
  className,
}: UnifiedDateRangeInputProps) {
  const locale = useLocale();
  const dateLocale = locale === "en" ? "en-US" : "zh-CN";
  const present = value.includes("至今") || value.includes("Present");

  const [range, setRange] = useState(() => splitDateRange(value));

  const commitRange = (
    nextStart: CalendarDate | null,
    nextEnd: CalendarDate | null
  ) => {
    const startStr = nextStart ? formatYearMonth(nextStart) : "";
    const endStr = present
      ? locale === "en"
        ? "Present"
        : "至今"
      : nextEnd
        ? formatYearMonth(nextEnd)
        : "";

    if (!startStr && !endStr) {
      onChange("");
    } else if (startStr && !endStr) {
      onChange(startStr);
    } else {
      onChange(`${startStr}${RANGE_SEPARATOR}${endStr}`);
    }
  };

  const wrapperClassNames = {
    inputWrapper:
      "h-9 min-h-0 border-0 bg-background px-3 py-0 shadow-sm ring-1 ring-inset ring-input hover:bg-muted/20",
    innerWrapper: "pb-0",
  };

  return (
    <div className={cn("w-full", className)}>
      <HeroUIProvider locale={dateLocale}>
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <DateInput
              value={range.start}
              onChange={(nextStart) => {
                setRange((prev) => {
                  const next = { start: nextStart, end: prev.end };
                  commitRange(next.start, next.end);
                  return next;
                });
              }}
              variant="bordered"
              granularity={"month" as any}
              shouldForceLeadingZeros
              aria-label={locale === "en" ? "Start date" : "开始日期"}
              classNames={wrapperClassNames}
            />
          </div>
          <span className="text-muted-foreground">-</span>
          <div className="relative flex-1">
            <DateInput
              value={present ? null : range.end}
              onChange={(nextEnd) => {
                setRange((prev) => {
                  const next = { start: prev.start, end: nextEnd };
                  commitRange(next.start, next.end);
                  return next;
                });
              }}
              variant="bordered"
              granularity={"month" as any}
              shouldForceLeadingZeros
              aria-label={locale === "en" ? "End date" : "结束日期"}
              isDisabled={present}
              className={cn(present && "opacity-50")}
              classNames={wrapperClassNames}
            />
          </div>
        </div>
      </HeroUIProvider>
    </div>
  );
}
