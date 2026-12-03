import type { jsPDF as JsPDF } from "jspdf";
import { toast } from "sonner";
import { getFontFaceCss, normalizeFontFamily } from "@/services/fontRegistry";
import {
  generateResumeMarkdown,
  type ResumeMarkdownOptions,
} from "@/features/export/markdownSerializer";
import {
  cloneResumeForExport,
  getPaperDimensions,
} from "@/features/export/paperMetrics";
import type { ResumeData, ResumePageSize } from "@/types/resume";

const FILENAME_UNSAFE_PATTERN = /[\\/:*?"<>|]/g;
const PX_PER_MM = 96 / 25.4;
const LONG_PAGE_HEIGHT_PADDING_MM = 2;
const LONG_PAGE_CAPTURE_PADDING_PX = 8;
const LONG_PAGE_BOTTOM_SPACER_PX = 8;

export interface ExportToPdfOptions {
  elementId: string;
  title: string;
  pagePadding: number;
  fontFamily?: string;
  pageSize?: ResumePageSize;
  onStart?: () => void;
  onEnd?: () => void;
  successMessage?: string;
  errorMessage?: string;
}

interface TextExportBaseOptions {
  resume?: ResumeData | null;
  title?: string;
  onStart?: () => void;
  onEnd?: () => void;
  successMessage?: string;
  errorMessage?: string;
}

interface MarkdownExportOptions extends TextExportBaseOptions {
  markdownOptions?: ResumeMarkdownOptions;
}

export interface LongPageCapture {
  container: HTMLDivElement;
  clonedElement: HTMLElement;
  contentWidthPx: number;
  contentHeightPx: number;
  pageWidthMm: number;
  pageHeightMm: number;
}

export function getSafeFileName(title?: string): string {
  const sanitized = (title || "resume")
    .trim()
    .replace(FILENAME_UNSAFE_PATTERN, "_")
    .replace(/\s+/g, " ");
  return sanitized || "resume";
}

export function downloadBlob(
  blob: Blob,
  fileName: string,
  revokeDelayMs = 0
): void {
  const objectUrl = window.URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = fileName;
  anchor.click();

  if (revokeDelayMs > 0) {
    setTimeout(() => window.URL.revokeObjectURL(objectUrl), revokeDelayMs);
  } else {
    window.URL.revokeObjectURL(objectUrl);
  }
}

export async function optimizeImages(element: HTMLElement): Promise<void> {
  const startedAt = performance.now();
  const images = Array.from(element.getElementsByTagName("img")).filter(
    (img) => !img.src.startsWith("data:")
  );

  await Promise.all(
    images.map(async (img) => {
      try {
        const res = await fetch(img.src);
        const blob = await res.blob();
        const dataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(String(reader.result ?? ""));
          reader.readAsDataURL(blob);
        });
        if (dataUrl) {
          img.src = dataUrl;
        }
      } catch (err) {
        console.error("Image conversion error:", err);
      }
    })
  );

  console.log(`Image processing took ${performance.now() - startedAt}ms`);
}

function runTextExport(
  options: TextExportBaseOptions,
  descriptor: {
    ext: string;
    mime: string;
    label: string;
    format: (resume: ResumeData) => string;
  }
): void {
  options.onStart?.();
  try {
    if (!options.resume) {
      throw new Error("No active resume");
    }
    const content = descriptor.format(options.resume);
    const fileName = `${getSafeFileName(options.title || options.resume.title)}.${descriptor.ext}`;
    downloadBlob(new Blob([content], { type: descriptor.mime }), fileName);
    if (options.successMessage) {
      toast.success(options.successMessage);
    }
  } catch (err) {
    console.error(`${descriptor.label} export error:`, err);
    if (options.errorMessage) {
      toast.error(options.errorMessage);
    }
  } finally {
    options.onEnd?.();
  }
}

export function exportResumeAsJson(options: TextExportBaseOptions): void {
  runTextExport(options, {
    ext: "json",
    mime: "application/json;charset=utf-8",
    label: "JSON",
    format: (resume) => JSON.stringify(resume, null, 2),
  });
}

export function exportResumeAsMarkdown({
  markdownOptions,
  ...options
}: MarkdownExportOptions): void {
  runTextExport(options, {
    ext: "md",
    mime: "text/markdown;charset=utf-8",
    label: "Markdown",
    format: (resume) => generateResumeMarkdown(resume, markdownOptions),
  });
}

