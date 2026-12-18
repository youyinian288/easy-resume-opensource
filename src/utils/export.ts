import { toast } from "sonner";
import type { jsPDF as JsPDF } from "jspdf";
import { getFontFaceCss, isFontFamilyDeclared, normalizeFontFamily, resolveResumeLang } from "@/utils/fonts";
import { cloneResumeForExport, getPaperDimensions } from "@/utils/resumeLayout";
import { ResumeData, ResumePageSize } from "@/types/resume";
import { generateResumeMarkdown, ResumeMarkdownOptions } from "@/utils/markdown";

const INVALID_FILE_NAME_CHAR_REGEX = /[\\/:*?"<>|]/g;

export const getSafeFileName = (title?: string) => {
  const normalized = (title || "resume")
    .trim()
    .replace(INVALID_FILE_NAME_CHAR_REGEX, "_")
    .replace(/\s+/g, " ");

  return normalized || "resume";
};

export const downloadBlob = (blob: Blob, fileName: string, revokeDelayMs = 0) => {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  if (revokeDelayMs > 0) {
    setTimeout(() => window.URL.revokeObjectURL(url), revokeDelayMs);
  } else {
    window.URL.revokeObjectURL(url);
  }
};

const downloadTextFile = (content: string, fileName: string, mimeType: string) => {
  const blob = new Blob([content], { type: mimeType });
  downloadBlob(blob, fileName);
};

export const optimizeImages = async (element: HTMLElement) => {
  const startTime = performance.now();
  const images = element.getElementsByTagName("img");

  const imagePromises = Array.from(images)
    .filter((img) => img.src && !img.src.startsWith("data:"))
    .map(async (img) => {
      try {
        const response = await fetch(img.src);
        if (!response.ok) return;
        const blob = await response.blob();
        if (blob.type && !blob.type.startsWith("image/") && blob.type !== "application/octet-stream") {
          return;
        }
        return new Promise<void>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            if (typeof reader.result === "string" && reader.result.startsWith("data:")) {
              img.src = reader.result;
            }
            resolve();
          };
          reader.onerror = () => resolve();
          reader.readAsDataURL(blob);
        });
      } catch (error) {
        console.error("Image conversion error:", error);
        return Promise.resolve();
      }
    });

  await Promise.all(imagePromises);
  console.log(`Image processing took ${performance.now() - startTime}ms`);
};

export interface ExportToPdfOptions {
  elementId: string;
  title: string;
  pagePadding: number;
  fontFamily?: string;
  pageSize?: ResumePageSize;
  onStart?: () => void;
  onEnd?: () => void;
  onBlobReady?: (blob: Blob, fileName: string) => void | Promise<void>;
  successMessage?: string;
  errorMessage?: string;
}

const A4_WIDTH_MM = 210;
const PX_PER_MM = 96 / 25.4;
const LONG_PAGE_HEIGHT_BUFFER_MM = 2;
const LONG_PAGE_CAPTURE_BUFFER_PX = 8;
const LONG_PAGE_BOTTOM_SAFE_AREA_PX = 8;

const keepOnlyFirstPage = (pdf: JsPDF) => {
  const pdfWithPageControl = pdf as JsPDF & {
    getNumberOfPages?: () => number;
    deletePage?: (pageNumber: number) => void;
  };

  const totalPages = pdfWithPageControl.getNumberOfPages?.() ?? 1;
  if (totalPages <= 1 || !pdfWithPageControl.deletePage) {
    return;
  }

  for (let pageNumber = totalPages; pageNumber > 1; pageNumber -= 1) {
    pdfWithPageControl.deletePage(pageNumber);
  }
};

interface ExportResumeFileOptions {
  resume?: ResumeData | null;
  title?: string;
  onStart?: () => void;
  onEnd?: () => void;
  successMessage?: string;
  errorMessage?: string;
}

interface ExportResumeMarkdownOptions extends ExportResumeFileOptions {
  markdownOptions?: ResumeMarkdownOptions;
}

