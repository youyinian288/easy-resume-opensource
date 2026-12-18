import {
  cloneResumeForExport,
  getPaperDimensions,
  waitForResumeAssets,
} from "@/utils/resumeLayout";
import { getFontFaceCss, normalizeFontFamily, resolveResumeLang } from "@/utils/fonts";
import type { ResumePageSize } from "@/types/resume";

export const exportResumeToBrowserPrint = async (
  resumeContent: HTMLElement,
  pagePadding: number,
  fontFamily?: string,
  pageSize?: ResumePageSize,
  options?: { locale?: string; title?: string }
) => {
  const printFrame = document.createElement("iframe");
  printFrame.style.position = "absolute";
  printFrame.style.width = "1px";
  printFrame.style.height = "1px";
  printFrame.style.left = "-9999px";
  printFrame.style.top = "0";
  printFrame.style.visibility = "hidden";
  printFrame.style.zIndex = "-1";
  document.body.appendChild(printFrame);

  const iframeWindow = printFrame.contentWindow;
  if (!iframeWindow) {
    console.error("IFrame window not found");
    document.body.removeChild(printFrame);
    return;
  }

  try {
    await waitForResumeAssets(resumeContent);
    iframeWindow.document.open();

    const paper = getPaperDimensions(pageSize ?? resumeContent.dataset.pageSize);
    const clonedContent = cloneResumeForExport(resumeContent, true);
    const rawLang = (resumeContent.getAttribute("lang") || options?.locale || document.documentElement.lang || "en").replace(/[^a-zA-Z0-9-]/g, "");
    const safeLang = rawLang || "en";
    const resumeLang = resolveResumeLang({ locale: safeLang });
    const selectedFontFamily = normalizeFontFamily(fontFamily, resumeLang);
    clonedContent.style.setProperty("font-family", selectedFontFamily, "important");
    const fontFaceStyles = await getFontFaceCss(selectedFontFamily);
    const safeTitle = (options?.title || document.title || "Print Resume")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="${safeLang}">
        <head>
          <title>${safeTitle}</title>
          <style>
            ${fontFaceStyles}

            @page {
              size: ${paper.cssPrintSize};
              margin: ${pagePadding}px;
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
              font-family: ${selectedFontFamily};
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }

            #resume-preview {
              margin: 0 !important;
              padding: 0 !important;
              -webkit-box-decoration-break: clone;
              box-decoration-break: clone;
              font-family: ${selectedFontFamily} !important;
              background: white !important;
            }

            #print-content {
              width: calc(${paper.widthMm}mm - ${2 * pagePadding}px);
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

            ${Array.from(document.styleSheets)
              .map((sheet) => {
                try {
                  return Array.from(sheet.cssRules)
                    .map((rule) => rule.cssText)
                    .join("\n");
                } catch (e) {
                  console.warn("Could not copy styles from sheet:", e);
                  return "";
                }
              })
              .join("\n")}
          </style>
        </head>
        <body>
          <div id="print-content">
            ${clonedContent.outerHTML}
          </div>
        </body>
      </html>
    `;

    iframeWindow.document.write(htmlContent);
    iframeWindow.document.close();

    const printWhenReady = async () => {
      try {
        const doc = iframeWindow.document;

        // 等待字体加载
        if (doc.fonts?.ready) {
          await doc.fonts.ready;
        }

        // 等待所有图片加载完成
        const images = Array.from(doc.images);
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

        // 给予额外的渲染帧缓冲
        await new Promise<void>((resolve) => {
          iframeWindow.requestAnimationFrame(() => {
            iframeWindow.requestAnimationFrame(() => resolve());
          });
        });

        iframeWindow.focus();
        iframeWindow.print();

        // 打印完成后清理iframe
        setTimeout(() => {
          if (document.body.contains(printFrame)) {
            document.body.removeChild(printFrame);
          }
        }, 1000);
      } catch (error) {
        console.error("Error print:", error);
        if (document.body.contains(printFrame)) {
          document.body.removeChild(printFrame);
        }
      }
    };

    void printWhenReady();
  } catch (error) {
    console.error("Error setting up print:", error);
    if (document.body.contains(printFrame)) {
      document.body.removeChild(printFrame);
    }
  }
};
