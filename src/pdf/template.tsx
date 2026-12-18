import React from "react";
import { Document, Image, Link, Page, Text, pdf } from "@react-pdf/renderer";
import html2canvas from "html2canvas";
import { normalizeLinkHref } from "@/lib/richText";
import { prepareResumeCapture } from "@/utils/export";
import { getPageContentHeight, getPaperDimensions } from "@/utils/resumeLayout";
import type { ResumeData, ResumePageSize } from "@/types/resume";
import { jsPDF } from "jspdf";
import { prepareResumeFontAsync } from "./font";
import { buildCleanPdfMetadata, normalizePdfText } from "./metadata";

interface Line {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  size: number;
  href: string | null;
}

const CAPTURE_SCALE = 2;
const MAX_SINGLE_CANVAS_PX = 14_000;
const MAX_SINGLE_CANVAS_AREA = 12_000_000;
const PAGE_JPEG_QUALITY = 0.94;

function inferLinkHrefFromText(rawText: string): string | null {
  const text = rawText.replace(/\s+/g, " ").trim();
  if (!text || text.length > 120) return null;
  // Exact or standalone email
  if (/^[^\s@<>()]+@[^\s@<>()]+\.[^\s@<>()]{2,}$/.test(text)) {
    return `mailto:${text}`;
  }
  // Exact or standalone URL / well-known profile domain (e.g. github.com/user, linkedin.com/in/user)
  if (
    !/\s/.test(text) &&
    (/^(?:https?:\/\/|www\.)\S+$/i.test(text) ||
      /^(?:github\.com|linkedin\.com|gitlab\.com|bitbucket\.org|x\.com|twitter\.com|behance\.net|dribbble\.com)\/\S+$/i.test(text))
  ) {
    return normalizeLinkHref(text);
  }
  // Exact standalone phone number (e.g. +33 6 12 34 56 78, +49 89 12345678, 090-1234-5678, (206) 555-0142)
  if (/^(?:\+?\(\d{2,4}\)|\+?\d)[\d\s().-]{6,20}\d$/.test(text) && !/^\d{4}[-/.]\d{1,2}(?:[-/.]\d{1,2})?$/.test(text)) {
    const digits = text.replace(/[^\d+]/g, "");
    if (digits.replace(/\D/g, "").length >= 8) {
      return `tel:${digits}`;
    }
  }
  return null;
}

// DOM ranges preserve the line breaks and column positions chosen by the template.
function readLines(content: HTMLElement, origin: DOMRect): Line[] {
  const lines: Line[] = [];
  const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const zoom = Number(content.style.zoom) || 1;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    const value = node.textContent ?? "";
    if (!parent || !value.trim() || parent.closest("style, script, svg")) continue;
    const style = getComputedStyle(parent);
    if (style.visibility === "hidden") continue;
    const size = parseFloat(style.fontSize) * zoom;
    const explicitHref = normalizeLinkHref(parent.closest("a")?.getAttribute("href") ?? "");
    const href = explicitHref || inferLinkHrefFromText(value);

    // Fast path: when the entire text node stays on a single visual line, read
    // its bounding rect directly instead of measuring every single character.
    const preserveWhitespace =
      style.whiteSpace === "pre" ||
      style.whiteSpace === "pre-wrap" ||
      style.whiteSpace === "break-spaces";
    if (!preserveWhitespace) {
      range.selectNodeContents(node);
      const rawRects = range.getClientRects();
      let minLeft = Infinity;
      let minTop = Infinity;
      let maxRight = -Infinity;
      let maxBottom = -Infinity;
      let firstTop: number | null = null;
      let isSingleLine = true;
      for (let i = 0; i < rawRects.length; i += 1) {
        const r = rawRects[i];
        if (!r.width || !r.height) continue;
        if (firstTop === null) {
          firstTop = r.top;
        } else if (Math.abs(r.top - firstTop) > 0.5) {
          isSingleLine = false;
          break;
        }
        if (r.left < minLeft) minLeft = r.left;
        if (r.top < minTop) minTop = r.top;
        if (r.right > maxRight) maxRight = r.right;
        if (r.bottom > maxBottom) maxBottom = r.bottom;
      }
      if (isSingleLine && firstTop !== null) {
        const normalizedText = value.replace(/\s+/g, " ").trim();
        if (normalizedText) {
          lines.push({
            text: normalizedText,
            x: minLeft - origin.left,
            y: minTop - origin.top,
            width: maxRight - minLeft,
            height: maxBottom - minTop,
            size,
            href,
          });
        }
        continue;
      }
    }

    let line: Line | undefined;
    let index = 0;
    for (const char of value) {
      range.setStart(node, index);
      index += char.length;
      range.setEnd(node, index);
      const rect = range.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      const x = rect.left - origin.left;
      const y = rect.top - origin.top;
      if (!line || Math.abs(line.y - y) > 0.5) {
        line = { text: "", x, y, width: rect.width, height: rect.height, size, href };
        lines.push(line);
      }
      line.text += char;
      line.width = Math.max(line.x + line.width, x + rect.width) - Math.min(line.x, x);
      line.x = Math.min(line.x, x);
    }
  }
  return lines;
}

