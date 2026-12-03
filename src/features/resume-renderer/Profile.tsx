import { memo } from "react";
import type { BasicInfo, GlobalSettings } from "@/types/resume";
import { getBorderRadiusValue } from "@/types/resume";
import { getClassicContacts } from "@/lib/classicContacts";
import { useLocale, useTranslations } from "@/i18n/LocaleProvider";
import { photoImageSource } from "@/services/imageCodec";
import GithubContribution from "@/features/common/GithubHeatmapCard";
import SectionWrapper from "./SectionWrapper";
import { getResumeIcon } from "./resumeIcons";
import EditorialProfile from "./EditorialProfile";
import SwissProfile from "./SwissProfile";

interface ProfileProps {
  basic: BasicInfo;
  settings: GlobalSettings;
  layout: string;
}

function Profile({ basic, settings, layout }: ProfileProps) {
  const locale = useLocale();
  const t = useTranslations("workbench.basicPanel.basicFields");
  if (layout === "editorial") return <EditorialProfile basic={basic} globalSettings={settings} />;
  if (layout === "swiss") return <SwissProfile basic={basic} globalSettings={settings} />;

  const alignment = basic.layout ?? "left";
  const contacts = getClassicContacts(basic, locale, settings.dateFormat, t);
  const visible = (key: "name" | "title") => basic.fieldOrder?.find(field => field.key === key)?.visible !== false;
  const photo = basic.photoConfig;

  return (
    <SectionWrapper sectionId="basic">
      <div className="resume-profile" data-align={alignment}>
        <div className="resume-identity">
          {basic.photo && photo?.visible && (
            <img src={photoImageSource(basic.photo)} alt={basic.name} decoding="async"
              className="shrink-0 object-cover" style={{ width: photo.width || 100, height: photo.height || 100, borderRadius: getBorderRadiusValue(photo) }} />
          )}
          <div className="min-w-0">
            {visible("name") && basic.name && <h1 className="text-[30px] font-bold">{basic.name}</h1>}
            {visible("title") && basic.title && <h2 className="text-[18px]">{basic.title}</h2>}
          </div>
        </div>
        <div className="resume-contacts">
          {contacts.map(contact => {
            const Icon = settings.useIconMode && getResumeIcon(contact.icon);
            return (
              <div key={contact.key} className="flex min-w-0 max-w-full items-start" style={{ gap: settings.useIconMode ? 4 : 8 }}>
                {Icon && <span className="inline-flex h-[1.5em] shrink-0 items-center"><Icon className="h-4 w-4" /></span>}
                {!settings.useIconMode && contact.label && <span className="shrink-0">{contact.label}:</span>}
                {contact.href ? (
                  <a className="min-w-0 [overflow-wrap:anywhere]" href={contact.href} target={contact.key === "email" ? undefined : "_blank"}
                    rel="noopener noreferrer" style={{ textDecoration: contact.key !== "email" || basic.emailUnderline ? "underline" : "none" }}>
                    {contact.value}
                  </a>
                ) : <span className="min-w-0 [overflow-wrap:anywhere]">{contact.value}</span>}
              </div>
            );
          })}
        </div>
      </div>
      {basic.githubContributionsVisible && layout !== "modern" && (
        <GithubContribution className="mt-2" githubKey={basic.githubKey} username={basic.githubUseName} />
      )}
    </SectionWrapper>
  );
}

export default memo(Profile);