async function waitForLoadedImages(container: HTMLElement): Promise<void> {
  const pending = Array.from(container.getElementsByTagName("img"))
    .filter((img) => !img.complete)
    .map(
      (img) =>
        new Promise<void>((resolve) => {
          img.onload = () => resolve();
          img.onerror = () => resolve();
        })
    );
  await Promise.all(pending);
}

async function rasterizeCoverImages(container: HTMLElement): Promise<void> {
  const images = Array.from(container.getElementsByTagName("img"));

  await Promise.all(
    images.map(async (image) => {
      const style = window.getComputedStyle(image);
      if (
        style.objectFit !== "cover" ||
        !image.naturalWidth ||
        !image.naturalHeight
      ) {
        return;
      }

      const rect = image.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const boxRatio = rect.width / rect.height;
      const imgRatio = image.naturalWidth / image.naturalHeight;

      let sx = 0;
      let sy = 0;
      let sw = image.naturalWidth;
      let sh = image.naturalHeight;

      if (imgRatio > boxRatio) {
        sw = image.naturalHeight * boxRatio;
        sx = (image.naturalWidth - sw) / 2;
      } else if (imgRatio < boxRatio) {
        sh = image.naturalWidth / boxRatio;
        sy = (image.naturalHeight - sh) / 2;
      }

      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(sw));
      canvas.height = Math.max(1, Math.round(sh));
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.drawImage(image, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
      const bakedUrl = canvas.toDataURL("image/png");

      await new Promise<void>((resolve) => {
        image.onload = () => resolve();
        image.onerror = () => resolve();
        image.src = bakedUrl;
        image.style.setProperty("object-fit", "fill", "important");
        if (image.complete) resolve();
      });

      canvas.width = 0;
      canvas.height = 0;
    })
  );
}

export async function prepareResumeCapture({
  elementId,
  pagePadding,
  fontFamily,
  pageSize,
}: Pick<
  ExportToPdfOptions,
  "elementId" | "pagePadding" | "fontFamily" | "pageSize"
>): Promise<LongPageCapture> {
  let hostContainer: HTMLDivElement | null = null;

  try {
    const sourceElement = document.querySelector<HTMLElement>(`#${elementId}`);
    if (!sourceElement) {
      throw new Error(`PDF element #${elementId} not found`);
    }

    const paper = getPaperDimensions(pageSize ?? sourceElement.dataset.pageSize);
    const resolvedFont = normalizeFontFamily(fontFamily);
    const clone = cloneResumeForExport(sourceElement);

    for (const guide of Array.from(clone.querySelectorAll(".page-break-line"))) {
      guide.remove();
    }

    clone.style.setProperty("width", "100%", "important");
    for (const node of Array.from(
      clone.querySelectorAll<HTMLElement>(
        ".min-h-screen, .min-h-full, .editorial-print-container"
      )
    )) {
      node.style.setProperty("height", "auto", "important");
      node.style.setProperty("min-height", "0", "important");
    }

    await optimizeImages(clone);

    clone.style.setProperty("padding", `${pagePadding}px`, "important");
    clone.style.setProperty("box-sizing", "border-box", "important");
    clone.style.setProperty("background", "white", "important");
    clone.style.setProperty("font-family", resolvedFont, "important");

    const spacer = document.createElement("div");
    spacer.setAttribute("aria-hidden", "true");
    spacer.setAttribute("data-export-bottom-spacer", "true");
    spacer.style.width = "100%";
    spacer.style.height = `${LONG_PAGE_BOTTOM_SPACER_PX}px`;
    spacer.style.pointerEvents = "none";
    clone.appendChild(spacer);

    hostContainer = document.createElement("div");
    Object.assign(hostContainer.style, {
      position: "fixed",
      left: "-10000px",
      top: "0",
      width: `${paper.widthMm}mm`,
      background: "white",
      pointerEvents: "none",
      zIndex: "-1",
    });

    const fontStyle = document.createElement("style");
    fontStyle.textContent = await getFontFaceCss(resolvedFont);
    hostContainer.appendChild(fontStyle);
    hostContainer.appendChild(clone);
    document.body.appendChild(hostContainer);

    await waitForLoadedImages(clone);
    await rasterizeCoverImages(clone);
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });

    const rect = clone.getBoundingClientRect();
    const contentWidthPx =
      rect.width || clone.scrollWidth || paper.widthMm * PX_PER_MM;
    const contentHeightPx = Math.max(rect.height, clone.scrollHeight, 1);
    const pageHeightMm = Math.max(
      contentHeightPx * (paper.widthMm / contentWidthPx) +
        LONG_PAGE_HEIGHT_PADDING_MM,
      1
    );

    return {
      container: hostContainer,
      clonedElement: clone,
      contentWidthPx,
      contentHeightPx,
      pageWidthMm: paper.widthMm,
      pageHeightMm,
    };
  } catch (error) {
    if (hostContainer?.parentNode) {
      hostContainer.parentNode.removeChild(hostContainer);
    }
    throw error;
  }
}

