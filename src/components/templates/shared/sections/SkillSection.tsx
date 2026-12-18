import { memo } from "react";
import { motion } from "framer-motion";
import { useLocale, useTranslations } from "@/i18n/compat/client";
import { useSectionTitle } from "../../TemplateContext";
import SectionWrapper from "../SectionWrapper";
import type { GlobalSettings, LanguageSkill } from "@/types/resume";
import { formatCefrLevelLabel } from "@/lib/regionalCompliance";
import { normalizeRichTextContent } from "@/lib/richText";

interface SkillSectionProps {
    skill?: string;
    languages?: LanguageSkill[];
    globalSettings?: GlobalSettings;
    showTitle?: boolean;
}

const SkillSection = ({ skill, languages, globalSettings, showTitle = true }: SkillSectionProps) => {
    const SectionTitle = useSectionTitle();
    const locale = useLocale();
    const t = useTranslations("workbench.basicPanel.languages");
    const visibleLanguages = (languages ?? []).filter(
        (lang) => lang.visible !== false && lang.name.trim()
    );
    return (
        <SectionWrapper sectionId="skills" style={{ marginTop: `${globalSettings?.sectionSpacing ?? 24}px` }}>
            <SectionTitle type="skills" globalSettings={globalSettings} showTitle={showTitle} />
            <motion.div style={{ marginTop: `${globalSettings?.paragraphSpacing}px` }}>
                <motion.div className="text-baseFont" layout="position"
                    style={{ fontSize: `${globalSettings?.baseFontSize || 14}px`, lineHeight: globalSettings?.lineHeight || 1.6 }}
                    dangerouslySetInnerHTML={{ __html: normalizeRichTextContent(skill) }}
                />
                {visibleLanguages.length > 0 && (
                    <div
                        className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-baseFont"
                        style={{ fontSize: `${globalSettings?.baseFontSize || 14}px`, lineHeight: globalSettings?.lineHeight || 1.6 }}
                    >
                        <span className="font-semibold">{t("sectionLabel")}:</span>
                        <span>
                            {visibleLanguages
                                .map((lang) => {
                                    const level = formatCefrLevelLabel(lang.level, locale);
                                    const detail = [level, lang.note?.trim()].filter(Boolean).join(" – ");
                                    return detail ? `${lang.name} (${detail})` : lang.name;
                                })
                                .join(" · ")}
                        </span>
                    </div>
                )}
            </motion.div>
        </SectionWrapper>
    );
};

export default memo(SkillSection);
