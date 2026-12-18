import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocale, useTranslations } from "@/i18n/compat/client";
import {
    Dialog,
    DialogContent,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { DEFAULT_TEMPLATES } from "@/config";
import { useTemplateSnapshots } from "@/hooks/useTemplateSnapshots";
import {
    defaultComplianceModeForLocale,
    getPrioritizedTemplates,
    getTemplateI18nKey,
} from "@/lib/regionalCompliance";
import type { Translator } from "@/i18n/compat/utils";
import type { ResumeTemplate } from "@/types/template";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { buildResumeFromInput } from "@/mcp/resumeTransform";
import type { ResumeData } from "@/types/resume";
import { ChevronLeft, FilePlus, GraduationCap, Sparkles, X } from "lucide-react";

interface CreateResumeModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onCreate: (templateId: string | null) => void;
    onCreateGuidedResume?: (resume: ResumeData) => void;
}

type BlankTemplate = {
    id: null;
    isBlank: true;
    nameKey: "blankTitle";
};

type NormalTemplate = ResumeTemplate & { isBlank: false; nameKey: string };
type TemplateOption = NormalTemplate | BlankTemplate;

const toTemplateNameKey = (templateId: string) =>
    getTemplateI18nKey(templateId);

const BLANK_TEMPLATE: BlankTemplate = { id: null, isBlank: true, nameKey: "blankTitle" };
const NORMAL_TEMPLATES: NormalTemplate[] = DEFAULT_TEMPLATES.map((template) => ({
    ...template,
    isBlank: false,
    nameKey: toTemplateNameKey(template.id),
}));

const BlankTemplateThumbnail = ({ t }: { t: Translator }) => (
    <div className="w-full h-full flex flex-col items-center justify-center bg-gray-50 dark:bg-secondary/50">
        <div className="w-24 h-24 rounded-full bg-white dark:bg-secondary shadow-sm flex items-center justify-center mb-6 text-gray-400 group-hover:text-primary transition-colors">
            <FilePlus className="w-12 h-12" />
        </div>
        <span className="text-2xl font-bold text-gray-700 dark:text-foreground group-hover:text-primary transition-colors">
            {t("dashboard.resumes.createDialog.blankTitle")}
        </span>
        <p className="text-gray-500 dark:text-muted-foreground mt-4 text-base px-8 text-center leading-relaxed">
            {t("dashboard.resumes.createDialog.blankThumbnailDescription")}
        </p>
    </div>
);

const TemplateCardThumbnail = ({
    template,
    t,
    snapshotSrc,
    srcSet,
    sizes,
    placeholderSrc,
    eager = false,
}: {
    template: TemplateOption,
    t: Translator,
    snapshotSrc?: string | null,
    srcSet?: string,
    sizes?: string,
    placeholderSrc?: string | null,
    eager?: boolean,
}) => {
    if (template.isBlank) {
        return <BlankTemplateThumbnail t={t} />;
    }

    if (snapshotSrc) {
        return (
            <img
                src={snapshotSrc}
                srcSet={srcSet}
                sizes={sizes}
                alt={t(`dashboard.templates.${template.nameKey}.name`)}
                className="h-full w-full object-cover object-top"
                loading={eager ? "eager" : "lazy"}
                decoding="async"
                draggable={false}
                style={
                    placeholderSrc
                        ? {
                            backgroundImage: `url(${placeholderSrc})`,
                            backgroundSize: "cover",
                            backgroundPosition: "top",
                        }
                        : undefined
                }
            />
        );
    }

    return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-gray-50 dark:bg-secondary/50 px-4 text-center gap-2">
            {!template.isBlank && template.region && (
                <span className="rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-primary">
                    {template.region.toUpperCase()}
                </span>
            )}
            <span className="text-base font-semibold text-gray-700 dark:text-foreground">
                {t(`dashboard.templates.${template.nameKey}.name`)}
            </span>
        </div>
    );
};

