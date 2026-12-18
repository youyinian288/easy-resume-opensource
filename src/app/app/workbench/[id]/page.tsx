import React, { Suspense, useCallback, useState, useEffect, useLayoutEffect, useRef } from "react";
import { List, Pencil, X } from "lucide-react";
import { useTranslations } from "@/i18n/compat/client";
import { EditorHeader } from "@/components/editor/EditorHeader";
import { MultiTabAlertBanner } from "@/components/editor/MultiTabAlertBanner";
import PreviewPanel from "@/components/preview";
import PreviewDock from "@/components/preview/PreviewDock";
import { useResumeStore } from "@/store/useResumeStore";
import { analyzeResumeFontSlices, DEFAULT_FONT_FAMILY, getPdfFontSliceSources } from "@/utils/fonts";
export const runtime = "edge";

const loadSidePanel = () =>
  import("@/components/editor/SidePanel").then((m) => ({ default: m.SidePanel }));
const loadEditPanel = () =>
  import("@/components/editor/EditPanel").then((m) => ({ default: m.EditPanel }));
const loadMobileWorkbench = () =>
  import("@/components/mobile/MobileWorkbench").then((m) => ({
    default: m.MobileWorkbench,
  }));

const SidePanel = React.lazy(loadSidePanel);
const EditPanel = React.lazy(loadEditPanel);
const MobileWorkbench = React.lazy(loadMobileWorkbench);

