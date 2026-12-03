import React, { useCallback } from "react";
import {
  Copy,
  Download,
  Edit2,
  Eye,
  FileText,
  Home,
  Languages,
  PanelRightClose,
  PanelRightOpen,
  Phone,
  SpellCheck2,
} from "lucide-react";
import { toast } from "sonner";
import { GITHUB_REPO_URL, HAS_GITHUB_REPO } from "@/config";
import { useAIConfiguration } from "@/features/ai-config/useAIConfigGuard";
import { useGrammarCheck } from "@/features/grammar/useGrammarReview";
import { useTranslations } from "@/i18n/LocaleProvider";
import { navigateToWorkbench, useRouter } from "@/shared/utils/navigation";
import { cn } from "@/shared/utils/formatters";
import { useResumeStore } from "@/store/useResumeStore";
import AITranslateResumeDialog from "@/features/ai-tools/TranslateResumeModal";
import { ContactPopover } from "@/features/common/ContactTrigger";
import PdfExport from "@/features/export/ExportDialogMenu";
import TemplateSheet from "@/features/common/TemplatePickerSheet";
import { Dock, DockIcon } from "@/design-system/Dock";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/design-system/Tooltip";
import { QuickHelpModal } from "./QuickHelpModal";

function GitHubGlyph(props: React.HTMLAttributes<SVGElement>) {
  return (
    <svg viewBox="0 0 438.549 438.549" {...props}>
      <path
        fill="currentColor"
        d="M409.132 114.573c-19.608-33.596-46.205-60.194-79.798-79.8-33.598-19.607-70.277-29.408-110.063-29.408-39.781 0-76.472 9.804-110.063 29.408-33.596 19.605-60.192 46.204-79.8 79.8C9.803 148.168 0 184.854 0 224.63c0 47.78 13.94 90.745 41.827 128.906 27.884 38.164 63.906 64.572 108.063 79.227 5.14.954 8.945.283 11.419-1.996 2.475-2.282 3.711-5.14 3.711-8.562 0-.571-.049-5.708-.144-15.417a2549.81 2549.81 0 01-.144-25.406l-6.567 1.136c-4.187.767-9.469 1.092-15.846 1-6.374-.089-12.991-.757-19.842-1.999-6.854-1.231-13.229-4.086-19.13-8.559-5.898-4.473-10.085-10.328-12.56-17.556l-2.855-6.57c-1.903-4.374-4.899-9.233-8.992-14.559-4.093-5.331-8.232-8.945-12.419-10.848l-1.999-1.431c-1.332-.951-2.568-2.098-3.711-3.429-1.142-1.331-1.997-2.663-2.568-3.997-.572-1.335-.098-2.43 1.427-3.289 1.525-.859 4.281-1.276 8.28-1.276l5.708.853c3.807.763 8.516 3.042 14.133 6.851 5.614 3.806 10.229 8.754 13.846 14.842 4.38 7.806 9.657 13.754 15.846 17.847 6.184 4.093 12.419 6.136 18.699 6.136 6.28 0 11.704-.476 16.274-1.423 4.565-.952 8.848-2.383 12.847-4.285 1.713-12.758 6.377-22.559 13.988-29.41-10.848-1.14-20.601-2.857-29.264-5.14-8.658-2.286-17.605-5.996-26.835-11.14-9.235-5.137-16.896-11.516-22.985-19.126-6.09-7.614-11.088-17.61-14.987-29.979-3.901-12.374-5.852-26.648-5.852-42.826 0-23.035 7.52-42.637 22.557-58.817-7.044-17.318-6.379-36.732 1.997-58.24 5.52-1.715 13.706-.428 24.554 3.853 10.85 4.283 18.794 7.952 23.84 10.994 5.046 3.041 9.089 5.618 12.135 7.708 17.705-4.947 35.976-7.421 54.818-7.421s37.117 2.474 54.823 7.421l10.849-6.849c7.419-4.57 16.18-8.758 26.262-12.565 10.088-3.805 17.802-4.853 23.134-3.138 8.562 21.509 9.325 40.922 2.279 58.24 15.036 16.18 22.559 35.787 22.559 58.817 0 16.178-1.958 30.497-5.853 42.966-3.9 12.471-8.941 22.457-15.125 29.979-6.191 7.521-13.901 13.85-23.131 18.986-9.232 5.14-18.182 8.85-26.84 11.136-8.662 2.286-18.415 4.004-29.263 5.146 9.894 8.562 14.842 22.077 14.842 40.539v60.237c0 3.422 1.19 6.279 3.572 8.562 2.379 2.279 6.136 2.95 11.276 1.995 44.163-14.653 80.185-41.062 108.068-79.226 27.88-38.161 41.825-81.126 41.825-128.906-.01-39.771-9.818-76.454-29.414-110.049z"
      />
    </svg>
  );
}