export const CreateResumeModal = ({
    open,
    onOpenChange,
    onCreate,
    onCreateGuidedResume,
}: CreateResumeModalProps) => {
    const t = useTranslations();
    const locale = useLocale();
    const { snapshotMap, thumbnailMap, srcSetMap, placeholderMap } = useTemplateSnapshots(locale, open);
    const [previewTarget, setPreviewTarget] = useState<TemplateOption | null>(null);
    const [showGradWizard, setShowGradWizard] = useState(false);
    const [gradForm, setGradForm] = useState({
        name: "",
        targetRole: "",
        school: "",
        major: "",
        gradYear: "2026",
        projectTitle: "",
        projectImpact: "",
        activityRole: "",
        activityImpact: "",
        skills: "",
    });

    const handleBuildGradResume = () => {
        const defaultName = t("dashboard.resumes.createDialog.gradNamePlaceholder");
        const defaultRole = t("dashboard.resumes.createDialog.gradRolePlaceholder");
        const fallbackGradLabel = t("dashboard.resumes.createDialog.gradTitle");
        const resume = buildResumeFromInput({
            title: gradForm.targetRole.trim()
                ? `${gradForm.name.trim() || fallbackGradLabel} - ${gradForm.targetRole.trim()}`
                : `${gradForm.name.trim() || fallbackGradLabel}`,
            locale,
            templateId: "jakes-latex",
            basic: {
                name: gradForm.name.trim() || defaultName,
                title: gradForm.targetRole.trim() || defaultRole,
            },
            education: gradForm.school.trim()
                ? [
                    {
                        school: gradForm.school.trim(),
                        major: gradForm.major.trim(),
                        degree: t("dashboard.resumes.createDialog.gradDefaultDegree"),
                        endDate: gradForm.gradYear.trim(),
                    },
                ]
                : [],
            projects: gradForm.projectTitle.trim()
                ? [
                    {
                        name: gradForm.projectTitle.trim(),
                        role: t("dashboard.resumes.createDialog.gradDefaultProjectRole"),
                        description: gradForm.projectImpact
                            .split(/\r?\n/)
                            .map((l) => l.trim())
                            .filter(Boolean),
                    },
                ]
                : [],
            experience: gradForm.activityRole.trim()
                ? [
                    {
                        company: t("dashboard.resumes.createDialog.gradDefaultActivityCompany"),
                        position: gradForm.activityRole.trim(),
                        details: gradForm.activityImpact
                            .split(/\r?\n/)
                            .map((l) => l.trim())
                            .filter(Boolean),
                    },
                ]
                : [],
            skills: gradForm.skills
                .split(/[\n,]+/)
                .map((s) => s.trim())
                .filter(Boolean),
        });
        setShowGradWizard(false);
        onCreateGuidedResume?.(resume);
    };

    const orderedTemplates = useMemo(() => {
        const mode = defaultComplianceModeForLocale(locale);
        return getPrioritizedTemplates(DEFAULT_TEMPLATES, mode).map((template) => ({
            ...template,
            isBlank: false as const,
            nameKey: toTemplateNameKey(template.id),
        }));
    }, [locale]);

    const handleCreate = (template: TemplateOption) => {
        onCreate(template.id);
        setPreviewTarget(null);
    };

    // Close preview when dialog closes
    useEffect(() => {
        if (!open) {
            const timeoutId = window.setTimeout(() => setPreviewTarget(null), 300);
            return () => window.clearTimeout(timeoutId);
        }
    }, [open]);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent hideClose className="max-w-[1100px] w-[95vw] h-[90vh] sm:h-[85vh] p-0 overflow-hidden bg-white/95 dark:bg-popover backdrop-blur-2xl border-white/20 dark:border-border shadow-2xl rounded-[2rem] flex flex-col">
                {/* We keep an empty DialogTitle to satisfy accessibility requirements without taking up space */}
                <DialogTitle className="sr-only">{t("dashboard.resumes.createDialog.title")}</DialogTitle>

                <div className="relative w-full h-full min-h-0 flex flex-col">
                    {/* HEADER BAR */}
                    <div className="flex-none px-8 py-6 flex items-center justify-between z-10">
                        <div className="text-3xl font-extrabold tracking-tight text-foreground flex items-center">
                            {t("dashboard.resumes.createDialog.title")}
                        </div>
                        <button
                            type="button"
                            onClick={() => onOpenChange(false)}
                            aria-label={t("common.cancel")}
                            className="p-2 -mr-2 rounded-full hover:bg-gray-100 dark:hover:bg-secondary transition-colors"
                        >
                            <X className="w-6 h-6 text-gray-400" />
                        </button>
                    </div>

                    <div className="flex-1 min-h-0 relative w-full">
                        <ScrollArea className="h-full w-full">
                            <div className="px-8 pb-10 max-w-7xl mx-auto space-y-7">
                                {/* SECTION 1: BLANK TEMPLATE */}
                                <section>
                                    <div className="flex items-center mb-3">
                                        <h4 className="text-base sm:text-lg font-bold text-gray-900 dark:text-foreground">
                                            {t("dashboard.resumes.createDialog.startFromBlank")}
                                        </h4>
                                        <div className="h-px bg-gray-200 dark:bg-secondary flex-1 ml-4" />
                                    </div>
                                    <motion.div
                                        layoutId={`card-container-blank`}
                                        onClick={() => handleCreate(BLANK_TEMPLATE)}
                                        className="group cursor-pointer rounded-xl sm:rounded-2xl border border-gray-200/60 dark:border-border/60 shadow-sm bg-gray-50/50 dark:bg-card/50 hover:bg-white dark:hover:bg-card hover:border-primary/50 dark:hover:border-primary/50 transition-colors p-3.5 sm:p-4 flex items-center gap-4"
                                    >
                                        {/* Small visual icon area */}
                                        <motion.div
                                            layoutId={`card-image-blank`}
                                            className="h-11 w-11 sm:h-12 sm:w-12 flex-shrink-0 rounded-xl bg-white dark:bg-secondary shadow-inner flex items-center justify-center border border-gray-100 dark:border-input"
                                        >
                                            <FilePlus className="w-5 h-5 sm:w-6 sm:h-6 text-gray-400 group-hover:text-primary transition-colors" />
                                        </motion.div>

                                        <div className="flex-1 text-left min-w-0">
                                            <motion.div layoutId={`card-title-blank`} className="inline-block">
                                                <h5 className="text-base font-bold text-gray-900 dark:text-foreground mb-0.5 group-hover:text-primary transition-colors">
                                                    {t("dashboard.resumes.createDialog.blankTitle")}
                                                </h5>
                                            </motion.div>
                                            <p className="text-gray-500 dark:text-muted-foreground text-xs sm:text-sm line-clamp-1 leading-normal">
                                                {t("dashboard.resumes.createDialog.blankCardDescription")}
                                            </p>
                                        </div>

                                        <div className="flex text-primary font-medium items-center text-xs sm:text-sm shrink-0">
                                            {t("dashboard.resumes.createDialog.createNow")} <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 ml-1 rotate-180" />
                                        </div>
                                    </motion.div>

                                    {onCreateGuidedResume && (
                                        <div
                                            onClick={() => setShowGradWizard((v) => !v)}
                                            className="mt-3 group cursor-pointer rounded-xl sm:rounded-2xl border border-primary/30 bg-primary/[0.03] hover:bg-primary/[0.06] transition-colors p-3.5 sm:p-4 flex items-center gap-4"
                                        >
                                            <div className="h-11 w-11 sm:h-12 sm:w-12 flex-shrink-0 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                                                <GraduationCap className="w-5 h-5 sm:w-6 sm:h-6" />
                                            </div>
                                            <div className="flex-1 text-left min-w-0">
                                                <h5 className="text-base font-bold text-foreground mb-0.5">
                                                    {t("dashboard.resumes.createDialog.gradWizardTitle")}
                                                </h5>
                                                <p className="text-muted-foreground text-xs sm:text-sm line-clamp-1">
                                                    {t("dashboard.resumes.createDialog.gradWizardDesc")}
                                                </p>
                                            </div>
                                            <div className="flex text-primary font-medium items-center text-xs sm:text-sm shrink-0">
                                                {t("dashboard.resumes.createDialog.gradWizardCta")}
                                            </div>
                                        </div>
                                    )}

                                    {showGradWizard && onCreateGuidedResume && (
                                        <div className="mt-3 rounded-2xl border border-border bg-card p-5 space-y-4">
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                <div className="space-y-1">
                                                    <Label className="text-xs">{t("workbench.basicPanel.basicFields.name")}</Label>
                                                    <Input
                                                        value={gradForm.name}
                                                        onChange={(e) => setGradForm((p) => ({ ...p, name: e.target.value }))}
                                                        placeholder={t("dashboard.resumes.createDialog.gradNamePlaceholder")}
                                                    />
                                                </div>
                                                <div className="space-y-1">
                                                    <Label className="text-xs">{t("workbench.basicPanel.basicFields.title")}</Label>
                                                    <Input
                                                        value={gradForm.targetRole}
                                                        onChange={(e) => setGradForm((p) => ({ ...p, targetRole: e.target.value }))}
                                                        placeholder={t("dashboard.resumes.createDialog.gradRolePlaceholder")}
                                                    />
                                                </div>
                                                <div className="space-y-1">
                                                    <Label className="text-xs">{t("dashboard.resumes.createDialog.gradSchool")}</Label>
                                                    <Input
                                                        value={gradForm.school}
                                                        onChange={(e) => setGradForm((p) => ({ ...p, school: e.target.value }))}
                                                        placeholder={t("dashboard.resumes.createDialog.gradSchoolPlaceholder")}
                                                    />
                                                </div>
                                                <div className="space-y-1">
                                                    <Label className="text-xs">{t("dashboard.resumes.createDialog.gradMajor")}</Label>
                                                    <Input
                                                        value={gradForm.major}
                                                        onChange={(e) => setGradForm((p) => ({ ...p, major: e.target.value }))}
                                                        placeholder={t("dashboard.resumes.createDialog.gradMajorPlaceholder")}
                                                    />
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                <div className="space-y-1">
                                                    <Label className="text-xs">{t("dashboard.resumes.createDialog.gradProject")}</Label>
                                                    <Input
                                                        value={gradForm.projectTitle}
                                                        onChange={(e) => setGradForm((p) => ({ ...p, projectTitle: e.target.value }))}
                                                        placeholder={t("dashboard.resumes.createDialog.gradProjectPlaceholder")}
                                                    />
                                                    <Textarea
                                                        rows={2}
                                                        value={gradForm.projectImpact}
                                                        onChange={(e) => setGradForm((p) => ({ ...p, projectImpact: e.target.value }))}
                                                        placeholder={t("dashboard.resumes.createDialog.gradProjectImpactPlaceholder")}
                                                        className="text-xs"
                                                    />
                                                </div>
                                                <div className="space-y-1">
                                                    <Label className="text-xs">{t("dashboard.resumes.createDialog.gradActivity")}</Label>
                                                    <Input
                                                        value={gradForm.activityRole}
                                                        onChange={(e) => setGradForm((p) => ({ ...p, activityRole: e.target.value }))}
                                                        placeholder={t("dashboard.resumes.createDialog.gradActivityPlaceholder")}
                                                    />
                                                    <Textarea
                                                        rows={2}
                                                        value={gradForm.activityImpact}
                                                        onChange={(e) => setGradForm((p) => ({ ...p, activityImpact: e.target.value }))}
                                                        placeholder={t("dashboard.resumes.createDialog.gradActivityImpactPlaceholder")}
                                                        className="text-xs"
                                                    />
                                                </div>
                                            </div>
                                            <div className="space-y-1">
                                                <Label className="text-xs">{t("dashboard.resumes.createDialog.gradSkills")}</Label>
                                                <Input
                                                    value={gradForm.skills}
                                                    onChange={(e) => setGradForm((p) => ({ ...p, skills: e.target.value }))}
                                                    placeholder={t("dashboard.resumes.createDialog.gradSkillsPlaceholder")}
                                                />
                                            </div>
                                            <div className="flex justify-end gap-2">
                                                <Button type="button" variant="outline" size="sm" onClick={() => setShowGradWizard(false)}>
                                                    {t("common.cancel")}
                                                </Button>
                                                <Button type="button" size="sm" onClick={handleBuildGradResume}>
                                                    {t("dashboard.resumes.createDialog.gradBuildAction")}
                                                </Button>
                                            </div>
                                        </div>
                                    )}
                                </section>

                                {/* SECTION 2: NORMAL TEMPLATES */}
                                <section>
                                    <div className="flex items-center mb-4">
                                        <h4 className="text-base sm:text-lg font-bold text-gray-900 dark:text-foreground">
                                            {t("dashboard.resumes.createDialog.startFromTemplate")}
                                        </h4>
                                        <div className="h-px bg-gray-200 dark:bg-secondary flex-1 ml-4" />
                                    </div>
                                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6 sm:gap-8 hover:!shadow-none">
                                        {orderedTemplates.map((template, index) => {
                                            const templateName = t(`dashboard.templates.${template.nameKey}.name`);

                                            return (
                                                <motion.div
                                                    key={template.id}
                                                    layoutId={`card-container-${template.id}`}
                                                    onClick={() => setPreviewTarget(template)}
                                                    className="group cursor-pointer flex flex-col"
                                                >
                                                    {/* The Thumbnail Card */}
                                                    <motion.div
                                                        layoutId={`card-image-${template.id}`}
                                                        className="aspect-[210/297] rounded-2xl overflow-hidden border border-gray-200/60 dark:border-border/60 shadow-sm transition-all duration-300 group-hover:shadow-xl group-hover:border-primary/50 dark:group-hover:border-primary/50 bg-white dark:bg-card relative"
                                                    >
                                                        <TemplateCardThumbnail
                                                            template={template}
                                                            t={t}
                                                            snapshotSrc={thumbnailMap[template.id] || snapshotMap[template.id]}
                                                            srcSet={srcSetMap[template.id]}
                                                            sizes="(max-width: 640px) 44vw, (max-width: 1024px) 28vw, 200px"
                                                            placeholderSrc={placeholderMap[template.id]}
                                                            eager={index < 5}
                                                        />
                                                        {!template.isBlank && template.region && (
                                                            <span className="absolute top-2.5 right-2.5 z-10 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                                                                {template.region.toUpperCase()}
                                                            </span>
                                                        )}
                                                        <div className="absolute inset-0 ring-1 ring-inset ring-black/5 dark:ring-white/5 rounded-2xl pointer-events-none" />
                                                        <div className="absolute inset-0 bg-gradient-to-t from-gray-900/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                                                    </motion.div>

                                                    {/* Minimalist Title below */}
                                                    <motion.div
                                                        layoutId={`card-title-${template.id}`}
                                                        className="mt-4 flex items-center justify-center"
                                                    >
                                                        <span className="text-[15px] font-semibold text-gray-700 dark:text-foreground group-hover:text-primary transition-colors">
                                                            {templateName}
                                                        </span>
                                                    </motion.div>
                                                </motion.div>
                                            )
                                        })}
                                    </div>
                                </section>
                            </div>
                        </ScrollArea>
                    </div>

                    {/* OVERLAY LARGE PREVIEW (Shared Layout Animation) */}
                    <AnimatePresence>
                        {previewTarget && (
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.3, ease: "easeInOut" }}
                                className="fixed inset-0 z-50 bg-white dark:bg-popover flex flex-col sm:flex-row overflow-hidden rounded-[2rem]"
                            >
                                {/* Left: Huge Preview Area */}
                                <div className="flex-1 relative bg-gray-50 dark:bg-background flex flex-col items-center justify-center p-8 sm:p-12 h-full overflow-hidden">
                                    <div className="p-6 flex justify-start w-full absolute top-0 left-0 z-20">
                                        <button
                                            type="button"
                                            onClick={() => setPreviewTarget(null)}
                                            className="rounded-full p-2 hover:bg-white/80 dark:hover:bg-secondary/80 transition-colors"
                                            aria-label={t("dashboard.resumes.createDialog.backToGrid")}
                                        >
                                            <ChevronLeft className="w-5 h-5 text-gray-500 hover:text-primary dark:text-muted-foreground" />
                                        </button>
                                    </div>

                                    <motion.div
                                        layoutId={`card-container-${previewTarget.id || 'blank'}`}
                                        className="w-full flex-1 flex flex-col items-center justify-center p-2 min-h-0"
                                    >
                                        <motion.div
                                            layoutId={`card-image-${previewTarget.id || 'blank'}`}
                                            className="aspect-[210/297] rounded-xl overflow-hidden shadow-2xl shadow-black/10 dark:shadow-black/40 ring-1 ring-black/5 dark:ring-white/10 bg-white"
                                            style={{
                                                maxHeight: "100%",
                                                maxWidth: "100%",
                                                height: "100%",
                                                width: "auto"
                                            }}
                                        >
                                            <TemplateCardThumbnail
                                                template={previewTarget}
                                                t={t}
                                                snapshotSrc={previewTarget.isBlank ? null : snapshotMap[previewTarget.id]}
                                                placeholderSrc={previewTarget.isBlank ? null : placeholderMap[previewTarget.id]}
                                                eager
                                            />
                                        </motion.div>
                                    </motion.div>
                                </div>

                                {/* Right: Info Sidebar */}
                                <div className="w-full sm:w-[400px] bg-white dark:bg-popover border-l border-gray-100 dark:border-border flex flex-col h-full shadow-[-10px_0_30px_-15px_rgba(0,0,0,0.05)] relative z-10">
                                    <div className="flex-1 p-10 flex flex-col justify-center">
                                        <motion.div
                                            layoutId={`card-title-${previewTarget.id || 'blank'}`}
                                            className="inline-block"
                                        >
                                            <h3 className="text-4xl font-black tracking-tight text-gray-900 dark:text-foreground mb-4">
                                                {previewTarget.isBlank
                                                    ? t("dashboard.resumes.createDialog.blankTitle")
                                                    : t(`dashboard.templates.${previewTarget.nameKey}.name`)}
                                            </h3>
                                        </motion.div>

                                        <div className="w-12 h-1.5 bg-primary rounded-full mb-6" />

                                        <p className="text-gray-600 dark:text-muted-foreground text-lg leading-relaxed mb-10 font-medium">
                                            {previewTarget.isBlank
                                                ? t("dashboard.resumes.createDialog.blankPreviewDescription")
                                                : t(`dashboard.templates.${previewTarget.nameKey}.description`)}
                                        </p>

                                        <div className="space-y-4">
                                            <Button
                                                size="lg"
                                                className="w-full h-14 text-lg font-bold rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/25 transition-colors"
                                                onClick={() => handleCreate(previewTarget)}
                                            >
                                                {t("dashboard.resumes.createDialog.useThisTemplate")}
                                                <Sparkles className="w-5 h-5 ml-2 opacity-70" />
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </DialogContent>
        </Dialog>
    );
};
