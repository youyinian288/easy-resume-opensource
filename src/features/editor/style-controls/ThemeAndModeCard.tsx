import { useCallback, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Palette, Zap } from "lucide-react";
import {
  THEME_COLORS,
  type GlobalSettings,
  type ResumeDateFormat,
  type ResumePageSize,
} from "@/domain/resume/schema";
import { cn, normalizeDateFormat } from "@/shared/utils/formatters";
import { normalizePageSize } from "@/features/export/paperMetrics";
import { useLocale, useTranslations } from "@/i18n/LocaleProvider";
import { useUsAtsToggle } from "@/features/editor/useUsAtsMode";
import { ColorPicker } from "@/design-system/ColorPicker";
import { Label } from "@/design-system/Label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/design-system/Select";
import { Switch } from "@/design-system/Switch";
import { ControlCard } from "./ControlCard";

export interface ThemeColorCardProps {
  themeColor: string;
  onSelectColor: (color: string) => void;
}

export function ThemeColorCard({
  themeColor,
  onSelectColor,
}: ThemeColorCardProps) {
  const t = useTranslations("workbench.sidePanel");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const scheduleColorUpdate = useCallback(
    (value: string) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => onSelectColor(value), 100);
    },
    [onSelectColor],
  );

  const isCustomColor = !THEME_COLORS.includes(themeColor);

  return (
    <ControlCard
      icon={Palette}
      title={t("theme.title")}
      action={
        <ColorPicker
          value={themeColor}
          onChange={scheduleColorUpdate}
          className={cn(
            "flex h-7 w-auto items-center gap-1.5 rounded-full border px-3 py-0 shadow-none transition-all focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 focus:ring-offset-background",
            isCustomColor
              ? "border-primary/40 bg-primary/5 text-primary hover:border-primary/60 hover:bg-primary/10"
              : "border-border bg-transparent text-muted-foreground hover:bg-accent/50 hover:text-foreground",
          )}
          style={{ backgroundColor: "transparent" }}
          title={t("theme.custom")}
        >
          <Palette className="h-3.5 w-3.5" />
          <span className="text-xs font-medium">{t("theme.custom")}</span>
          {isCustomColor && (
            <div
              className="ml-0.5 h-2.5 w-2.5 rounded-full border border-primary/20 shadow-sm"
              style={{ backgroundColor: themeColor }}
            />
          )}
        </ColorPicker>
      }
    >
      <div className="flex flex-wrap gap-2.5 pt-1">
        {THEME_COLORS.map((preset) => (
          <button
            key={preset}
            title={preset}
            onClick={() => onSelectColor(preset)}
            className={cn(
              "group relative h-6 w-6 overflow-hidden rounded-full transition-all duration-200 focus:outline-none",
              themeColor === preset
                ? "ring-2 ring-primary ring-offset-2 ring-offset-background"
                : "ring-1 ring-border hover:scale-110 hover:ring-primary/50",
            )}
          >
            <div
              className="absolute inset-0"
              style={{ backgroundColor: preset }}
            />
          </button>
        ))}
      </div>
    </ControlCard>
  );
}

export interface ModeSettingsCardProps {
  globalSettings: GlobalSettings;
  onUpdateSettings: (patch: Partial<GlobalSettings>) => void;
}

const MODE_BOOLEAN_TOGGLES: {
  key: "useIconMode" | "centerSubtitle" | "flexibleHeaderLayout";
  labelKey: string;
}[] = [
  { key: "useIconMode", labelKey: "mode.useIconMode.title" },
  { key: "centerSubtitle", labelKey: "mode.centerSubtitle.title" },
  { key: "flexibleHeaderLayout", labelKey: "mode.flexibleHeaderLayout.title" },
];

export function ModeSettingsCard({
  globalSettings,
  onUpdateSettings,
}: ModeSettingsCardProps) {
  const t = useTranslations("workbench.sidePanel");
  const locale = useLocale();
  const usAts = useUsAtsToggle();

  const dateFormats: { value: ResumeDateFormat; label: string }[] = [
    { value: "YYYY/MM", label: "2024/06 (YYYY/MM)" },
    { value: "YYYY.MM", label: "2024.06 (YYYY.MM)" },
    { value: "YYYY-MM", label: "2024-06 (YYYY-MM)" },
    { value: "MM/YYYY", label: "06/2024 (MM/YYYY)" },
    { value: "short-month", label: t("mode.dateFormat.shortMonth") },
  ];

  return (
    <ControlCard icon={Zap} title={t("mode.title")}>
      <div className="space-y-4">
        <div className="space-y-2">
          <Label className="text-muted-foreground">
            {t("mode.pageSize.title")}
          </Label>
          <Select
            value={normalizePageSize(globalSettings.pageSize)}
            onValueChange={(value) =>
              onUpdateSettings({ pageSize: value as ResumePageSize })
            }
          >
            <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}>
              <SelectTrigger
                aria-label={t("mode.pageSize.title")}
                className="border border-input bg-background transition-colors"
              >
                <SelectValue />
              </SelectTrigger>
            </motion.div>
            <SelectContent className="border-border bg-popover">
              <SelectItem
                value="A4"
                className="cursor-pointer transition-colors hover:bg-accent focus:bg-accent"
              >
                {t("mode.pageSize.a4")}
              </SelectItem>
              <SelectItem
                value="LETTER"
                className="cursor-pointer transition-colors hover:bg-accent focus:bg-accent"
              >
                {t("mode.pageSize.letter")}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {usAts.available && (
          <div className="space-y-1.5 rounded-lg border border-border/70 bg-muted/20 p-3">
            <div className="flex items-center justify-between gap-3">
              <Label className="text-sm font-medium text-foreground">
                {t("mode.usAtsMode.title")}
              </Label>
              <Switch
                aria-label={t("mode.usAtsMode.title")}
                checked={usAts.enabled}
                onCheckedChange={usAts.onCheckedChange}
              />
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {t("mode.usAtsMode.description")}
            </p>
          </div>
        )}

        {MODE_BOOLEAN_TOGGLES.map(({ key, labelKey }) => (
          <div key={key} className="space-y-2">
            <Label className="text-muted-foreground">{t(labelKey)}</Label>
            <div className="flex items-center gap-4">
              <Switch
                checked={globalSettings[key]}
                onCheckedChange={(checked) =>
                  onUpdateSettings({ [key]: checked })
                }
              />
            </div>
          </div>
        ))}

        <div className="space-y-2">
          <Label className="text-muted-foreground">
            {t("mode.dateFormat.title")}
          </Label>
          <Select
            value={
              normalizeDateFormat(globalSettings.dateFormat) ??
              (locale === "en" ? "MM/YYYY" : "YYYY/MM")
            }
            onValueChange={(value) =>
              onUpdateSettings({ dateFormat: value as ResumeDateFormat })
            }
          >
            <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}>
              <SelectTrigger
                aria-label={t("mode.dateFormat.title")}
                className="border border-input bg-background transition-colors"
              >
                <SelectValue />
              </SelectTrigger>
            </motion.div>
            <SelectContent className="border-border bg-popover">
              {dateFormats.map((opt) => (
                <SelectItem
                  key={opt.value}
                  value={opt.value}
                  className="cursor-pointer transition-colors hover:bg-accent focus:bg-accent"
                >
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </ControlCard>
  );
}
