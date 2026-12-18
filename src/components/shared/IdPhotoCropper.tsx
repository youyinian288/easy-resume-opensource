import React, { useEffect, useRef, useState } from "react";
import { Download, RotateCcw, Sparkles, Upload } from "lucide-react";
import { toast } from "sonner";
import { useLocale, useTranslations } from "@/i18n/compat/client";
import { Button } from "@/components/ui/button";
import { downloadBlob } from "@/utils/export";
import { photoImageSource } from "@/utils/imageUtils";

interface IdPhotoCropperProps {
  initialPhoto?: string;
  onApply?: (dataUrl: string) => void;
  standalone?: boolean;
  showJapaneseLSize?: boolean;
}

type BgTint = "original" | "white" | "lightblue" | "gray";

const BG_TINT_HEX: Record<BgTint, string> = {
  original: "#f3f4f6",
  white: "#ffffff",
  lightblue: "#dbeafe",
  gray: "#e5e7eb",
};

const CANVAS_W = 360; // 30mm @ 300dpi ~= 354px -> 360x480 crisp 3:4
const CANVAS_H = 480; // 40mm @ 300dpi ~= 472px

/**
 * Flood-fills uniform border background pixels sampled from the four corners
 * with a target hex color so opaque ID photos support background replacement.
 */
