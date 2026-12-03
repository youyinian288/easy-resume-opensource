import React, { lazy, Suspense, useState } from "react";
import { Eye, EyeOff, Image as ImageIcon, Settings2 } from "lucide-react";
import { Button } from "@/design-system/Button";
import { useTranslations } from "@/i18n/LocaleProvider";
import { cn } from "@/shared/utils/formatters";
import { logoImageSource, normalizeLogoConfig } from "@/services/imageCodec";
import { getBorderRadiusValue, type LogoConfig } from "@/types/resume";

const MediaFrameDrawer = lazy(
  () => import("@/features/media/MediaFrameDrawer")
);

interface BrandLogoFieldProps {
  logo?: string;
  config?: LogoConfig;
  onLogoChange: (logo: string | undefined, config?: LogoConfig) => void;
  onConfigChange: (config: LogoConfig) => void;
  className?: string;
  schoolName?: string;
}

export default function BrandLogoField({
  logo,
  config,
  onLogoChange,
  onConfigChange,
  className,
  schoolName,
}: BrandLogoFieldProps) {
  const t = useTranslations("workbench.logoUploader");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const resolvedConfig = normalizeLogoConfig(config);

  return (
    <div className={cn("relative", className)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ImageIcon className="h-4 w-4" />
          <span className="text-sm font-medium">{t("label")}</span>
        </div>
        <div className="flex gap-4">
          <Button
            variant="ghost"
            size="sm"
            className="h-6 px-2"
            aria-label={t("drawerTitle")}
            onClick={() => setDrawerOpen(true)}
          >
            <Settings2 className="h-3 w-3" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-6 px-2"
            aria-label={t(resolvedConfig.visible ? "hide" : "show")}
            onClick={() =>
              onConfigChange({
                ...resolvedConfig,
                visible: !resolvedConfig.visible,
              })
            }
          >
            {config?.visible !== false ? (
              <Eye className="h-4 w-4 text-primary" />
            ) : (
              <EyeOff className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      <div className="relative mt-2 overflow-hidden">
        {logo && (
          <img
            src={logoImageSource(logo)}
            alt="Logo"
            className={cn(
              "h-[48px] w-[48px] object-contain",
              config?.visible === false && "opacity-30"
            )}
            style={{ borderRadius: getBorderRadiusValue(config) }}
          />
        )}
      </div>

      {drawerOpen && (
        <Suspense
          fallback={
            <span role="status" className="text-xs text-muted-foreground">
              {t("loading")}
            </span>
          }
        >
          <MediaFrameDrawer
            mode="logo"
            isOpen={drawerOpen}
            onClose={() => setDrawerOpen(false)}
            src={logo}
            config={config}
            onMediaChange={onLogoChange}
            onConfigChange={onConfigChange}
            schoolName={schoolName}
          />
        </Suspense>
      )}
    </div>
  );
}
