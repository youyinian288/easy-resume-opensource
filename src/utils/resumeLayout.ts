import type { ResumePageSize } from "@/types/resume";

export interface PaperDimensions {
  size: ResumePageSize;
  widthMm: number;
  heightMm: number;
  widthPx: number;
  heightPx: number;
  widthPt: number;
  heightPt: number;
  cssPrintSize: "A4" | "182mm 257mm" | "letter";
}

const PX_PER_MM = 96 / 25.4;

export const PAPER_DIMENSIONS: Record<ResumePageSize, PaperDimensions> = {
  A4: {
    size: "A4",
    widthMm: 210,
    heightMm: 297,
    widthPx: 210 * PX_PER_MM,
    heightPx: 297 * PX_PER_MM,
    widthPt: 595.28,
    heightPt: 841.89,
    cssPrintSize: "A4",
  },
  B5: {
    size: "B5",
    widthMm: 182,
    heightMm: 257,
    widthPx: 182 * PX_PER_MM,
    heightPx: 257 * PX_PER_MM,
    widthPt: 515.91,
    heightPt: 728.5,
    cssPrintSize: "182mm 257mm",
  },
  LETTER: {
    size: "LETTER",
    widthMm: 215.9,
    heightMm: 279.4,
    widthPx: 215.9 * PX_PER_MM,
    heightPx: 279.4 * PX_PER_MM,
    widthPt: 612,
    heightPt: 792,
    cssPrintSize: "letter",
  },
};

export const normalizePageSize = (pageSize?: string | null): ResumePageSize => {
  if (pageSize === "LETTER") return "LETTER";
  if (pageSize === "B5") return "B5";
  return "A4";
};

export const getPaperDimensions = (pageSize?: string | null): PaperDimensions =>
  PAPER_DIMENSIONS[normalizePageSize(pageSize)];

export const A4_HEIGHT_PX = PAPER_DIMENSIONS.A4.heightPx;
export const RESUME_CONTENT_SELECTOR = "[data-resume-content]";
export const MIN_RESUME_SCALE = 0.82;
// Leave room for subpixel border/font rounding when a different Chromium
// instance lays out the exported document. Keep physical page guides unchanged.
export const AUTO_ONE_PAGE_SAFETY_PX = 2;

export function resolveAutoFitTargetPages(
  globalSettings?: { autoOnePage?: boolean; autoFitPages?: 0 | 1 | 2 } | null
): 0 | 1 | 2 {
  if (globalSettings?.autoFitPages === 2) return 2;
  if (globalSettings?.autoFitPages === 1) return 1;
  if (globalSettings?.autoFitPages === 0) return 0;
  return globalSettings?.autoOnePage ? 1 : 0;
}

// Chromium lays out in 1/64 CSS-pixel units. Round the usable page inward;
// never hide an overflow by granting the content extra page height.
export const getPageContentHeight = (
  pagePadding: number,
  pageSize?: string | null
) => {
  const { heightPx } = getPaperDimensions(pageSize);
  return Math.floor((heightPx - 2 * pagePadding) * 64) / 64;
};

export interface ResumeLayout {
  contentHeight: number;
  scaleFactor: number;
  pageCount: number;
  exactPageCount?: number;
  overflowLines?: number;
  cannotFit: boolean;
}

export function createResumeMeasurement(element: HTMLElement): HTMLElement {
  const measurement = element.cloneNode(true) as HTMLElement;
  measurement.removeAttribute("id");
  measurement.setAttribute("data-resume-measurement", "");
  measurement.setAttribute("aria-hidden", "true");
  measurement.inert = true;
  Object.assign(measurement.style, {
    position: "fixed",
    left: "-10000px",
    top: "0",
    width: getComputedStyle(element).width,
    visibility: "hidden",
    pointerEvents: "none",
  });
  measurement.querySelectorAll(".page-break-line").forEach((line) => line.remove());
  const content = measurement.querySelector<HTMLElement>(RESUME_CONTENT_SELECTOR);
  if (!content) throw new Error("Resume layout content not found");
  content.style.zoom = "1";
  document.body.appendChild(measurement);
  return measurement;
}

export function syncResumeMeasurement(
  element: HTMLElement,
  measurement: HTMLElement,
): HTMLElement {
  measurement.style.width = getComputedStyle(element).width;
  measurement.style.padding = element.style.padding;
  measurement.style.fontFamily = element.style.fontFamily;
  const displayedContent = element.querySelector<HTMLElement>(RESUME_CONTENT_SELECTOR);
  const currentMeasured = measurement.querySelector<HTMLElement>(RESUME_CONTENT_SELECTOR);
  if (!displayedContent || !currentMeasured) {
    throw new Error("Resume layout content not found");
  }
  const nextMeasured = displayedContent.cloneNode(true) as HTMLElement;
  nextMeasured.style.zoom = "1";
  currentMeasured.replaceWith(nextMeasured);
  return nextMeasured;
}

