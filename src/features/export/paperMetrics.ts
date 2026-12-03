import type { ResumePageSize } from "@/types/resume";

export interface PaperDimensions {
  size: ResumePageSize;
  widthMm: number;
  heightMm: number;
  widthPx: number;
  heightPx: number;
  widthPt: number;
  heightPt: number;
  cssPrintSize: "A4" | "letter";
}

const CSS_PX_PER_MM = 96 / 25.4;
const LAYOUT_QUANTUM = 64;
const SCALE_SEARCH_STEPS = 12;

export const PAPER_DIMENSIONS: Record<ResumePageSize, PaperDimensions> = {
  A4: {
    size: "A4",
    widthMm: 210,
    heightMm: 297,
    widthPx: 210 * CSS_PX_PER_MM,
    heightPx: 297 * CSS_PX_PER_MM,
    widthPt: 595.28,
    heightPt: 841.89,
    cssPrintSize: "A4",
  },
  LETTER: {
    size: "LETTER",
    widthMm: 215.9,
    heightMm: 279.4,
    widthPx: 215.9 * CSS_PX_PER_MM,
    heightPx: 279.4 * CSS_PX_PER_MM,
    widthPt: 612,
    heightPt: 792,
    cssPrintSize: "letter",
  },
};

export const A4_HEIGHT_PX = PAPER_DIMENSIONS.A4.heightPx;
export const RESUME_CONTENT_SELECTOR = "[data-resume-content]";
export const MIN_RESUME_SCALE = 0.9;
export const AUTO_ONE_PAGE_SAFETY_PX = 2;

export const RESUME_LAYOUT_CSS = `
  [data-resume-document] .min-h-screen,
  [data-resume-document] .min-h-full,
  [data-resume-document] .editorial-print-container {
    min-height: 0 !important;
  }
`;

export interface ResumeLayout {
  contentHeight: number;
  scaleFactor: number;
  pageCount: number;
  cannotFit: boolean;
}

export function normalizePageSize(pageSize?: string | null): ResumePageSize {
  return pageSize === "LETTER" ? "LETTER" : "A4";
}

export function getPaperDimensions(pageSize?: string | null): PaperDimensions {
  return PAPER_DIMENSIONS[normalizePageSize(pageSize)];
}

export function getPageContentHeight(
  pagePadding: number,
  pageSize?: string | null
): number {
  const { heightPx } = getPaperDimensions(pageSize);
  return Math.floor((heightPx - 2 * pagePadding) * LAYOUT_QUANTUM) / LAYOUT_QUANTUM;
}

function resolveMeasuredContent(root: HTMLElement): HTMLElement {
  const node = root.querySelector<HTMLElement>(RESUME_CONTENT_SELECTOR);
  if (!node) {
    throw new Error("Resume layout content not found");
  }
  return node;
}

export function createResumeMeasurement(element: HTMLElement): HTMLElement {
  const clone = element.cloneNode(true) as HTMLElement;
  clone.removeAttribute("id");
  clone.setAttribute("data-resume-measurement", "");
  clone.setAttribute("aria-hidden", "true");
  clone.inert = true;

  Object.assign(clone.style, {
    position: "fixed",
    left: "-10000px",
    top: "0",
    width: getComputedStyle(element).width,
    visibility: "hidden",
    pointerEvents: "none",
  });

  for (const guide of Array.from(clone.querySelectorAll(".page-break-line"))) {
    guide.remove();
  }

  const content = resolveMeasuredContent(clone);
  content.style.zoom = "1";
  document.body.appendChild(clone);
  return clone;
}

export function syncResumeMeasurement(
  element: HTMLElement,
  measurement: HTMLElement
): HTMLElement {
  measurement.style.width = getComputedStyle(element).width;
  measurement.style.padding = element.style.padding;
  measurement.style.fontFamily = element.style.fontFamily;

  const sourceContent = resolveMeasuredContent(element);
  const existingMeasured = resolveMeasuredContent(measurement);
  const replacement = sourceContent.cloneNode(true) as HTMLElement;
  replacement.style.zoom = "1";
  existingMeasured.replaceWith(replacement);
  return replacement;
}

export function measureResumeLayout(
  content: HTMLElement,
  pagePadding: number,
  enabled: boolean,
  pageSize?: string | null
): ResumeLayout {
  const usableHeight = getPageContentHeight(pagePadding, pageSize);
  if (usableHeight <= 0) {
    throw new Error("Resume page margins exceed the paper height");
  }

  const targetHeight = usableHeight - AUTO_ONE_PAGE_SAFETY_PX;
  const measureAtScale = (scale: number): number => {
    content.style.zoom = String(scale);
    return content.getBoundingClientRect().height;
  };

  try {
    let measuredHeight = measureAtScale(1);
    let scaleFactor = 1;

    if (enabled && measuredHeight > targetHeight) {
      scaleFactor = MIN_RESUME_SCALE;
      measuredHeight = measureAtScale(scaleFactor);

      if (measuredHeight <= targetHeight) {
        let lower = MIN_RESUME_SCALE;
        let upper = 1;
        for (let step = 0; step < SCALE_SEARCH_STEPS; step += 1) {
          const mid = (lower + upper) / 2;
          const midHeight = measureAtScale(mid);
          if (midHeight <= targetHeight) {
            lower = mid;
            measuredHeight = midHeight;
          } else {
            upper = mid;
          }
        }
        scaleFactor = lower;
      }
    }

    const pageCount = Math.max(1, Math.ceil(measuredHeight / usableHeight));
    return {
      contentHeight: measuredHeight + 2 * pagePadding,
      scaleFactor,
      pageCount,
      cannotFit: enabled && pageCount > 1,
    };
  } finally {
    content.style.zoom = "1";
  }
}

export async function waitForResumeAssets(element: HTMLElement): Promise<void> {
  await document.fonts.ready;
  await Promise.all(
    Array.from(element.querySelectorAll("img"), (img) => img.decode())
  );
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

export function cloneResumeForExport(
  element: HTMLElement,
  usePageMargins = false
): HTMLElement {
  const clone = element.cloneNode(true) as HTMLElement;
  resolveMeasuredContent(element);
  const clonedContent = resolveMeasuredContent(clone);

  const computed = getComputedStyle(element);
  const horizontalPadding =
    parseFloat(computed.paddingLeft) + parseFloat(computed.paddingRight);
  const measurement = createResumeMeasurement(element);

  try {
    const measuredContent = resolveMeasuredContent(measurement);
    const layout = measureResumeLayout(
      measuredContent,
      parseFloat(computed.paddingTop),
      element.dataset.autoOnePage === "true",
      element.dataset.pageSize
    );
    clonedContent.style.zoom = String(layout.scaleFactor);
    clone.dataset.pageCount = String(layout.pageCount);
  } finally {
    measurement.remove();
  }

  clone.style.width = `${parseFloat(computed.width) - (usePageMargins ? horizontalPadding : 0)}px`;
  if (usePageMargins) {
    clone.style.padding = "0";
  }
  for (const guide of Array.from(clone.querySelectorAll(".page-break-line"))) {
    guide.remove();
  }
  return clone;
}
