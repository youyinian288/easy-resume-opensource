import React from "react";
import type { ResumeData } from "@/types/resume";
import type { ResumeTemplate } from "@/types/template";
import {
  extractCityFromLocation,
  formatFrenchLongDate,
  resolveStableDisplayDate,
} from "@/lib/regionalCompliance";
import { resolveCoverLetterParagraphs } from "@/lib/coverLetter";
import { getCustomFieldDisplayText, getCustomFieldHref } from "@/lib/customField";

interface Props {
  data: ResumeData;
  template: ResumeTemplate;
}

const FRLettreMotivationTemplate: React.FC<Props> = ({ data, template }) => {
  const { basic } = data;
  const accent = data.globalSettings?.themeColor || template.colorScheme.primary;
  const fontSize = Math.min(12.5, Math.max(10, (data.globalSettings?.baseFontSize || 13.5) * 0.78));

  const city = extractCityFromLocation(basic.location);
  const displayDate = formatFrenchLongDate(resolveStableDisplayDate(data.updatedAt));
  const targetCompany = (basic.targetCompany || "").trim() || "Service Recrutement";
  const role = (basic.title || "").trim();
  const alternance = (basic.alternanceRhythm || "").trim();
  const webField = (basic.customFields ?? []).find(
    (f) => f.visible !== false && Boolean(getCustomFieldDisplayText(f))
  );
  const webLink = webField ? getCustomFieldDisplayText(webField) : "";
  const webHref = webField ? getCustomFieldHref(webField) : null;
  const phoneHref =
    basic.phone && /\d{3,}/.test(basic.phone)
      ? `tel:${basic.phone.replace(/[^\d+]/g, "")}`
      : null;

  const contactItems: Array<{ key: string; node: React.ReactNode }> = [];
  if (basic.location) {
    contactItems.push({ key: "loc", node: <span>{basic.location}</span> });
  }
  if (basic.phone) {
    contactItems.push({
      key: "phone",
      node: phoneHref ? (
        <a href={phoneHref} className="text-inherit no-underline hover:underline">
          {basic.phone}
        </a>
      ) : (
        <span>{basic.phone}</span>
      ),
    });
  }
  if (basic.email) {
    contactItems.push({
      key: "email",
      node: (
        <a
          href={`mailto:${basic.email.trim()}`}
          className="text-inherit no-underline hover:underline"
        >
          {basic.email}
        </a>
      ),
    });
  }
  if (webLink) {
    contactItems.push({
      key: "web",
      node: webHref ? (
        <a
          href={webHref}
          target="_blank"
          rel="noopener noreferrer"
          className="text-inherit no-underline hover:underline"
        >
          {webLink}
        </a>
      ) : (
        <span>{webLink}</span>
      ),
    });
  }
  if (basic.drivingLicense) {
    contactItems.push({ key: "license", node: <span>{basic.drivingLicense}</span> });
  }

  const subject =
    (basic.coverLetterSubject || "").trim() ||
    (role
      ? alternance
        ? `Objet\u00A0: Candidature en alternance – ${role}`
        : `Objet\u00A0: Candidature au poste de ${role}`
      : alternance
        ? "Objet\u00A0: Candidature en alternance"
        : "Objet\u00A0: Candidature spontanée");
  const salutation =
    (basic.coverLetterSalutation || "").trim() || "Madame, Monsieur,";
  const paragraphs = resolveCoverLetterParagraphs(data, "fr");

  return (
    <div
      data-resume-section-id="basic"
      className="w-full bg-white text-[#1c222a] cursor-pointer"
      style={{
        fontSize: `${fontSize}px`,
        lineHeight: 1.55,
        fontFamily:
          data.globalSettings?.fontFamily ||
          '"Inter", "Helvetica Neue", Arial, sans-serif',
      }}
    >
      {/* En-tête expéditeur */}
      <div className="pb-2 mb-5" style={{ borderBottom: `1.5px solid ${accent}` }}>
        <div className="text-lg font-bold" style={{ color: accent }}>
          {basic.name}
        </div>
        <div className="text-[10px] text-gray-600 mt-0.5 flex flex-wrap items-center gap-x-1.5">
          {contactItems.map((item, idx) => (
            <React.Fragment key={item.key}>
              {idx > 0 && <span aria-hidden="true">·</span>}
              {item.node}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Destinataire & Date alignés à droite */}
      <div className="text-right mb-6">
        <div className="font-semibold text-gray-900">{targetCompany}</div>
        <div className="text-gray-700">À l&apos;attention du responsable recrutement</div>
        <div className="text-[10px] text-gray-500 mt-2">
          {city ? `${city}, le ${displayDate}` : `Le ${displayDate}`}
        </div>
      </div>

      {/* Objet & Formule d'appel */}
      <h1 className="font-bold text-gray-900 mb-3" style={{ fontSize: `${fontSize + 1}px` }}>
        {subject}
      </h1>
      <p className="mb-3">{salutation}</p>

      {/* Corps */}
      <div className="space-y-2.5 text-gray-800">
        {paragraphs.map((p, idx) => (
          <p key={idx}>{p}</p>
        ))}
      </div>

      {/* Signature & Pièce jointe */}
      <div className="mt-6">
        <div className="text-right font-semibold text-gray-900">{basic.name}</div>
        <div className="mt-5 text-[10px] font-semibold text-gray-600">
          Pièce jointe{"\u00A0"}: Curriculum Vitae
        </div>
      </div>
    </div>
  );
};

export default React.memo(FRLettreMotivationTemplate);