const exportResumeTextFile = (
  {
    resume,
    title,
    onStart,
    onEnd,
    successMessage,
    errorMessage,
  }: ExportResumeFileOptions,
  {
    extension,
    mimeType,
    errorLabel,
    serialize,
  }: {
    extension: string;
    mimeType: string;
    errorLabel: string;
    serialize: (activeResume: ResumeData) => string;
  }
) => {
  onStart?.();

  try {
    if (!resume) {
      throw new Error("No active resume");
    }

    const content = serialize(resume);
    const fileName = `${getSafeFileName(title || resume.title)}.${extension}`;
    downloadTextFile(content, fileName, mimeType);
    if (successMessage) toast.success(successMessage);
  } catch (error) {
    console.error(`${errorLabel} export error:`, error);
    if (errorMessage) toast.error(errorMessage);
  } finally {
    onEnd?.();
  }
};

export const exportResumeAsJson = (options: ExportResumeFileOptions) =>
  exportResumeTextFile(options, {
    extension: "json",
    mimeType: "application/json;charset=utf-8",
    errorLabel: "JSON",
    serialize: (resume) => JSON.stringify(resume, null, 2),
  });

export const exportResumeAsMarkdown = ({
  markdownOptions,
  ...options
}: ExportResumeMarkdownOptions) =>
  exportResumeTextFile(options, {
    extension: "md",
    mimeType: "text/markdown;charset=utf-8",
    errorLabel: "Markdown",
    serialize: (resume) => generateResumeMarkdown(resume, markdownOptions),
  });

const hidePageBreakLines = (element: HTMLElement) => {
  const pageBreakLines = element.querySelectorAll<HTMLElement>(".page-break-line");
  pageBreakLines.forEach((line) => {
    line.remove();
  });
};

const removeLongPageHeightConstraints = (element: HTMLElement) => {
  // 保留内层的最终宽度和缩放，不在长图导出时重新排版。
  element.style.setProperty("width", "100%", "important");

  const constrainedElements = element.querySelectorAll<HTMLElement>(".min-h-screen, .min-h-full, .editorial-print-container");
  constrainedElements.forEach((node) => {
    node.style.setProperty("height", "auto", "important");
    node.style.setProperty("min-height", "0", "important");
  });
};

export const waitForImages = async (element: HTMLElement) => {
  const images = Array.from(element.getElementsByTagName("img"));
  await Promise.all(
    images
      .filter((img) => !img.complete)
      .map(
        (img) =>
          new Promise<void>((resolve) => {
            img.onload = () => resolve();
            img.onerror = () => resolve();
          })
      )
  );
};

export const bakeObjectFitCoverImages = async (element: HTMLElement) => {
  const images = Array.from(element.getElementsByTagName("img"));

  await Promise.all(images.map(async (image) => {
    const style = window.getComputedStyle(image);
    if (style.objectFit !== "cover" || !image.naturalWidth || !image.naturalHeight) {
      return;
    }

    const rect = image.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const targetAspectRatio = rect.width / rect.height;
    const sourceAspectRatio = image.naturalWidth / image.naturalHeight;
    let sourceX = 0;
    let sourceY = 0;
    let sourceWidth = image.naturalWidth;
    let sourceHeight = image.naturalHeight;

    if (sourceAspectRatio > targetAspectRatio) {
      sourceWidth = image.naturalHeight * targetAspectRatio;
      sourceX = (image.naturalWidth - sourceWidth) / 2;
    } else if (sourceAspectRatio < targetAspectRatio) {
      sourceHeight = image.naturalWidth / targetAspectRatio;
      sourceY = (image.naturalHeight - sourceHeight) / 2;
    }

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(sourceWidth));
    canvas.height = Math.max(1, Math.round(sourceHeight));
    const context = canvas.getContext("2d");
    if (!context) return;

    try {
      context.drawImage(
        image,
        sourceX,
        sourceY,
        sourceWidth,
        sourceHeight,
        0,
        0,
        canvas.width,
        canvas.height
      );

      const bakedSource = canvas.toDataURL("image/png");
      if (bakedSource && bakedSource.startsWith("data:image/")) {
        await new Promise<void>((resolve) => {
          image.onload = () => resolve();
          image.onerror = () => resolve();
          image.src = bakedSource;
          image.style.setProperty("object-fit", "fill", "important");
          if (image.complete) resolve();
        });
      }
    } catch (error) {
      console.warn("Skipping object-fit bake for tainted/unavailable image:", error);
    } finally {
      canvas.width = 0;
      canvas.height = 0;
    }
  }));
};

