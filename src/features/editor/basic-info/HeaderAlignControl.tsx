import type React from "react";
import { cn } from "@/shared/utils/formatters";

export type HeaderAlignment = "left" | "center" | "right";

interface AlignmentOption {
  value: HeaderAlignment;
  tooltip: string;
  preview: React.ReactNode;
}

const ALIGNMENT_OPTIONS: AlignmentOption[] = [
  {
    value: "left",
    tooltip: "左对齐",
    preview: (
      <svg viewBox="0 0 48 48" fill="none" className="h-full w-full fill-current">
        <circle cx="15" cy="24" r="6" />
        <rect x="27" y="21" width="15" height="2" />
        <rect x="27" y="25" width="12" height="2" />
        <rect x="27" y="29" width="13" height="2" />
      </svg>
    ),
  },
  {
    value: "center",
    tooltip: "居中",
    preview: (
      <svg viewBox="0 0 48 48" fill="none" className="h-full w-full fill-current">
        <circle cx="24" cy="15" r="6" />
        <rect x="16.5" y="27" width="15" height="2" />
        <rect x="18" y="31" width="12" height="2" />
        <rect x="17" y="35" width="14" height="2" />
      </svg>
    ),
  },
  {
    value: "right",
    tooltip: "右对齐",
    preview: (
      <svg viewBox="0 0 48 48" fill="none" className="h-full w-full fill-current">
        <circle cx="33" cy="24" r="6" />
        <rect x="6" y="21" width="15" height="2" />
        <rect x="9" y="25" width="12" height="2" />
        <rect x="8" y="29" width="13" height="2" />
      </svg>
    ),
  },
];

export interface HeaderAlignControlProps {
  value: HeaderAlignment;
  onChange: (next: HeaderAlignment) => void;
}

export function HeaderAlignControl({
  value,
  onChange,
}: HeaderAlignControlProps) {
  return (
    <div className="grid grid-cols-3 gap-3">
      {ALIGNMENT_OPTIONS.map((option) => {
        const active = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            title={option.tooltip}
            onClick={() => onChange(option.value)}
            className={cn(
              "group relative flex flex-col items-center justify-center rounded-xl border-2 p-3 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]",
              active
                ? "border-primary bg-primary/5 text-primary shadow-sm"
                : "border-transparent bg-secondary/40 text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
          >
            <div className="flex h-10 w-10 items-center justify-center">
              {option.preview}
            </div>
            {active && (
              <div className="pointer-events-none absolute inset-0 rounded-xl ring-2 ring-primary ring-offset-2 ring-offset-background" />
            )}
          </button>
        );
      })}
    </div>
  );
}