async function renderCaptureToCanvas(
  capture: Pick<
    LongPageCapture,
    "clonedElement" | "contentWidthPx" | "contentHeightPx"
  >
): Promise<HTMLCanvasElement> {
  const { default: html2canvas } = await import("html2canvas");
  return html2canvas(capture.clonedElement, {
    scale: 2,
    useCORS: true,
    allowTaint: true,
    backgroundColor: "#ffffff",
    scrollX: 0,
    scrollY: 0,
    windowWidth: Math.ceil(capture.contentWidthPx),
    windowHeight: Math.ceil(
      capture.contentHeightPx + LONG_PAGE_CAPTURE_PADDING_PX
    ),
  });
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    try {
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error("PNG conversion failed"));
          return;
        }
        resolve(blob);
      }, "image/png");
    } catch (error) {
      reject(error);
    }
  });
}

function trimTrailingPdfPages(pdf: JsPDF): void {
  const doc = pdf as JsPDF & {
    getNumberOfPages?: () => number;
    deletePage?: (page: number) => void;
  };
  const pageCount = doc.getNumberOfPages?.() ?? 1;
  if (pageCount <= 1 || !doc.deletePage) return;
  for (let p = pageCount; p > 1; p -= 1) {
    doc.deletePage(p);
  }
}

async function executeLongPageCapture(
  options: ExportToPdfOptions,
  label: string,
  task: (capture: LongPageCapture) => Promise<HTMLCanvasElement>
): Promise<void> {
  const startedAt = performance.now();
  options.onStart?.();

  let capture: LongPageCapture | null = null;
  let canvas: HTMLCanvasElement | null = null;

  try {
    capture = await prepareResumeCapture({
      elementId: options.elementId,
      pagePadding: options.pagePadding,
      fontFamily: options.fontFamily,
      pageSize: options.pageSize,
    });
    canvas = await task(capture);
    if (options.successMessage) {
      toast.success(options.successMessage);
    }
    console.log(`Total ${label} took ${performance.now() - startedAt}ms`);
  } catch (error) {
    console.error(`${label} error:`, error);
    if (options.errorMessage) {
      toast.error(options.errorMessage);
    }
  } finally {
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
    if (capture?.container.parentNode) {
      capture.container.parentNode.removeChild(capture.container);
    }
    options.onEnd?.();
  }
}

export function exportToLongPagePdf(options: ExportToPdfOptions): Promise<void> {
  return executeLongPageCapture(options, "long page export", async (capture) => {
    const fileName = `${getSafeFileName(options.title)}.pdf`;
    const [{ jsPDF }, canvas] = await Promise.all([
      import("jspdf"),
      renderCaptureToCanvas(capture),
    ]);

    const { pageWidthMm } = capture;
    const imageHeightMm = canvas.height * (pageWidthMm / canvas.width);
    const pdfHeightMm = Math.max(
      imageHeightMm + LONG_PAGE_HEIGHT_PADDING_MM,
      capture.pageHeightMm
    );

    const pdf = new jsPDF({
      unit: "mm",
      format: [pageWidthMm, pdfHeightMm],
      orientation: "portrait",
      compress: true,
    });
    pdf.addImage(
      canvas.toDataURL("image/png"),
      "PNG",
      0,
      0,
      pageWidthMm,
      imageHeightMm
    );
    trimTrailingPdfPages(pdf);
    pdf.save(fileName);
    return canvas;
  });
}

export function exportToLongPageImage(options: ExportToPdfOptions): Promise<void> {
  return executeLongPageCapture(
    options,
    "long page image export",
    async (capture) => {
      const canvas = await renderCaptureToCanvas(capture);
      const blob = await canvasToPngBlob(canvas);
      downloadBlob(blob, `${getSafeFileName(options.title)}.png`);
      return canvas;
    }
  );
}