interface LongPageCapture {
  container: HTMLDivElement;
  clonedElement: HTMLElement;
  contentWidthPx: number;
  contentHeightPx: number;
  pageWidthMm: number;
  pageHeightMm: number;
}

export const prepareResumeCapture = async ({
  elementId,
  pagePadding,
  fontFamily,
  pageSize,
}: Pick<
  ExportToPdfOptions,
  "elementId" | "pagePadding" | "fontFamily" | "pageSize"
>): Promise<LongPageCapture> => {
  let container: HTMLDivElement | null = null;

  try {
    const pdfElement = document.querySelector<HTMLElement>(`#${elementId}`);
    if (!pdfElement) {
      throw new Error(`PDF element #${elementId} not found`);
    }

    // Wait briefly if a lazy-loaded template is still mounting inside #resume-preview
    const waitDeadline = performance.now() + 1500;
    while (
      !pdfElement.querySelector("[data-resume-content]")?.firstElementChild &&
      performance.now() < waitDeadline
    ) {
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    }

    const paper = getPaperDimensions(pageSize ?? pdfElement.dataset.pageSize);
    const pageWidthMm = paper.widthMm;
    const resumeLang = resolveResumeLang({
      locale: pdfElement.getAttribute("lang") ?? undefined,
    });

    const selectedFontFamily = normalizeFontFamily(fontFamily, resumeLang);
    const clonedElement = cloneResumeForExport(pdfElement, false, pageSize);
    hidePageBreakLines(clonedElement);
    removeLongPageHeightConstraints(clonedElement);
    await optimizeImages(clonedElement);

    clonedElement.style.setProperty("padding", `${pagePadding}px`, "important");
    clonedElement.style.setProperty("box-sizing", "border-box", "important");
    clonedElement.style.setProperty("background", "white", "important");
    clonedElement.style.setProperty("font-family", selectedFontFamily, "important");

    const bottomSpacer = document.createElement("div");
    bottomSpacer.setAttribute("aria-hidden", "true");
    bottomSpacer.setAttribute("data-export-bottom-spacer", "true");
    bottomSpacer.style.width = "100%";
    bottomSpacer.style.height = `${LONG_PAGE_BOTTOM_SAFE_AREA_PX}px`;
    bottomSpacer.style.pointerEvents = "none";
    clonedElement.appendChild(bottomSpacer);

    container = document.createElement("div");
    container.style.position = "fixed";
    container.style.left = "-10000px";
    container.style.top = "0";
    container.style.width = `${pageWidthMm}mm`;
    container.style.background = "white";
    container.style.pointerEvents = "none";
    container.style.zIndex = "-1";

    if (!isFontFamilyDeclared(selectedFontFamily)) {
      const fontStyles = document.createElement("style");
      fontStyles.textContent = await getFontFaceCss(selectedFontFamily);
      container.appendChild(fontStyles);
    }
    container.appendChild(clonedElement);
    document.body.appendChild(container);

    await waitForImages(clonedElement);
    await bakeObjectFitCoverImages(clonedElement);
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });

    const renderedRect = clonedElement.getBoundingClientRect();
    const contentWidthPx =
      renderedRect.width || clonedElement.scrollWidth || pageWidthMm * PX_PER_MM;
    const contentHeightPx = Math.max(
      renderedRect.height,
      clonedElement.scrollHeight,
      1
    );
    const pageHeightMm = Math.max(
      contentHeightPx * (pageWidthMm / contentWidthPx) + LONG_PAGE_HEIGHT_BUFFER_MM,
      1
    );

    return {
      container,
      clonedElement,
      contentWidthPx,
      contentHeightPx,
      pageWidthMm,
      pageHeightMm
    };
  } catch (error) {
    if (container?.parentNode) {
      container.parentNode.removeChild(container);
    }
    throw error;
  }
};

