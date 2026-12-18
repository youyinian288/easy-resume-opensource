import React from "react";
import { ResumeData } from "@/types/resume";
import { ResumeTemplate } from "@/types/template";
import { SectionTitleProvider, useTemplateContext } from "../TemplateContext";
import BaseInfo from "../classic/sections/BaseInfo";
import ExperienceSection from "../shared/sections/ExperienceSection";
import EducationSection from "../shared/sections/EducationSection";
import ProjectSection from "../shared/sections/ProjectSection";
import SkillSection from "../shared/sections/SkillSection";
import SelfEvaluationSection from "../shared/sections/SelfEvaluationSection";
import CustomSection from "../shared/sections/CustomSection";
import PublicationsSection from "../shared/PublicationsSection";
import CertificatesSection from "../shared/CertificatesSection";
import SectionWrapper from "../shared/SectionWrapper";
import type { GlobalSettings } from "@/types/resume";

const LatexSectionTitle: React.FC<{
  type: string;
  title?: string;
  globalSettings?: GlobalSettings;
}> = ({ type, title, globalSettings }) => {
  const templateContext = useTemplateContext();
  const renderTitle =
    type === "custom"
      ? title
      : templateContext?.menuSections?.find((s) => s.id === type)?.title ?? title ?? type;
  return (
    <div
      data-section-heading
      className="w-full border-b border-neutral-900 pb-0.5 mb-2 uppercase tracking-[0.08em] font-semibold"
      style={{
        fontSize: `${Math.max(12, (globalSettings?.headerSize || 15) - 1)}px`,
        color: globalSettings?.themeColor || "#111827",
        borderColor: globalSettings?.themeColor || "#111827",
      }}
    >
      {renderTitle}
    </div>
  );
};

interface Props {
  data: ResumeData;
  template: ResumeTemplate;
}

const JakesLatexTemplate: React.FC<Props> = ({ data, template }) => {
  const effectiveSettings = React.useMemo(
    () => ({
      ...data.globalSettings,
      useIconMode: false,
      fontFamily:
        data.globalSettings?.fontFamily ||
        '"Computer Modern", "Latin Modern Roman", "Times New Roman", Georgia, "Source Han Serif SC", "Noto Serif SC", serif',
    }),
    [data.globalSettings]
  );

  const effectiveBasic = React.useMemo(
    () => ({
      ...data.basic,
      layout: "center" as const,
      photoConfig: {
        ...data.basic.photoConfig,
        visible: false,
      },
    }),
    [data.basic]
  );

  const enabledSections = React.useMemo(
    () => data.menuSections.filter((s) => s.enabled).sort((a, b) => a.order - b.order),
    [data.menuSections]
  );

  const renderSection = (sectionId: string) => {
    switch (sectionId) {
      case "basic":
        return (
          <BaseInfo
            basic={effectiveBasic}
            globalSettings={effectiveSettings}
            template={template}
          />
        );
      case "experience":
        return (
          <ExperienceSection
            experiences={data.experience}
            globalSettings={effectiveSettings}
          />
        );
      case "education":
        return (
          <EducationSection
            education={data.education}
            globalSettings={effectiveSettings}
          />
        );
      case "skills":
        return (
          <SkillSection
            skill={data.skillContent}
            languages={data.languages}
            globalSettings={effectiveSettings}
          />
        );
      case "projects":
        return (
          <ProjectSection
            projects={data.projects}
            globalSettings={effectiveSettings}
          />
        );
      case "publications":
        return (
          <PublicationsSection
            publications={data.publications}
            globalSettings={effectiveSettings}
          >
            <LatexSectionTitle type="publications" globalSettings={effectiveSettings} />
          </PublicationsSection>
        );
      case "certificates":
        return (
          <SectionWrapper
            sectionId="certificates"
            style={{ marginTop: `${effectiveSettings.sectionSpacing ?? 14}px` }}
          >
            <LatexSectionTitle type="certificates" globalSettings={effectiveSettings} />
            <CertificatesSection certificates={data.certificates} />
          </SectionWrapper>
        );
      case "selfEvaluation":
        return (
          <SelfEvaluationSection
            content={data.selfEvaluationContent}
            globalSettings={effectiveSettings}
          />
        );
      default:
        if (sectionId in data.customData) {
          const sectionTitle =
            data.menuSections.find((s) => s.id === sectionId)?.title || sectionId;
          return (
            <CustomSection
              title={sectionTitle}
              sectionId={sectionId}
              items={data.customData[sectionId]}
              globalSettings={effectiveSettings}
            />
          );
        }
        return null;
    }
  };

  return (
    <SectionTitleProvider component={LatexSectionTitle}>
      <div
        className="flex flex-col w-full min-h-screen"
        style={{
          backgroundColor: template.colorScheme.background,
          color: template.colorScheme.text,
          fontFamily: effectiveSettings.fontFamily,
        }}
      >
        {enabledSections.map((section) => (
          <div key={section.id}>{renderSection(section.id)}</div>
        ))}
      </div>
    </SectionTitleProvider>
  );
};

export default React.memo(JakesLatexTemplate);
