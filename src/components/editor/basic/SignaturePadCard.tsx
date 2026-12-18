import React, { useEffect, useRef, useState } from "react";
import { Eraser, PenTool, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "@/i18n/compat/client";
import { Button } from "@/components/ui/button";
import { useResumeStore } from "@/store/useResumeStore";

const DEFAULT_CSS_WIDTH = 360;
const CSS_HEIGHT = 96;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export const SignaturePadCard: React.FC = () => {
  const t = useTranslations("workbench.basicPanel.signature");
  const signatureImage = useResumeStore(
    (state) => state.activeResume?.basic?.signatureImage || ""
  );
  const updateBasicInfo = useResumeStore((state) => state.updateBasicInfo);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isDrawingRef = useRef(false);
  const hasInkRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const cssSizeRef = useRef({ width: DEFAULT_CSS_WIDTH, height: CSS_HEIGHT });
  const [hasStroke, setHasStroke] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const configureBackingStore = () => {
      const rect = canvas.getBoundingClientRect();
      const cssWidth = Math.max(1, Math.round(rect.width || DEFAULT_CSS_WIDTH));
      const cssHeight = Math.max(1, Math.round(rect.height || CSS_HEIGHT));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetWidth = Math.round(cssWidth * dpr);
      const targetHeight = Math.round(cssHeight * dpr);

      if (canvas.width === targetWidth && canvas.height === targetHeight) {
        return;
      }

      const prevBitmap =
        hasInkRef.current && canvas.width > 0 && canvas.height > 0
          ? canvas.toDataURL("image/png")
          : null;

      cssSizeRef.current = { width: cssWidth, height: cssHeight };
      canvas.width = targetWidth;
      canvas.height = targetHeight;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (prevBitmap) {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, 0, 0, cssWidth, cssHeight);
        };
        img.src = prevBitmap;
      }
    };

    configureBackingStore();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      configureBackingStore();
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  const getPoint = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    canvas.setPointerCapture(event.pointerId);
    const point = getPoint(event);
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Draw an initial dot so single taps/dots (e.g. i/j/umlauts) still register ink
    ctx.beginPath();
    ctx.arc(point.x, point.y, 1.1, 0, Math.PI * 2);
    ctx.fill();

    lastPointRef.current = point;
    isDrawingRef.current = true;
    hasInkRef.current = true;
    setHasStroke(true);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const point = getPoint(event);
    const prev = lastPointRef.current ?? point;
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
    lastPointRef.current = point;
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastPointRef.current = null;
    const canvas = canvasRef.current;
    if (canvas?.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
  };

  const handleClearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
    }
    hasInkRef.current = false;
    lastPointRef.current = null;
    setHasStroke(false);
  };

  const handleSaveCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasInkRef.current) return;
    const dataUrl = canvas.toDataURL("image/png");
    updateBasicInfo({ signatureImage: dataUrl });
  };

  const handleUploadFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > MAX_UPLOAD_BYTES) {
      toast.error(t("description"));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
      toast.error(t("description"));
    };
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      const img = new Image();
      img.onerror = () => {
        toast.error(t("description"));
      };
      img.onload = () => {
        const maxW = 600;
        const maxH = 180;
        const scale = Math.min(maxW / img.width, maxH / img.height, 1);
        const outW = Math.max(1, Math.round(img.width * scale));
        const outH = Math.max(1, Math.round(img.height * scale));
        const offscreen = document.createElement("canvas");
        offscreen.width = outW;
        offscreen.height = outH;
        const ctx = offscreen.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, outW, outH);
        updateBasicInfo({ signatureImage: offscreen.toDataURL("image/png") });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="bg-card rounded-xl p-3.5 border border-border space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <PenTool className="w-4 h-4 text-primary shrink-0" />
          <h3 className="text-sm font-medium text-foreground">{t("title")}</h3>
        </div>
        {signatureImage && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs text-destructive hover:text-destructive"
            onClick={() => updateBasicInfo({ signatureImage: "" })}
          >
            <Trash2 className="w-3.5 h-3.5 mr-1" />
            {t("remove")}
          </Button>
        )}
      </div>

      <p className="text-xs text-muted-foreground leading-relaxed">
        {t("description")}
      </p>

      {signatureImage && (
        <div className="rounded-lg border border-border/70 bg-white p-2 flex items-center justify-center">
          <img
            src={signatureImage}
            alt={t("title")}
            className="h-12 max-w-[200px] object-contain"
          />
        </div>
      )}

      <div className="rounded-lg border border-dashed border-border bg-white overflow-hidden">
        <canvas
          ref={canvasRef}
          className="w-full h-[96px] touch-none cursor-crosshair block"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="h-8 text-xs"
          disabled={!hasStroke}
          onClick={handleSaveCanvas}
        >
          {t("save")}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 text-xs"
          onClick={handleClearCanvas}
        >
          <Eraser className="w-3.5 h-3.5 mr-1" />
          {t("clear")}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 text-xs ml-auto"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload className="w-3.5 h-3.5 mr-1" />
          {t("upload")}
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={handleUploadFile}
        />
      </div>
    </div>
  );
};

export default SignaturePadCard;
