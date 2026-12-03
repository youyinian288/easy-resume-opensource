import React from "react";
import { Document, Image, Link, Page, Text, pdf } from "@react-pdf/renderer";
import html2canvas from "html2canvas";
import { normalizeLinkHref } from "@/shared/utils/richTextHtml";
import { prepareResumeCapture } from "@/features/export/pdfCaptureService";
import { getPageContentHeight, getPaperDimensions } from "@/features/export/paperMetrics";
import type { ResumePageSize } from "@/types/resume";
import { registerResumeFont } from "./font";

interface Line {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  size: number;
  href: string | null;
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
    const href = normalizeLinkHref(parent.closest("a")?.getAttribute("href") ?? "");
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

export async function createTemplatePdf(
  elementId: string,
  pagePadding: number,
  fontFamily?: string,
  pageSize?: ResumePageSize
) {
  const capture = await prepareResumeCapture({ elementId, pagePadding, fontFamily, pageSize });
  try {
    const { clonedElement, contentWidthPx } = capture;
    const paper = getPaperDimensions(pageSize ?? clonedElement.dataset.pageSize);
    const content = clonedElement.querySelector<HTMLElement>("[data-resume-content]");
    if (!content?.firstElementChild) throw new Error("Resume template has not finished rendering");
    const origin = clonedElement.getBoundingClientRect();
    const lines = readLines(content, origin);
    const height = content.getBoundingClientRect().bottom - origin.top;
    const capacity = getPageContentHeight(pagePadding, paper.size);
    if (capacity <= 0) throw new Error("Page margins exceed the paper height");
    const px = paper.widthPt / contentWidthPx;
    const family = registerResumeFont(fontFamily);
    const pages: React.ReactElement[] = [];
    let start = pagePadding;
    do {
      let end = Math.min(height, start + capacity);
      // Move a break above intersecting lines, including those in the second column.
      while (end < height) {
        const crossing = lines.filter(line => line.y < end && line.y + line.height > end);
        if (!crossing.length) break;
        const next = Math.min(...crossing.map(line => line.y));
        if (next <= start) break;
        end = next;
      }
      const sliceHeight = Math.max(1, end - start);
      const canvas = await html2canvas(clonedElement, {
        y: start, height: Math.ceil(sliceHeight), width: Math.ceil(contentWidthPx),
        scale: 2, useCORS: true, backgroundColor: "#fff", logging: false,
      });
      const image = canvas.toDataURL("image/png");
      canvas.width = canvas.height = 0;
      const pageLines = lines.filter(line => {
        const center = line.y + line.height / 2;
        return center >= start && center < end;
      });
      const offset = pagePadding - start;
      pages.push(
        <Page key={pages.length} size={paper.size} wrap={false} style={{ minHeight: paper.heightPt, fontFamily: family }}>
          {/* The selectable text sits behind the exact visual appearance of the template. */}
          {pageLines.map((line, i) => (
            <Text key={i} style={{ position: "absolute", left: line.x * px, top: (line.y + offset) * px,
              width: (contentWidthPx - line.x + 100) * px, fontSize: line.size * px, lineHeight: 1 }}>{line.text}</Text>
          ))}
          <Image src={image} style={{ position: "absolute", left: 0, top: pagePadding * px,
            width: contentWidthPx * px, height: sliceHeight * px }} />
          {pageLines.map((line, i) => line.href && (
            <Link key={i} src={line.href} style={{ position: "absolute", left: line.x * px,
              top: (line.y + offset) * px, width: line.width * px, height: line.height * px }} />
          ))}
        </Page>
      );
      start = end;
    } while (start < height);
    return await pdf(<Document>{pages}</Document>).toBlob();
  } finally {
    capture.container.remove();
  }
}