export default function Home() {
  const [panel, setPanel] = useState<"outline" | "edit" | null>(null);
  const [previewHidden, setPreviewHidden] = useState(false);
  const t = useTranslations("workbench.page");
  const togglePanel = useCallback((next: "outline" | "edit") => {
    setPreviewHidden(false);
    setPanel(current => current === next ? null : next);
  }, []);
  const handleEdit = useCallback(() => {
    setPanel("edit");
  }, []);
  const handleToggleOutline = useCallback(() => {
    togglePanel("outline");
  }, [togglePanel]);
  const handleToggleEdit = useCallback(() => {
    togglePanel("edit");
  }, [togglePanel]);
  const handleTogglePreview = useCallback(() => {
    setPanel((current) => current ?? "edit");
    setPreviewHidden((current) => !current);
  }, []);
  const handleSectionCreated = useCallback(() => {
    setPanel("edit");
  }, []);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(min-width: 768px)").matches
      : true
  );
  const mainRef = useRef<HTMLElement>(null);
  const pendingFocusRef = useRef<{
    kind: "input" | "tiptap";
    index: number;
    selectionStart: number | null;
    selectionEnd: number | null;
  } | null>(null);

  const resumeContentRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 768px)");
    const syncViewportLayout = () => {
      const nextIsDesktop = mediaQuery.matches;
      setIsDesktop((prevIsDesktop) => {
        if (prevIsDesktop === nextIsDesktop) {
          return prevIsDesktop;
        }
        const mainEl = mainRef.current;
        const activeEl = document.activeElement as HTMLElement | null;
        if (mainEl && activeEl && mainEl.contains(activeEl)) {
          if (
            activeEl instanceof HTMLInputElement ||
            activeEl instanceof HTMLTextAreaElement
          ) {
            const inputs = Array.from(
              mainEl.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
                "input, textarea"
              )
            );
            const idx = inputs.indexOf(activeEl);
            if (idx >= 0) {
              pendingFocusRef.current = {
                kind: "input",
                index: idx,
                selectionStart: activeEl.selectionStart,
                selectionEnd: activeEl.selectionEnd,
              };
            }
          } else if (activeEl.matches('.tiptap[contenteditable="true"]')) {
            const editors = Array.from(
              mainEl.querySelectorAll<HTMLElement>(
                '.tiptap[contenteditable="true"]'
              )
            );
            const idx = editors.indexOf(activeEl);
            if (idx >= 0) {
              pendingFocusRef.current = {
                kind: "tiptap",
                index: idx,
                selectionStart: null,
                selectionEnd: null,
              };
            }
          }
        }
        return nextIsDesktop;
      });
    };

    syncViewportLayout();
    mediaQuery.addEventListener("change", syncViewportLayout);
    window.addEventListener("resize", syncViewportLayout);
    return () => {
      mediaQuery.removeEventListener("change", syncViewportLayout);
      window.removeEventListener("resize", syncViewportLayout);
    };
  }, []);

  useLayoutEffect(() => {
    const pending = pendingFocusRef.current;
    if (!pending || !mainRef.current) return;
    pendingFocusRef.current = null;

    if (pending.kind === "input") {
      const inputs = Array.from(
        mainRef.current.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
          "input, textarea"
        )
      );
      const target = inputs[pending.index];
      if (target) {
        target.focus({ preventScroll: true });
        if (
          pending.selectionStart !== null &&
          pending.selectionEnd !== null &&
          typeof target.setSelectionRange === "function"
        ) {
          try {
            target.setSelectionRange(
              pending.selectionStart,
              pending.selectionEnd
            );
          } catch {
            // Some input types do not support selection ranges
          }
        }
      }
    } else if (pending.kind === "tiptap") {
      const editors = Array.from(
        mainRef.current.querySelectorAll<HTMLElement>(
          '.tiptap[contenteditable="true"]'
        )
      );
      const target = editors[pending.index] || editors[0];
      target?.focus({ preventScroll: true });
    }
  }, [isDesktop]);

  useEffect(() => {
    document.body.classList.add("workbench-body-lock");
    return () => {
      document.body.classList.remove("workbench-body-lock");
    };
  }, []);

  // Warm lazy PDF export chunks and core font slices during idle time so the
  // Service Worker caches them in RUNTIME_ASSET_CACHE / RUNTIME_FONT_CACHE and
  // offline PDF export succeeds even if the user disconnects before opening Export.
  useEffect(() => {
    if (typeof window === "undefined" || navigator.onLine === false) return;
    let cancelled = false;
    const warmOfflineExportAssets = () => {
      if (cancelled || navigator.onLine === false) return;
      void import("@/components/shared/PdfExportDialogContent").catch(() => {});
      void import("@/pdf/classic").catch(() => {});
      void import("@/pdf/template").catch(() => {});

      const active = useResumeStore.getState().activeResume;
      const fontFamily = active?.globalSettings?.fontFamily;
      const sampleText = active
        ? [
            active.basic?.name,
            active.basic?.title,
            active.basic?.location,
            active.skillContent,
            ...(active.experience ?? []).map((e) => `${e.company} ${e.position} ${e.details}`),
            ...(active.projects ?? []).map((p) => `${p.name} ${p.description}`),
            ...(active.education ?? []).map((ed) => `${ed.school} ${ed.major}`),
          ]
            .filter(Boolean)
            .join(" ")
        : "";
      const plan = analyzeResumeFontSlices(sampleText, fontFamily);
      const urls = new Set<string>();
      for (const sliceKey of plan.primarySlices) {
        for (const s of getPdfFontSliceSources(fontFamily, sliceKey)) {
          urls.add(s.url);
        }
      }
      for (const sliceKey of plan.fallbackSansSlices) {
        for (const s of getPdfFontSliceSources(DEFAULT_FONT_FAMILY, sliceKey)) {
          urls.add(s.url);
        }
      }
      for (const url of urls) {
        void fetch(url, { cache: "force-cache" }).catch(() => {});
      }
    };

    const idleWindow = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout?: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof idleWindow.requestIdleCallback === "function") {
      const id = idleWindow.requestIdleCallback(warmOfflineExportAssets, { timeout: 2500 });
      return () => {
        cancelled = true;
        idleWindow.cancelIdleCallback?.(id);
      };
    }
    const timer = window.setTimeout(warmOfflineExportAssets, 800);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <main ref={mainRef} className="flex h-[100dvh] w-full flex-col overflow-hidden bg-background text-foreground">
      <EditorHeader isMobile={!isDesktop} />
      <MultiTabAlertBanner />
      {isDesktop ? (
        <div className="flex min-h-0 flex-1 flex-col bg-[#f2ede8]">
          <div className="flex items-center gap-1.5 border-b border-black/[0.07] bg-[#fcf9f7]/90 backdrop-blur-sm px-5 py-2 text-sm">
            <button
              aria-expanded={panel === "outline"}
              onPointerEnter={() => void loadSidePanel()}
              onFocus={() => void loadSidePanel()}
              onClick={handleToggleOutline}
              className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 transition-all ${
                panel === "outline"
                  ? "text-craft-ink font-medium bg-white shadow-[0_1px_4px_rgba(0,0,0,0.08),0_0_0_1px_rgba(3,3,2,0.06)]"
                  : "text-muted-foreground hover:text-foreground hover:bg-black/[0.04]"
              }`}
            >
              <List size={15} />{t("outline")}
            </button>
            <button
              aria-expanded={panel === "edit"}
              onPointerEnter={() => void loadEditPanel()}
              onFocus={() => void loadEditPanel()}
              onClick={handleToggleEdit}
              className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 transition-all ${
                panel === "edit"
                  ? "text-craft-ink font-medium bg-white shadow-[0_1px_4px_rgba(0,0,0,0.08),0_0_0_1px_rgba(3,3,2,0.06)]"
                  : "text-muted-foreground hover:text-foreground hover:bg-black/[0.04]"
              }`}
            >
              <Pencil size={14} />{t("editSection")}
            </button>
            <span className="ml-auto text-xs text-muted-foreground">{t("clickToEditHint")}</span>
          </div>
          <div className={panel ? "flex min-h-0 flex-1 pr-14" : "flex min-h-0 flex-1 px-14"}>
            <div className={previewHidden ? "hidden" : "min-w-0 flex-1 overflow-auto"} data-preview-scroll-container="true">
              <PreviewPanel ref={resumeContentRef} editing={panel === "edit"} onEdit={handleEdit} />
            </div>
            {panel && (
              <aside className={previewHidden ? "flex min-h-0 flex-1 flex-col bg-[#fcf9f7]" : "flex min-h-0 w-[min(40%,420px)] flex-col border-x border-black/[0.08] bg-[#fcf9f7] shadow-[-12px_0_32px_-20px_rgba(0,0,0,0.14)]"}>
                <div className="flex items-center justify-between border-b border-black/[0.07] px-4 py-3">
                  <span className="font-serif text-[16px] font-medium text-foreground">
                    {panel === "outline" ? t("sectionsAndStyle") : t("editSection")}
                  </span>
                  <button aria-label={t("closePanel")} onClick={() => { setPanel(null); setPreviewHidden(false); }} className="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-black/[0.05] hover:text-foreground"><X size={15} /></button>
                </div>
                <div className="min-h-0 flex-1 overflow-auto">
                  <Suspense fallback={null}>
                    {panel === "outline" ? (
                      <SidePanel onSectionCreated={handleSectionCreated} onSelectSection={handleSectionCreated} />
                    ) : (
                      <EditPanel />
                    )}
                  </Suspense>
                </div>
              </aside>
            )}
          </div>
          <PreviewDock
            sidePanelCollapsed={panel !== "outline"}
            editPanelCollapsed={panel !== "edit"}
            previewPanelCollapsed={previewHidden}
            toggleSidePanel={handleToggleOutline}
            toggleEditPanel={handleToggleEdit}
            togglePreviewPanel={handleTogglePreview}
            resumeContentRef={resumeContentRef}
          />
        </div>
      ) : (
        <div className="min-h-0 flex-1">
          <Suspense fallback={null}>
            <MobileWorkbench />
          </Suspense>
        </div>
      )}
    </main>
  );
}
