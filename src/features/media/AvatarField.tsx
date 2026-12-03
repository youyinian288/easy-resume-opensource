import React, { useState } from "react";
import { Eye, EyeOff, Image as ImageIcon, Settings2 } from "lucide-react";
import { Button } from "@/design-system/Button";
import { useResumeStore } from "@/domain/resume/workspaceStore";
import { useTranslations } from "@/i18n/LocaleProvider";
import { cn } from "@/shared/utils/formatters";
import { photoImageSource } from "@/services/imageCodec";
import type { PhotoConfig } from "@/types/resume";

const MediaFrameDrawer = React.lazy(
  () => import("@/features/media/MediaFrameDrawer")
);

interface AvatarFieldProps {
  className?: string;
}

function AvatarFieldInner({ className }: AvatarFieldProps) {
  const t = useTranslations("workbench");
  const [drawerOpen, setDrawerOpen] = useState(false);

  const updateBasicInfo = useResumeStore((state) => state.updateBasicInfo);
  const photo = useResumeStore((state) => state.activeResume?.basic?.photo);
  const photoConfig = useResumeStore(
    (state) => state.activeResume?.basic?.photoConfig
  );

  return (
    <div className={cn("relative", className)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ImageIcon className="h-4 w-4" />
          <span className="text-sm font-medium">{t("basicPanel.avatar")}</span>
        </div>
        <div className="flex gap-4">
          <Button
            variant="ghost"
            size="sm"
            className="h-6 px-2"
            onClick={() => setDrawerOpen(true)}
          >
            <Settings2 className="h-3 w-3" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-6 px-2"
            onClick={() => {
              updateBasicInfo({
                photoConfig: {
                  ...photoConfig,
                  visible: !(photoConfig?.visible ?? true),
                },
              });
            }}
          >
            {photoConfig?.visible !== false ? (
              <Eye className="h-4 w-4 text-primary" />
            ) : (
              <EyeOff className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      <div className="relative mt-2 overflow-hidden">
        {photo && (
          <img
            src={photoImageSource(photo)}
            alt="Selected"
            width={48}
            height={48}
            decoding="async"
            className="h-[48px] w-[48px] rounded object-cover"
          />
        )}
      </div>

      {drawerOpen && (
        <React.Suspense fallback={null}>
          <MediaFrameDrawer
            mode="photo"
            isOpen={drawerOpen}
            onClose={() => setDrawerOpen(false)}
            src={photo}
            config={photoConfig}
            onMediaChange={(nextPhoto, nextConfig) =>
              updateBasicInfo({ photo: nextPhoto, photoConfig: nextConfig })
            }
            onConfigChange={(nextConfig: PhotoConfig) =>
              updateBasicInfo({ photoConfig: nextConfig })
            }
          />
        </React.Suspense>
      )}
    </div>
  );
}

const AvatarField = React.memo(AvatarFieldInner);
export default AvatarField;
