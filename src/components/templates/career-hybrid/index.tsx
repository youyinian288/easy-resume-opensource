import React from "react";
import { ResumeData, type GlobalSettings } from "@/types/resume";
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

const HybridSectionTitle: React.FC<{
  type: string;
  title?: string;
  globalSettings?: GlobalSettings;
}> = ({ type, title, globalSettings }) => {
  const templateContext = useTemplateContext();
  const renderTitle =
    type === "custom"
      ? title
      : templateContext?.menuSections?.find((s) => s.id === type)?.title ?? title ?? type;
  const accent = globalSettings?.themeColor || "#0F766E";
  return (
    <div
      data-section-heading
      className="flex items-center gap-2 mb-2.5 pb-1 border-b"
      style={{ borderColor: `${accent}33` }}
    >
      <span
        className="inline-block w-1.5 h-4 rounded-sm shrink-0"
        style={{ backgroundColor: accent }}
      />
      <span
        className="font-semibold tracking-wide uppercase"
        style={{
          fontSize: `${globalSettings?.headerSize || 15}px`,
          color: accent,
        }}
      >
        {renderTitle}
      </span>
    </div>
  );
};

interface Props {
  data: ResumeData;
  template: ResumeTemplate;
}

const CareerHybridTemplate: React.FC<Props> = ({ data, template }) => {
  const orderedSections = React.useMemo(
    () =>
      data.menuSections
        .filter((s) => s.enabled)
        .sort((a, b) => a.order - b.order),
    [data.menuSections]
  );

  const renderSection = (sectionId: string) => {
    switch (sectionId) {
      case "basic":
        return (
          <BaseInfo
            basic={data.basic}
            globalSettings={data.globalSettings}
            template={template}
          />
        );
      case "selfEvaluation":
        return (
          <div className="rounded-md bg-slate-50/80 border border-slate-200/80 px-4 py-2.5 mt-3">
            <SelfEvaluationSection
              content={data.selfEvaluationContent}
              globalSettings={{ ...data.globalSettings, sectionSpacing: 0 }}
            />
          </div>
        );
      case "skills":
        return (
          <div className="rounded-md border border-slate-200/70 px-4 py-2.5 mt-3">
            <SkillSection
              skill={data.skillContent}
              languages={data.languages}
              globalSettings={{ ...data.globalSettings, sectionSpacing: 0 }}
            />
          </div>
        );
      case "projects":
        return (
          <ProjectSection
            projects={data.projects}
            globalSettings={data.globalSettings}
          />
        );
      case "experience":
        return (
          <ExperienceSection
            experiences={data.experience}
            globalSettings={data.globalSettings}
          />
        );
      case "education":
        return (
          <EducationSection
            education={data.education}
            globalSettings={data.globalSettings}
          />
        );
      case "publications":
        return (
          <PublicationsSection
            publications={data.publications}
            globalSettings={data.globalSettings}
          >
            <HybridSectionTitle
              type="publications"
              globalSettings={data.globalSettings}
            />
          </PublicationsSection>
        );
      case "certificates":
        return (
          <SectionWrapper
            sectionId="certificates"
            style={{ marginTop: `${data.globalSettings?.sectionSpacing ?? 16}px` }}
          >
            <HybridSectionTitle
              type="certificates"
              globalSettings={data.globalSettings}
            />
            <CertificatesSection certificates={data.certificates} />
          </SectionWrapper>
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
              globalSettings={data.globalSettings}
            />
          );
        }
        return null;
    }
  };

  return (
    <SectionTitleProvider component={HybridSectionTitle}>
      <div
        className="flex flex-col w-full min-h-screen"
        style={{
          backgroundColor: template.colorScheme.background,
          color: template.colorScheme.text,
        }}
      >
        {orderedSections.map((section) => (
          <div key={section.id}>{renderSection(section.id)}</div>
        ))}
      </div>
    </SectionTitleProvider>
  );
};

export default React.memo(CareerHybridTemplate);
