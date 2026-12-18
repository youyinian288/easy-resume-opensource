import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import { prepareResumeCapture } from "@/utils/export";
import { getPageContentHeight, getPaperDimensions } from "@/utils/resumeLayout";
import type { ResumePageSize } from "@/types/resume";

export type SpreadFormat = "A3" | "B4";

export interface SpreadBand {
  top: number;
  bottom: number;
}

const SPREAD_ROUNDING_TOLERANCE_PX = 2;

function readSpreadBands(
  content: HTMLElement,
  origin: DOMRect,
  capacity: number
): SpreadBand[] {
  const bands: SpreadBand[] = [];
  const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    const value = node.textContent ?? "";
    if (!parent || !value.trim() || parent.closest("style, script, svg")) continue;
    if (getComputedStyle(parent).visibility === "hidden") continue;
    range.selectNodeContents(node);
    const rects = range.getClientRects();
    for (let i = 0; i < rects.length; i += 1) {
      const r = rects[i];
      if (!r.width || !r.height) continue;
      bands.push({ top: r.top - origin.top, bottom: r.bottom - origin.top });
    }
  }

  // Keep table rows (including Japanese 志望動機 / 本人希望 boxes) intact so they are not cut across the fold.
  const maxAtomicRowHeight = Math.min(260, capacity * 0.45);
  for (const row of Array.from(content.querySelectorAll<HTMLElement>("tr"))) {
    const rect = row.getBoundingClientRect();
    if (rect.height > 0 && rect.height <= maxAtomicRowHeight) {
      bands.push({ top: rect.top - origin.top, bottom: rect.bottom - origin.top });
    }
  }
  return bands;
}

function readPreferredSpreadBreaks(
  content: HTMLElement,
  origin: DOMRect
): number[] {
  const explicit = Array.from(
    content.querySelectorAll<HTMLElement>("[data-spread-break-candidate]")
  )
    .map((el) => el.getBoundingClientRect().top - origin.top)
    .filter((top) => Number.isFinite(top) && top > 0);
  if (explicit.length > 0) {
    return Array.from(new Set(explicit)).sort((a, b) => a - b);
  }
  const fallback = Array.from(
    content.querySelectorAll<HTMLElement>("[data-resume-section-id]")
  )
    .map((el) => el.getBoundingClientRect().top - origin.top)
    .filter((top) => Number.isFinite(top) && top > 0);
  return Array.from(new Set(fallback)).sort((a, b) => a - b);
}

