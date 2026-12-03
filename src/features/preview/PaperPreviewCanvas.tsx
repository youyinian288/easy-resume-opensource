import React, { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { DEFAULT_TEMPLATES } from "@/features/resume-renderer/catalog";
import ResumeDocument from "@/features/resume-renderer/ResumeDocument";
import { useAutoOnePage } from "@/features/preview/useOnePageFit";
import { useTranslations } from "@/i18n/LocaleProvider";
import { useResumeStore } from "@/store/useResumeStore";
import { normalizeFontFamily } from "@/services/fontRegistry";
import {
  getPageContentHeight,
  getPaperDimensions,
  normalizePageSize,
  RESUME_LAYOUT_CSS,
} from "@/features/export/paperMetrics";

const GRAMMAR_ANNOTATION_CSS = `
  .grammar-error {
    cursor: help;
    border-bottom: 2px dashed;
    transition: background-color 0.2s ease;
  }
  .grammar-error.spelling { border-color: #ef4444; }
  .grammar-error.grammar { border-color: #f59e0b; }
  .grammar-error:hover { background-color: rgba(239, 68, 68, 0.1); }
  .grammar-error[class*="active-"] { animation: highlight 2s ease-in-out; }
  @keyframes highlight {
    0% { background-color: transparent; }
    20% { background-color: rgba(239, 68, 68, 0.2); }
    80% { background-color: rgba(239, 68, 68, 0.2); }
    100% { background-color: transparent; }
  }
`;

const PageDividerRule = React.memo(function PageDividerRule({
  pageNumber,
  contentPerPagePx,
  pagePadding,
  label,
}: {
  pageNumber: number;
  contentPerPagePx: number;
  pagePadding: number;
  label: string;
}) {
  const top = pagePadding + pageNumber * contentPerPagePx;
  return (
    <div
      className="page-break-line pointer-events-none absolute left-0 right-0"
      style={{ top: `${top}px` }}
    >
      <div className="relative w-full">
        <div className="absolute w-full border-t-2 border-dashed border-red-400" />
        <div className="absolute -top-6 right-0 text-xs text-red-500">
          {label}
        </div>
      </div>
    </div>
  );
});

export interface PaperPreviewCanvasProps {
  editing?: boolean;
  onEdit?: () => void;
}

const PaperPreviewCanvas = React.forwardRef<
  HTMLDivElement,
  PaperPreviewCanvasProps
>(function PaperPreviewCanvas({ onEdit, editing }, forwardedRef) {
  const activeResume = useResumeStore((s) => s.activeResume);
  const setActiveSection = useResumeStore((s) => s.setActiveSection);
  const t = useTranslations("previewDock");

  const deskRef = useRef<HTMLDivElement>(null);
  const fallbackContentRef = useRef<HTMLDivElement>(null);
  const contentRef =
    (forwardedRef as React.MutableRefObject<HTMLDivElement>) ||
    fallbackContentRef;

  const fontFamily = normalizeFontFamily(
    activeResume?.globalSettings?.fontFamily,
  );
  const template = useMemo(
    () =>
      DEFAULT_TEMPLATES.find((tpl) => tpl.id === activeResume?.templateId) ||
      DEFAULT_TEMPLATES[0],
    [activeResume?.templateId],
  );

  const pagePadding = activeResume?.globalSettings?.pagePadding || 0;
  const pageSize = normalizePageSize(activeResume?.globalSettings?.pageSize);
  const paper = getPaperDimensions(pageSize);
  const autoOnePage = Boolean(activeResume?.globalSettings?.autoOnePage);

  const { contentHeight, scaleFactor, pageCount, cannotFit } = useAutoOnePage({
    contentRef,
    pagePadding,
    enabled: autoOnePage,
    pageSize,
  });

  const perPagePx = getPageContentHeight(pagePadding, pageSize);
  const breakCount = Math.min(Math.max(0, pageCount - 1), 20);
  const overflowWarning = t("autoOnePage.cannotFit");
  const overflowToastId = `auto-one-page-cannot-fit-${activeResume?.id}`;

  useEffect(() => {
    if (!autoOnePage || !cannotFit) return;
    toast.warning(overflowWarning, { id: overflowToastId, duration: 5000 });
    return () => {
      toast.dismiss(overflowToastId);
    };
  }, [autoOnePage, cannotFit, overflowWarning, overflowToastId]);

  const [deskZoom, setDeskZoom] = useState(1);
  useEffect(() => {
    const desk = deskRef.current;
    if (!desk) return;
    const recompute = (width: number) => {
      if (width > 0) setDeskZoom(Math.min(1, (width - 32) / paper.widthPx));
    };
    recompute(desk.getBoundingClientRect().width);
    const observer = new ResizeObserver(([entry]) => {
      recompute(entry.contentRect.width);
    });
    observer.observe(desk);
    return () => observer.disconnect();
  }, [activeResume?.id, paper.widthPx]);

  if (!activeResume) return null;

  const onSelectSection = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest("a, button")) return;
    const sectionId = target?.closest<HTMLElement>(
      "[data-resume-section-id]",
    )?.dataset.resumeSectionId;
    if (!sectionId) return;
    setActiveSection(sectionId);
    onEdit?.();
  };

  return (
    <div
      ref={deskRef}
      className="relative min-h-full w-full bg-[#eeeae3] dark:bg-background"
      style={{ fontFamily }}
    >
      {editing && activeResume.activeSection && (
        <style>{`@media screen {
          [data-preview-scroll-container] #resume-preview [data-resume-section-id="${CSS.escape(activeResume.activeSection)}"] {
            outline: 1px solid #b65c44; outline-offset: 3px;
          }
        }`}</style>
      )}

      <div className="flex justify-center py-5">
        <div
          style={{
            zoom: deskZoom,
            width: `${paper.widthMm}mm`,
            minWidth: `${paper.widthMm}mm`,
            minHeight: `${paper.heightMm}mm`,
          }}
          className="relative mx-auto self-start bg-white shadow-lg"
        >
          <div
            ref={contentRef}
            id="resume-preview"
            data-resume-document
            data-page-size={pageSize}
            data-auto-one-page={autoOnePage}
            data-page-count={pageCount}
            onClickCapture={onSelectSection}
            style={{
              fontFamily,
              padding: `${pagePadding}px`,
              width: "100%",
            }}
            className="relative"
          >
            <style>{GRAMMAR_ANNOTATION_CSS}</style>
            <style>{RESUME_LAYOUT_CSS}</style>

            <div
              data-resume-content
              style={{ width: "100%", display: "flow-root", zoom: scaleFactor }}
            >
              <ResumeDocument data={activeResume} template={template} />
            </div>

            {contentHeight > 0 && breakCount > 0 && (
              <div>
                {Array.from({ length: breakCount }, (_, idx) => {
                  const pageNumber = idx + 1;
                  const yPos = pagePadding + pageNumber * perPagePx;
                  if (yPos > contentHeight) return null;
                  return (
                    <PageDividerRule
                      key={`page-break-${pageNumber}`}
                      pageNumber={pageNumber}
                      contentPerPagePx={perPagePx}
                      pagePadding={pagePadding}
                      label={t("pageBreak", { page: pageNumber })}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});

export default React.memo(PaperPreviewCanvas);
