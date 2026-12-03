import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Copy, Edit2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { ResumeData } from "@/domain/resume/schema";
import type { Translator } from "@/i18n/LocaleProvider";
import { DEFAULT_TEMPLATES } from "@/features/resume-renderer/catalog";
import ResumeDocument from "@/features/resume-renderer/ResumeDocument";
import { normalizeFontFamily, preloadFontFamily } from "@/services/fontRegistry";
import { getPaperDimensions } from "@/features/export/paperMetrics";
import { Card, CardContent, CardFooter } from "@/design-system/Card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/design-system/AlertDialog";

export interface ResumeGridCardProps {
  id: string;
  resume: ResumeData;
  t: Translator;
  locale: string;
  onOpen: (id: string) => void;
  onDelete: (resume: ResumeData) => void;
  onDuplicate: (resume: ResumeData) => void;
  index: number;
}

export const ResumeGridCard = React.memo(function ResumeGridCard({
  id,
  resume,
  t,
  locale,
  onOpen,
  onDelete,
  onDuplicate,
  index,
}: ResumeGridCardProps) {
  const isFeatured = index === 0;
  const thumbRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.24);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [previewMounted, setPreviewMounted] = useState(false);

  const template =
    DEFAULT_TEMPLATES.find((tpl) => tpl.id === resume.templateId) ??
    DEFAULT_TEMPLATES[0];
  const tplKey = template.id === "left-right" ? "leftRight" : template.id;
  const paper = getPaperDimensions(resume.globalSettings?.pageSize);

  useEffect(() => {
    const el = thumbRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) {
        setScale(entry.contentRect.width / paper.widthPx);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [isFeatured, paper.widthPx]);

  useEffect(() => {
    const el = thumbRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setPreviewMounted(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry) setPreviewMounted(entry.isIntersecting);
      },
      {
        root: el.closest("[data-radix-scroll-area-viewport]"),
        rootMargin: "300px 0px",
      },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [isFeatured]);

  const warmFont = () => {
    void preloadFontFamily(resume.globalSettings?.fontFamily).catch((err) => {
      console.warn("Failed to preload resume font:", err);
    });
  };

  const animateEntry = index < 8;

  return (
    <motion.div
      data-resume-id={id}
      onPointerEnter={warmFont}
      onFocusCapture={warmFont}
      initial={animateEntry ? { opacity: 0, y: 16 } : false}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{
        duration: 0.22,
        delay: animateEntry ? Math.min(index * 0.03, 0.21) : 0,
      }}
    >
      <Card className="group flex flex-col overflow-hidden rounded-md border-stone-300 dark:border-border sm:flex-row">
        <CardContent className="flex min-w-0 flex-1 items-center gap-5 p-0">
          {isFeatured && (
            <div
              ref={thumbRef}
              className="pointer-events-none relative hidden h-36 w-36 shrink-0 overflow-hidden border-r bg-white sm:block"
            >
              <div className="relative h-full w-full origin-top bg-white">
                <div
                  className="resume-preview absolute left-0 top-0 bg-white"
                  style={{
                    width: `${paper.widthMm}mm`,
                    height: `${paper.heightMm}mm`,
                    transform: `scale(${scale})`,
                    transformOrigin: "top left",
                    padding: `${resume.globalSettings?.pagePadding || 32}px`,
                    fontFamily: normalizeFontFamily(
                      resume.globalSettings?.fontFamily,
                    ),
                  }}
                >
                  {previewMounted && (
                    <ResumeDocument data={resume} template={template} />
                  )}
                </div>
              </div>
            </div>
          )}

          <button
            className="flex min-w-0 flex-1 flex-col items-start gap-1 px-5 py-4 text-left"
            onClick={() => onOpen(id)}
          >
            {isFeatured && (
              <span className="text-xs text-[#97432d] dark:text-orange-300">
                {locale === "zh" ? "最近编辑" : "Last edited"}
              </span>
            )}
            <span className="w-full truncate text-lg font-semibold">
              {resume.title || t("dashboard.resumes.untitled")}
            </span>
            <span className="mt-0.5 text-[11px] font-medium text-gray-600 dark:text-foreground/85">
              {t(`dashboard.templates.${tplKey}.name`)} ·{" "}
              {new Intl.DateTimeFormat(locale, {
                year: "numeric",
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
              }).format(new Date(resume.updatedAt || resume.createdAt))}
            </span>
          </button>
        </CardContent>

        <CardFooter className="overflow-hidden border-t border-gray-100 bg-gray-50/50 p-0 dark:border-border dark:bg-card/30">
          <div className="flex h-11 w-full divide-x divide-gray-100 dark:divide-border sm:w-56">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onOpen(id);
              }}
              className="group flex flex-1 items-center justify-center gap-1.5 text-sm font-medium text-gray-700 transition-all duration-200 hover:bg-white hover:text-primary dark:text-foreground dark:hover:bg-secondary/80"
            >
              <Edit2 className="h-3.5 w-3.5 opacity-70 transition-transform group-hover:scale-110 group-hover:opacity-100" />
              <span>
                {isFeatured
                  ? locale === "zh"
                    ? "继续编辑"
                    : "Resume"
                  : t("common.edit")}
              </span>
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                onDuplicate(resume);
              }}
              className="group flex flex-1 items-center justify-center gap-1.5 text-sm font-medium text-gray-700 transition-all duration-200 hover:bg-white hover:text-blue-600 dark:text-foreground dark:hover:bg-secondary/80 dark:hover:text-blue-400"
            >
              <Copy className="h-3.5 w-3.5 opacity-70 transition-transform group-hover:scale-110 group-hover:opacity-100" />
              <span>{t("common.copy")}</span>
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                setConfirmOpen(true);
              }}
              className="group flex flex-1 items-center justify-center gap-1.5 text-sm font-medium text-red-600 transition-all duration-200 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
            >
              <Trash2 className="h-3.5 w-3.5 opacity-80 transition-transform group-hover:scale-110 group-hover:opacity-100" />
              <span>{t("common.delete")}</span>
            </button>
          </div>
        </CardFooter>
      </Card>

      {confirmOpen && (
        <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <AlertDialogContent onClick={(e) => e.stopPropagation()}>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {t("dashboard.resumes.deleteConfirmTitle")}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {t("dashboard.resumes.deleteConfirmDescription")}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel
                onClick={(e) => {
                  e.stopPropagation();
                  setConfirmOpen(false);
                }}
              >
                {t("common.cancel")}
              </AlertDialogCancel>
              <AlertDialogAction
                className="border-none bg-red-600 text-white hover:bg-red-700 focus:ring-red-600"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(resume);
                  setConfirmOpen(false);
                  toast.success(t("common.deleteSuccess"));
                }}
              >
                {t("common.confirm")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </motion.div>
  );
});
