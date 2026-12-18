import React from "react";
import type { ResumeData } from "@/types/resume";
import type { ResumeTemplate } from "@/types/template";
import {
  extractCityFromLocation,
  formatCefrLevelLabel,
  formatGermanDate,
  formatRegionalPeriod,
  resolveStableDisplayDate,
  stripHtmlToLines,
} from "@/lib/regionalCompliance";
import { photoImageSource } from "@/utils/imageUtils";
import { getCustomFieldDisplayText, getCustomFieldHref } from "@/lib/customField";

interface Props {
  data: ResumeData;
  template: ResumeTemplate;
}

const DELebenslaufTemplate: React.FC<Props> = ({ data, template }) => {
  const { basic } = data;
  const accent = data.globalSettings?.themeColor || template.colorScheme.primary;
  const fontSize = Math.min(12, Math.max(9.5, (data.globalSettings?.baseFontSize || 14) * 0.76));

  const isSectionEnabled = (id: string) =>
    data.menuSections?.find((s) => s.id === id)?.enabled !== false;
  const isFieldVisible = (key: string) =>
    basic.fieldOrder?.find((f) => f.key === key)?.visible !== false;

  const showPhoto = Boolean(basic.photo) && basic.photoConfig?.visible !== false;
  const summaryLines = isSectionEnabled("selfEvaluation")
    ? stripHtmlToLines(data.selfEvaluationContent)
    : [];
  const skillLines = isSectionEnabled("skills")
    ? stripHtmlToLines(data.skillContent)
    : [];
  const visibleExp = isSectionEnabled("experience")
    ? (data.experience ?? []).filter((e) => e.visible !== false)
    : [];
  const visibleProj = isSectionEnabled("projects")
    ? (data.projects ?? []).filter((p) => p.visible !== false)
    : [];
  const visibleEdu = isSectionEnabled("education")
    ? (data.education ?? []).filter((e) => e.visible !== false)
    : [];
  const awards = Object.entries(data.customData ?? {})
    .filter(([id]) => isSectionEnabled(id))
    .flatMap(([, list]) => list)
    .filter((item) => item.visible !== false);
  const visibleLanguages = isSectionEnabled("languages")
    ? (data.languages ?? []).filter((lang) => lang.visible !== false && lang.name.trim())
    : [];

  const webLinkItems = (basic.customFields ?? [])
    .filter((f) => f.visible !== false && Boolean(getCustomFieldDisplayText(f)))
    .map((f) => ({
      id: f.id,
      text: getCustomFieldDisplayText(f),
      href: getCustomFieldHref(f),
    }));
  const phoneHref =
    basic.phone && /\d{3,}/.test(basic.phone)
      ? `tel:${basic.phone.replace(/[^\d+]/g, "")}`
      : null;

  const sectionHeading = (title: string) => (
    <div
      className="uppercase tracking-wider font-bold pb-1 mb-2"
      style={{
        color: accent,
        borderBottom: `1.5px solid ${accent}`,
        fontSize: `${fontSize + 1}px`,
      }}
    >
      {title}
    </div>
  );

  const renderRow = (left: string, right: React.ReactNode, key: string) => (
    <tr key={key}>
      <td
        className="align-top pr-3 py-1 text-gray-600 font-medium whitespace-nowrap"
        style={{ width: "136px", fontSize: `${fontSize - 0.5}px` }}
      >
        {left}
      </td>
      <td className="align-top py-1">{right}</td>
    </tr>
  );

  const cityName = extractCityFromLocation(basic.location);
  const displayDate = resolveStableDisplayDate(data.updatedAt);

  return (
    <div
      className="w-full bg-white text-[#1e293b]"
      style={{
        fontSize: `${fontSize}px`,
        lineHeight: 1.45,
        fontFamily:
          data.globalSettings?.fontFamily ||
          '"Inter", "Helvetica Neue", Arial, sans-serif',
      }}
    >
      {/* Header + 3:4 Bewerbungsfoto */}
      <table
        data-resume-section-id="basic"
        className="w-full border-collapse mb-4 cursor-pointer rounded transition-colors hover:bg-[#f9f8f3]"
      >
        <tbody>
          <tr>
            <td className={showPhoto ? "align-top pr-4" : "align-top pr-4 print:pr-0"}>
              <div
                className="text-[10px] uppercase tracking-[0.2em] font-semibold mb-1"
                style={{ color: accent }}
              >
                Lebenslauf
              </div>
              <h1 className="text-2xl font-bold text-gray-900 leading-tight">
                {basic.name}
              </h1>
              {basic.title && (
                <div className="text-sm font-semibold mt-1" style={{ color: accent }}>
                  {basic.title}
                </div>
              )}
              {summaryLines.length > 0 && (
                <p className="mt-2 text-gray-700 leading-relaxed">
                  {summaryLines.join(" ")}
                </p>
              )}
            </td>
            <td
              className={showPhoto ? "align-top" : "align-top print:hidden"}
              data-export-hide={!showPhoto ? "true" : undefined}
              style={{ width: "96px" }}
            >
              <div
                className="flex items-center justify-center overflow-hidden bg-gray-50 text-center text-[9px] text-gray-400 border border-gray-300 rounded"
                style={{ width: "90px", height: "120px" }}
              >
                {showPhoto ? (
                  <img
                    src={photoImageSource(basic.photo)}
                    alt={basic.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span>
                    Bewerbungsfoto
                    <br />
                    (3:4)
                  </span>
                )}
              </div>
            </td>
          </tr>
        </tbody>
      </table>

      {/* Persönliche Daten */}
      <section
        data-resume-section-id="basic"
        className="mb-3 cursor-pointer rounded transition-colors hover:bg-[#f9f8f3]"
      >
        {sectionHeading("Persönliche Daten")}
        <table className="w-full border-collapse">
          <tbody>
            {basic.location && renderRow("Anschrift", basic.location, "addr")}
            {basic.phone &&
              renderRow(
                "Telefon",
                phoneHref ? (
                  <a href={phoneHref} className="text-inherit no-underline hover:underline">
                    {basic.phone}
                  </a>
                ) : (
                  basic.phone
                ),
                "phone"
              )}
            {basic.email &&
              renderRow(
                "E-Mail",
                <a
                  href={`mailto:${basic.email.trim()}`}
                  className="text-inherit no-underline hover:underline"
                >
                  {basic.email}
                </a>,
                "email"
              )}
            {basic.birthDate &&
              isFieldVisible("birthDate") &&
              renderRow(
                "Geburtsdatum",
                basic.birthPlace
                  ? `${formatGermanDate(basic.birthDate)} in ${basic.birthPlace}`
                  : formatGermanDate(basic.birthDate),
                "dob"
              )}
            {basic.nationality &&
              renderRow("Staatsangehörigkeit", basic.nationality, "nat")}
            {webLinkItems.length > 0 &&
              renderRow(
                "Profil / Web",
                <span>
                  {webLinkItems.map((item, idx) => (
                    <React.Fragment key={item.id}>
                      {idx > 0 ? " · " : null}
                      {item.href ? (
                        <a
                          href={item.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-inherit no-underline hover:underline"
                        >
                          {item.text}
                        </a>
                      ) : (
                        item.text
                      )}
                    </React.Fragment>
                  ))}
                </span>,
                "web"
              )}
          </tbody>
        </table>
      </section>

      {/* Berufserfahrung */}
      {visibleExp.length > 0 && (
        <section
          data-resume-section-id="experience"
          className="mb-3 cursor-pointer rounded transition-colors hover:bg-[#f9f8f3]"
        >
          {sectionHeading("Berufserfahrung")}
          <table className="w-full border-collapse">
            <tbody>
              {visibleExp.map((exp) => {
                const bullets = stripHtmlToLines(exp.details);
                return renderRow(
                  formatRegionalPeriod(exp.date, "de"),
                  <div>
                    <div className="font-bold text-gray-900">{exp.position || exp.company}</div>
                    {exp.position && exp.company && (
                      <div className="font-semibold text-gray-700" style={{ fontSize: `${fontSize - 0.5}px` }}>
                        {exp.company}
                      </div>
                    )}
                    {bullets.length > 0 && (
                      <ul className="list-disc pl-4 mt-1 space-y-0.5 text-gray-700">
                        {bullets.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    )}
                  </div>,
                  exp.id
                );
              })}
            </tbody>
          </table>
        </section>
      )}

      {/* Projekte */}
      {visibleProj.length > 0 && (
        <section
          data-resume-section-id="projects"
          className="mb-3 cursor-pointer rounded transition-colors hover:bg-[#f9f8f3]"
        >
          {sectionHeading("Projekte")}
          <table className="w-full border-collapse">
            <tbody>
              {visibleProj.map((proj) => {
                const bullets = stripHtmlToLines(proj.description);
                return renderRow(
                  formatRegionalPeriod(proj.date, "de"),
                  <div>
                    <div className="font-bold text-gray-900">
                      {proj.name}
                      {proj.role ? ` · ${proj.role}` : ""}
                    </div>
                    {bullets.length > 0 && (
                      <ul className="list-disc pl-4 mt-0.5 space-y-0.5 text-gray-700">
                        {bullets.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    )}
                  </div>,
                  proj.id
                );
              })}
            </tbody>
          </table>
        </section>
      )}

      {/* Ausbildung */}
      {visibleEdu.length > 0 && (
        <section
          data-resume-section-id="education"
          className="mb-3 cursor-pointer rounded transition-colors hover:bg-[#f9f8f3]"
        >
          {sectionHeading("Ausbildung")}
          <table className="w-full border-collapse">
            <tbody>
              {visibleEdu.map((edu) => {
                const bullets = stripHtmlToLines(edu.description);
                const degreeTitle = [edu.degree, edu.major]
                  .filter(Boolean)
                  .join(" – ");
                return renderRow(
                  formatRegionalPeriod(
                    [edu.startDate, edu.endDate].filter(Boolean).join(" - "),
                    "de"
                  ),
                  <div>
                    <div className="font-bold text-gray-900">
                      {degreeTitle || edu.school}
                    </div>
                    {degreeTitle && edu.school && (
                      <div className="font-semibold text-gray-700" style={{ fontSize: `${fontSize - 0.5}px` }}>
                        {edu.school}
                      </div>
                    )}
                    {bullets.length > 0 && (
                      <ul className="list-disc pl-4 mt-0.5 space-y-0.5 text-gray-700">
                        {bullets.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    )}
                  </div>,
                  edu.id
                );
              })}
            </tbody>
          </table>
        </section>
      )}

      {/* Kenntnisse & Zertifikate */}
      {(skillLines.length > 0 || visibleLanguages.length > 0 || awards.length > 0) && (
        <section
          data-resume-section-id={skillLines.length > 0 ? "skills" : "languages"}
          className="mb-4 cursor-pointer rounded transition-colors hover:bg-[#f9f8f3]"
        >
          {sectionHeading("Kenntnisse & Weiterbildung")}
          <table className="w-full border-collapse">
            <tbody>
              {skillLines.length > 0 &&
                renderRow(
                  "Kompetenzen",
                  <ul className="list-disc pl-4 space-y-0.5 text-gray-700">
                    {skillLines.map((line, idx) => (
                      <li key={idx}>{line}</li>
                    ))}
                  </ul>,
                  "skills"
                )}
              {visibleLanguages.length > 0 &&
                renderRow(
                  "Sprachen",
                  <ul className="list-disc pl-4 space-y-0.5 text-gray-700">
                    {visibleLanguages.map((lang) => {
                      const levelLabel = formatCefrLevelLabel(lang.level, "de");
                      const detail = [levelLabel, lang.note?.trim()]
                        .filter(Boolean)
                        .join(" – ");
                      return (
                        <li key={lang.id}>
                          <span className="font-semibold text-gray-900">{lang.name}</span>
                          {detail ? ` (${detail})` : ""}
                        </li>
                      );
                    })}
                  </ul>,
                  "languages"
                )}
              {awards.map((award) =>
                renderRow(
                  formatRegionalPeriod(award.dateRange, "de") || "Zertifikat",
                  <div>
                    <span className="font-semibold text-gray-900">{award.title}</span>
                    {award.subtitle ? ` – ${award.subtitle}` : ""}
                  </div>,
                  award.id
                )
              )}
            </tbody>
          </table>
        </section>
      )}

      {/* Ort, Datum & Unterschrift */}
      <div className="pt-3 mt-2 border-t border-gray-200 flex justify-between items-end text-[10px] text-gray-600">
        <span>
          {[cityName, formatGermanDate(displayDate)].filter(Boolean).join(", ")}
        </span>
        <div className="text-right">
          {basic.signatureImage && (
            <img
              src={basic.signatureImage}
              alt={basic.name}
              className="h-10 max-w-[160px] object-contain ml-auto mb-1"
            />
          )}
          <div className="w-40 border-b border-gray-400 mb-1" />
          <span className="font-medium text-gray-800">{basic.name}</span>
        </div>
      </div>
    </div>
  );
};

export default React.memo(DELebenslaufTemplate);
