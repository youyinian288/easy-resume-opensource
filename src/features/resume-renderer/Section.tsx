import { memo } from "react";
import type { GlobalSettings, MenuSection, ResumeData } from "@/types/resume";
import { useLocale } from "@/i18n/LocaleProvider";
import { normalizeRichTextContent } from "@/shared/utils/richTextHtml";
import { readEntries, type ResumeEntry } from "./entries";
import PublicationsSection from "./PublicationsSection";
import CertificatesSection from "./CertificatesSection";
import SectionWrapper from "./SectionWrapper";
import SectionLogo from "./SectionLogo";
import Profile from "./Profile";

function RichContent({ value }: { value?: string }) {
  return <div className="resume-rich" dangerouslySetInnerHTML={{ __html: normalizeRichTextContent(value) }} />;
}

function Entry({ item, settings, project }: { item: ResumeEntry; settings: GlobalSettings; project: boolean }) {
  const centered = settings.centerSubtitle;
  const link = item.link && (
    <a className="underline" href={item.link.href} title={item.link.title} target="_blank" rel="noopener noreferrer">{item.link.label}</a>
  );
  return (
    <article className="resume-entry">
      <div className="resume-entry-head" data-flexible={!!settings.flexibleHeaderLayout}>
        <SectionLogo src={item.logo} config={item.logoConfig} size={settings.subheaderSize ?? 16} />
        <h4>{item.title}</h4>
        {centered && <div className="resume-inline-subtitle">{item.subtitle}</div>}
        {project && !centered && <div className="resume-inline-link">{link}</div>}
        <span className="resume-entry-date">{item.date}</span>
      </div>
      {!centered && item.subtitle && <div className="resume-subtitle">{item.subtitle}</div>}
      {centered && link}
      {item.description && <RichContent value={item.description} />}
    </article>
  );
}

interface SectionProps {
  section: MenuSection;
  data: ResumeData;
  layout: string;
}

function Section({ section, data, layout }: SectionProps) {
  const locale = useLocale();
  const settings = data.globalSettings ?? {};
  const id = section.id;
  const heading = <h3 className="resume-heading">{section.title}</h3>;
  if (id === "basic") return <Profile basic={data.basic} settings={settings} layout={layout} />;
  if (id === "publications") {
    return <PublicationsSection publications={data.publications} globalSettings={settings}>{heading}</PublicationsSection>;
  }

  let body;
  switch (id) {
    case "certificates":
      body = <CertificatesSection certificates={data.certificates} />;
      break;
    case "skills":
    case "selfEvaluation":
      body = <RichContent value={id === "skills" ? data.skillContent : data.selfEvaluationContent} />;
      break;
    default: {
      const items = readEntries(data, id, locale);
      if (!items) return null;
      body = items.map(item => <Entry key={item.id} item={item} settings={settings} project={id === "projects"} />);
    }
  }
  return <SectionWrapper sectionId={id} className="resume-section">{heading}{body}</SectionWrapper>;
}

export default memo(Section);
