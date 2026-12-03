import React, { lazy, Suspense, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Search, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/design-system/Button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/design-system/Drawer";
import { Input } from "@/design-system/Input";
import { Textarea } from "@/design-system/Textarea";
import { useResumeStore } from "@/domain/resume/workspaceStore";
import { useTranslations } from "@/i18n/LocaleProvider";
import { cn } from "@/shared/utils/formatters";
import {
  compressImage,
  estimateBase64Size,
  logoImageSource,
  normalizeLogoConfig,
  photoImageSource,
  updateLogoConfig,
} from "@/services/imageCodec";
import { useViewportMobile } from "@/shared/hooks/useViewportMobile";
import {
  DEFAULT_CONFIG,
  getBorderRadiusValue,
  getRatioMultiplier,
  type LogoConfig,
  type PhotoConfig,
} from "@/types/resume";

const UniversityLogoPicker = lazy(
  () => import("@/features/media/UniversityLogoPicker")
);

const DEFAULT_AVATAR_PATH = "/avatar.png";
const ASPECT_RATIOS = ["1:1", "4:3", "3:4", "16:9", "custom"] as const;
const BORDER_RADIUS_MODES = ["none", "medium", "full", "custom"] as const;

type FrameConfig = PhotoConfig | LogoConfig;

export interface MediaFrameDrawerProps {
  mode: "photo" | "logo";
  isOpen: boolean;
  onClose: () => void;
  src?: string;
  config?: FrameConfig;
  onMediaChange: (src: string | undefined, config?: any) => void;
  onConfigChange: (config: any) => void;
  schoolName?: string;
}

const MODE_LIMITS = {
  photo: { minDim: 24, maxDim: 200 },
  logo: { minDim: 8, maxDim: 60 },
} as const;

export default function MediaFrameDrawer({
  mode,
  isOpen,
  onClose,
  src,
  config: initialConfig,
  onMediaChange,
  onConfigChange,
  schoolName,
}: MediaFrameDrawerProps) {
  const isLogoMode = mode === "logo";
  const limits = MODE_LIMITS[mode];

  const tPhoto = useTranslations("photoConfig");
  const tLogo = useTranslations("workbench.logoUploader");
  const updateBasicInfo = useResumeStore((state) => state.updateBasicInfo);
  const isMobile = useViewportMobile();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const drawerPanelRef = useRef<HTMLDivElement>(null);
  const wasOpenRef = useRef(false);
  const revisionRef = useRef(0);
  const pendingFetchRef = useRef<AbortController>();

  const normalizeInitialConfig = (cfg?: FrameConfig): FrameConfig =>
    isLogoMode ? normalizeLogoConfig(cfg) : cfg || DEFAULT_CONFIG;

  const [config, setConfig] = useState<FrameConfig>(() =>
    normalizeInitialConfig(initialConfig)
  );
  const [previewSrc, setPreviewSrc] = useState<string>(src || "");
  const [urlInput, setUrlInput] = useState<string>("");
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [schoolSearchOpen, setSchoolSearchOpen] = useState(false);

  const latestRef = useRef({ onMediaChange, config });
  latestRef.current = { onMediaChange, config };

  useEffect(() => {
    return () => {
      revisionRef.current += 1;
      pendingFetchRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (isLogoMode) {
      if (isOpen && !wasOpenRef.current) {
        setConfig(normalizeLogoConfig(initialConfig));
        setPreviewSrc(src || "");
        setUrlInput(src?.startsWith("data:") ? "" : src || "");
        setBusy(false);
      }
      if (!isOpen) {
        revisionRef.current += 1;
      }
      wasOpenRef.current = isOpen;
      return;
    }

    if (isOpen) {
      setConfig(initialConfig || DEFAULT_CONFIG);
      setPreviewSrc(src === "" ? "" : src || DEFAULT_AVATAR_PATH);
      setUrlInput(src === DEFAULT_AVATAR_PATH ? "" : src || "");
    }
  }, [isLogoMode, isOpen, initialConfig, src]);

  useEffect(() => {
    if (isLogoMode && !isOpen) return;

    const handleOutsideMouseDown = (event: MouseEvent) => {
      if (!drawerPanelRef.current?.contains(event.target as Node)) {
        onClose();
      }
    };
    document.addEventListener("mousedown", handleOutsideMouseDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideMouseDown);
    };
  }, [isLogoMode, isOpen, onClose]);

  const handleCompressAndApplyFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error(isLogoMode ? tLogo("typeLimit") : tPhoto("upload.typeLimit"));
      return;
    }

    const rev = ++revisionRef.current;
    pendingFetchRef.current?.abort();

    try {
      if (isLogoMode) {
        setBusy(true);
        let encoded: string;
        if (file.size > 2 * 1024 * 1024) {
          encoded = await compressImage(file, 200, 200, 0.6);
          if (estimateBase64Size(encoded) > 1 * 1024 * 1024) {
            encoded = await compressImage(file, 100, 100, 0.4);
          }
        } else {
          encoded = await compressImage(file, 200, 200, 0.8);
        }

        if (rev !== revisionRef.current) return;
        setPreviewSrc(encoded);
        setUrlInput("");
        latestRef.current.onMediaChange(encoded, latestRef.current.config);
      } else {
        let encoded: string;
        if (file.size > 2 * 1024 * 1024) {
          try {
            encoded = await compressImage(file, 800, 800, 0.7);
            if (estimateBase64Size(encoded) > 2 * 1024 * 1024) {
              encoded = await compressImage(file, 600, 600, 0.5);
              if (estimateBase64Size(encoded) > 2 * 1024 * 1024) {
                encoded = await compressImage(file, 400, 400, 0.4);
              }
            }
          } catch {
            toast.error(tPhoto("upload.sizeLimit"));
            return;
          }
        } else {
          encoded = await compressImage(file, 1200, 1200, 0.8);
        }

        setPreviewSrc(encoded);
        setUrlInput(encoded);
        updateBasicInfo({ photo: encoded });
      }
    } catch {
      if (!isLogoMode || rev === revisionRef.current) {
        toast.error(isLogoMode ? tLogo("uploadError") : tPhoto("upload.error"));
      }
    } finally {
      if (isLogoMode && rev === revisionRef.current) {
        setBusy(false);
      }
    }
  };

  const clearSelectedMedia = () => {
    revisionRef.current += 1;
    pendingFetchRef.current?.abort();
    setBusy(false);
    setPreviewSrc("");
    setUrlInput("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    if (isLogoMode) {
      onMediaChange("", config);
    } else {
      updateBasicInfo({ photo: "" });
      onMediaChange("", config);
      setTimeout(() => setPreviewSrc(""), 0);
    }
  };

  const applyRemoteLogoUrl = async (rawUrl: string) => {
    const rev = ++revisionRef.current;
    pendingFetchRef.current?.abort();
    const controller = new AbortController();
    pendingFetchRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort(), 10000);
    const trimmed = rawUrl.trim();

    try {
      setBusy(true);
      const parsed = new URL(trimmed);
      if (!["http:", "https:"].includes(parsed.protocol)) {
        throw new Error("Invalid URL");
      }

      const res = await fetch(logoImageSource(trimmed), {
        signal: controller.signal,
      });
      if (!res.ok) throw new Error("Image request failed");

      const blob = await res.blob();
      if (!blob.type.startsWith("image/")) throw new Error("Not an image");

      const encoded = await compressImage(
        new File([blob], "logo", { type: blob.type }),
        200,
        200,
        0.8
      );
      if (rev !== revisionRef.current) return;

      setPreviewSrc(encoded);
      setUrlInput("");
      latestRef.current.onMediaChange(encoded, latestRef.current.config);
    } catch {
      if (rev === revisionRef.current) {
        toast.error(tLogo("invalidUrl"));
      }
    } finally {
      window.clearTimeout(timeoutId);
      if (rev === revisionRef.current) {
        setBusy(false);
      }
    }
  };

  const applyRemotePhotoUrl = async (rawValue: string) => {
    const trimmed = rawValue.trim();
    setUrlInput(trimmed);
    if (!trimmed) {
      clearSelectedMedia();
      return;
    }

    try {
      const proxySrc = `/api/proxy/image?url=${encodeURIComponent(trimmed)}`;
      await fetch(proxySrc, { method: "HEAD" })
        .then((res) => {
          const contentLen = res.headers.get("content-length");
          if (contentLen && parseInt(contentLen, 10) > 2 * 1024 * 1024) {
            throw new Error(tPhoto("upload.sizeLimit"));
          }
        })
        .catch((err) => {
          if (err instanceof Error && err.message === tPhoto("upload.sizeLimit")) {
            throw err;
          }
        });

      await new Promise<void>((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        const timeout = setTimeout(() => {
          reject(new Error(tPhoto("upload.timeout")));
        }, 10000);

        img.onload = () => {
          clearTimeout(timeout);
          resolve();
        };
        img.onerror = () => {
          clearTimeout(timeout);
          reject(new Error(tPhoto("upload.loadError")));
        };
        img.src = proxySrc;
      });

      setPreviewSrc(proxySrc);
      updateBasicInfo({ photo: trimmed });
      onMediaChange(trimmed, config);
    } catch {
      toast.error(
        tPhoto("upload.invalidUrl", {
          defaultMessage: "图片链接无效或无法访问，请尝试使用其他图片链接",
        })
      );
      clearSelectedMedia();
    }
  };

  const commitConfigPatch = (updates: Partial<FrameConfig>) => {
    if (isLogoMode) {
      const updated = updateLogoConfig(
        config as LogoConfig,
        updates as Partial<LogoConfig>
      );
      setConfig(updated);
      onConfigChange(updated);
      return;
    }

    const updated = { ...config, ...updates };
    if (config.aspectRatio !== "custom") {
      if ("width" in updates && typeof updates.width === "number") {
        const ratio = getRatioMultiplier(config.aspectRatio);
        updated.height = Math.min(200, Math.round(updates.width * ratio));
      }
      if ("height" in updates && typeof updates.height === "number") {
        const invRatio = 1 / getRatioMultiplier(config.aspectRatio);
        updated.width = Math.min(200, Math.round(updates.height * invRatio));
      }
    }

    setConfig(updated);
    onConfigChange(updated);
  };

  const handleNumberInputChange = (
    event: React.ChangeEvent<HTMLInputElement>,
    key: "width" | "height" | "customBorderRadius"
  ) => {
    const raw = isLogoMode
      ? event.target.value
      : Number(event.target.value) > 200
        ? "200"
        : event.target.value;

    if (raw === "") {
      if (!isLogoMode) {
        setConfig((prev) => ({ ...prev, [key]: "" }));
      }
      return;
    }

    const numeric = Number(raw);
    if (!Number.isNaN(numeric)) {
      setConfig((prev) => ({ ...prev, [key]: numeric }));
    }
  };

  const handleNumberInputBlur = (
    event: React.FocusEvent<HTMLInputElement>,
    key: "width" | "height" | "customBorderRadius"
  ) => {
    const numeric = event.target.value === "" ? 0 : Number(event.target.value);

    if (key === "customBorderRadius") {
      const maxRadius = Math.min(config.width, config.height) / 2;
      commitConfigPatch({
        customBorderRadius: Math.max(0, Math.min(numeric, maxRadius)),
      });
      return;
    }

    commitConfigPatch({
      [key]: Math.max(limits.minDim, Math.min(numeric, limits.maxDim)),
    });
  };

  const displayImageSrc = previewSrc
    ? isLogoMode
      ? logoImageSource(previewSrc)
      : photoImageSource(previewSrc)
    : "";

  const radiusOptionLabel = (radius: (typeof BORDER_RADIUS_MODES)[number]) =>
    isLogoMode
      ? tLogo(`config.borderRadiusOptions.${radius}`)
      : tPhoto(`config.borderRadius.${radius}`);

  const widthPlaceholder = isLogoMode
    ? tLogo("config.widthPlaceholder")
    : tPhoto("config.widthPlaceholder");
  const heightPlaceholder = isLogoMode
    ? tLogo("config.heightPlaceholder")
    : tPhoto("config.heightPlaceholder");

  return (
    <Drawer
      direction={isMobile ? "bottom" : "left"}
      modal={false}
      open={isOpen}
      dismissible={false}
      onOpenChange={(open) => !open && onClose()}
    >
      <DrawerContent
        ref={drawerPanelRef}
        className={cn(
          isLogoMode
            ? "bg-white dark:bg-neutral-900 dark:text-white max-h-[92dvh] md:max-h-none"
            : "bg-white dark:bg-popover dark:text-foreground",
          "shadow shadow-blue-500/40 md:fixed md:bottom-0 md:left-0 md:right-0 md:z-10 md:mx-[-1px] md:flex md:h-[93%] md:max-w-[360px] md:border-none md:outline-none"
        )}
      >
        <div
          className={cn(
            "mx-auto w-full max-w-md",
            isLogoMode
              ? "flex min-h-0 flex-1 flex-col"
              : "overflow-y-auto"
          )}
        >
          <DrawerHeader>
            <DrawerTitle className="text-center">
              {isLogoMode ? tLogo("drawerTitle") : tPhoto("title")}
            </DrawerTitle>
            <DrawerDescription />
          </DrawerHeader>

          <div className={isLogoMode ? "min-h-0 flex-1 overflow-y-auto" : ""}>
            <div
              className={cn(
                "relative mx-auto overflow-hidden border-2 transition-all",
                dragging ? "border-solid border-blue-500" : "border-dashed",
                isLogoMode
                  ? "border-neutral-300 hover:border-neutral-400 dark:border-neutral-700 dark:hover:border-neutral-600"
                  : "border-neutral-300 hover:border-neutral-400 dark:border-input dark:hover:border-input"
              )}
              style={{
                width: `${
                  isLogoMode ? Math.max(config.width * 3, 60) : config.width
                }px`,
                height: `${
                  isLogoMode ? Math.max(config.height * 3, 60) : config.height
                }px`,
                borderRadius: getBorderRadiusValue(config),
                maxWidth: "100%",
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setDragging(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setDragging(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setDragging(false);
                const dropped = e.dataTransfer.files[0];
                if (dropped) {
                  void handleCompressAndApplyFile(dropped);
                }
              }}
            >
              {displayImageSrc ? (
                <div className="group relative h-full">
                  <img
                    src={displayImageSrc}
                    alt={isLogoMode ? "Logo" : "Profile"}
                    decoding="async"
                    className={cn(
                      "h-full w-full",
                      isLogoMode ? "object-contain p-2" : "object-cover"
                    )}
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 opacity-0 transition-opacity group-hover:opacity-100">
                    <Button
                      aria-label={isLogoMode ? tLogo("remove") : undefined}
                      onClick={clearSelectedMedia}
                      className="rounded-full bg-white/10 p-1.5 hover:bg-white/20"
                    >
                      <X className="h-4 w-4 text-white" />
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  onClick={() => fileInputRef.current?.click()}
                  variant="ghost"
                  className="flex h-full w-full flex-col items-center justify-center p-0"
                >
                  <Upload className="mb-2 h-6 w-6 text-neutral-500 dark:text-muted-foreground" />
                </Button>
              )}

              <motion.input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const picked = e.target.files?.[0];
                  if (isLogoMode) {
                    e.target.value = "";
                  }
                  if (picked) {
                    void handleCompressAndApplyFile(picked);
                  }
                }}
                className="hidden"
              />
            </div>

            {isLogoMode ? (
              <div className="space-y-2 px-6 pb-1 pt-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload aria-hidden="true" className="mr-2 h-4 w-4" />
                  {tLogo("uploadFile")}
                </Button>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {tLogo("dragHint")} ({tLogo("sizeLimit")})
                </p>
              </div>
            ) : (
              <div className="space-y-6 p-6">
                <span className="text-sm">{tPhoto("upload.dragHint")}</span>
                <span className="ml-2 mt-1 text-xs text-neutral-500">
                  ({tPhoto("upload.sizeLimit")})
                </span>
              </div>
            )}

            <div className="space-y-6 p-6">
              {isLogoMode &&
                schoolName !== undefined &&
                (schoolSearchOpen ? (
                  <Suspense
                    fallback={
                      <p
                        role="status"
                        className="text-sm text-muted-foreground"
                      >
                        {tLogo("loading")}
                      </p>
                    }
                  >
                    <UniversityLogoPicker
                      schoolName={schoolName}
                      disabled={busy}
                      onSelect={applyRemoteLogoUrl}
                    />
                  </Suspense>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => setSchoolSearchOpen(true)}
                  >
                    <Search aria-hidden="true" className="mr-2 h-4 w-4" />
                    {tLogo("schoolSearch.open")}
                  </Button>
                ))}

              <div className="space-y-3">
                <h3 className="text-sm font-medium">
                  {isLogoMode ? tLogo("uploadTitle") : tPhoto("upload.title")}
                </h3>
                <Textarea
                  value={urlInput}
                  aria-label={isLogoMode ? tLogo("uploadTitle") : undefined}
                  onChange={(e) => {
                    if (isLogoMode) {
                      setUrlInput(e.target.value);
                    } else {
                      void applyRemotePhotoUrl(e.target.value);
                    }
                  }}
                  placeholder={
                    isLogoMode
                      ? tLogo("urlPlaceholder")
                      : tPhoto("upload.urlPlaceholder")
                  }
                  className={cn(
                    "h-9",
                    isLogoMode
                      ? "dark:border-neutral-700 dark:bg-neutral-800"
                      : "dark:border-input dark:bg-secondary"
                  )}
                />
                {isLogoMode && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void applyRemoteLogoUrl(urlInput)}
                    disabled={busy || !urlInput.trim()}
                  >
                    {tLogo(busy ? "loading" : "applyUrl")}
                  </Button>
                )}
              </div>

              <div className="space-y-4">
                <div className="space-y-3">
                  <h3 className="text-sm font-medium">
                    {isLogoMode ? tLogo("config.size") : tPhoto("config.size")}
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    {(["width", "height"] as const).map((axis) => {
                      const placeholder =
                        axis === "width" ? widthPlaceholder : heightPlaceholder;
                      return (
                        <div key={axis} className="relative">
                          <Input
                            value={config[axis]}
                            aria-label={isLogoMode ? placeholder : undefined}
                            onChange={(e) => handleNumberInputChange(e, axis)}
                            onBlur={(e) => handleNumberInputBlur(e, axis)}
                            className={cn(
                              "h-9 pr-7",
                              isLogoMode
                                ? "dark:border-neutral-700 dark:bg-neutral-800"
                                : "dark:border-input dark:bg-secondary"
                            )}
                            min={limits.minDim}
                            max={limits.maxDim}
                            placeholder={placeholder}
                          />
                          <div className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-neutral-500 dark:text-muted-foreground">
                            {axis === "width" ? "W" : "H"}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="text-sm font-medium">
                    {isLogoMode
                      ? tLogo("config.aspectRatio")
                      : tPhoto("config.aspectRatio")}
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {ASPECT_RATIOS.map((ratio) => (
                      <Button
                        key={ratio}
                        size="sm"
                        variant={
                          config.aspectRatio === ratio ? "default" : "outline"
                        }
                        onClick={() => {
                          if (!isLogoMode && ratio !== "custom") {
                            commitConfigPatch({
                              aspectRatio: ratio,
                              height: Math.round(
                                config.width * getRatioMultiplier(ratio)
                              ),
                            });
                          } else {
                            commitConfigPatch({ aspectRatio: ratio });
                          }
                        }}
                      >
                        {ratio === "custom"
                          ? isLogoMode
                            ? tLogo("config.ratios.custom")
                            : tPhoto("config.ratios.custom")
                          : ratio}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="text-sm font-medium">
                    {isLogoMode
                      ? tLogo("config.borderRadius")
                      : tPhoto("config.border-radius")}
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {BORDER_RADIUS_MODES.map((radius) => (
                      <Button
                        key={radius}
                        size="sm"
                        variant={
                          config.borderRadius === radius ? "default" : "outline"
                        }
                        onClick={() =>
                          commitConfigPatch({ borderRadius: radius })
                        }
                      >
                        {radiusOptionLabel(radius)}
                      </Button>
                    ))}
                    {config.borderRadius === "custom" && (
                      <Input
                        type="number"
                        value={config.customBorderRadius}
                        onChange={(e) =>
                          handleNumberInputChange(e, "customBorderRadius")
                        }
                        onBlur={(e) =>
                          handleNumberInputBlur(e, "customBorderRadius")
                        }
                        className={cn(
                          "mt-2 h-9",
                          isLogoMode
                            ? "dark:bg-neutral-800"
                            : "dark:bg-secondary"
                        )}
                        min={0}
                        max={Math.min(config.width, config.height) / 2}
                        placeholder={
                          isLogoMode
                            ? tLogo("config.borderRadiusOptions.customPlaceholder")
                            : tPhoto("config.borderRadius.customPlaceholder")
                        }
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <DrawerFooter
            className={isLogoMode ? "shrink-0 border-t" : undefined}
          >
            <div className="flex gap-2">
              <DrawerClose asChild>
                <Button
                  className="w-full"
                  disabled={isLogoMode ? busy : false}
                  variant={isLogoMode ? "outline" : "destructive"}
                  onClick={() => {
                    if (!isLogoMode) {
                      onMediaChange(previewSrc, config);
                    }
                    onClose();
                  }}
                >
                  {isLogoMode ? tLogo("close") : tPhoto("actions.close")}
                </Button>
              </DrawerClose>
            </div>
          </DrawerFooter>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