export interface FloatingStudioDockProps {
  sidePanelCollapsed: boolean;
  editPanelCollapsed: boolean;
  previewPanelCollapsed: boolean;
  toggleSidePanel: () => void;
  toggleEditPanel: () => void;
  togglePreviewPanel: () => void;
  resumeContentRef: React.RefObject<HTMLDivElement>;
}

function FloatingStudioDockInner({
  sidePanelCollapsed,
  editPanelCollapsed,
  previewPanelCollapsed,
  toggleSidePanel,
  toggleEditPanel,
  togglePreviewPanel,
  resumeContentRef,
}: FloatingStudioDockProps) {
  const router = useRouter();
  const t = useTranslations("previewDock");
  const { checkGrammar, isChecking } = useGrammarCheck();
  const { checkConfiguration } = useAIConfiguration();

  const duplicateResume = useResumeStore((s) => s.duplicateResume);
  const setActiveResume = useResumeStore((s) => s.setActiveResume);
  const activeResumeId = useResumeStore((s) => s.activeResumeId);
  const autoOnePage = useResumeStore((s) =>
    Boolean(s.activeResume?.globalSettings?.autoOnePage),
  );
  const updateGlobalSettings = useResumeStore((s) => s.updateGlobalSettings);

  const runGrammarAudit = useCallback(async () => {
    if (!checkConfiguration()) return;
    try {
      const root =
        resumeContentRef.current || document.getElementById("resume-preview");
      const text = root?.innerText?.trim();
      if (!text) {
        toast.error(t("grammarCheck.errorToast"));
        return;
      }
      await checkGrammar(text);
    } catch {
      toast.error(t("grammarCheck.errorToast"));
    }
  }, [checkConfiguration, checkGrammar, resumeContentRef, t]);

  const handleDuplicate = useCallback(() => {
    if (!activeResumeId) return;
    try {
      const copyId = duplicateResume(activeResumeId);
      setActiveResume(copyId);
      toast.success(t("copyResume.success"));
      navigateToWorkbench(router, copyId);
    } catch {
      toast.error(t("copyResume.error"));
    }
  }, [activeResumeId, duplicateResume, router, setActiveResume, t]);

  const panelButtons = [
    {
      collapsed: sidePanelCollapsed,
      onClick: toggleSidePanel,
      icon: sidePanelCollapsed ? (
        <PanelRightClose size={20} />
      ) : (
        <PanelRightOpen size={20} />
      ),
      tooltip: t(sidePanelCollapsed ? "sidePanel.expand" : "sidePanel.collapse"),
    },
    {
      collapsed: editPanelCollapsed,
      onClick: toggleEditPanel,
      icon: <Edit2 size={20} />,
      tooltip: t(editPanelCollapsed ? "editPanel.expand" : "editPanel.collapse"),
    },
    {
      collapsed: previewPanelCollapsed,
      onClick: togglePreviewPanel,
      icon: <Eye size={20} />,
      tooltip: t(
        previewPanelCollapsed ? "previewPanel.expand" : "previewPanel.collapse",
      ),
    },
  ];

  return (
    <div className="fixed right-3 top-1/2 z-[50] hidden -translate-y-1/2 flex-col items-center md:flex">
      <TooltipProvider delayDuration={0}>
        <Dock className="mb-0 border border-border/40 bg-background/80 shadow-xl">
          <div className="flex flex-col gap-2">
            <DockIcon>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg hover:bg-gray-100/50 dark:hover:bg-secondary/50">
                    <TemplateSheet />
                  </div>
                </TooltipTrigger>
                <TooltipContent side="left" sideOffset={10}>
                  <p>{t("switchTemplate")}</p>
                </TooltipContent>
              </Tooltip>
            </DockIcon>

            <DockIcon>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div
                    className={cn(
                      "flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition-all duration-200 hover:bg-gray-100/50 dark:hover:bg-secondary/50",
                      isChecking && "animate-pulse",
                    )}
                    onClick={() => void runGrammarAudit()}
                  >
                    <SpellCheck2
                      className={cn("h-4 w-4", isChecking && "animate-spin")}
                    />
                  </div>
                </TooltipTrigger>
                <TooltipContent side="left" sideOffset={10}>
                  <p>
                    {t(
                      isChecking ? "grammarCheck.checking" : "grammarCheck.idle",
                    )}
                  </p>
                </TooltipContent>
              </Tooltip>
            </DockIcon>

            <DockIcon>
              <Tooltip>
                <AITranslateResumeDialog>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      aria-label={t("translateResume")}
                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition-all duration-200 hover:bg-gray-100/50 dark:hover:bg-secondary/50"
                    >
                      <Languages className="h-4 w-4" />
                    </button>
                  </TooltipTrigger>
                </AITranslateResumeDialog>
                <TooltipContent side="left" sideOffset={10}>
                  <p>{t("translateResume")}</p>
                </TooltipContent>
              </Tooltip>
            </DockIcon>

            <DockIcon>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div
                    className={cn(
                      "flex h-[30px] w-[30px] cursor-pointer items-center justify-center rounded-sm transition-all duration-200 hover:bg-gray-100/50 dark:hover:bg-secondary/50",
                      autoOnePage &&
                        "bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 dark:hover:bg-primary/90",
                    )}
                    onClick={() => {
                      updateGlobalSettings({ autoOnePage: !autoOnePage });
                      toast.success(
                        t(
                          autoOnePage
                            ? "autoOnePage.disabled"
                            : "autoOnePage.enabled",
                        ),
                      );
                    }}
                  >
                    <FileText className="h-4 w-4" />
                  </div>
                </TooltipTrigger>
                <TooltipContent side="left" sideOffset={10}>
                  <p>{t("autoOnePage.tooltip")}</p>
                </TooltipContent>
              </Tooltip>
            </DockIcon>

            <DockIcon>
              <Tooltip>
                <PdfExport>
                  <TooltipTrigger asChild>
                    <button className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition-all duration-200 hover:bg-gray-100/50 dark:hover:bg-secondary/50">
                      <Download className="h-4 w-4" />
                    </button>
                  </TooltipTrigger>
                </PdfExport>
                <TooltipContent side="left" sideOffset={10}>
                  <p>{t("export.tooltip")}</p>
                </TooltipContent>
              </Tooltip>
            </DockIcon>

            <DockIcon>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg hover:bg-gray-100/50 dark:hover:bg-secondary/50"
                    onClick={handleDuplicate}
                  >
                    <Copy className="h-4 w-4" />
                  </div>
                </TooltipTrigger>
                <TooltipContent side="left" sideOffset={10}>
                  <p>{t("copyResume.tooltip")}</p>
                </TooltipContent>
              </Tooltip>
            </DockIcon>

            <div className="h-[1px] w-full bg-border" />

            {panelButtons.map((btn, idx) => (
              <DockIcon key={idx}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={btn.onClick}
                      className={cn(
                        "flex h-[30px] w-[30px] items-center justify-center rounded-sm transition-all hover:bg-gray-100/50 active:scale-95 dark:hover:bg-secondary/50",
                        !btn.collapsed &&
                          "bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 dark:hover:bg-primary/90",
                      )}
                    >
                      {btn.icon}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="left" sideOffset={10}>
                    <p>{btn.tooltip}</p>
                  </TooltipContent>
                </Tooltip>
              </DockIcon>
            ))}

            <div className="h-[1px] w-full bg-border" />

            <DockIcon>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg hover:bg-gray-100/50 dark:hover:bg-secondary/50"
                    onClick={() => router.push("/app/dashboard/resumes")}
                  >
                    <Home className="h-4 w-4" />
                  </div>
                </TooltipTrigger>
                <TooltipContent side="left" sideOffset={10}>
                  <p>{t("backToDashboard")}</p>
                </TooltipContent>
              </Tooltip>
            </DockIcon>

            {HAS_GITHUB_REPO && (
              <DockIcon>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => window.open(GITHUB_REPO_URL, "_blank")}
                      className="flex h-[20px] w-[20px] items-center justify-center rounded-lg transition-all hover:bg-gray-100/50 active:scale-95 dark:hover:bg-secondary/50"
                    >
                      <GitHubGlyph />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="left" sideOffset={10}>
                    <p>{t("github")}</p>
                  </TooltipContent>
                </Tooltip>
              </DockIcon>
            )}

            <ContactPopover
              side="left"
              align="end"
              sideOffset={14}
              renderWrapper={(popover) => (
                <DockIcon>
                  <Tooltip>
                    {popover}
                    <TooltipContent side="left" sideOffset={10}>
                      <p>{t("contact")}</p>
                    </TooltipContent>
                  </Tooltip>
                </DockIcon>
              )}
            >
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-label={t("contact")}
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition-all hover:bg-gray-100/50 active:scale-95 dark:hover:bg-secondary/50"
                >
                  <Phone className="h-4 w-4" />
                </button>
              </TooltipTrigger>
            </ContactPopover>

            <div className="my-0.5 h-[1px] w-full bg-border/70" />

            <DockIcon>
              <QuickHelpModal />
            </DockIcon>
          </div>
        </Dock>
      </TooltipProvider>
    </div>
  );
}

export default React.memo(FloatingStudioDockInner);