function createHtml2CanvasIgnoreFilter(clonedElement: HTMLElement) {
  const captureRoot = clonedElement.parentElement ?? clonedElement;
  return (el: Element) =>
    el.parentElement === document.body &&
    el !== captureRoot &&
    !el.contains(captureRoot) &&
    el.tagName !== "STYLE" &&
    el.tagName !== "LINK";
}

function encodeCanvasSlice(
  source: HTMLCanvasElement,
  offsetYPx: number,
  heightPx: number,
  jpegQuality = PAGE_JPEG_QUALITY
): string {
  const sy = Math.max(0, Math.round(offsetYPx * CAPTURE_SCALE));
  const targetHeight = Math.max(1, Math.round(heightPx * CAPTURE_SCALE));
  const availableHeight = Math.max(1, Math.min(targetHeight, source.height - sy));

  const pageCanvas = document.createElement("canvas");
  pageCanvas.width = source.width;
  pageCanvas.height = targetHeight;
  const ctx = pageCanvas.getContext("2d");
  if (!ctx) {
    return source.toDataURL("image/jpeg", jpegQuality);
  }
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
  ctx.drawImage(
    source,
    0,
    sy,
    source.width,
    availableHeight,
    0,
    0,
    source.width,
    availableHeight
  );
  const dataUrl = pageCanvas.toDataURL("image/jpeg", jpegQuality);
  pageCanvas.width = pageCanvas.height = 0;
  return dataUrl;
}

interface TemplatePdfSlice {
  start: number;
  end: number;
  sliceHeight: number;
}

interface PreparedTemplatePdfLayout {
  buildPages: (jpegQuality?: number) => React.ReactElement[];
  buildFallbackJsPdfBlob: (
    metadata: ReturnType<typeof buildCleanPdfMetadata>,
    jpegQuality?: number
  ) => Blob;
  dispose: () => void;
}