export function computeSpreadSlices(
  totalHeightPx: number,
  pagePadding: number,
  capacity: number,
  bands: SpreadBand[] = [],
  maxSlices = 12,
  preferredBreaks: number[] = []
): Array<{ start: number; height: number }> {
  const contentSpan = totalHeightPx - pagePadding;

  // For short single-half-page resumes (e.g. JIS Rirekisho) that have a clear semantic
  // page-2 section boundary (免許・資格 / 志望動機), balance left & right halves across the fold
  // instead of leaving the entire right half blank.
  if (
    contentSpan > 180 &&
    contentSpan <= capacity + SPREAD_ROUNDING_TOLERANCE_PX &&
    preferredBreaks.length > 0 &&
    maxSlices >= 2
  ) {
    const mid = pagePadding + contentSpan * 0.5;
    const validMidBreaks = preferredBreaks
      .filter(
        (y) =>
          y - pagePadding >= Math.max(120, contentSpan * 0.3) &&
          totalHeightPx - y >= Math.max(80, contentSpan * 0.2)
      )
      .sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid));
    if (validMidBreaks.length > 0) {
      const splitY = validMidBreaks[0];
      return [
        { start: pagePadding, height: Math.max(1, splitY - pagePadding) },
        { start: splitY, height: Math.max(1, totalHeightPx - splitY) },
      ];
    }
  }

  // For 1..2 page resumes where a semantic boundary cleanly splits Page 1 (left) and Page 2 (right)
  // so both halves fit within `capacity`, prefer splitting at the semantic boundary closest to the midpoint.
  if (
    contentSpan > capacity + SPREAD_ROUNDING_TOLERANCE_PX &&
    contentSpan <= capacity * 2 + SPREAD_ROUNDING_TOLERANCE_PX &&
    preferredBreaks.length > 0 &&
    maxSlices >= 2
  ) {
    const mid = pagePadding + contentSpan * 0.5;
    const balancedBreaks = preferredBreaks
      .filter(
        (y) =>
          y - pagePadding >= capacity * 0.4 &&
          y - pagePadding <= capacity &&
          totalHeightPx - y <= capacity + SPREAD_ROUNDING_TOLERANCE_PX
      )
      .sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid));
    if (balancedBreaks.length > 0) {
      const splitY = balancedBreaks[0];
      return [
        { start: pagePadding, height: Math.max(1, splitY - pagePadding) },
        { start: splitY, height: Math.max(1, totalHeightPx - splitY) },
      ];
    }
  }

  const slices: Array<{ start: number; height: number }> = [];
  let cursor = pagePadding;
  while (totalHeightPx - cursor >= SPREAD_ROUNDING_TOLERANCE_PX && slices.length < maxSlices) {
    let end = Math.min(totalHeightPx, cursor + capacity);
    if (totalHeightPx - end < SPREAD_ROUNDING_TOLERANCE_PX) {
      end = totalHeightPx;
    }
    while (end < totalHeightPx) {
      const crossing = bands.filter((band) => band.top < end && band.bottom > end);
      if (!crossing.length) break;
      const next = Math.min(...crossing.map((band) => band.top));
      if (next <= cursor) break;
      end = next;
    }
    slices.push({ start: cursor, height: Math.max(1, end - cursor) });
    cursor = end;
  }
  if (slices.length === 0) {
    slices.push({ start: pagePadding, height: capacity });
  }
  return slices;
}

/**
 * Generates a landscape Japanese 見開き (2-up fold) PDF:
 * - A3 spread (420mm x 297mm): places Page 1 (A4) on the left and Page 2 (A4) on the right.
 * - B4 spread (364mm x 257mm): places Page 1 (B5) on the left and Page 2 (B5) on the right.
 * Designed specifically for Japanese convenience store multi-copy machines (A3/B4 single-sided -> fold in half).
 */