const renderLongPageCanvas = async ({
  clonedElement,
  contentWidthPx,
  contentHeightPx
}: Pick<LongPageCapture, "clonedElement" | "contentWidthPx" | "contentHeightPx">) => {
  const { default: html2canvas } = await import("html2canvas");
  const captureRoot = clonedElement.parentElement ?? clonedElement;

  return html2canvas(clonedElement, {
    scale: 2,
    useCORS: true,
    allowTaint: true,
    backgroundColor: "#ffffff",
    scrollX: 0,
    scrollY: 0,
    windowWidth: Math.ceil(contentWidthPx),
    windowHeight: Math.ceil(contentHeightPx + LONG_PAGE_CAPTURE_BUFFER_PX),
    ignoreElements: (el) =>
      el.parentElement === document.body &&
      el !== captureRoot &&
      !el.contains(captureRoot) &&
      el.tagName !== "STYLE" &&
      el.tagName !== "LINK",
  });
};

const getCanvasPngBlob = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) => {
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

const withLongPageCapture = async (
  {
    elementId,
    pagePadding,
    fontFamily,
    pageSize,
    onStart,
    onEnd,
    successMessage,
    errorMessage,
  }: ExportToPdfOptions,
  errorLabel: string,
  run: (capture: LongPageCapture) => Promise<HTMLCanvasElement>
) => {
  const exportStartTime = performance.now();
  onStart?.();

  let capture: LongPageCapture | null = null;
  let canvas: HTMLCanvasElement | null = null;

  try {
    capture = await prepareResumeCapture({
      elementId,
      pagePadding,
      fontFamily,
      pageSize,
    });

    canvas = await run(capture);

    if (successMessage) toast.success(successMessage);
    console.log(`Total ${errorLabel} took ${performance.now() - exportStartTime}ms`);
  } catch (error) {
    console.error(`${errorLabel} error:`, error);
    if (errorMessage) toast.error(errorMessage);
  } finally {
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
    if (capture?.container.parentNode) {
      capture.container.parentNode.removeChild(capture.container);
    }
    onEnd?.();
  }
};

export const exportToLongPagePdf = (options: ExportToPdfOptions) =>
  withLongPageCapture(options, "long page export", async (capture) => {
    const fileName = `${getSafeFileName(options.title)}.pdf`;
    const [{ jsPDF }, canvas] = await Promise.all([
      import("jspdf"),
      renderLongPageCanvas(capture),
    ]);

    const { pageWidthMm } = capture;
    const imageHeightMm = canvas.height * (pageWidthMm / canvas.width);
    const canvasPageHeightMm = Math.max(
      imageHeightMm + LONG_PAGE_HEIGHT_BUFFER_MM,
      capture.pageHeightMm
    );
    const pdf = new jsPDF({
      unit: "mm",
      format: [pageWidthMm, canvasPageHeightMm],
      orientation: "portrait",
      compress: true,
    });
    pdf.addImage(canvas.toDataURL("image/png"), "PNG", 0, 0, pageWidthMm, imageHeightMm);
    keepOnlyFirstPage(pdf);
    const pdfBlob = pdf.output("blob");
    downloadBlob(pdfBlob, fileName, 60_000);
    if (options.onBlobReady) {
      await options.onBlobReady(pdfBlob, fileName);
    }
    return canvas;
  });

export const exportToLongPageImage = (options: ExportToPdfOptions) =>
  withLongPageCapture(options, "long page image export", async (capture) => {
    const canvas = await renderLongPageCanvas(capture);
    const blob = await getCanvasPngBlob(canvas);
    downloadBlob(blob, `${getSafeFileName(options.title)}.png`);
    return canvas;
  });
