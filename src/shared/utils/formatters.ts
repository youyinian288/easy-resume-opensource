import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { RESUME_DATE_FORMATS, type ResumeDateFormat } from "@/types/resume";

const DEFAULT_RANGE_SEPARATOR = " - ";
const COMPACT_DASH_RANGE_SEPARATOR = " – ";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function normalizeDateFormat(
  value: unknown
): ResumeDateFormat | undefined {
  if (
    typeof value === "string" &&
    (RESUME_DATE_FORMATS as readonly string[]).includes(value)
  ) {
    return value as ResumeDateFormat;
  }
  return undefined;
}

function parseUtcYearMonth(raw: string): Date | null {
  const match = /^(\d{4})[.\-/](\d{2})(?:-\d{2})?$/.exec(raw);
  if (!match) return null;
  const year = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10);
  return new Date(Date.UTC(year, month - 1, 1));
}

function formatDateByLocaleDefault(
  date: Date,
  raw: string,
  locale: string
): string {
  try {
    if (locale === "zh" || locale === "zh-CN") {
      const m = String(date.getUTCMonth() + 1).padStart(2, "0");
      return `${date.getUTCFullYear()}/${m}`;
    }
    return new Intl.DateTimeFormat(locale, {
      year: "numeric",
      month: "2-digit",
      timeZone: "UTC",
    }).format(date);
  } catch {
    return raw;
  }
}

const PRESET_FORMATTERS: Record<
  ResumeDateFormat,
  (date: Date, locale: string) => string
> = {
  "YYYY/MM": (date) =>
    `${date.getUTCFullYear()}/${String(date.getUTCMonth() + 1).padStart(2, "0")}`,
  "YYYY.MM": (date) =>
    `${date.getUTCFullYear()}.${String(date.getUTCMonth() + 1).padStart(2, "0")}`,
  "YYYY-MM": (date) =>
    `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`,
  "MM/YYYY": (date) =>
    `${String(date.getUTCMonth() + 1).padStart(2, "0")}/${date.getUTCFullYear()}`,
  "short-month": (date, locale) => {
    if (locale === "zh" || locale === "zh-CN") {
      return `${date.getUTCFullYear()}年${String(date.getUTCMonth() + 1).padStart(2, "0")}月`;
    }
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      timeZone: "UTC",
    }).format(date);
  },
};

export function formatDateString(
  dateStr: string | undefined,
  locale = "zh",
  dateFormat?: ResumeDateFormat
): string {
  if (!dateStr) return "";

  if (dateStr.includes(DEFAULT_RANGE_SEPARATOR)) {
    const [start, end] = dateStr.split(DEFAULT_RANGE_SEPARATOR);
    return formatDateRange(start, end, locale, dateFormat);
  }

  const parsed = parseUtcYearMonth(dateStr);
  if (!parsed) return dateStr;

  const preset = normalizeDateFormat(dateFormat);
  if (!preset) {
    return formatDateByLocaleDefault(parsed, dateStr, locale);
  }

  try {
    return PRESET_FORMATTERS[preset](parsed, locale);
  } catch {
    return dateStr;
  }
}

export function formatDateRange(
  startDate: string | undefined,
  endDate: string | undefined,
  locale = "zh",
  dateFormat?: ResumeDateFormat
): string {
  const start = formatDateString(startDate, locale, dateFormat).trim();
  const end = formatDateString(endDate, locale, dateFormat).trim();
  const separator =
    normalizeDateFormat(dateFormat) === "YYYY-MM"
      ? COMPACT_DASH_RANGE_SEPARATOR
      : DEFAULT_RANGE_SEPARATOR;

  return [start, end].filter(Boolean).join(separator);
}
