import React from "react";
import { motion } from "framer-motion";
import { photoImageSource } from "@/utils/imageUtils";
import { getResumeIcon } from "../../shared/resumeIcons";
import { cn } from "@/lib/utils";
import { BasicInfo, getBorderRadiusValue, GlobalSettings } from "@/types/resume";
import { ResumeTemplate } from "@/types/template";
import SectionWrapper from "../../shared/SectionWrapper";
import { useTranslations, useLocale } from "@/i18n/compat/client";
import GithubContribution from "@/components/shared/GithubContribution";
import { getClassicContacts } from "@/lib/classicContacts";
import { resolveComplianceMode } from "@/lib/regionalCompliance";

interface BaseInfoProps {
    basic: BasicInfo | undefined;
    globalSettings: GlobalSettings | undefined;
    template?: ResumeTemplate;
}

const BaseInfo = ({ basic = {} as BasicInfo, globalSettings, template }: BaseInfoProps) => {
    const t = useTranslations("workbench");
    const locale = useLocale();
    const useIconMode = globalSettings?.useIconMode ?? false;
    const layout = basic?.layout || "left";

    const getIcon = (iconName: string | undefined) => {
        const IconComponent = getResumeIcon(iconName);
        return IconComponent ? (
            <span className="inline-flex h-[1.5em] shrink-0 items-center">
                <IconComponent className="h-4 w-4 shrink-0" />
            </span>
        ) : null;
    };

    const complianceMode = resolveComplianceMode(
        { basic, globalSettings: globalSettings ?? {}, templateId: template?.id },
        locale
    );
    const allFields = getClassicContacts(
        basic,
        locale,
        globalSettings?.dateFormat,
        key => t(`basicPanel.basicFields.${key}`),
        complianceMode
    );

    const nameField = basic.fieldOrder?.find((f) => f.key === "name") || { key: "name", label: t("basicPanel.basicFields.name"), visible: true };
    const titleField = basic.fieldOrder?.find((f) => f.key === "title") || { key: "title", label: t("basicPanel.basicFields.title"), visible: true };

    const PhotoComponent = complianceMode !== "us-ats" && basic.photo && basic.photoConfig?.visible && (
        <motion.div layout="position">
            <div style={{ width: `${basic.photoConfig?.width || 100}px`, height: `${basic.photoConfig?.height || 100}px`, borderRadius: getBorderRadiusValue(basic.photoConfig || { borderRadius: "none", customBorderRadius: 0 }), overflow: "hidden" }}>
                <img src={photoImageSource(basic.photo)} alt={`${basic.name}'s photo`} decoding="async" className="w-full h-full object-cover" />
            </div>
        </motion.div>
    );

    const layoutStyles = {
        left: { container: "flex items-center justify-between gap-6", leftContent: "flex items-center gap-6 shrink-0 min-w-0 max-w-[42%]", fields: "grid flex-1 min-w-0 grid-cols-2 gap-x-6 gap-y-2 justify-start", nameTitle: "text-left min-w-0 max-w-[16rem] flex-1" },
        right: { container: "flex items-center justify-between gap-6 flex-row-reverse", leftContent: "flex flex-row-reverse justify-start items-center gap-6 shrink-0 min-w-0 max-w-[42%]", fields: "grid flex-1 min-w-0 grid-cols-2 gap-x-6 gap-y-2 justify-start", nameTitle: "text-right min-w-0 max-w-[16rem] flex-1" },
        center: { container: "flex flex-col items-center gap-3", leftContent: "flex flex-col items-center gap-4", fields: "w-full flex justify-center items-center flex-wrap gap-3", nameTitle: "text-center min-w-0 max-w-full" },
    };

    const styles = layoutStyles[layout as keyof typeof layoutStyles] || layoutStyles.left;

    return (
        <SectionWrapper sectionId="basic">
            <div className={styles.container}>
                <div className={styles.leftContent}>
                    {PhotoComponent}
                    <div className={cn("flex flex-col", styles.nameTitle)}>
                        {nameField.visible !== false && basic[nameField.key] && (
                            <motion.h1 layout="position" className="font-bold whitespace-normal break-normal [overflow-wrap:normal]" style={{ fontSize: "30px" }}>{basic[nameField.key] as string}</motion.h1>
                        )}
                        {titleField.visible !== false && basic[titleField.key] && (
                            <motion.h2 layout="position" className="whitespace-normal break-normal [overflow-wrap:normal]" style={{ fontSize: "18px" }}>{basic[titleField.key] as string}</motion.h2>
                        )}
                    </div>
                </div>
                <motion.div layout="position" className={styles.fields} style={{ fontSize: `${globalSettings?.baseFontSize || 14}px`, lineHeight: 1.5, color: "rgb(75, 85, 99)", maxWidth: layout === "center" ? "none" : "600px" }}>
                    {allFields.map((item) => (
                        <motion.div key={item.key} className={cn("flex min-w-0 items-start text-baseFont", useIconMode ? "gap-1" : "gap-2")}>
                            {useIconMode ? getIcon(item.icon) : item.label && <span className="shrink-0">{item.label}:</span>}
                            {item.href ? (
                                <a href={item.href} target={item.key === "email" || item.key === "phone" ? undefined : "_blank"} rel={item.key === "email" || item.key === "phone" ? undefined : "noopener noreferrer"}
                                    className={cn("min-w-0 [overflow-wrap:anywhere]", item.key === "email" ? (basic.emailUnderline ? "underline" : "no-underline") : item.displayLabel ? "underline" : "no-underline hover:underline")}>
                                    {item.value}
                                </a>
                            ) : <span className="min-w-0 [overflow-wrap:anywhere]">{item.value}</span>}
                        </motion.div>
                    ))}
                </motion.div>
            </div>
            {basic.githubContributionsVisible && (
                <GithubContribution className="mt-2" githubKey={basic.githubKey} username={basic.githubUseName} />
            )}
        </SectionWrapper>
    );
};

export default React.memo(BaseInfo);
