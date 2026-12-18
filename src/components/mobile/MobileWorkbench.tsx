import SectionIcon from "@/components/shared/SectionIcon";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FileText, Palette, Eye, FileSearch } from "lucide-react";
import { cn } from "@/lib/utils";
import { useResumeStore } from "@/store/useResumeStore";
import { EditPanel } from "@/components/editor/EditPanel";
import { SidePanel } from "@/components/editor/SidePanel";
import PreviewPanel from "@/components/preview";
import AtsCheckDialog from "@/components/shared/AtsCheckDialog";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useTranslations } from "@/i18n/compat/client";

type TabType = "content" | "style" | "preview";

export function MobileWorkbench() {
  const [activeTab, setActiveTab] = useState<TabType>("preview");
  const t = useTranslations("workbench.mobile");
  const tAts = useTranslations("atsCheckDialog");
  const [editingPaper, setEditingPaper] = useState(false);
  const [exportPreviewNeeded, setExportPreviewNeeded] = useState(false);
  const activeSection = useResumeStore(
    (state) => state.activeResume?.activeSection
  );
  const menuSections = useResumeStore(
    (state) => state.activeResume?.menuSections
  );
  const setActiveSection = useResumeStore((state) => state.setActiveSection);

  useEffect(() => {
    const handleExportDialogChange = (event: Event) => {
      const customEvent = event as CustomEvent<{ open?: boolean }>;
      setExportPreviewNeeded(Boolean(customEvent.detail?.open));
    };
    window.addEventListener(
      "resume-export-dialog-change",
      handleExportDialogChange
    );
    return () => {
      window.removeEventListener(
        "resume-export-dialog-change",
        handleExportDialogChange
      );
    };
  }, []);

  // 渲染底部导航项
  const renderNavItem = (tab: TabType, icon: React.ReactNode, label: string) => (
    <button
      onClick={() => setActiveTab(tab)}
      className={cn(
        "relative flex flex-1 flex-col items-center justify-center px-2 py-2 transition-colors",
        activeTab === tab
          ? "text-primary"
          : "text-muted-foreground hover:text-primary/80"
      )}
    >
      <div className="mb-1">
        {icon}
      </div>
      <span className="text-[10px] font-medium">{label}</span>
      {activeTab === tab && (
        <motion.div
          layoutId="mobile-nav-indicator"
          className="absolute top-0 h-0.5 w-10 bg-primary"
        />
      )}
    </button>
  );

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      {/* 主要内容区域 */}
      <div className="flex-1 overflow-hidden relative">
        <AnimatePresence mode="wait">
          {activeTab === "content" && (
            <motion.div
              key="content"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.2 }}
              className="h-full flex flex-col"
            >
              {/* 顶部模块选择器 */}
              <div className="border-b border-border bg-background z-10">
                <ScrollArea className="w-full whitespace-nowrap">
                  <div className="flex p-2 space-x-2">
                    {/* 基础信息 */}
                    <button
                      onClick={() => setActiveSection("basic")}
                      className={cn(
                        "inline-flex items-center px-3 py-1.5 rounded text-sm font-medium transition-colors border",
                        activeSection === "basic"
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background text-muted-foreground border-border hover:bg-muted"
                      )}
                    >
                      <span className="mr-1.5">👤</span>
                      {t("basicInfo")}
                    </button>
                    
                    {/* 其他模块 */}
                    {menuSections
                      ?.filter((s) => s.id !== "basic" && s.enabled)
                      .map((section) => (
                        <button
                          key={section.id}
                          onClick={() => setActiveSection(section.id)}
                          className={cn(
                            "inline-flex items-center px-3 py-1.5 rounded text-sm font-medium transition-colors border",
                            activeSection === section.id
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-background text-muted-foreground border-border hover:bg-muted"
                          )}
                        >
                          <span className="mr-1.5"><SectionIcon icon={section.icon} /></span>
                          {section.title}
                        </button>
                      ))}
                  </div>
                  <ScrollBar orientation="horizontal" className="invisible" />
                </ScrollArea>
              </div>
              
              {/* 编辑区域 */}
              <div className="flex-1 overflow-hidden">
                <EditPanel />
              </div>
            </motion.div>
          )}

          {activeTab === "style" && (
            <motion.div
              key="style"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.2 }}
              className="h-full overflow-hidden"
            >
              <SidePanel onSectionCreated={() => setActiveTab("content")} />
            </motion.div>
          )}

          {activeTab === "preview" && (
            <motion.div
              key="preview"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="h-full overflow-y-auto bg-canvas"
              data-preview-scroll-container="true"
            >
              <PreviewPanel onEdit={() => setEditingPaper(true)} />
            </motion.div>
          )}
        </AnimatePresence>
        {activeTab !== "preview" && exportPreviewNeeded && (
          <div className="hidden" aria-hidden="true">
            <PreviewPanel />
          </div>
        )}
      </div>

      <Sheet open={editingPaper} onOpenChange={setEditingPaper}>
        <SheetContent side="bottom" aria-describedby={undefined} className="flex h-[72dvh] flex-col rounded-t-md p-0 pb-[env(safe-area-inset-bottom)]">
          <SheetTitle className="border-b border-border px-5 py-3 font-serif text-sm">{t("editSection")}</SheetTitle>
          <div className="min-h-0 flex-1 overflow-auto"><EditPanel /></div>
        </SheetContent>
      </Sheet>

      {/* 底部导航栏 */}
      <div className="relative z-50 shrink-0 border-t border-border bg-background pb-[env(safe-area-inset-bottom)]">
        <div className="flex h-16 items-center justify-around">
          {renderNavItem("content", <FileText className="w-5 h-5" />, t("tabs.content"))}
          {renderNavItem("style", <Palette className="w-5 h-5" />, t("tabs.style"))}
          {renderNavItem("preview", <Eye className="w-5 h-5" />, t("tabs.preview"))}
          <AtsCheckDialog>
            <button
              type="button"
              className="relative flex flex-1 flex-col items-center justify-center px-2 py-2 text-muted-foreground transition-colors hover:text-primary/80"
            >
              <div className="mb-1">
                <FileSearch className="w-5 h-5" />
              </div>
              <span className="max-w-full truncate text-[10px] font-medium">
                {tAts("trigger")}
              </span>
            </button>
          </AtsCheckDialog>
        </div>
      </div>
    </div>
  );
}
