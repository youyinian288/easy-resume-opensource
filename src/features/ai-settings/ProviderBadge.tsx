import anthropicIcon from "@lobehub/icons-static-svg/icons/anthropic.svg?url";
import deepseekIcon from "@lobehub/icons-static-svg/icons/deepseek-color.svg?url";
import doubaoIcon from "@lobehub/icons-static-svg/icons/doubao-color.svg?url";
import geminiIcon from "@lobehub/icons-static-svg/icons/gemini-color.svg?url";
import openaiIcon from "@lobehub/icons-static-svg/icons/openai.svg?url";
import qwenIcon from "@lobehub/icons-static-svg/icons/qwen-color.svg?url";
import type { AIProvider } from "@/config/ai-models";
import { cn } from "@/shared/utils/formatters";

type BadgeSize = "xs" | "sm" | "md" | "lg";

const PROVIDER_ASSETS: Record<AIProvider, { src: string; monochrome?: boolean }> = {
  openai: { src: openaiIcon, monochrome: true },
  deepseek: { src: deepseekIcon },
  doubao: { src: doubaoIcon },
  gemini: { src: geminiIcon },
  qwen: { src: qwenIcon },
  anthropic: { src: anthropicIcon, monochrome: true },
};

const BOX_STYLES: Record<BadgeSize, string> = {
  xs: "h-5 w-5 rounded-md border border-border/60 bg-white shadow-2xs dark:bg-secondary/80",
  sm: "h-6 w-6 rounded-md border border-border/60 bg-white shadow-2xs dark:bg-secondary/80",
  md: "h-9 w-9 rounded-lg",
  lg: "h-11 w-11 rounded-lg border border-border/60 bg-background/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] dark:shadow-none",
};

const ICON_STYLES: Record<BadgeSize, string> = {
  xs: "h-3 w-3",
  sm: "h-3.5 w-3.5",
  md: "h-4 w-4",
  lg: "h-5 w-5",
};

export interface ProviderBadgeProps {
  provider: AIProvider;
  compact?: boolean;
  size?: BadgeSize;
  className?: string;
}

export function ProviderBadge({
  provider,
  compact = false,
  size,
  className,
}: ProviderBadgeProps) {
  const asset = PROVIDER_ASSETS[provider];
  const resolvedSize: BadgeSize = size ?? (compact ? "md" : "lg");

  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center",
        BOX_STYLES[resolvedSize],
        className,
      )}
    >
      <img
        src={asset.src}
        alt=""
        className={cn(
          "object-contain",
          ICON_STYLES[resolvedSize],
          asset.monochrome && "dark:invert",
        )}
      />
    </span>
  );
}

export { ProviderBadge as ProviderMark };