async function prepareTemplatePdfLayout({
  clonedElement,
  contentWidthPx,
  pagePadding,
  fontFamily,
  pageSize,
  keyPrefix = "page",
}: {
  clonedElement: HTMLElement;
  contentWidthPx: number;
  pagePadding: number;
  fontFamily?: string;
  pageSize?: ResumePageSize;
  keyPrefix?: string;
}): Promise<PreparedTemplatePdfLayout> {
  const paper = getPaperDimensions(pageSize ?? clonedElement.dataset.pageSize);
  const content = clonedElement.querySelector<HTMLElement>("[data-resume-content]");
  if (!content?.firstElementChild) throw new Error("Resume template has not finished rendering");
  const origin = clonedElement.getBoundingClientRect();
  const lines = readLines(content, origin);
  const height = content.getBoundingClientRect().bottom - origin.top;
  const capacity = getPageContentHeight(pagePadding, paper.size);
  if (capacity <= 0) throw new Error("Page margins exceed the paper height");
  const px = paper.widthPt / contentWidthPx;
  const allText = lines.map((line) => line.text).join(" ");
  const family = await prepareResumeFontAsync(fontFamily, allText, { regularOnly: true });

  const headingElements = Array.from(
    content.querySelectorAll<HTMLElement>("h1, h2, h3, h4, [data-section-heading]")
  );
  const headingBoxes = headingElements
    .map((el) => {
      const r = el.getBoundingClientRect();
      return { top: r.top - origin.top, bottom: r.bottom - origin.top };
    })
    .filter((b) => Number.isFinite(b.top) && b.top > pagePadding && b.bottom > b.top);
  const headingTops = headingBoxes.map((b) => b.top);

  // Measure actual visual bottom across lines and media so trailing spacer/padding
  // never triggers a ghost blank page (e.g. Swiss template).
  const lastLineBottom = lines.reduce(
    (max, line) => Math.max(max, line.y + line.height),
    pagePadding
  );
  const effectiveHeight = Math.min(height, Math.max(lastLineBottom + 6, pagePadding + 1));

  const slices: TemplatePdfSlice[] = [];
  let start = pagePadding;
  const avoidLineCrossing = (candidateEnd: number): number => {
    let adjusted = candidateEnd;
    // Move a break above intersecting lines, including those in the second column.
    while (adjusted < effectiveHeight) {
      const crossing = lines.filter(
        (line) => line.y < adjusted && line.y + line.height > adjusted
      );
      if (!crossing.length) break;
      const next = Math.min(...crossing.map((line) => line.y));
      if (next <= start) break;
      adjusted = next;
    }
    return adjusted;
  };
  do {
    // If remaining content overflows by <= 14px, allow slight tolerance to avoid
    // pushing a single trailing line or blank card margin onto a ghost page 2.
    let end =
      effectiveHeight - start <= capacity + 14
        ? effectiveHeight
        : avoidLineCrossing(Math.min(effectiveHeight, start + capacity));
    if (end < effectiveHeight) {
      // 1. Check any heading near the bottom of the page (within 120px)
      let orphanHeading = headingTops.find(
        (top) => top > start + 80 && top >= end - 120 && top < end
      );
      // 2. Also catch headings slightly higher that have ZERO body lines below them on this page
      if (orphanHeading === undefined) {
        const trailingHeading = [...headingBoxes]
          .reverse()
          .find((hb) => {
            if (hb.top <= start + 80 || hb.top >= end) return false;
            const hasBodyBelowOnPage = lines.some(
              (line) => line.y >= hb.bottom - 1 && line.y + line.height / 2 < end
            );
            return !hasBodyBelowOnPage;
          });
        if (trailingHeading) {
          orphanHeading = trailingHeading.top;
        }
      }
      if (orphanHeading !== undefined && orphanHeading - 2 > start) {
        const adjustedForOrphan = avoidLineCrossing(orphanHeading - 2);
        if (adjustedForOrphan > start) {
          end = adjustedForOrphan;
        }
      }
    }
    const sliceHeight = Math.max(1, end - start);
    slices.push({ start, end, sliceHeight });
    start = end;
  } while (start < effectiveHeight);

  // Drop any trailing slice that contains no text lines (prevents visually blank tail pages).
  while (slices.length > 1) {
    const tail = slices[slices.length - 1];
    const hasLines = lines.some((line) => {
      const center = line.y + line.height / 2;
      return center >= tail.start && center < tail.end;
    });
    if (!hasLines) {
      slices.pop();
    } else {
      break;
    }
  }

  const ignoreElements = createHtml2CanvasIgnoreFilter(clonedElement);
  const captureWidth = Math.ceil(contentWidthPx);
  const captureStart = slices[0].start;
  const captureEnd = slices[slices.length - 1].end;
  const totalCaptureHeight = Math.max(1, Math.ceil(captureEnd - captureStart));
  const scaledCaptureArea =
    captureWidth * CAPTURE_SCALE * totalCaptureHeight * CAPTURE_SCALE;
  const useSinglePass =
    totalCaptureHeight * CAPTURE_SCALE <= MAX_SINGLE_CANVAS_PX &&
    scaledCaptureArea <= MAX_SINGLE_CANVAS_AREA;

  let fullCanvas: HTMLCanvasElement | null = null;
  const sliceCanvases: HTMLCanvasElement[] = [];

  const capturePerSlice = async () => {
    for (const slice of slices) {
      const canvas = await html2canvas(clonedElement, {
        y: slice.start,
        height: Math.ceil(slice.sliceHeight),
        width: captureWidth,
        scale: CAPTURE_SCALE,
        scrollX: 0,
        scrollY: 0,
        useCORS: true,
        backgroundColor: "#fff",
        logging: false,
        ignoreElements,
      });
      sliceCanvases.push(canvas);
    }
  };

  try {
    if (useSinglePass) {
      const candidate = await html2canvas(clonedElement, {
        y: captureStart,
        height: totalCaptureHeight,
        width: captureWidth,
        scale: CAPTURE_SCALE,
        scrollX: 0,
        scrollY: 0,
        useCORS: true,
        backgroundColor: "#fff",
        logging: false,
        ignoreElements,
      });
      const probe = candidate.width > 0 && candidate.height > 0
        ? candidate.toDataURL("image/jpeg", 0.5)
        : "";
      if (probe.startsWith("data:image/") && probe.length > 100) {
        fullCanvas = candidate;
      } else {
        candidate.width = candidate.height = 0;
        await capturePerSlice();
      }
    } else {
      await capturePerSlice();
    }
  } catch (error) {
    if (fullCanvas) {
      fullCanvas.width = fullCanvas.height = 0;
    }
    for (const canvas of sliceCanvases) {
      canvas.width = canvas.height = 0;
    }
    throw error;
  }

  const encodePageImages = (jpegQuality = PAGE_JPEG_QUALITY): string[] => {
    const pageImages: string[] = [];
    if (fullCanvas) {
      if (slices.length === 1) {
        pageImages.push(fullCanvas.toDataURL("image/jpeg", jpegQuality));
      } else {
        for (const slice of slices) {
          pageImages.push(
            encodeCanvasSlice(
              fullCanvas,
              slice.start - captureStart,
              slice.sliceHeight,
              jpegQuality
            )
          );
        }
      }
    } else {
      for (const canvas of sliceCanvases) {
        pageImages.push(canvas.toDataURL("image/jpeg", jpegQuality));
      }
    }
    return pageImages;
  };

  const buildPages = (jpegQuality = PAGE_JPEG_QUALITY): React.ReactElement[] => {
    const pageImages = encodePageImages(jpegQuality);

    return slices.map((slice, pageIndex) => {
      const pageLines = lines.filter((line) => {
        const center = line.y + line.height / 2;
        return center >= slice.start && center < slice.end;
      });
      const offset = pagePadding - slice.start;
      return (
        <Page
          key={`${keyPrefix}-${pageIndex}`}
          size={{ width: paper.widthPt, height: paper.heightPt }}
          wrap={false}
          style={{ minHeight: paper.heightPt, fontFamily: family as unknown as string }}
        >
          {/* The selectable text sits behind the exact visual appearance of the template. */}
          {pageLines.map((line, i) => (
            <Text key={i} style={{ position: "absolute", left: line.x * px, top: (line.y + offset) * px,
              width: (contentWidthPx - line.x + 100) * px, fontSize: line.size * px, lineHeight: 1 }}>{normalizePdfText(line.text)}</Text>
          ))}
          <Image src={pageImages[pageIndex]} style={{ position: "absolute", left: 0, top: pagePadding * px,
            width: contentWidthPx * px, height: slice.sliceHeight * px }} />
          {pageLines.map((line, i) => line.href && (
            <Link key={i} src={line.href} style={{ position: "absolute", left: line.x * px,
              top: (line.y + offset) * px, width: line.width * px, height: line.height * px }} />
          ))}
        </Page>
      );
    });
  };

  const buildFallbackJsPdfBlob = (
    metadata: ReturnType<typeof buildCleanPdfMetadata>,
    jpegQuality = PAGE_JPEG_QUALITY
  ): Blob => {
    const pageImages = encodePageImages(jpegQuality);
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: [paper.widthMm, paper.heightMm],
      compress: true,
    });
    doc.setProperties({
      title: metadata.title,
      author: metadata.author,
      subject: metadata.subject,
      keywords: metadata.keywords,
      creator: metadata.creator,
    });
    const mmPerPx = paper.widthMm / contentWidthPx;
    slices.forEach((slice, pageIndex) => {
      if (pageIndex > 0) {
        doc.addPage([paper.widthMm, paper.heightMm], "portrait");
      }
      doc.addImage(
        pageImages[pageIndex],
        "JPEG",
        0,
        pagePadding * mmPerPx,
        paper.widthMm,
        slice.sliceHeight * mmPerPx
      );
      const offset = pagePadding - slice.start;
      const pageLines = lines.filter((line) => {
        const center = line.y + line.height / 2;
        return line.href && center >= slice.start && center < slice.end;
      });
      for (const line of pageLines) {
        if (!line.href) continue;
        doc.link(
          line.x * mmPerPx,
          (line.y + offset) * mmPerPx,
          Math.max(2, line.width * mmPerPx),
          Math.max(2, line.height * mmPerPx),
          { url: line.href }
        );
      }
    });
    return doc.output("blob");
  };

  const dispose = () => {
    if (fullCanvas) {
      fullCanvas.width = fullCanvas.height = 0;
      fullCanvas = null;
    }
    for (const canvas of sliceCanvases) {
      canvas.width = canvas.height = 0;
    }
    sliceCanvases.length = 0;
  };

  return { buildPages, buildFallbackJsPdfBlob, dispose };
}

