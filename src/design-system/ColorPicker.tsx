import { forwardRef, useState } from "react";
import { HexColorPicker } from "react-colorful";
import { Button, type ButtonProps } from "@/design-system/Button";
import { Input } from "@/design-system/Input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/design-system/Popover";
import { useForwardedRef } from "@/shared/hooks/useForwardedRef";
import { cn } from "@/shared/utils/formatters";

export interface ColorPickerProps
  extends Omit<ButtonProps, "value" | "onChange" | "onBlur"> {
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
}

export const ColorPicker = forwardRef<HTMLInputElement, ColorPickerProps>(
  ({ disabled, value, onChange, onBlur, name, className, style, children, ...rest }, forwardedRef) => {
    useForwardedRef(forwardedRef);
    const [open, setOpen] = useState(false);
    const resolvedHex = value || "#FFFFFF";

    return (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            {...rest}
            disabled={disabled}
            onClick={() => setOpen(true)}
            className={cn(
              "h-[40px] w-[40px] cursor-pointer overflow-hidden rounded-lg border-2 p-0 transition-all hover:scale-105",
              className
            )}
            style={{ backgroundColor: resolvedHex, ...style }}
          >
            {children || <span className="sr-only">Pick a color</span>}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-3">
          <HexColorPicker color={resolvedHex} onChange={onChange} />
          <div className="mt-3 flex items-center gap-2">
            <span className="text-sm text-muted-foreground">#</span>
            <Input
              maxLength={7}
              value={resolvedHex.replace("#", "")}
              onChange={(e) => {
                const raw = e.currentTarget.value;
                onChange(raw.startsWith("#") ? raw : `#${raw}`);
              }}
              className="h-8"
            />
          </div>
        </PopoverContent>
      </Popover>
    );
  }
);
ColorPicker.displayName = "ColorPicker";
