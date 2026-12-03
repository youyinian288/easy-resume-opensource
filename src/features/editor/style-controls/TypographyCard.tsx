import { motion } from "framer-motion";
import { Type } from "lucide-react";
import type { GlobalSettings } from "@/domain/resume/schema";
import { useTranslations } from "@/i18n/LocaleProvider";
import { getFontOptions, normalizeFontFamily } from "@/services/fontRegistry";
import { Label } from "@/design-system/Label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/design-system/Select";
import { Slider } from "@/design-system/Slider";
import { ControlCard } from "./ControlCard";

const FONT_SIZE_PRESETS = [12, 13, 14, 15, 16, 18, 20, 24] as const;

const SIZE_SELECTORS: {
  key: "baseFontSize" | "headerSize" | "subheaderSize";
  labelKey: string;
}[] = [
  { key: "baseFontSize", labelKey: "typography.baseFontSize.title" },
  { key: "headerSize", labelKey: "typography.headerSize.title" },
  { key: "subheaderSize", labelKey: "typography.subheaderSize.title" },
];

export interface TypographyCardProps {
  globalSettings: GlobalSettings;
  onUpdateSettings: (patch: Partial<GlobalSettings>) => void;
}

export function TypographyCard({
  globalSettings,
  onUpdateSettings,
}: TypographyCardProps) {
  const t = useTranslations("workbench.sidePanel");
  const fontOptions = getFontOptions((key) => t(`typography.font.${key}`));
  const currentFont = normalizeFontFamily(globalSettings.fontFamily);

  return (
    <ControlCard icon={Type} title={t("typography.title")}>
      <div className="space-y-6">
        <div className="space-y-2">
          <Label className="text-muted-foreground">
            {t("typography.font.title")}
          </Label>
          <Select
            value={currentFont}
            onValueChange={(fontFamily) => onUpdateSettings({ fontFamily })}
          >
            <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}>
              <SelectTrigger className="border border-input bg-background transition-colors">
                <SelectValue />
              </SelectTrigger>
            </motion.div>
            <SelectContent className="border-border bg-popover">
              {fontOptions.map((font) => (
                <SelectItem
                  key={font.value}
                  value={font.value}
                  className="cursor-pointer transition-colors hover:bg-accent focus:bg-accent"
                >
                  {font.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs leading-5 text-muted-foreground">
            {t("typography.font.note")}
          </p>
        </div>

        <div className="space-y-2">
          <Label className="text-muted-foreground">
            {t("typography.lineHeight.title")}
          </Label>
          <div className="flex items-center gap-4">
            <Slider
              value={[globalSettings.lineHeight || 1.5]}
              min={1}
              max={2}
              step={0.1}
              onValueChange={([lineHeight]) => onUpdateSettings({ lineHeight })}
            />
            <span className="min-w-[3ch] text-sm text-muted-foreground">
              {globalSettings.lineHeight}
            </span>
          </div>
        </div>

        {SIZE_SELECTORS.map(({ key, labelKey }) => (
          <div key={key} className="space-y-2">
            <Label className="text-muted-foreground">{t(labelKey)}</Label>
            <Select
              value={globalSettings[key]?.toString()}
              onValueChange={(val) =>
                onUpdateSettings({ [key]: Number.parseInt(val, 10) })
              }
            >
              <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}>
                <SelectTrigger className="border border-input bg-background transition-colors">
                  <SelectValue />
                </SelectTrigger>
              </motion.div>
              <SelectContent className="border-border bg-popover">
                {FONT_SIZE_PRESETS.map((size) => (
                  <SelectItem
                    key={size}
                    value={size.toString()}
                    className="cursor-pointer transition-colors hover:bg-accent focus:bg-accent"
                  >
                    {size}px
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ))}
      </div>
    </ControlCard>
  );
}
