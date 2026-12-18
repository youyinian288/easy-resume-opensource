import { buildImageProxyUrl } from "@/lib/api-config";

/**
 * 用Canvas调整图片尺寸和质量，返回压缩后的base64图片数据
 */
export const compressImage = (
  file: File,
  maxWidth = 800,
  maxHeight = 800,
  quality = 0.7
): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        let width = img.width;
        let height = img.height;
        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("无法创建Canvas上下文"));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        const webpDataUrl = canvas.toDataURL("image/webp", quality);
        const dataUrl = webpDataUrl.startsWith("data:image/webp")
          ? webpDataUrl
          : canvas.toDataURL(file.type || "image/jpeg", quality);
        resolve(dataUrl);
      };
      img.onerror = () => {
        reject(new Error("图片加载失败"));
      };
    };
    reader.onerror = () => {
      reject(new Error("文件读取失败"));
    };
  });
};

/**
 * 估算base64图片数据的实际大小（字节）
 * base64编码会将3字节的数据编码为4字节，所以实际大小约为base64字符串长度的3/4
 */
export const estimateBase64Size = (base64String: string): number => {
  const base64Data = base64String.split(",")[1] || base64String;
  return Math.round((base64Data.length * 3) / 4);
};

/**
 * HTML 预览与编辑器头像地址解析：
 * - 默认 `/avatar.png` 自动映射为超轻量 `/avatar.webp`（保留 store 原始值以兼容 @react-pdf/renderer）
 * - 外链 HTTP(S) 图片走同源边缘缓存代理 `/api/proxy/image`，加速跨站访问并避免 Canvas 导出跨域污染
 */
export const photoImageSource = (photo?: string): string => {
  if (!photo) return "";
  if (photo === "/avatar.png") return "/avatar.webp";
  return buildImageProxyUrl(photo);
};

/**
 * Ensures image sources passed to `@react-pdf/renderer` `<Image>` are in a supported
 * format (`png`/`jpeg`), transcoding `data:image/webp` and proxying external URLs.
 */
export const ensurePdfCompatibleImage = async (
  src?: string
): Promise<string> => {
  if (!src) return "";
  const trimmed = src.trim();
  if (!trimmed) return "";

  if (
    /^data:image\/(?:png|jpe?g);/i.test(trimmed) ||
    /^data:image\/svg\+xml;/i.test(trimmed)
  ) {
    return trimmed;
  }

  if (typeof document === "undefined") {
    return trimmed;
  }

  const needsTranscode =
    /^data:image\/webp;/i.test(trimmed) ||
    /^https?:\/\//i.test(trimmed) ||
    trimmed.startsWith("/");

  if (!needsTranscode) {
    return trimmed;
  }

  const resolvedSrc = /^https?:\/\//i.test(trimmed)
    ? buildImageProxyUrl(trimmed)
    : trimmed;

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const width = img.naturalWidth || img.width;
        const height = img.naturalHeight || img.height;
        if (!width || !height) {
          resolve(/^data:image\/webp;/i.test(trimmed) ? "" : trimmed);
          return;
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(/^data:image\/webp;/i.test(trimmed) ? "" : trimmed);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/png"));
      } catch {
        resolve(/^data:image\/webp;/i.test(trimmed) ? "" : trimmed);
      }
    };
    img.onerror = () => {
      resolve(/^data:image\/webp;/i.test(trimmed) ? "" : trimmed);
    };
    img.src = resolvedSrc;
  });
};