export function replacePhotoBackgroundPixels(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  targetHex: string,
  tolerance = 52
): void {
  if (width <= 0 || height <= 0 || data.length < width * height * 4) return;
  const corners = [
    0,
    (width - 1) * 4,
    (height - 1) * width * 4,
    ((height - 1) * width + (width - 1)) * 4,
  ];
  let bgR = 0;
  let bgG = 0;
  let bgB = 0;
  for (const idx of corners) {
    bgR += data[idx];
    bgG += data[idx + 1];
    bgB += data[idx + 2];
  }
  bgR /= corners.length;
  bgG /= corners.length;
  bgB /= corners.length;

  const targetR = parseInt(targetHex.slice(1, 3), 16);
  const targetG = parseInt(targetHex.slice(3, 5), 16);
  const targetB = parseInt(targetHex.slice(5, 7), 16);
  const tolSq = tolerance * tolerance;

  const visited = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  let head = 0;
  let tail = 0;

  const enqueueIfBg = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const p = y * width + x;
    if (visited[p]) return;
    const i = p * 4;
    const dr = data[i] - bgR;
    const dg = data[i + 1] - bgG;
    const db = data[i + 2] - bgB;
    if (dr * dr + dg * dg + db * db < tolSq) {
      visited[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < width; x += 1) {
    enqueueIfBg(x, 0);
    enqueueIfBg(x, height - 1);
  }
  for (let y = 0; y < height; y += 1) {
    enqueueIfBg(0, y);
    enqueueIfBg(width - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % width;
    const y = (p - x) / width;
    const i = p * 4;
    data[i] = targetR;
    data[i + 1] = targetG;
    data[i + 2] = targetB;
    data[i + 3] = 255;
    enqueueIfBg(x + 1, y);
    enqueueIfBg(x - 1, y);
    enqueueIfBg(x, y + 1);
    enqueueIfBg(x, y - 1);
  }
}

export const IdPhotoCropper: React.FC<IdPhotoCropperProps> = ({
  initialPhoto,
  onApply,
  standalone = false,
  showJapaneseLSize: showJapaneseLSizeProp,
}) => {
  const t = useTranslations("jpTools.photoCrop");
  const locale = useLocale();
  const showJapaneseLSize =
    showJapaneseLSizeProp ?? (standalone || locale === "ja");
  const tWithFallback = (key: string, fallback: string) =>
    t.raw(key) != null ? t(key) : fallback;

  const fileRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [sourceUrl, setSourceUrl] = useState<string>(initialPhoto || "");
  const [zoom, setZoom] = useState<number>(1.05);
  const [offsetX, setOffsetX] = useState<number>(0);
  const [offsetY, setOffsetY] = useState<number>(0);
  const [brightness, setBrightness] = useState<number>(102);
  const [bgTint, setBgTint] = useState<BgTint>("original");
  const [showGuide, setShowGuide] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imgLoadedTick, setImgLoadedTick] = useState(0);

  useEffect(() => {
    if (initialPhoto !== undefined) {
      setSourceUrl(initialPhoto);
      setErrorMessage(null);
      setStatusMessage(null);
    }
  }, [initialPhoto]);

  useEffect(() => {
    if (!sourceUrl) {
      imgRef.current = null;
      setImgLoadedTick((n) => n + 1);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (cancelled) return;
      imgRef.current = img;
      setErrorMessage(null);
      setImgLoadedTick((n) => n + 1);
    };
    img.onerror = () => {
      if (cancelled) return;
      imgRef.current = null;
      setImgLoadedTick((n) => n + 1);
      setErrorMessage(
        tWithFallback(
          "loadError",
          "Could not load the photo for editing. Please choose a local image file."
        )
      );
    };
    img.src = photoImageSource(sourceUrl);
    return () => {
      cancelled = true;
    };
  }, [sourceUrl]);

  const drawToCanvas = (
    canvas: HTMLCanvasElement,
    includeGuide: boolean
  ): boolean => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return false;

    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = BG_TINT_HEX[bgTint];
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const img = imgRef.current;
    if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
      const baseScale = Math.max(
        CANVAS_W / img.naturalWidth,
        CANVAS_H / img.naturalHeight
      );
      const drawW = img.naturalWidth * baseScale * zoom;
      const drawH = img.naturalHeight * baseScale * zoom;
      const dx = (CANVAS_W - drawW) / 2 + offsetX;
      const dy = (CANVAS_H - drawH) / 2 + offsetY;

      ctx.save();
      ctx.filter = `brightness(${brightness}%)`;
      ctx.drawImage(img, dx, dy, drawW, drawH);
      ctx.restore();

      if (bgTint !== "original") {
        try {
          const imageData = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H);
          replacePhotoBackgroundPixels(
            imageData.data,
            CANVAS_W,
            CANVAS_H,
            BG_TINT_HEX[bgTint]
          );
          ctx.putImageData(imageData, 0, 0);
        } catch {
          setErrorMessage(
            tWithFallback(
              "exportError",
              "Unable to process this image due to browser cross-origin restrictions. Please upload a local file."
            )
          );
          return false;
        }
      }
    }

    if (includeGuide) {
      ctx.save();
      ctx.strokeStyle = "rgba(13, 148, 136, 0.75)";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      // Head-top guide line (~10% from top, 4mm margin on 40mm photo)
      ctx.beginPath();
      ctx.moveTo(20, CANVAS_H * 0.1);
      ctx.lineTo(CANVAS_W - 20, CANVAS_H * 0.1);
      ctx.stroke();
      // Face oval guide
      ctx.beginPath();
      ctx.ellipse(
        CANVAS_W / 2,
        CANVAS_H * 0.43,
        CANVAS_W * 0.25,
        CANVAS_H * 0.27,
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
      // Shoulder line guide
      ctx.beginPath();
      ctx.moveTo(24, CANVAS_H * 0.78);
      ctx.lineTo(CANVAS_W - 24, CANVAS_H * 0.78);
      ctx.stroke();
      ctx.restore();
    }
    return true;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawToCanvas(canvas, showGuide);
  }, [imgLoadedTick, zoom, offsetX, offsetY, brightness, bgTint, showGuide]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    setErrorMessage(null);
    setStatusMessage(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setSourceUrl(reader.result);
        setZoom(1.05);
        setOffsetX(0);
        setOffsetY(0);
      }
    };
    reader.onerror = () => {
      setErrorMessage(
        tWithFallback(
          "loadError",
          "Could not load the photo for editing. Please choose a local image file."
        )
      );
    };
    reader.readAsDataURL(file);
  };

  const reportError = (message: string) => {
    setErrorMessage(message);
    setStatusMessage(null);
    toast.error(message);
  };

  const reportSuccess = (message: string) => {
    setErrorMessage(null);
    setStatusMessage(message);
    toast.success(message);
  };

  const renderCleanDataUrl = (): string | null => {
    if (!imgRef.current) return null;
    const exportCanvas = document.createElement("canvas");
    exportCanvas.width = CANVAS_W;
    exportCanvas.height = CANVAS_H;
    try {
      drawToCanvas(exportCanvas, false);
      return exportCanvas.toDataURL("image/jpeg", 0.92);
    } catch {
      reportError(
        tWithFallback(
          "exportError",
          "Unable to export this image due to browser security restrictions. Please upload a local image file."
        )
      );
      return null;
    } finally {
      exportCanvas.width = 0;
      exportCanvas.height = 0;
    }
  };

  const handleApply = () => {
    if (!imgRef.current) {
      reportError(t("noPhotoError"));
      return;
    }
    const dataUrl = renderCleanDataUrl();
    if (!dataUrl) return;
    onApply?.(dataUrl);
    reportSuccess(t("appliedToast"));
  };

  const handleDownloadSingle = () => {
    if (!imgRef.current) {
      reportError(t("noPhotoError"));
      return;
    }
    const dataUrl = renderCleanDataUrl();
    if (!dataUrl) return;
    try {
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = "id-photo-40x30mm.jpg";
      link.click();
      reportSuccess(t("downloadedSingleToast"));
    } catch {
      reportError(
        tWithFallback(
          "exportError",
          "Unable to export this image due to browser security restrictions. Please upload a local image file."
        )
      );
    }
  };

  /**
   * Generates an L-size (89x127mm @ 300dpi = 1051x1500px) 6-up convenience store print sheet
   * containing 6 exact 30x40mm (354x472px) ID photos with light cutting guidelines.
   */
  const handleDownloadLSizeSheet = () => {
    if (!imgRef.current) {
      reportError(t("noPhotoError"));
      return;
    }
    const cleanCanvas = document.createElement("canvas");
    cleanCanvas.width = CANVAS_W;
    cleanCanvas.height = CANVAS_H;
    const sheet = document.createElement("canvas");
    try {
      drawToCanvas(cleanCanvas, false);

      // L-size portrait: 89mm x 127mm at 300dpi -> 1051 x 1500 px
      const sheetW = 1051;
      const sheetH = 1500;
      const photoW = 354; // 30mm
      const photoH = 472; // 40mm
      const cols = 2;
      const rows = 3;
      const gapX = 28;
      const gapY = 20;
      const totalW = cols * photoW + (cols - 1) * gapX;
      const totalH = rows * photoH + (rows - 1) * gapY;
      const startX = Math.round((sheetW - totalW) / 2);
      const startY = Math.round((sheetH - totalH) / 2);

      sheet.width = sheetW;
      sheet.height = sheetH;
      const ctx = sheet.getContext("2d");
      if (!ctx) {
        cleanCanvas.width = 0;
        cleanCanvas.height = 0;
        sheet.width = 0;
        sheet.height = 0;
        return;
      }

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, sheetW, sheetH);

      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const x = startX + c * (photoW + gapX);
          const y = startY + r * (photoH + gapY);
          ctx.drawImage(cleanCanvas, 0, 0, CANVAS_W, CANVAS_H, x, y, photoW, photoH);
          ctx.strokeStyle = "#cbd5e1";
          ctx.lineWidth = 1;
          ctx.strokeRect(x, y, photoW, photoH);
        }
      }

      sheet.toBlob(
        (blob) => {
          if (blob) {
            downloadBlob(blob, "id-photo-L-size-6up-40x30mm.jpg", 30_000);
            reportSuccess(t("downloadedSheetToast"));
          } else {
            reportError(
              tWithFallback(
                "exportError",
                "Unable to export this image due to browser security restrictions. Please upload a local image file."
              )
            );
          }
          sheet.width = 0;
          sheet.height = 0;
          cleanCanvas.width = 0;
          cleanCanvas.height = 0;
        },
        "image/jpeg",
        0.95
      );
    } catch {
      sheet.width = 0;
      sheet.height = 0;
      cleanCanvas.width = 0;
      cleanCanvas.height = 0;
      reportError(
        tWithFallback(
          "exportError",
          "Unable to export this image due to browser security restrictions. Please upload a local image file."
        )
      );
    }
  };

  const standaloneCardStyle: React.CSSProperties | undefined = standalone
    ? {
        display: "flex",
        flexDirection: "column",
        gap: "14px",
        padding: "20px",
        borderRadius: "14px",
        border: "1px solid #e5e7eb",
        backgroundColor: "#ffffff",
      }
    : undefined;

  const standaloneBtnStyle = (active = false): React.CSSProperties | undefined =>
    standalone
      ? {
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "6px",
          padding: "6px 12px",
          borderRadius: "8px",
          border: active ? "1px solid #0f766e" : "1px solid #d1d5db",
          backgroundColor: active ? "#f0fdfa" : "#ffffff",
          color: active ? "#0f766e" : "#1f2937",
          fontSize: "12px",
          fontWeight: active ? 600 : 500,
          cursor: "pointer",
        }
      : undefined;

  return (
    <div
      className="space-y-3 rounded-xl border border-border bg-muted/20 p-3"
      style={standaloneCardStyle}
    >
      <div
        className="flex items-center justify-between gap-2"
        style={
          standalone
            ? { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }
            : undefined
        }
      >
        <div>
          <div
            className="text-xs font-semibold text-foreground flex items-center gap-1.5"
            style={
              standalone
                ? { display: "flex", alignItems: "center", gap: "6px", fontSize: "14px", fontWeight: 600, color: "#111827" }
                : undefined
            }
          >
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            <span>{t("title")}</span>
          </div>
          <p
            className="text-[11px] text-muted-foreground mt-0.5"
            style={standalone ? { fontSize: "12px", color: "#6b7280", marginTop: "4px" } : undefined}
          >
            {t("subtitle")}
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-7 px-2 text-xs shrink-0"
          style={standaloneBtnStyle(false)}
          onClick={() => fileRef.current?.click()}
        >
          <Upload className="w-3 h-3 mr-1" />
          {t("selectPhoto")}
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={handleFileChange}
        />
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-2.5 py-2 text-xs text-destructive"
          style={
            standalone
              ? {
                  padding: "10px 12px",
                  borderRadius: "8px",
                  border: "1px solid #fca5a5",
                  backgroundColor: "#fef2f2",
                  color: "#b91c1c",
                  fontSize: "12px",
                }
              : undefined
          }
        >
          {errorMessage}
        </div>
      )}

      {!errorMessage && statusMessage && standalone && (
        <div
          role="status"
          style={{
            padding: "8px 12px",
            borderRadius: "8px",
            border: "1px solid #99f6e4",
            backgroundColor: "#f0fdfa",
            color: "#0f766e",
            fontSize: "12px",
          }}
        >
          {statusMessage}
        </div>
      )}

      <div
        className="flex flex-col items-center gap-3"
        style={
          standalone
            ? { display: "flex", flexDirection: "column", alignItems: "center", gap: "14px" }
            : undefined
        }
      >
        <div
          className="relative rounded-md overflow-hidden border border-border bg-white shadow-xs"
          style={
            standalone
              ? {
                  position: "relative",
                  borderRadius: "8px",
                  overflow: "hidden",
                  border: "1px solid #d1d5db",
                  backgroundColor: "#ffffff",
                }
              : undefined
          }
        >
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            style={{
              display: "block",
              width: standalone ? 210 : 150,
              height: standalone ? 280 : 200,
            }}
          />
          {!sourceUrl && (
            <div
              className="absolute inset-0 flex items-center justify-center p-3 text-center text-[11px] text-muted-foreground"
              style={
                standalone
                  ? {
                      position: "absolute",
                      inset: 0,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: "12px",
                      textAlign: "center",
                      fontSize: "12px",
                      color: "#6b7280",
                    }
                  : undefined
              }
            >
              {t("emptyHint")}
            </div>
          )}
        </div>

        <div
          className="w-full space-y-2 text-xs"
          style={
            standalone
              ? { width: "100%", display: "flex", flexDirection: "column", gap: "10px", fontSize: "13px" }
              : undefined
          }
        >
          <div
            className="flex items-center justify-between gap-2"
            style={standalone ? { display: "flex", alignItems: "center", gap: "10px" } : undefined}
          >
            <span
              className="text-muted-foreground w-20 shrink-0"
              style={standalone ? { width: "84px", color: "#4b5563", flexShrink: 0 } : undefined}
            >
              {t("zoom")}
            </span>
            <input
              type="range"
              min={0.6}
              max={2.4}
              step={0.02}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="flex-1"
              style={standalone ? { flex: 1 } : undefined}
            />
            <span
              className="w-10 text-right tabular-nums"
              style={standalone ? { width: "44px", textAlign: "right" } : undefined}
            >
              {Math.round(zoom * 100)}%
            </span>
          </div>
          <div
            className="flex items-center justify-between gap-2"
            style={standalone ? { display: "flex", alignItems: "center", gap: "10px" } : undefined}
          >
            <span
              className="text-muted-foreground w-20 shrink-0"
              style={standalone ? { width: "84px", color: "#4b5563", flexShrink: 0 } : undefined}
            >
              {t("offsetX")}
            </span>
            <input
              type="range"
              min={-150}
              max={150}
              step={2}
              value={offsetX}
              onChange={(e) => setOffsetX(Number(e.target.value))}
              className="flex-1"
              style={standalone ? { flex: 1 } : undefined}
            />
            <span
              className="w-10 text-right tabular-nums"
              style={standalone ? { width: "44px", textAlign: "right" } : undefined}
            >
              {offsetX}
            </span>
          </div>
          <div
            className="flex items-center justify-between gap-2"
            style={standalone ? { display: "flex", alignItems: "center", gap: "10px" } : undefined}
          >
            <span
              className="text-muted-foreground w-20 shrink-0"
              style={standalone ? { width: "84px", color: "#4b5563", flexShrink: 0 } : undefined}
            >
              {t("offsetY")}
            </span>
            <input
              type="range"
              min={-150}
              max={150}
              step={2}
              value={offsetY}
              onChange={(e) => setOffsetY(Number(e.target.value))}
              className="flex-1"
              style={standalone ? { flex: 1 } : undefined}
            />
            <span
              className="w-10 text-right tabular-nums"
              style={standalone ? { width: "44px", textAlign: "right" } : undefined}
            >
              {offsetY}
            </span>
          </div>
          <div
            className="flex items-center justify-between gap-2"
            style={standalone ? { display: "flex", alignItems: "center", gap: "10px" } : undefined}
          >
            <span
              className="text-muted-foreground w-20 shrink-0"
              style={standalone ? { width: "84px", color: "#4b5563", flexShrink: 0 } : undefined}
            >
              {t("brightness")}
            </span>
            <input
              type="range"
              min={80}
              max={130}
              step={1}
              value={brightness}
              onChange={(e) => setBrightness(Number(e.target.value))}
              className="flex-1"
              style={standalone ? { flex: 1 } : undefined}
            />
            <span
              className="w-10 text-right tabular-nums"
              style={standalone ? { width: "44px", textAlign: "right" } : undefined}
            >
              {brightness}%
            </span>
          </div>
        </div>

        <div
          className="w-full flex flex-wrap items-center justify-between gap-2"
          style={
            standalone
              ? { width: "100%", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px" }
              : undefined
          }
        >
          <div
            className="flex flex-wrap items-center gap-1.5"
            style={standalone ? { display: "flex", flexWrap: "wrap", gap: "6px" } : undefined}
          >
            {(["original", "white", "lightblue", "gray"] as const).map((tint) => (
              <button
                key={tint}
                type="button"
                onClick={() => setBgTint(tint)}
                style={standaloneBtnStyle(bgTint === tint)}
                className={`px-2 py-1 rounded border text-[11px] ${
                  bgTint === tint
                    ? "border-primary bg-primary/10 text-primary font-medium"
                    : "border-border bg-background text-muted-foreground"
                }`}
              >
                {tint === "original"
                  ? tWithFallback("bg.original", "Original")
                  : t(`bg.${tint}`)}
              </button>
            ))}
          </div>
          <div
            className="flex items-center gap-1.5"
            style={standalone ? { display: "flex", alignItems: "center", gap: "6px" } : undefined}
          >
            <button
              type="button"
              onClick={() => setShowGuide((g) => !g)}
              style={standaloneBtnStyle(false)}
              className="px-2 py-1 rounded border border-border bg-background text-[11px] text-muted-foreground hover:text-foreground"
            >
              {showGuide ? t("hideGuide") : t("showGuide")}
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom(1.05);
                setOffsetX(0);
                setOffsetY(0);
                setBrightness(102);
                setBgTint("original");
                setErrorMessage(null);
              }}
              style={standaloneBtnStyle(false)}
              className="p-1 rounded border border-border bg-background text-muted-foreground hover:text-foreground"
              title={t("reset")}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div
          className="w-full grid grid-cols-1 gap-2"
          style={
            standalone
              ? { width: "100%", display: "flex", flexDirection: "column", gap: "8px" }
              : undefined
          }
        >
          {onApply && (
            <Button
              type="button"
              size="sm"
              className="w-full h-8 text-xs"
              onClick={handleApply}
              disabled={!sourceUrl}
            >
              {t("applyToResume")}
            </Button>
          )}
          <div
            className={showJapaneseLSize ? "grid grid-cols-2 gap-2" : "grid grid-cols-1 gap-2"}
            style={
              standalone
                ? { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }
                : undefined
            }
          >
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 text-[11px]"
              style={
                standalone
                  ? {
                      ...standaloneBtnStyle(false),
                      opacity: sourceUrl ? 1 : 0.5,
                      padding: "8px 12px",
                    }
                  : undefined
              }
              onClick={handleDownloadSingle}
              disabled={!sourceUrl}
            >
              <Download className="w-3 h-3 mr-1" />
              {t("downloadSingle")}
            </Button>
            {showJapaneseLSize && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 text-[11px]"
                style={
                  standalone
                    ? {
                        ...standaloneBtnStyle(true),
                        opacity: sourceUrl ? 1 : 0.5,
                        padding: "8px 12px",
                      }
                    : undefined
                }
                onClick={handleDownloadLSizeSheet}
                disabled={!sourceUrl}
              >
                <Download className="w-3 h-3 mr-1" />
                {t("downloadLSize")}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default IdPhotoCropper;
