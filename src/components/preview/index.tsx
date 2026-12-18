
import React, { useEffect, useMemo, useRef } from "react";
import { toast } from "sonner";
import { DEFAULT_TEMPLATES } from "@/config";
import { cn } from "@/lib/utils";
import { useResumeStore } from "@/store/useResumeStore";
import { useAutoOnePage } from "@/hooks/useAutoOnePage";
import { useLocale, useTranslations } from "@/i18n/compat/client";
import { normalizeFontFamily, resolveResumeLang } from "@/utils/fonts";
import {
  getPageContentHeight,
  getPaperDimensions,
  MIN_RESUME_SCALE,
  normalizePageSize,
  resolveAutoFitTargetPages,
  RESUME_LAYOUT_CSS,
} from "@/utils/resumeLayout";
import ResumeTemplateComponent from "../templates";
import { JpTargetCompanyMismatchAlert } from "../editor/basic/JpTargetCompanyMismatchAlert";

interface PreviewPanelProps {
  editing?: boolean;
  onEdit?: () => void;
}

const PREVIEW_STATIC_CSS = `
  .grammar-error {
    cursor: help;
    border-bottom: 2px dashed;
    transition: background-color 0.2s ease;
  }
  .grammar-error.spelling {
    border-color: #ef4444;
  }
  .grammar-error.grammar {
    border-color: #f59e0b;
  }
  .grammar-error:hover {
    background-color: rgba(239, 68, 68, 0.1);
  }
  .grammar-error[class*="active-"] {
    animation: highlight 2s ease-in-out;
  }
  @keyframes highlight {
    0% { background-color: transparent; }
    20% { background-color: rgba(239, 68, 68, 0.2); }
    80% { background-color: rgba(239, 68, 68, 0.2); }
    100% { background-color: transparent; }
  }
${RESUME_LAYOUT_CSS}`;

const PageBreakLine = React.memo(
  ({
    pageNumber,
    contentPerPagePx,
    pagePadding,
    label,
  }: {
    pageNumber: number;
    contentPerPagePx: number;
    pagePadding: number;
    label: string;
  }) => {
    // 预览中 #resume-preview 有 padding-top，内容从 pagePadding 位置开始
    // 每页能容纳 contentPerPagePx 高度的内容（与 Puppeteer PDF margin 一致）
    // 第 N 页结束位置 = pagePadding + N * contentPerPagePx
    const top = pagePadding + pageNumber * contentPerPagePx;

    return (
      <div
        className="absolute left-0 right-0 pointer-events-none page-break-line"
        style={{ top: `${top}px` }}
      >
        <div className="relative w-full">
          <div className="absolute w-full border-t border-dashed border-border" />
          <div className="absolute right-1 -top-5 rounded-sm bg-canvas px-1.5 py-0.5 text-[11px] text-muted-foreground">
            {label}
          </div>
        </div>
      </div>
    );
  }
);

PageBreakLine.displayName = "PageBreakLine";

