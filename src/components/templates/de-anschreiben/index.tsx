import React from "react";
import type { ResumeData } from "@/types/resume";
import type { ResumeTemplate } from "@/types/template";
import {
  extractCityFromLocation,
  formatGermanLongDate,
  resolveStableDisplayDate,
} from "@/lib/regionalCompliance";
import { resolveCoverLetterParagraphs } from "@/lib/coverLetter";
import { getCustomFieldDisplayText, getCustomFieldHref } from "@/lib/customField";

interface Props {
  data: ResumeData;
  template: ResumeTemplate;
}

const DEAnschreibenTemplate: React.FC<Props> = ({ data, template }) => {
  const { basic } = data;
  const accent = data.globalSettings?.themeColor || template.colorScheme.primary;
  const fontSize = Math.min(12.5, Math.max(10, (data.globalSettings?.baseFontSize || 14) * 0.78));
  const padding = data.globalSettings?.pagePadding || 0;

  const city = extractCityFromLocation(basic.location);
  const targetCompany = (basic.targetCompany || "").trim() || "Personalabteilung";
  const role = (basic.title || "").trim();
  const dateLong = formatGermanLongDate(resolveStableDisplayDate(data.updatedAt));
  const phoneHref =
    basic.phone && /\d{3,}/.test(basic.phone)
      ? `tel:${basic.phone.replace(/[^\d+]/g, "")}`
      : null;
  const firstWebField = (basic.customFields ?? []).find(
    (f) => f.visible !== false && Boolean(getCustomFieldDisplayText(f))
  );
  const firstWebText = firstWebField ? getCustomFieldDisplayText(firstWebField) : "";
  const firstWebHref = firstWebField ? getCustomFieldHref(firstWebField) : null;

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
  if (firstWebText) {
    contactItems.push({
      key: "web",
      node: firstWebHref ? (
        <a
          href={firstWebHref}
          target="_blank"
          rel="noopener noreferrer"
          className="text-inherit no-underline hover:underline"
        >
          {firstWebText}
        </a>
      ) : (
        <span>{firstWebText}</span>
      ),
    });
  }

  // Per DIN 5008, omit the obsolete "Betreff:" prefix and display the subject directly in bold.
  const subjectText =
    (basic.coverLetterSubject || "").trim() ||
    (role
      ? `Bewerbung als ${role}`
      : "Bewerbung um eine Position in Ihrem Unternehmen");
  const salutationText =
    (basic.coverLetterSalutation || "").trim() ||
    "Sehr geehrte Damen und Herren,";
  const paragraphs = resolveCoverLetterParagraphs(data, "de");
  const markLeftOffset = padding >= 14 ? `-${Math.min(padding - 4, 24)}px` : "0px";

  return (
    <div
      data-resume-section-id="basic"
      className="relative w-full bg-white text-[#1e293b] cursor-pointer"
      style={{
        fontSize: `${fontSize}px`,
        lineHeight: 1.55,
        minHeight: `calc(240mm - ${padding * 2}px)`,
        fontFamily:
          data.globalSettings?.fontFamily ||
          '"Inter", "Helvetica Neue", Arial, sans-serif',
      }}
    >
      {/* DIN 5008 Form B Falzmarken (105 mm & 210 mm) und Lochmarke (148.5 mm) */}
      <div
        aria-hidden="true"
        data-din-mark="falzmarke-1"
        style={{
          position: "absolute",
          left: markLeftOffset,
          top: `calc(105mm - ${padding}px)`,
          width: "5mm",
          height: "0.75px",
          backgroundColor: "#94a3b8",
          pointerEvents: "none",
        }}
      />
      <div
        aria-hidden="true"
        data-din-mark="lochmarke"
        style={{
          position: "absolute",
          left: markLeftOffset,
          top: `calc(148.5mm - ${padding}px)`,
          width: "7mm",
          height: "0.75px",
          backgroundColor: "#94a3b8",
          pointerEvents: "none",
        }}
      />
      <div
        aria-hidden="true"
        data-din-mark="falzmarke-2"
        style={{
          position: "absolute",
          left: markLeftOffset,
          top: `calc(210mm - ${padding}px)`,
          width: "5mm",
          height: "0.75px",
          backgroundColor: "#94a3b8",
          pointerEvents: "none",
        }}
      />

      {/* Absender-Kopfzeile (DIN 5008) */}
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

      {/* Adressfeld + Ort/Datum */}
      <div className="flex justify-between items-start mb-6">
        <div className="text-gray-800">
          <div className="text-[9px] text-gray-500 underline mb-1">
            {[basic.name, basic.location].filter(Boolean).join(" – ")}
          </div>
          <div className="font-semibold">{targetCompany}</div>
          <div>Personalabteilung / Recruiting</div>
        </div>
        <div className="text-right text-[10px] text-gray-600">
          {city ? `${city}, den ${dateLong}` : dateLong}
        </div>
      </div>

      {/* Betreff */}
      <h1 className="font-bold text-gray-900 mb-4" style={{ fontSize: `${fontSize + 1.5}px` }}>
        {subjectText}
      </h1>

      {/* Anrede */}
      <p className="mb-3">{salutationText}</p>

      {/* Textkörper */}
      <div className="space-y-2.5 text-gray-800">
        {paragraphs.map((p, idx) => (
          <p key={idx}>{p}</p>
        ))}
      </div>

      {/* Grußformel & Anlagen */}
      <div className="mt-7">
        <p className={basic.signatureImage ? "mb-2" : "mb-12"}>Mit freundlichen Grüßen</p>
        {basic.signatureImage && (
          <img
            src={basic.signatureImage}
            alt={basic.name}
            className="h-10 max-w-[160px] object-contain mb-1"
          />
        )}
        <p className="font-semibold text-gray-900">{basic.name}</p>
        <p className="mt-5 text-[10px] font-semibold text-gray-600">
          Anlagen: Lebenslauf, Zeugnisse
        </p>
      </div>
    </div>
  );
};

export default React.memo(DEAnschreibenTemplate);
