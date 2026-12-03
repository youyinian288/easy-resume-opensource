import React from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/design-system/Popover";
import { BRAND } from "@/config/brand";
import { useLocale, useTranslations } from "@/i18n/LocaleProvider";
import { cn } from "@/shared/utils/formatters";

export interface ContactTriggerProps {
  children?: React.ReactNode;
  side?: React.ComponentPropsWithoutRef<typeof PopoverContent>["side"];
  align?: React.ComponentPropsWithoutRef<typeof PopoverContent>["align"];
  sideOffset?: number;
  className?: string;
  renderWrapper?: (popover: React.ReactNode) => React.ReactNode;
}

export function ContactTrigger({
  children,
  side = "bottom",
  align = "center",
  sideOffset = 8,
  className,
  renderWrapper,
}: ContactTriggerProps) {
  const locale = useLocale();
  const t = useTranslations("home.redesign");

  if (locale !== "zh" || !BRAND.contactQr) {
    return null;
  }

  const element = (
    <Popover>
      <PopoverTrigger asChild>
        {children ?? (
          <button
            type="button"
            className={cn(
              "landing-github-button cursor-pointer px-2.5 data-[state=open]:bg-[#f7f7f7]",
              className
            )}
            aria-label={t("nav.contact")}
          >
            <span>{t("nav.contact")}</span>
          </button>
        )}
      </PopoverTrigger>
      <PopoverContent
        side={side}
        align={align}
        sideOffset={sideOffset}
        className="w-72 rounded-2xl border border-neutral-200/80 bg-white p-2 shadow-xl"
      >
        <img
          src={BRAND.contactQr}
          alt={t("nav.contact")}
          width={750}
          height={1024}
          className="block h-auto w-full rounded-xl"
        />
      </PopoverContent>
    </Popover>
  );

  return renderWrapper ? <>{renderWrapper(element)}</> : element;
}

export const ContactPopover = ContactTrigger;
