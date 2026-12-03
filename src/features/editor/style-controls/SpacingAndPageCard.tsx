import type React from "react";
import { ChevronDown, ChevronUp, SpaceIcon } from "lucide-react";
import type { GlobalSettings } from "@/domain/resume/schema";
import { useTranslations } from "@/i18n/LocaleProvider";
import { Input } from "@/design-system/Input";
import { Label } from "@/design-system/Label";
import { Slider } from "@/design-system/Slider";
import { ControlCard } from "./ControlCard";

interface SpacingControlSpec {
  key: "pagePadding" | "sectionSpacing" | "paragraphSpacing";
  labelKey: string;
  sliderMin: number;
  sliderMax: number;
  inputMin: number;
  inputMax: number;
  allowZeroInput: boolean;
}

const SPACING_CONTROLS: SpacingControlSpec[] = [
  {
    key: "pagePadding",
    labelKey: "spacing.pagePadding.title",
    sliderMin: 0,
    sliderMax: 100,
    inputMin: 0,
    inputMax: 100,
    allowZeroInput: true,
  },
  {
    key: "sectionSpacing",
    labelKey: "spacing.sectionSpacing.title",
    sliderMin: 1,
    sliderMax: 100,
    inputMin: 1,
    inputMax: 100,
    allowZeroInput: false,
  },
  {
    key: "paragraphSpacing",
    labelKey: "spacing.paragraphSpacing.title",
    sliderMin: 1,
    sliderMax: 50,
    inputMin: 1,
    inputMax: 100,
    allowZeroInput: false,
  },
];

function NumericStepperControl({
  label,
  value,
  spec,
  onChange,
}: {
  label: string;
  value: number;
  spec: SpacingControlSpec;
  onChange: (next: number) => void;
}) {
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const parsed = Number(e.target.value);
    if (Number.isNaN(parsed)) return;
    const minAllowed = spec.allowZeroInput ? 0 : spec.inputMin;
    if (parsed >= minAllowed && parsed <= spec.inputMax) {
      onChange(parsed);
    }
  };

  return (
    <div className="space-y-2">
      <Label className="text-muted-foreground">{label}</Label>
      <div className="flex items-center gap-4">
        <Slider
          value={[value]}
          min={spec.sliderMin}
          max={spec.sliderMax}
          step={1}
          onValueChange={([next]) => onChange(next)}
          className="flex-1"
        />
        <div className="flex items-center">
          <div className="flex h-8 w-20 overflow-hidden rounded-md border border-input">
            <Input
              type="number"
              min={1}
              max={100}
              step={1}
              value={value}
              onChange={handleInputChange}
              className="no-spinner h-full w-12 border-0 text-center focus-visible:ring-0 focus-visible:ring-offset-0"
            />
            <div className="flex flex-col border-l border-input">
              <button
                type="button"
                className="flex h-4 w-8 items-center justify-center border-b border-input bg-transparent text-muted-foreground hover:bg-accent"
                onClick={() => {
                  if (value < spec.inputMax) onChange(value + 1);
                }}
              >
                <span className="sr-only">增加</span>
                <ChevronUp className="h-3 w-3" />
              </button>
              <button
                type="button"
                className="flex h-4 w-8 items-center justify-center bg-transparent text-muted-foreground hover:bg-accent"
                onClick={() => {
                  if (value > spec.inputMin) onChange(value - 1);
                }}
              >
                <span className="sr-only">减少</span>
                <ChevronDown className="h-3 w-3" />
              </button>
            </div>
          </div>
          <span className="ml-1 text-sm text-muted-foreground">px</span>
        </div>
      </div>
    </div>
  );
}

export interface SpacingAndPageCardProps {
  globalSettings: GlobalSettings;
  onUpdateSettings: (patch: Partial<GlobalSettings>) => void;
}

export function SpacingAndPageCard({
  globalSettings,
  onUpdateSettings,
}: SpacingAndPageCardProps) {
  const t = useTranslations("workbench.sidePanel");

  return (
    <ControlCard icon={SpaceIcon} title={t("spacing.title")}>
      <div className="space-y-6">
        {SPACING_CONTROLS.map((spec) => (
          <NumericStepperControl
            key={spec.key}
            label={t(spec.labelKey)}
            value={globalSettings[spec.key] || 0}
            spec={spec}
            onChange={(next) => onUpdateSettings({ [spec.key]: next })}
          />
        ))}
      </div>
    </ControlCard>
  );
}
