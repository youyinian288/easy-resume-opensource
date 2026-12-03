import { useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useTranslations } from "@/i18n/LocaleProvider";
import { Input } from "@/design-system/Input";
import { Label } from "@/design-system/Label";

export interface SecretKeyInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  testId?: string;
  describedBy?: string;
}

export function SecretKeyInput({
  id,
  value,
  onChange,
  testId,
  describedBy,
}: SecretKeyInputProps) {
  const t = useTranslations("dashboard.settings.ai.workspace");
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    setRevealed(false);
  }, [id]);

  return (
    <div className="space-y-3">
      <Label htmlFor={id} className="text-xs font-medium text-foreground">
        {t("apiKey")}
      </Label>
      <div className="relative flex items-center">
        <Input
          id={id}
          data-testid={testId}
          aria-describedby={describedBy}
          type={revealed ? "text" : "password"}
          autoComplete="off"
          spellCheck={false}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={t("providerKeyPlaceholder")}
          className="h-11 rounded-lg border-border/80 bg-background/70 pr-11 text-sm shadow-[inset_0_1px_2px_rgba(28,28,24,0.03)] transition-[background-color,border-color,box-shadow] duration-150 placeholder:text-muted-foreground/80 hover:border-foreground/25 focus-visible:border-foreground/30 focus-visible:bg-background focus-visible:ring-2 focus-visible:ring-foreground/10 focus-visible:ring-offset-0 motion-reduce:transition-none"
        />
        <div className="absolute right-1.5 flex items-center">
          <button
            type="button"
            onClick={() => setRevealed((prev) => !prev)}
            aria-label={t(revealed ? "hideKey" : "showKey")}
            aria-pressed={revealed}
            className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {revealed ? (
              <EyeOff aria-hidden="true" className="h-4 w-4" />
            ) : (
              <Eye aria-hidden="true" className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
