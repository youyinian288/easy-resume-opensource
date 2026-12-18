import React from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
    Card,
    CardContent,
    CardFooter,
} from "@/components/ui/card";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import ResumeTemplateComponent from "@/components/templates";
import { DEFAULT_TEMPLATES } from "@/config";
import { normalizeFontFamily, preloadFontFamily, resolveResumeLang } from "@/utils/fonts";
import { toBcp47Locale } from "@/lib/utils";
import { getPaperDimensions } from "@/utils/resumeLayout";
import { getTemplateI18nKey } from "@/lib/regionalCompliance";
import { Edit2, Copy, GitBranch, Trash2 } from "lucide-react";

const dateFormatterCache = new Map<string, Intl.DateTimeFormat>();
function formatResumeDate(locale: string, iso: string): string {
    const tag = toBcp47Locale(locale);
    let formatter = dateFormatterCache.get(tag);
    if (!formatter) {
        formatter = new Intl.DateTimeFormat(tag, {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
        });
        dateFormatterCache.set(tag, formatter);
    }
    return formatter.format(new Date(iso));
}

interface ResumeCardItemProps {
    id: string;
    resume: any;
    t: any;
    locale: string;
    router: any;
    deleteResume: (resume: any) => void;
    duplicateResume: (resume: any) => void;
    branchResume?: (resume: any) => void;
    onCompareDiff?: (resume: any) => void;
    index: number;
}

