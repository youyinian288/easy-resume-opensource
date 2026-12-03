import { useEffect, useRef, useState } from "react";
import { List, Pencil, X } from "lucide-react";
import { EditorHeader } from "@/features/editor/EditorToolbar";
import { EditPanel } from "@/features/editor/SectionEditorHost";
import { SidePanel } from "@/features/editor/style-controls/StyleSidebar";
import FloatingStudioDock from "@/features/preview/FloatingStudioDock";
import PaperPreviewCanvas from "@/features/preview/PaperPreviewCanvas";
import { useLocale } from "@/i18n/LocaleProvider";
import { MobileStudioView } from "./MobileStudioView";
import { useViewportFocusRestore } from "./useViewportFocusRestore";

export const runtime = "edge";

type ActiveDrawer = "outline" | "edit" | null;

export default function StudioWorkbenchView() {
  const [drawer, setDrawer] = useState<ActiveDrawer>(null);
  const [previewHidden, setPreviewHidden] = useState(false);
  const zh = useLocale() === "zh";
  const { containerRef, isDesktop } = useViewportFocusRestore();
  const resumePaperRef = useRef<HTMLDivElement>(null);

  const toggleDrawer = (target: "outline" | "edit") => {
    setPreviewHidden(false);
    setDrawer((prev) => (prev === target ? null : target));
  };

  useEffect(() => {
    document.body.classList.add("workbench-body-lock");
    return () => document.body.classList.remove("workbench-body-lock");
  }, []);

  return (
    <main
      ref={containerRef}
      className="flex h-[100dvh] w-full flex-col overflow-hidden bg-background text-foreground"
    >
      <EditorHeader />

      {isDesktop ? (
        <div className="flex min-h-0 flex-1 flex-col bg-[#eeeae3] dark:bg-background">
          <div className="flex items-center gap-2 border-b border-border bg-background px-5 py-2 text-sm">
            <button
              aria-expanded={drawer === "outline"}
              onClick={() => toggleDrawer("outline")}
              className="inline-flex items-center gap-2 rounded px-3 py-2 hover:bg-muted"
            >
              <List size={16} />
              {zh ? "章节目录" : "Outline"}
            </button>
            <span className="h-4 border-l" />
            <button
              aria-expanded={drawer === "edit"}
              onClick={() => toggleDrawer("edit")}
              className="inline-flex items-center gap-2 rounded px-3 py-2 hover:bg-muted"
            >
              <Pencil size={15} />
              {zh ? "编辑章节" : "Edit section"}
            </button>
            <span className="ml-auto text-xs text-muted-foreground">
              {zh
                ? "点击纸稿中的章节即可编辑"
                : "Click a section on the page to edit"}
            </span>
          </div>

          <div
            className={
              drawer ? "flex min-h-0 flex-1 pr-16" : "flex min-h-0 flex-1 px-16"
            }
          >
            <div
              className={
                previewHidden ? "hidden" : "min-w-0 flex-1 overflow-auto"
              }
              data-preview-scroll-container="true"
            >
              <PaperPreviewCanvas
                ref={resumePaperRef}
                editing={drawer === "edit"}
                onEdit={() => setDrawer("edit")}
              />
            </div>

            {drawer && (
              <aside
                className={
                  previewHidden
                    ? "flex min-h-0 flex-1 flex-col bg-background"
                    : "flex min-h-0 w-[min(40%,460px)] flex-col border-x bg-background"
                }
              >
                <div className="flex items-center justify-between border-b px-4 py-2 text-sm font-medium">
                  <span className="border-l-2 border-[#ad442c] pl-2">
                    {drawer === "outline"
                      ? zh
                        ? "章节与样式"
                        : "Sections and style"
                      : zh
                        ? "编辑章节"
                        : "Edit section"}
                  </span>
                  <button
                    aria-label={zh ? "关闭面板" : "Close panel"}
                    onClick={() => {
                      setDrawer(null);
                      setPreviewHidden(false);
                    }}
                    className="rounded p-2 hover:bg-muted"
                  >
                    <X size={16} />
                  </button>
                </div>

                <div className="min-h-0 flex-1 overflow-auto">
                  {drawer === "outline" ? (
                    <SidePanel
                      onSectionCreated={() => setDrawer("edit")}
                      onSelectSection={() => setDrawer("edit")}
                    />
                  ) : (
                    <EditPanel />
                  )}
                </div>
              </aside>
            )}
          </div>

          <FloatingStudioDock
            sidePanelCollapsed={drawer !== "outline"}
            editPanelCollapsed={drawer !== "edit"}
            previewPanelCollapsed={previewHidden}
            toggleSidePanel={() => toggleDrawer("outline")}
            toggleEditPanel={() => toggleDrawer("edit")}
            togglePreviewPanel={() => {
              if (!drawer) setDrawer("edit");
              setPreviewHidden((prev) => !prev);
            }}
            resumeContentRef={resumePaperRef}
          />
        </div>
      ) : (
        <div className="min-h-0 flex-1">
          <MobileStudioView />
        </div>
      )}
    </main>
  );
}