const PreviewPanel = React.forwardRef<HTMLDivElement, PreviewPanelProps>(
  (
    { onEdit, editing },
    ref
  ) => {
    const activeResume = useResumeStore((state) => state.activeResume);
    const setActiveSection = useResumeStore((state) => state.setActiveSection);
    const updateGlobalSettings = useResumeStore(
      (state) => state.updateGlobalSettings
    );
    const locale = useLocale();
    const resumeLang = resolveResumeLang({
      locale,
      templateId: activeResume?.templateId,
      complianceMode: activeResume?.globalSettings?.complianceMode,
    });
    const selectedFontFamily = normalizeFontFamily(
      activeResume?.globalSettings?.fontFamily,
      resumeLang
    );
    const t = useTranslations("previewDock");
    const template = useMemo(() => {
      return (
        DEFAULT_TEMPLATES.find((t) => t.id === activeResume?.templateId) ||
        DEFAULT_TEMPLATES[0]
      );
    }, [activeResume?.templateId]);

    const startRef = useRef<HTMLDivElement>(null);
    const previewRef = useRef<HTMLDivElement>(null);
    const internalResumeContentRef = useRef<HTMLDivElement>(null);
    const resumeContentRef = (ref as React.MutableRefObject<HTMLDivElement>) || internalResumeContentRef;
    const pagePadding = activeResume?.globalSettings?.pagePadding || 0;
    const pageSize = normalizePageSize(activeResume?.globalSettings?.pageSize);
    const paper = getPaperDimensions(pageSize);
    const autoFitPages = resolveAutoFitTargetPages(activeResume?.globalSettings);
    const autoOnePageEnabled = autoFitPages > 0;

    const {
      contentHeight,
      scaleFactor,
      pageCount,
      exactPageCount,
      overflowLines,
      cannotFit,
    } = useAutoOnePage({
      contentRef: resumeContentRef,
      pagePadding,
      enabled: autoOnePageEnabled,
      targetPages: autoFitPages,
      pageSize,
    });

    const handleSafeFitOnePage = () => {
      const currentSettings = activeResume?.globalSettings ?? {};
      updateGlobalSettings({
        baseFontSize: Math.min(currentSettings.baseFontSize ?? 14, 13),
        lineHeight: Math.min(currentSettings.lineHeight ?? 1.5, 1.3),
        sectionSpacing: Math.min(currentSettings.sectionSpacing ?? 20, 12),
        paragraphSpacing: Math.min(currentSettings.paragraphSpacing ?? 10, 6),
        pagePadding: Math.min(currentSettings.pagePadding ?? 32, 24),
        autoOnePage: true,
        autoFitPages: 1,
      });
      toast.success(t("pageMeter.safeFitApplied"));
    };

    const tWithFallback = (
      key: string,
      fallback: string,
      values?: Record<string, string | number>
    ) => (t.raw(key) != null ? t(key, values) : fallback);

    const contentPerPagePx = getPageContentHeight(pagePadding, pageSize);
    const pageBreakCount = pageCount - 1;
    const minScalePercent = Math.round(MIN_RESUME_SCALE * 100);
    const cannotFitMessage =
      autoFitPages === 2
        ? tWithFallback(
            "autoOnePage.cannotFitTwoPage",
            `Scaled to ${minScalePercent}%, but the content still exceeds 2 pages. Shorten the content or adjust font size, spacing, and margins.`,
            { minScale: minScalePercent }
          )
        : tWithFallback(
            "autoOnePage.cannotFitOnePage",
            `Scaled to ${minScalePercent}%, but the content still exceeds 1 page. The PDF will keep multiple pages. Shorten the content or adjust font size, spacing, and margins.`,
            { minScale: minScalePercent }
          );
    const cannotFitToastId = `auto-one-page-cannot-fit-${activeResume?.id}`;

    useEffect(() => {
      if (!autoOnePageEnabled || !cannotFit) return;

      toast.warning(cannotFitMessage, {
        id: cannotFitToastId,
        duration: 5000,
      });

      return () => {
        toast.dismiss(cannotFitToastId);
      };
    }, [autoOnePageEnabled, cannotFit, cannotFitMessage, cannotFitToastId]);

    const [paperScale, setPaperScale] = React.useState(1);
    useEffect(() => {
      const desk = previewRef.current;
      if (!desk) return;
      const updateScale = (width: number) => {
        if (width > 0) {
          setPaperScale(Math.min(1, (width - 32) / paper.widthPx));
        }
      };
      updateScale(desk.getBoundingClientRect().width);
      const observer = new ResizeObserver(([entry]) => {
        updateScale(entry.contentRect.width);
      });
      observer.observe(desk);
      return () => observer.disconnect();
    }, [activeResume?.id, paper.widthPx]);

    if (!activeResume) return null;

    const handlePreviewClickCapture = (
      event: React.MouseEvent<HTMLDivElement>
    ) => {
      const target = event.target as HTMLElement | null;
      const sectionElement = target?.closest<HTMLElement>(
        "[data-resume-section-id]"
      );
      const sectionId = sectionElement?.dataset.resumeSectionId;

      if (!sectionId || target?.closest("a, button")) {
        return;
      }

      setActiveSection(sectionId);
      onEdit?.();
    };

    return (
      <div
        ref={previewRef}
        className="relative w-full min-h-full bg-canvas"
        style={{
          fontFamily: selectedFontFamily,
        }}
      >
        {editing && activeResume.activeSection && <style>{`@media screen {
          [data-preview-scroll-container] #resume-preview [data-resume-section-id="${CSS.escape(activeResume.activeSection)}"] {
            outline: 1px solid hsl(var(--focus-accent)); outline-offset: 2px;
          }
        }`}</style>}
        <div className="flex flex-col items-center py-6">
          {typeof exactPageCount === "number" && exactPageCount > 0 && (
            <div className="mb-3 flex flex-wrap items-center justify-center gap-2 px-3 py-1 rounded-full border border-border bg-background/90 text-xs shadow-sm">
              <span
                className={cn(
                  "font-medium tabular-nums",
                  exactPageCount <= 1.0
                    ? "text-emerald-700 dark:text-emerald-400"
                    : exactPageCount <= 1.28
                      ? "text-amber-700 dark:text-amber-400"
                      : "text-muted-foreground"
                )}
              >
                {exactPageCount <= 1.0
                  ? t("pageMeter.fitsOnePage", { pages: exactPageCount.toFixed(2) })
                  : overflowLines && exactPageCount <= 1.28
                    ? t("pageMeter.slightOverflow", {
                        pages: exactPageCount.toFixed(2),
                        lines: overflowLines,
                      })
                    : t("pageMeter.multiPage", { pages: exactPageCount.toFixed(2) })}
              </span>
              {exactPageCount > 1.0 && exactPageCount <= 1.28 && (
                <button
                  type="button"
                  onClick={handleSafeFitOnePage}
                  className="rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  {t("pageMeter.safeFitButton")}
                </button>
              )}
            </div>
          )}
          {autoOnePageEnabled && cannotFit && (
            <div
              role="status"
              data-autofit-floor-warning="true"
              className="mx-auto mb-3 max-w-[794px] rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200 print:hidden"
            >
              {cannotFitMessage}
            </div>
          )}
          <div className="mx-auto mb-3 w-full max-w-[794px] print:hidden">
            <JpTargetCompanyMismatchAlert compact />
          </div>
          <div
            ref={startRef}
            style={{
              zoom: paperScale,
              width: `${paper.widthMm}mm`,
              minWidth: `${paper.widthMm}mm`,
              minHeight: `${paper.heightMm}mm`,
            }}
            className={cn(
              "bg-white",
              "shadow-[0_1px_2px_rgb(0_0_0/0.06),0_8px_24px_-12px_rgb(0_0_0/0.12)]",
              "relative mx-auto self-start"
            )}
          >
            <div
              ref={resumeContentRef}
              id="resume-preview"
              lang={resumeLang}
              data-resume-document
              data-page-size={pageSize}
              data-auto-one-page={autoFitPages === 1}
              data-auto-fit-pages={autoFitPages}
              data-page-count={pageCount}
              onClickCapture={handlePreviewClickCapture}
              style={{
                fontFamily: selectedFontFamily,
                padding: `${pagePadding}px`,
                width: "100%",
              }}
              className="relative"
            >
              <style>{PREVIEW_STATIC_CSS}</style>
              <div data-resume-content style={{ width: "100%", display: "flow-root", zoom: scaleFactor }}>
                <ResumeTemplateComponent data={activeResume} template={template} />
              </div>
              {contentHeight > 0 && (
                <>
                  <div>
                    {Array.from(
                      { length: Math.min(pageBreakCount, 20) },
                      (_, i) => {
                        const pageNumber = i + 1;

                        const pageLinePosition =
                          pagePadding + pageNumber * contentPerPagePx;

                        if (pageLinePosition <= contentHeight) {
                          return (
                            <PageBreakLine
                              key={`page-break-${pageNumber}`}
                              pageNumber={pageNumber}
                              contentPerPagePx={contentPerPagePx}
                              pagePadding={pagePadding}
                              label={t("pageBreak", { page: pageNumber })}
                            />
                          );
                        }
                        return null;
                      }
                    ).filter(Boolean)}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  });

PreviewPanel.displayName = "PreviewPanel";

export default React.memo(PreviewPanel);
