import {
  DEFAULT_LOGO_CONFIG,
  getRatioMultiplier,
  type LogoConfig,
  type ResumeData,
} from "@/types/resume";

const REMOTE_URL_PATTERN = /^https?:\/\//i;
const DEFAULT_LOGO_ASSETS = new Set(["/university.png", "/company.png"]);

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("文件读取失败"));
    reader.readAsDataURL(file);
  });
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("图片加载失败"));
    img.src = src;
  });
}

function fitWithinBounds(
  naturalWidth: number,
  naturalHeight: number,
  maxWidth: number,
  maxHeight: number
) {
  if (naturalWidth <= maxWidth && naturalHeight <= maxHeight) {
    return { width: naturalWidth, height: naturalHeight };
  }
  const scale = Math.min(maxWidth / naturalWidth, maxHeight / naturalHeight);
  return {
    width: Math.round(naturalWidth * scale),
    height: Math.round(naturalHeight * scale),
  };
}

export async function compressImage(
  file: File,
  maxWidth = 800,
  maxHeight = 800,
  quality = 0.7
): Promise<string> {
  const sourceDataUrl = await readFileAsDataUrl(file);
  const img = await loadHtmlImage(sourceDataUrl);
  const target = fitWithinBounds(img.width, img.height, maxWidth, maxHeight);

  const canvas = document.createElement("canvas");
  canvas.width = target.width;
  canvas.height = target.height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("无法创建Canvas上下文");
  }

  ctx.drawImage(img, 0, 0, target.width, target.height);
  const webpEncoded = canvas.toDataURL("image/webp", quality);
  if (webpEncoded.startsWith("data:image/webp")) {
    return webpEncoded;
  }
  return canvas.toDataURL(file.type || "image/jpeg", quality);
}

export function estimateBase64Size(base64String: string): number {
  const payload = base64String.split(",")[1] || base64String;
  return Math.round((payload.length * 3) / 4);
}

export function photoImageSource(photo?: string): string {
  if (!photo) return "";
  if (photo === "/avatar.png") return "/avatar.webp";
  return REMOTE_URL_PATTERN.test(photo)
    ? `/api/proxy/image?url=${encodeURIComponent(photo)}`
    : photo;
}

export function logoImageSource(src: string): string {
  return REMOTE_URL_PATTERN.test(src)
    ? `/api/proxy/image?url=${encodeURIComponent(src)}`
    : src;
}

function stripBundledLogo<T extends { logo?: string }>(items: T[]): T[] {
  let changed = false;
  const next = items.map((item) => {
    if (item.logo && DEFAULT_LOGO_ASSETS.has(item.logo)) {
      changed = true;
      return { ...item, logo: "" };
    }
    return item;
  });
  return changed ? next : items;
}

export function removeDefaultResumeLogos(resume: ResumeData): ResumeData {
  const education = stripBundledLogo(resume.education ?? []);
  const experience = stripBundledLogo(resume.experience ?? []);
  if (education === resume.education && experience === resume.experience) {
    return resume;
  }
  return { ...resume, education, experience };
}

function clampNumber(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(value, max));
}

function normalizeLogoDimension(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value)
    ? clampNumber(value, 8, 60)
    : fallback;
}

export function normalizeLogoConfig(
  config?: Partial<LogoConfig>,
  size = DEFAULT_LOGO_CONFIG.width
): LogoConfig {
  const customRadius =
    typeof config?.customBorderRadius === "number" &&
    Number.isFinite(config.customBorderRadius)
      ? Math.max(0, config.customBorderRadius)
      : 0;

  return {
    ...DEFAULT_LOGO_CONFIG,
    ...config,
    width: normalizeLogoDimension(config?.width, size),
    height: normalizeLogoDimension(config?.height, size),
    aspectRatio: config?.aspectRatio ?? DEFAULT_LOGO_CONFIG.aspectRatio,
    borderRadius: config?.borderRadius ?? DEFAULT_LOGO_CONFIG.borderRadius,
    customBorderRadius: customRadius,
    visible: config?.visible !== false,
  };
}

export function updateLogoConfig(
  config: LogoConfig,
  updates: Partial<LogoConfig>
): LogoConfig {
  const merged = normalizeLogoConfig({ ...config, ...updates });

  if (merged.aspectRatio !== "custom") {
    const ratio = getRatioMultiplier(merged.aspectRatio);
    if (updates.width !== undefined || updates.aspectRatio !== undefined) {
      merged.width = Math.round(
        clampNumber(merged.width, Math.max(8, 8 / ratio), Math.min(60, 60 / ratio))
      );
      merged.height = Math.round(merged.width * ratio);
    } else if (updates.height !== undefined) {
      merged.height = Math.round(
        clampNumber(merged.height, Math.max(8, 8 * ratio), Math.min(60, 60 * ratio))
      );
      merged.width = Math.round(merged.height / ratio);
    }
  }

  merged.customBorderRadius = Math.min(
    merged.customBorderRadius,
    Math.min(merged.width, merged.height) / 2
  );
  return merged;
}