export async function renderElementToPdfPages({
  clonedElement,
  contentWidthPx,
  pagePadding,
  fontFamily,
  pageSize,
  keyPrefix = "page",
  jpegQuality = PAGE_JPEG_QUALITY,
}: {
  clonedElement: HTMLElement;
  contentWidthPx: number;
  pagePadding: number;
  fontFamily?: string;
  pageSize?: ResumePageSize;
  keyPrefix?: string;
  jpegQuality?: number;
}): Promise<React.ReactElement[]> {
  const layout = await prepareTemplatePdfLayout({
    clonedElement,
    contentWidthPx,
    pagePadding,
    fontFamily,
    pageSize,
    keyPrefix,
  });
  try {
    return layout.buildPages(jpegQuality);
  } finally {
    layout.dispose();
  }
}

export async function createTemplatePdf(
  elementId: string,
  pagePadding: number,
  fontFamily?: string,
  pageSize?: ResumePageSize,
  resume?: Pick<ResumeData, "title" | "basic"> | null,
  options: { maxBytes?: number } = {}
) {
  const capture = await prepareResumeCapture({ elementId, pagePadding, fontFamily, pageSize });
  let layout: PreparedTemplatePdfLayout | null = null;
  try {
    const metadata = buildCleanPdfMetadata(resume);
    layout = await prepareTemplatePdfLayout({
      clonedElement: capture.clonedElement,
      contentWidthPx: capture.contentWidthPx,
      pagePadding,
      fontFamily,
      pageSize,
    });
    const buildBlob = async (jpegQuality: number) => {
      try {
        const pages = layout!.buildPages(jpegQuality);
        return await pdf(
          <Document
            title={metadata.title}
            author={metadata.author}
            subject={metadata.subject}
            keywords={metadata.keywords}
            creator={metadata.creator}
            producer={metadata.producer}
          >
            {pages}
          </Document>
        ).toBlob();
      } catch (reactPdfError) {
        console.warn(
          "[template-pdf] @react-pdf/renderer failed, falling back to jsPDF image+link assembly:",
          reactPdfError
        );
        return layout!.buildFallbackJsPdfBlob(metadata, jpegQuality);
      }
    };
    let blob = await buildBlob(PAGE_JPEG_QUALITY);
    const maxBytes = options.maxBytes ?? 1_500_000;
    if (blob.size > maxBytes) {
      blob = await buildBlob(0.76);
    }
    if (blob.size > maxBytes) {
      blob = await buildBlob(0.62);
    }
    return blob;
  } finally {
    layout?.dispose();
    capture.container.remove();
  }
}