/** Measure actual layout after zoom; CSS zoom can change wrapping and rounding. */
export function measureResumeLayout(
  content: HTMLElement,
  pagePadding: number,
  enabledOrTargetPages: boolean | 0 | 1 | 2,
  pageSize?: string | null,
): ResumeLayout {
  const targetPages: 0 | 1 | 2 =
    typeof enabledOrTargetPages === "boolean"
      ? enabledOrTargetPages
        ? 1
        : 0
      : enabledOrTargetPages;
  const availableHeight = getPageContentHeight(pagePadding, pageSize);
  const fitHeight = availableHeight * Math.max(1, targetPages) - AUTO_ONE_PAGE_SAFETY_PX;
  if (availableHeight <= 0) throw new Error("Resume page margins exceed the paper height");
  const heightAt = (scale: number) => {
    const nextZoom = String(scale);
    if (content.style.zoom !== nextZoom) {
      content.style.zoom = nextZoom;
    }
    return content.getBoundingClientRect().height;
  };

  try {
    const naturalHeight = heightAt(1);
    let scaleFactor = 1;
    let height = naturalHeight;
    if (targetPages > 0 && naturalHeight > fitHeight) {
      scaleFactor = MIN_RESUME_SCALE;
      height = heightAt(scaleFactor);
      if (height <= fitHeight) {
        let low = MIN_RESUME_SCALE;
        let high = 1;
        for (let i = 0; i < 12; i++) {
          const candidate = (low + high) / 2;
          const candidateHeight = heightAt(candidate);
          if (candidateHeight <= fitHeight) {
            low = candidate;
            height = candidateHeight;
          } else {
            high = candidate;
          }
        }
        scaleFactor = low;
      }
    }
    const pageCount = Math.max(1, Math.ceil(height / availableHeight));
    const exactPageCount = Number((height / availableHeight).toFixed(2));
    const overflowPx = Math.max(0, height - availableHeight * Math.max(1, targetPages));
    const overflowLines = overflowPx > 2 ? Math.max(1, Math.ceil(overflowPx / 21)) : 0;
    return {
      contentHeight: height + 2 * pagePadding,
      scaleFactor,
      pageCount,
      exactPageCount,
      overflowLines,
      cannotFit: targetPages > 0 && pageCount > targetPages,
    };
  } finally {
    if (content.style.zoom !== "1") {
      content.style.zoom = "1";
    }
  }
}

// Same layout rules for preview, offscreen measurement, and export, including orphan heading guards and ligature safety.
export const RESUME_LAYOUT_CSS = `
  [data-resume-document] {
    font-variant-ligatures: none;
    font-feature-settings: "liga" 0, "clig" 0, "dlig" 0;
  }
  [data-resume-document] .min-h-screen,
  [data-resume-document] .min-h-full,
  [data-resume-document] .editorial-print-container {
    min-height: 0 !important;
  }
  [data-resume-document] h1,
  [data-resume-document] h2,
  [data-resume-document] h3,
  [data-resume-document] [data-section-heading] {
    break-after: avoid;
    page-break-after: avoid;
  }
  [data-resume-document] li {
    break-inside: avoid;
    page-break-inside: avoid;
  }
`;

export async function waitForResumeAssets(element: HTMLElement): Promise<void> {
  await document.fonts.ready;
  await Promise.all(Array.from(element.querySelectorAll("img"), (image) => image.decode()));
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
}

export function cloneResumeForExport(
  element: HTMLElement,
  usePageMargins = false,
  overridePageSize?: ResumePageSize
): HTMLElement {
  const clone = element.cloneNode(true) as HTMLElement;
  const content = element.querySelector<HTMLElement>(RESUME_CONTENT_SELECTOR);
  const clonedContent = clone.querySelector<HTMLElement>(RESUME_CONTENT_SELECTOR);
  if (!content || !clonedContent) throw new Error("Resume layout content not found");

  const effectivePageSize = overridePageSize ?? element.dataset.pageSize;
  const paper = getPaperDimensions(effectivePageSize);
  const style = getComputedStyle(element);
  const paddingLeft = parseFloat(style.paddingLeft) || 0;
  const paddingRight = parseFloat(style.paddingRight) || 0;
  const paddingTop = parseFloat(style.paddingTop) || 0;
  const padding = paddingLeft + paddingRight;
  const parsedWidth = parseFloat(style.width);
  const effectiveWidth =
    Number.isFinite(parsedWidth) && parsedWidth > 100 && !overridePageSize
      ? parsedWidth
      : paper.widthPx;

  const measurement = createResumeMeasurement(element);
  if (overridePageSize || !Number.isFinite(parsedWidth) || parsedWidth <= 100) {
    measurement.style.width = `${effectiveWidth}px`;
  }
  try {
    const measuredContent = measurement.querySelector<HTMLElement>(RESUME_CONTENT_SELECTOR)!;
    const rawFit = element.dataset.autoFitPages;
    const targetPages: 0 | 1 | 2 =
      rawFit === "2"
        ? 2
        : rawFit === "1"
          ? 1
          : rawFit === "0"
            ? 0
            : rawFit === undefined && element.dataset.autoOnePage === "true"
              ? 1
              : 0;
    const layout = measureResumeLayout(
      measuredContent,
      paddingTop,
      targetPages,
      effectivePageSize,
    );
    clonedContent.style.zoom = String(layout.scaleFactor);
    clone.dataset.pageCount = String(layout.pageCount);
    clone.dataset.pageSize = paper.size;
  } finally {
    measurement.remove();
  }
  clone.style.width = `${effectiveWidth - (usePageMargins ? padding : 0)}px`;
  if (usePageMargins) clone.style.padding = "0";
  clone.querySelectorAll(".page-break-line").forEach((line) => line.remove());
  clone.querySelectorAll('[data-export-hide="true"]').forEach((node) => node.remove());
  return clone;
}