export const ResumeCardItem = React.memo(({
    id,
    resume,
    t,
    locale,
    router,
    deleteResume,
    duplicateResume,
    branchResume,
    onCompareDiff,
    index,
}: ResumeCardItemProps) => {
    const featured = index === 0;
    const containerRef = React.useRef<HTMLDivElement>(null);
    const [scale, setScale] = React.useState(0.24);
    const [showDeleteDialog, setShowDeleteDialog] = React.useState(false);
    const [previewReady, setPreviewReady] = React.useState(false);
    
    const activeTemplate =
        DEFAULT_TEMPLATES.find((template) => template.id === resume.templateId) ??
        DEFAULT_TEMPLATES[0];
    const templateNameKey = getTemplateI18nKey(activeTemplate.id);

    const paper = getPaperDimensions(resume.globalSettings?.pageSize);
    const resumeLang = resolveResumeLang({
        locale,
        templateId: activeTemplate.id,
        complianceMode: resume.globalSettings?.complianceMode,
    });

    React.useEffect(() => {
        if (!containerRef.current) return;
        const observer = new ResizeObserver((entries) => {
            const { width } = entries[0].contentRect;
            if (width > 0) {
                setScale(width / paper.widthPx);
            }
        });
        observer.observe(containerRef.current);
        return () => observer.disconnect();
    }, [featured, paper.widthPx]);

    React.useEffect(() => {
        const element = containerRef.current;
        if (!element) return;
        if (typeof IntersectionObserver === "undefined") {
            setPreviewReady(true);
            return;
        }
        // Mount the real preview when near the viewport and recycle it once
        // scrolled far off-screen so DOM size stays bounded on large lists.
        const observer = new IntersectionObserver((entries) => {
            const entry = entries[0];
            if (!entry) return;
            setPreviewReady(entry.isIntersecting);
        }, {
            root: element.closest("[data-radix-scroll-area-viewport]"),
            rootMargin: "300px 0px",
        });
        observer.observe(element);
        return () => observer.disconnect();
    }, [featured]);

    const warmFont = () => {
        void preloadFontFamily(resume.globalSettings?.fontFamily).catch(error => {
            console.warn("Failed to preload resume font:", error);
        });
    };

    const shouldAnimateEntry = index < 8;
    const entryDelay = shouldAnimateEntry ? Math.min(index * 0.03, 0.21) : 0;

    return (
        <motion.div
            data-resume-id={id}
            onPointerEnter={warmFont}
            onFocusCapture={warmFont}
            initial={shouldAnimateEntry ? { opacity: 0, y: 16 } : false}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{
                duration: 0.22,
                delay: entryDelay,
            }}
        >
            <Card
                className="group flex flex-col overflow-hidden rounded-2xl border-l-4 border-black/[0.08] bg-white shadow-[0_2px_10px_rgba(0,0,0,0.03),0_14px_28px_-18px_rgba(0,0,0,0.12)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-14px_rgba(0,0,0,0.15)] sm:flex-row"
                style={{
                    borderLeftColor: ["#f09d93", "#9ed4ef", "#fde99b", "#9bd8a9", "#b8caf5"][index % 5],
                }}
            >
                <CardContent className="flex min-w-0 flex-1 items-center gap-5 p-0">
                    {featured && <div className="pointer-events-none relative hidden h-36 w-36 shrink-0 overflow-hidden border-r bg-white sm:block" ref={containerRef}>
                        <div className="w-full h-full relative origin-top bg-white">
                            <div
                                className="resume-preview absolute top-0 left-0 bg-white"
                                lang={resumeLang}
                                style={{
                                    width: `${paper.widthMm}mm`,
                                    height: `${paper.heightMm}mm`,
                                    transform: `scale(${scale})`,
                                    transformOrigin: "top left",
                                    padding: `${resume.globalSettings?.pagePadding || 32}px`,
                                    fontFamily: normalizeFontFamily(resume.globalSettings?.fontFamily, resumeLang),
                                }}
                            >
                                {previewReady && <ResumeTemplateComponent data={resume as any} template={activeTemplate} />}
                            </div>
                        </div>
                    </div>}

                    <button className="flex min-w-0 flex-1 flex-col items-start gap-1 px-5 py-4 text-left" onClick={() => router.push({ to: "/app/workbench/$id", params: { id } })}>
                            {featured && <span className="text-xs text-[#97432d] dark:text-orange-300">{t("dashboard.resumes.lastEdited")}</span>}
                            <span className="w-full truncate text-lg font-semibold">{resume.title || t("dashboard.resumes.untitled")}</span>
                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                <span className="text-[11px] text-gray-600 dark:text-foreground/85 font-medium">
                                    {t(`dashboard.templates.${templateNameKey}.name`)} · {formatResumeDate(locale, resume.updatedAt || resume.createdAt)}
                                </span>
                                {resume.parentResumeId && (
                                    <span
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onCompareDiff?.(resume);
                                        }}
                                        className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary hover:bg-primary/20 cursor-pointer"
                                    >
                                        <GitBranch className="w-2.5 h-2.5" />
                                        {resume.targetCompany || t("dashboard.resumes.variantBadge")}
                                    </span>
                                )}
                            </div>
                    </button>
                </CardContent>
                <CardFooter className="p-0 border-t sm:border-t-0 sm:border-l border-gray-100 dark:border-border bg-gray-50/50 dark:bg-card/30 sm:shrink-0">
                    <div className="flex w-full sm:w-auto h-11 sm:h-full divide-x divide-gray-100 dark:divide-border">
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                router.push({ to: "/app/workbench/$id", params: { id } });
                            }}
                            title={featured ? t("dashboard.resumes.continueEditing") : t("common.edit")}
                            className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 whitespace-nowrap hover:bg-white dark:hover:bg-secondary/80 transition-all duration-200 text-gray-700 dark:text-foreground hover:text-primary font-medium text-xs sm:text-[13px] group"
                        >
                            <Edit2 className="w-3.5 h-3.5 shrink-0 group-hover:scale-110 transition-transform opacity-70 group-hover:opacity-100" />
                            <span>{featured ? t("dashboard.resumes.continueEditing") : t("common.edit")}</span>
                        </button>

                        {branchResume && (
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    branchResume(resume);
                                }}
                                title={t("dashboard.resumes.branchVariant")}
                                aria-label={t("dashboard.resumes.branchVariant")}
                                className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-2.5 sm:px-3 whitespace-nowrap hover:bg-white dark:hover:bg-secondary/80 transition-all duration-200 text-gray-700 dark:text-foreground hover:text-primary font-medium text-xs sm:text-[13px] group"
                            >
                                <GitBranch className="w-3.5 h-3.5 shrink-0 group-hover:scale-110 transition-transform opacity-70 group-hover:opacity-100" />
                                <span className="hidden lg:inline">{t("dashboard.resumes.branchShort")}</span>
                            </button>
                        )}

                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                duplicateResume(resume);
                            }}
                            title={t("common.copy")}
                            aria-label={t("common.copy")}
                            className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-2.5 sm:px-3 whitespace-nowrap hover:bg-white dark:hover:bg-secondary/80 transition-all duration-200 text-gray-700 dark:text-foreground hover:text-blue-600 dark:hover:text-blue-400 font-medium text-xs sm:text-[13px] group"
                        >
                            <Copy className="w-3.5 h-3.5 shrink-0 group-hover:scale-110 transition-transform opacity-70 group-hover:opacity-100" />
                            <span className="max-[400px]:hidden">{t("common.copy")}</span>
                        </button>

                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                setShowDeleteDialog(true);
                            }}
                            title={t("common.delete")}
                            aria-label={t("common.delete")}
                            className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-2.5 sm:px-3 whitespace-nowrap hover:bg-destructive-soft transition-all duration-200 text-destructive-text font-medium text-xs sm:text-[13px] group"
                        >
                            <Trash2 className="w-3.5 h-3.5 shrink-0 group-hover:scale-110 transition-transform opacity-80 group-hover:opacity-100" />
                            <span className="max-[400px]:hidden">{t("common.delete")}</span>
                        </button>
                    </div>
                </CardFooter>
            </Card>

            {showDeleteDialog && (
                <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
                    <AlertDialogContent onClick={(e) => e.stopPropagation()}>
                        <AlertDialogHeader>
                            <AlertDialogTitle>{t("dashboard.resumes.deleteConfirmTitle")}</AlertDialogTitle>
                            <AlertDialogDescription>
                                {t("dashboard.resumes.deleteConfirmDescription")}
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel onClick={(e) => { e.stopPropagation(); setShowDeleteDialog(false); }}>
                                {t("common.cancel")}
                            </AlertDialogCancel>
                            <AlertDialogAction
                                variant="destructive"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    deleteResume(resume);
                                    setShowDeleteDialog(false);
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