export async function createJapaneseSpreadPdf(options: {
  elementId: string;
  pagePadding: number;
  fontFamily?: string;
  spreadFormat?: SpreadFormat;
}): Promise<Blob> {
  const spreadFormat = options.spreadFormat ?? "A3";
  const halfPageSize: ResumePageSize = spreadFormat === "B4" ? "B5" : "A4";
  const halfPaper = getPaperDimensions(halfPageSize);
  const spreadWidthMm = halfPaper.widthMm * 2;
  const spreadHeightMm = halfPaper.heightMm;

  const capture = await prepareResumeCapture({
    elementId: options.elementId,
    pagePadding: options.pagePadding,
    fontFamily: options.fontFamily,
    pageSize: halfPageSize,
  });

  try {
    const content = capture.clonedElement.querySelector<HTMLElement>(
      "[data-resume-content]"
    );
    const origin = capture.clonedElement.getBoundingClientRect();
    const totalHeightPx = content
      ? content.getBoundingClientRect().bottom - origin.top
      : capture.contentHeightPx;
    const capacity = getPageContentHeight(options.pagePadding, halfPageSize);
    const scale = 2;

    const bands = content ? readSpreadBands(content, origin, capacity) : [];
    const preferredBreaks = content ? readPreferredSpreadBreaks(content, origin) : [];
    const tableBoxes = content
      ? Array.from(content.querySelectorAll<HTMLElement>("table"))
          .map((table) => {
            const rect = table.getBoundingClientRect();
            return {
              left: rect.left - origin.left,
              right: rect.right - origin.left,
              top: rect.top - origin.top,
              bottom: rect.bottom - origin.top,
            };
          })
          .filter((box) => box.bottom - box.top > 24 && box.right - box.left > 40)
      : [];
    const slices = computeSpreadSlices(
      totalHeightPx,
      options.pagePadding,
      capacity,
      bands,
      12,
      preferredBreaks
    );

    const captureRoot = capture.clonedElement.parentElement ?? capture.clonedElement;
    const ignoreElements = (el: Element) =>
      el.parentElement === document.body &&
      el !== captureRoot &&
      !el.contains(captureRoot) &&
      el.tagName !== "STYLE" &&
      el.tagName !== "LINK";

    const pageDataUrls: string[] = [];
    for (const slice of slices) {
      const canvas = await html2canvas(capture.clonedElement, {
        y: slice.start,
        height: Math.ceil(slice.height),
        width: Math.ceil(capture.contentWidthPx),
        scale,
        scrollX: 0,
        scrollY: 0,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
        ignoreElements,
      });
      pageDataUrls.push(canvas.toDataURL("image/jpeg", 0.94));
      canvas.width = 0;
      canvas.height = 0;
    }

    const pdf = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: [spreadWidthMm, spreadHeightMm],
      compress: true,
    });

    const marginMm = (options.pagePadding * halfPaper.widthMm) / capture.contentWidthPx;
    const mmPerPx = halfPaper.widthMm / capture.contentWidthPx;
    const drawHalf = (
      dataUrl: string,
      slice: { start: number; height: number },
      isRightHalf: boolean
    ) => {
      const xOffset = isRightHalf ? halfPaper.widthMm : 0;
      const drawWidthMm = halfPaper.widthMm;
      const drawHeightMm = Math.min(
        halfPaper.heightMm - marginMm * 2,
        slice.height * mmPerPx
      );
      pdf.addImage(
        dataUrl,
        "JPEG",
        xOffset,
        marginMm,
        drawWidthMm,
        drawHeightMm
      );

      // If a slice begins or ends strictly inside a bordered table (e.g. JIS 学歴・職歴
      // split across a B4 fold), close the open top/bottom border cleanly so the table
      // never looks headless or unclosed.
      const sliceTop = slice.start;
      const sliceBottom = slice.start + slice.height;
      const topCutTable = tableBoxes.find(
        (box) => sliceTop > box.top + 4 && sliceTop < box.bottom - 4
      );
      const bottomCutTable = tableBoxes.find(
        (box) => sliceBottom > box.top + 4 && sliceBottom < box.bottom - 4
      );
      if (topCutTable || bottomCutTable) {
        pdf.setDrawColor(31, 41, 55);
        pdf.setLineWidth(0.28);
        if (topCutTable) {
          pdf.line(
            xOffset + topCutTable.left * mmPerPx,
            marginMm,
            xOffset + topCutTable.right * mmPerPx,
            marginMm
          );
        }
        if (bottomCutTable) {
          pdf.line(
            xOffset + bottomCutTable.left * mmPerPx,
            marginMm + drawHeightMm,
            xOffset + bottomCutTable.right * mmPerPx,
            marginMm + drawHeightMm
          );
        }
      }
    };

    const tickLen = Math.max(1.5, Math.min(3, marginMm > 0 ? marginMm * 0.6 : 2.5));
    for (let i = 0; i < pageDataUrls.length; i += 2) {
      if (i > 0) {
        pdf.addPage([spreadWidthMm, spreadHeightMm], "landscape");
      }
      drawHalf(pageDataUrls[i], slices[i], false);
      if (pageDataUrls[i + 1]) {
        drawHalf(pageDataUrls[i + 1], slices[i + 1], true);
      }
      // Subtle center fold ticks at top & bottom edge
      pdf.setDrawColor(190, 190, 190);
      pdf.setLineWidth(0.2);
      pdf.line(halfPaper.widthMm, 0.8, halfPaper.widthMm, 0.8 + tickLen);
      pdf.line(
        halfPaper.widthMm,
        spreadHeightMm - 0.8 - tickLen,
        halfPaper.widthMm,
        spreadHeightMm - 0.8
      );
    }

    return pdf.output("blob");
  } finally {
    capture.container.remove();
  }
}
