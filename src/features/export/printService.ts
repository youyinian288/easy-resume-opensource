import { getFontFaceCss, normalizeFontFamily } from "@/services/fontRegistry";
import {
  cloneResumeForExport,
  getPaperDimensions,
  waitForResumeAssets,
} from "@/features/export/paperMetrics";
import type { ResumePageSize } from "@/types/resume";

function collectDocumentCssRules(): string {
  return Array.from(document.styleSheets)
    .map((sheet) => {
      try {
        return Array.from(sheet.cssRules)
          .map((rule) => rule.cssText)
          .join("\n");
      } catch (err) {
        console.warn("Could not copy styles from sheet:", err);
        return "";
      }
    })
    .join("\n");
}

function buildPrintDocumentHtml(options: {
  fontFaceCss: string;
  printSize: "A4" | "letter";
  pagePadding: number;
  widthMm: number;
  fontFamily: string;
  bodyHtml: string;
  stylesheetText: string;
}): string {
  return `<!DOCTYPE html>
<html>
  <head>
    <title>Print Resume</title>
    <style>
      ${options.fontFaceCss}
      @page {
        size: ${options.printSize};
        margin: ${options.pagePadding}px;
        padding: 0;
      }
      * {
        box-sizing: border-box;
      }
      html, body {
        margin: 0;
        padding: 0;
        width: 100%;
        background: white !important;
        height: auto !important;
        overflow: visible !important;
      }
      body {
        font-family: ${options.fontFamily};
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      #resume-preview {
        margin: 0 !important;
        padding: 0 !important;
        -webkit-box-decoration-break: clone;
        box-decoration-break: clone;
        font-family: ${options.fontFamily} !important;
        background: white !important;
      }
      #print-content {
        width: calc(${options.widthMm}mm - ${2 * options.pagePadding}px);
        margin: 0 auto;
        padding: 0;
        background: white;
        box-shadow: none;
      }
      #print-content * {
        box-shadow: none !important;
      }
      .page-break-line {
        display: none;
      }
      ${options.stylesheetText}
    </style>
  </head>
  <body>
    <div id="print-content">
      ${options.bodyHtml}
    </div>
  </body>
</html>`;
}

function createHiddenPrintFrame(): HTMLIFrameElement {
  const frame = document.createElement("iframe");
  Object.assign(frame.style, {
    position: "absolute",
    width: "1px",
    height: "1px",
    left: "-9999px",
    top: "0",
    visibility: "hidden",
    zIndex: "-1",
  });
  document.body.appendChild(frame);
  return frame;
}

function removePrintFrame(frame: HTMLIFrameElement): void {
  if (document.body.contains(frame)) {
    document.body.removeChild(frame);
  }
}

export async function exportResumeToBrowserPrint(
  resumeContent: HTMLElement,
  pagePadding: number,
  fontFamily?: string,
  pageSize?: ResumePageSize
): Promise<void> {
  const frame = createHiddenPrintFrame();
  const frameWindow = frame.contentWindow;
  if (!frameWindow) {
    console.error("IFrame window not found");
    removePrintFrame(frame);
    return;
  }

  try {
    await waitForResumeAssets(resumeContent);
    const paper = getPaperDimensions(pageSize ?? resumeContent.dataset.pageSize);
    const cloned = cloneResumeForExport(resumeContent, true);
    const resolvedFont = normalizeFontFamily(fontFamily);
    cloned.style.setProperty("font-family", resolvedFont, "important");

    const fontFaceCss = await getFontFaceCss(resolvedFont);
    const html = buildPrintDocumentHtml({
      fontFaceCss,
      printSize: paper.cssPrintSize,
      pagePadding,
      widthMm: paper.widthMm,
      fontFamily: resolvedFont,
      bodyHtml: cloned.outerHTML,
      stylesheetText: collectDocumentCssRules(),
    });

    frameWindow.document.open();
    frameWindow.document.write(html);
    frameWindow.document.close();

    const triggerPrint = async () => {
      try {
        const doc = frameWindow.document;
        if (doc.fonts?.ready) {
          await doc.fonts.ready;
        }

        await Promise.all(
          Array.from(doc.images)
            .filter((img) => !img.complete)
            .map(
              (img) =>
                new Promise<void>((resolve) => {
                  img.onload = () => resolve();
                  img.onerror = () => resolve();
                })
            )
        );

        await new Promise<void>((resolve) => {
          frameWindow.requestAnimationFrame(() => {
            frameWindow.requestAnimationFrame(() => resolve());
          });
        });

        frameWindow.focus();
        frameWindow.print();
        setTimeout(() => removePrintFrame(frame), 1000);
      } catch (err) {
        console.error("Error print:", err);
        removePrintFrame(frame);
      }
    };

    void triggerPrint();
  } catch (err) {
    console.error("Error setting up print:", err);
    removePrintFrame(frame);
  }
}
