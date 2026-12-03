import React from "react";
import { motion } from "framer-motion";
import { Pencil } from "lucide-react";
import { useResumeStore } from "@/store/useResumeStore";
import { cn } from "@/shared/utils/formatters";
import SectionIcon from "@/features/common/SectionGlyph";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/design-system/Tooltip";
import { preloadRichTextEditor } from "./FormField";
import BasicInfoPanel from "./basic-info/BasicInfoPanel";

const loadCollectionPanel = () =>
  import("@/features/section-editor/CollectionPanel");
const loadTextPanel = () => import("@/features/section-editor/TextPanel");
const loadPublicationsPanel = () => import("./PublicationsEditor");
const loadCertificatesPanel = () => import("./CertificatesEditor");

const CollectionPanel = React.lazy(loadCollectionPanel);
const TextPanel = React.lazy(loadTextPanel);
const PublicationsPanel = React.lazy(loadPublicationsPanel);
const CertificatesPanel = React.lazy(loadCertificatesPanel);

const SECTION_PANEL_LOADERS = {
  education: [CollectionPanel, loadCollectionPanel],
  experience: [CollectionPanel, loadCollectionPanel],
  projects: [CollectionPanel, loadCollectionPanel],
  custom: [CollectionPanel, loadCollectionPanel],
  skills: [TextPanel, loadTextPanel],
  selfEvaluation: [TextPanel, loadTextPanel],
  certificates: [CertificatesPanel, loadCertificatesPanel],
  publications: [PublicationsPanel, loadPublicationsPanel],
} as const;

function resolvePanelEntry(sectionId: string) {
  const key = sectionId.startsWith("custom") ? "custom" : sectionId;
  return Object.hasOwn(SECTION_PANEL_LOADERS, key)
    ? SECTION_PANEL_LOADERS[key as keyof typeof SECTION_PANEL_LOADERS]
    : undefined;
}

export function preloadEditorPanel(id?: string | null) {
  const entry = id && resolvePanelEntry(id);
  if (!entry) return;
  void entry[1]();
  if (id !== "certificates") {
    void preloadRichTextEditor();
  }
}

export function EditPanel() {
  const resumeId = useResumeStore((s) => s.activeResumeId);
  const activeSection = useResumeStore(
    (s) => s.activeResume?.activeSection ?? "basic",
  );
  const menuSections = useResumeStore(
    (s) => s.activeResume?.menuSections ?? [],
  );
  const updateMenuSections = useResumeStore((s) => s.updateMenuSections);

  if (!resumeId) return null;

  const currentMeta = menuSections.find((s) => s.id === activeSection);
  const ActivePanel = resolvePanelEntry(activeSection)?.[0] ?? BasicInfoPanel;

  return (
    <motion.div
      className={cn(
        "h-full w-full overflow-y-auto border-r border-border bg-background",
      )}
    >
      <div className="p-4">
        <motion.div className="mb-4 rounded-lg border border-border bg-card p-4">
          <div className="flex items-center gap-2">
            <span className="text-lg">
              <SectionIcon icon={currentMeta?.icon} />
            </span>

            {activeSection === "basic" ? (
              <div>
                <span className="text-lg font-semibold text-primary">
                  {currentMeta?.title}
                </span>
              </div>
            ) : (
              <>
                <input
                  type="text"
                  value={currentMeta?.title}
                  onChange={(e) => {
                    const title = e.target.value;
                    updateMenuSections(
                      menuSections.map((sec) =>
                        sec.id === activeSection ? { ...sec, title } : sec,
                      ),
                    );
                  }}
                  className="flex-1 border-black bg-transparent pb-1 text-lg font-medium text-primary outline-none"
                />
                <TooltipProvider delayDuration={300}>
                  <Tooltip>
                    <TooltipTrigger>
                      <Pencil size={16} className="text-primary" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>点击文字部分即可聚焦编辑</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </>
            )}
          </div>
        </motion.div>

        <motion.div className="rounded-lg border-border bg-card">
          <React.Suspense fallback={null}>
            <ActivePanel
              key={`${resumeId}/${activeSection}`}
              sectionId={activeSection}
            />
          </React.Suspense>
        </motion.div>
      </div>
    </motion.div>
  );
}
