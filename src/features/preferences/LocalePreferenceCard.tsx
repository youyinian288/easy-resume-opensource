import { Check, Languages } from "lucide-react";
import type { Locale } from "@/i18n/localeConfig";
import { useLocaleSwitch } from "@/features/i18n/useLocaleSwitch";
import { useTranslations } from "@/i18n/LocaleProvider";
import { cn } from "@/shared/utils/formatters";

interface LocaleItem {
  value: Locale;
  labelKey: "zh" | "en";
  glyph: string;
  tag: string;
  heading: string;
  subline: string;
}

const LOCALE_ITEMS: LocaleItem[] = [
  {
    value: "zh",
    labelKey: "zh",
    glyph: "文",
    tag: "ZH-CN",
    heading: "个人简历",
    subline: "教育 · 经历",
  },
  {
    value: "en",
    labelKey: "en",
    glyph: "Aa",
    tag: "EN-US",
    heading: "Resume",
    subline: "Bio · Work",
  },
];

function LocaleThumbnail({ item }: { item: LocaleItem }) {
  return (
    <div
      aria-hidden="true"
      className="flex h-20 overflow-hidden rounded-lg border border-[#e6e4de] bg-[#f7f6f2] dark:border-[#323236] dark:bg-[#161618]"
    >
      <div className="flex w-[36%] flex-col items-center justify-center border-r border-[#e8e6e0] bg-[#f0efe9] px-2 dark:border-[#2c2c30] dark:bg-[#1e1e21]">
        <span className="font-serif text-xl font-semibold leading-none tracking-tight text-zinc-800 dark:text-zinc-100">
          {item.glyph}
        </span>
        <span className="mt-1.5 font-mono text-[9px] font-medium tracking-wider text-zinc-500 dark:text-zinc-400">
          {item.tag}
        </span>
      </div>

      <div className="flex min-w-0 flex-1 items-start justify-center px-2.5 pt-2.5">
        <div className="h-full w-full rounded-t-md border border-b-0 border-[#e5e3dc] bg-white px-2.5 pt-2 shadow-[0_1px_3px_rgba(0,0,0,0.03)] dark:border-[#38383d] dark:bg-[#242428]">
          <div className="flex items-center justify-between gap-1">
            <span className="truncate font-sans text-[10px] font-semibold leading-none tracking-tight text-zinc-800 dark:text-zinc-200">
              {item.heading}
            </span>
            <span className="size-2.5 shrink-0 rounded-full bg-[#eae8e1] dark:bg-zinc-700" />
          </div>
          <div className="my-1.5 h-px w-full bg-[#eeece6] dark:bg-zinc-700/70" />
          <div className="truncate font-sans text-[9px] leading-tight text-zinc-500 dark:text-zinc-400">
            {item.subline}
          </div>
          <div className="mt-1.5 space-y-1">
            <div className="h-1 w-full rounded-sm bg-[#dcdad2] dark:bg-zinc-600" />
            <div className="h-1 w-3/4 rounded-sm bg-[#e6e4dc] dark:bg-zinc-700" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LocalePreferenceCard() {
  const { locale, switchLocale } = useLocaleSwitch();
  const t = useTranslations("dashboard.settings.language");

  return (
    <section className="flex h-full flex-col justify-between rounded-2xl border border-border/80 bg-white/90 p-6 shadow-[0_1px_2px_rgba(28,28,24,0.03),0_6px_20px_rgba(28,28,24,0.02)] dark:bg-card">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary/70 text-foreground">
          <Languages className="h-4 w-4" />
        </div>
        <h2 className="font-sans text-base font-semibold tracking-tight text-foreground">
          {t("title")}
        </h2>
      </div>

      <fieldset className="mt-5 min-w-0">
        <legend className="sr-only">{t("title")}</legend>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {LOCALE_ITEMS.map((item) => {
            const active = locale === item.value;
            return (
              <label
                key={item.value}
                className="group relative min-w-0 cursor-pointer"
              >
                <input
                  type="radio"
                  name="language"
                  value={item.value}
                  checked={active}
                  onChange={() => switchLocale(item.value)}
                  className="peer sr-only"
                  aria-label={t(item.labelKey)}
                />
                <div
                  className={cn(
                    "flex flex-col rounded-xl border p-2.5 transition-all duration-150 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring",
                    active
                      ? "border-foreground/70 bg-white shadow-[0_2px_8px_rgba(28,28,24,0.05)] ring-1 ring-foreground/10 dark:border-foreground/65 dark:bg-secondary/55 dark:ring-foreground/15"
                      : "border-border/70 bg-background/45 hover:border-foreground/20 hover:bg-background/85 dark:border-border/60 dark:bg-background/25 dark:hover:border-foreground/25 dark:hover:bg-secondary/35",
                  )}
                >
                  <LocaleThumbnail item={item} />
                  <div className="mt-2.5 flex h-5 items-center justify-between gap-2 px-1">
                    <span className="shrink-0 text-xs font-medium text-foreground sm:text-[13px]">
                      {t(item.labelKey)}
                    </span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex size-4 shrink-0 items-center justify-center rounded-full border transition-all duration-150",
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border/90 bg-transparent text-transparent group-hover:border-foreground/35",
                      )}
                    >
                      <Check className="size-2.5 stroke-[2.75]" />
                    </span>
                  </div>
                </div>
              </label>
            );
          })}
        </div>
      </fieldset>
    </section>
  );
}
