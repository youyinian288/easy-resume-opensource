import type React from "react";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Eye, FileText, Palette } from "lucide-react";
import { EditPanel } from "@/features/editor/SectionEditorHost";
import { SidePanel } from "@/features/editor/style-controls/StyleSidebar";
import PaperPreviewCanvas from "@/features/preview/PaperPreviewCanvas";
import { useLocale } from "@/i18n/LocaleProvider";
import { cn } from "@/shared/utils/formatters";
import { useResumeStore } from "@/store/useResumeStore";
import SectionIcon from "@/features/common/SectionGlyph";
import { ScrollArea, ScrollBar } from "@/design-system/ScrollArea";
import { Sheet, SheetContent, SheetTitle } from "@/design-system/Sheet";

type MobileTab = "content" | "style" | "preview";

export function MobileStudioView() {
  const [tab, setTab] = useState<MobileTab>("preview");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [needsExportNode, setNeedsExportNode] = useState(false);

  const zh = useLocale() === "zh";
  const activeSection = useResumeStore((s) => s.activeResume?.activeSection);
  const menuSections = useResumeStore((s) => s.activeResume?.menuSections);
  const setActiveSection = useResumeStore((s) => s.setActiveSection);

  useEffect(() => {
    const onExportToggle = (e: Event) => {
      const detail = (e as CustomEvent<{ open?: boolean }>).detail;
      setNeedsExportNode(Boolean(detail?.open));
    };
    window.addEventListener("resume-export-dialog-change", onExportToggle);
    return () => {
      window.removeEventListener("resume-export-dialog-change", onExportToggle);
    };
  }, []);

  const navTabs: { id: MobileTab; icon: React.ReactNode; label: string }[] = [
    { id: "content", icon: <FileText className="h-5 w-5" />, label: zh ? "内容" : "Content" },
    { id: "style", icon: <Palette className="h-5 w-5" />, label: zh ? "样式" : "Style" },
    { id: "preview", icon: <Eye className="h-5 w-5" />, label: zh ? "预览" : "Preview" },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      <div className="relative flex-1 overflow-hidden">
        <AnimatePresence mode="wait">
          {tab === "content" && (
            <motion.div
              key="content"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.2 }}
              className="flex h-full flex-col"
            >
              <div className="z-10 border-b bg-background/95 backdrop-blur">
                <ScrollArea className="w-full whitespace-nowrap">
                  <div className="flex space-x-2 p-2">
                    <button
                      onClick={() => setActiveSection("basic")}
                      className={cn(
                        "inline-flex items-center rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
                        activeSection === "basic"
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background text-muted-foreground hover:bg-muted",
                      )}
                    >
                      <span className="mr-1.5">👤</span>
                      基本信息
                    </button>

                    {menuSections
                      ?.filter((s) => s.id !== "basic" && s.enabled)
                      .map((section) => (
                        <button
                          key={section.id}
                          onClick={() => setActiveSection(section.id)}
                          className={cn(
                            "inline-flex items-center rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
                            activeSection === section.id
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-background text-muted-foreground hover:bg-muted",
                          )}
                        >
                          <span className="mr-1.5">
                            <SectionIcon icon={section.icon} />
                          </span>
                          {section.title}
                        </button>
                      ))}
                  </div>
                  <ScrollBar orientation="horizontal" className="invisible" />
                </ScrollArea>
              </div>

              <div className="flex-1 overflow-hidden">
                <EditPanel />
              </div>
            </motion.div>
          )}

          {tab === "style" && (
            <motion.div
              key="style"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.2 }}
              className="h-full overflow-hidden"
            >
              <SidePanel onSectionCreated={() => setTab("content")} />
            </motion.div>
          )}

          {tab === "preview" && (
            <motion.div
              key="preview"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              transition={{ duration: 0.2 }}
              className="h-full overflow-y-auto bg-gray-100 dark:bg-background"
              data-preview-scroll-container="true"
            >
              <PaperPreviewCanvas onEdit={() => setSheetOpen(true)} />
            </motion.div>
          )}
        </AnimatePresence>

        {tab !== "preview" && needsExportNode && (
          <div className="hidden" aria-hidden="true">
            <PaperPreviewCanvas />
          </div>
        )}
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent
          side="bottom"
          aria-describedby={undefined}
          className="flex h-[72dvh] flex-col rounded-t-2xl p-0 pb-[env(safe-area-inset-bottom)]"
        >
          <SheetTitle className="border-b px-5 py-3 text-sm">
            {zh ? "编辑章节" : "Edit section"}
          </SheetTitle>
          <div className="min-h-0 flex-1 overflow-auto">
            <EditPanel />
          </div>
        </SheetContent>
      </Sheet>

      <div className="relative z-50 shrink-0 border-t bg-background pb-[env(safe-area-inset-bottom)] shadow-[0_-1px_3px_rgba(0,0,0,0.05)]">
        <div className="flex h-16 items-center justify-around">
          {navTabs.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={cn(
                  "relative flex flex-1 flex-col items-center justify-center px-4 py-2 transition-colors",
                  active
                    ? "text-primary"
                    : "text-muted-foreground hover:text-primary/80",
                )}
              >
                <div className={cn("mb-1", active && "scale-110 duration-200")}>
                  {item.icon}
                </div>
                <span className="text-[10px] font-medium">{item.label}</span>
                {active && (
                  <motion.div
                    layoutId="mobile-nav-indicator"
                    className="absolute top-0 h-1 w-12 rounded-b-full bg-primary"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
