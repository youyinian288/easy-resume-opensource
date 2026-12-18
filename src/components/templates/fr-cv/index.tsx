import React from "react";
import type { ResumeData } from "@/types/resume";
import type { ResumeTemplate } from "@/types/template";
import {
  formatCefrLevelLabel,
  formatFrenchDate,
  formatRegionalPeriod,
  stripHtmlToLines,
} from "@/lib/regionalCompliance";
import { photoImageSource } from "@/utils/imageUtils";
import { getCustomFieldDisplayText, getCustomFieldHref } from "@/lib/customField";

interface Props {
  data: ResumeData;
  template: ResumeTemplate;
}

const FRCVTemplate: React.FC<Props> = ({ data, template }) => {
  const { basic } = data;
  const sidebarBg = data.globalSettings?.themeColor || template.colorScheme.primary;
  const fontSize = Math.min(11.5, Math.max(9.2, (data.globalSettings?.baseFontSize || 13.5) * 0.74));
  const pageHeightMm = data.globalSettings?.pageSize === "LETTER" ? 279.4 : 297;
  const padding = data.globalSettings?.pagePadding || 0;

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

  const sidebarHeading = (title: string) => (
    <div
      className="text-[10px] font-bold uppercase tracking-wider pb-1 mb-2"
      style={{
        color: "#ffffff",
        borderBottom: "1px solid rgba(255,255,255,0.3)",
      }}
    >
      {title}
    </div>
  );

  const mainHeading = (title: string) => (
    <div
      className="text-[11px] font-bold uppercase tracking-wider pb-1 mb-2"
      style={{
        color: sidebarBg,
        borderBottom: "1px solid #d1d9e4",
      }}
    >
      {title}
    </div>
  );

  return (
    <table
      className="w-full border-collapse"
      style={{
        height: `calc(${pageHeightMm}mm - ${padding * 2}px)`,
        tableLayout: "fixed",
        fontSize: `${fontSize}px`,
        lineHeight: 1.45,
        fontFamily:
          data.globalSettings?.fontFamily ||
          '"Inter", "Helvetica Neue", Arial, sans-serif',
      }}
    >
      <tbody>
        <tr>
          {/* Left Navy Sidebar (33%) */}
          <td
            className="align-top p-5 text-white"
            style={{
              width: "33.333333%",
              backgroundColor: sidebarBg,
            }}
          >
            <div
              data-resume-section-id="basic"
              data-export-hide={!showPhoto ? "true" : undefined}
              className={showPhoto ? "flex justify-center mb-4 cursor-pointer" : "flex justify-center mb-4 cursor-pointer print:hidden"}
            >
              <div
                className="flex items-center justify-center overflow-hidden rounded border text-center text-[9px]"
                style={{
                  width: "90px",
                  height: "120px",
                  backgroundColor: "rgba(255,255,255,0.12)",
                  borderColor: "rgba(255,255,255,0.35)",
                  color: "rgba(255,255,255,0.8)",
                }}
              >
                {showPhoto ? (
                  <img
                    src={photoImageSource(basic.photo)}
                    alt={basic.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span>
                    Photo
                    <br />
                    (3:4)
                  </span>
                )}
              </div>
            </div>

            <div data-resume-section-id="basic" className="mb-4 cursor-pointer">
              {sidebarHeading("COORDONNÉES")}
              <div className="space-y-1.5 text-[10px]">
                {basic.location && (
                  <div>
                    <div className="text-[8.5px] text-white/65">Adresse</div>
                    <div className="text-white">{basic.location}</div>
                  </div>
                )}
                {basic.phone && (
                  <div>
                    <div className="text-[8.5px] text-white/65">Téléphone</div>
                    <div className="text-white">
                      {phoneHref ? (
                        <a href={phoneHref} className="text-white no-underline hover:underline">
                          {basic.phone}
                        </a>
                      ) : (
                        basic.phone
                      )}
                    </div>
                  </div>
                )}
                {basic.email && (
                  <div>
                    <div className="text-[8.5px] text-white/65">E-mail</div>
                    <div className="text-white break-all">
                      <a
                        href={`mailto:${basic.email.trim()}`}
                        className="text-white no-underline hover:underline"
                      >
                        {basic.email}
                      </a>
                    </div>
                  </div>
                )}
                {webLinkItems.length > 0 && (
                  <div>
                    <div className="text-[8.5px] text-white/65">Profil / Web</div>
                    <div className="text-white break-all">
                      {webLinkItems.map((item, idx) => (
                        <React.Fragment key={item.id}>
                          {idx > 0 ? " · " : null}
                          {item.href ? (
                            <a
                              href={item.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-white no-underline hover:underline"
                            >
                              {item.text}
                            </a>
                          ) : (
                            item.text
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                )}
                {basic.birthDate && isFieldVisible("birthDate") && (
                  <div>
                    <div className="text-[8.5px] text-white/65">Date de naissance</div>
                    <div className="text-white">{formatFrenchDate(basic.birthDate)}</div>
                  </div>
                )}
                {basic.drivingLicense && (
                  <div>
                    <div className="text-[8.5px] text-white/65">Mobilité</div>
                    <div className="text-white">{basic.drivingLicense}</div>
                  </div>
                )}
              </div>
            </div>

            {skillLines.length > 0 && (
              <div data-resume-section-id="skills" className="mb-4 cursor-pointer">
                {sidebarHeading("COMPÉTENCES")}
                <ul
                  className="space-y-1 text-[10px] text-white/90"
                  style={{ listStyle: "none", paddingLeft: 0, margin: 0 }}
                >
                  {skillLines.map((line, i) => (
                    <li key={i}>• {line}</li>
                  ))}
                </ul>
              </div>
            )}

            {visibleLanguages.length > 0 && (
              <div data-resume-section-id="languages" className="mb-4 cursor-pointer">
                {sidebarHeading("LANGUES")}
                <ul
                  className="space-y-1 text-[10px] text-white/90"
                  style={{ listStyle: "none", paddingLeft: 0, margin: 0 }}
                >
                  {visibleLanguages.map((lang) => {
                    const levelLabel = formatCefrLevelLabel(lang.level, "fr");
                    const detail = [levelLabel, lang.note?.trim()]
                      .filter(Boolean)
                      .join(" – ");
                    return (
                      <li key={lang.id}>
                        • <span className="font-semibold text-white">{lang.name}</span>
                        {detail ? ` (${detail})` : ""}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {awards.length > 0 && (
              <div>
                {sidebarHeading("CERTIFICATIONS")}
                <ul
                  className="space-y-1 text-[10px] text-white/90"
                  style={{ listStyle: "none", paddingLeft: 0, margin: 0 }}
                >
                  {awards.map((award) => (
                    <li key={award.id}>
                      • {award.title}
                      {award.dateRange
                        ? ` (${formatRegionalPeriod(award.dateRange, "fr")})`
                        : ""}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </td>

          {/* Right Main Column (67%) */}
          <td
            className="align-top p-6 bg-white text-[#1e242c]"
            style={{ width: "66.666667%" }}
          >
            <div
              data-resume-section-id="basic"
              className="pb-3 mb-3 cursor-pointer rounded transition-colors hover:bg-[#f9f8f3]"
              style={{ borderBottom: `2px solid ${sidebarBg}` }}
            >
              <h1 className="text-2xl font-bold text-gray-900 leading-tight">
                {basic.name}
              </h1>
              {basic.title && (
                <div className="text-sm font-bold mt-1" style={{ color: sidebarBg }}>
                  {basic.title}
                </div>
              )}
              {basic.alternanceRhythm && (
                <div
                  className="text-[10px] font-semibold mt-1"
                  style={{ color: template.colorScheme.secondary }}
                >
                  {basic.alternanceRhythm}
                </div>
              )}
            </div>

            {summaryLines.length > 0 && (
              <section
                data-resume-section-id="selfEvaluation"
                className="mb-3.5 cursor-pointer rounded transition-colors hover:bg-[#f9f8f3]"
              >
                {mainHeading("PROFIL")}
                <div className="space-y-1 text-gray-800">
                  {summaryLines.map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </div>
              </section>
            )}

            {visibleExp.length > 0 && (
              <section
                data-resume-section-id="experience"
                className="mb-3.5 cursor-pointer rounded transition-colors hover:bg-[#f9f8f3]"
              >
                {mainHeading("EXPÉRIENCES PROFESSIONNELLES")}
                <div className="space-y-2.5">
                  {visibleExp.map((exp) => {
                    const bullets = stripHtmlToLines(exp.details);
                    return (
                      <div key={exp.id}>
                        <div className="font-bold text-gray-900">
                          {exp.position || exp.company}
                        </div>
                        <div
                          className="text-[10px] font-semibold"
                          style={{ color: sidebarBg }}
                        >
                          {[exp.position ? exp.company : "", formatRegionalPeriod(exp.date, "fr")]
                            .filter(Boolean)
                            .join("  ·  ")}
                        </div>
                        {bullets.length > 0 && (
                          <ul className="list-disc pl-4 mt-1 space-y-0.5 text-gray-800">
                            {bullets.map((b, i) => (
                              <li key={i}>{b}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {visibleProj.length > 0 && (
              <section
                data-resume-section-id="projects"
                className="mb-3.5 cursor-pointer rounded transition-colors hover:bg-[#f9f8f3]"
              >
                {mainHeading("PROJETS")}
                <div className="space-y-2">
                  {visibleProj.map((proj) => {
                    const bullets = stripHtmlToLines(proj.description);
                    return (
                      <div key={proj.id}>
                        <div className="font-bold text-gray-900">{proj.name}</div>
                        <div
                          className="text-[10px] font-semibold"
                          style={{ color: sidebarBg }}
                        >
                          {[proj.role, formatRegionalPeriod(proj.date, "fr")]
                            .filter(Boolean)
                            .join("  ·  ")}
                        </div>
                        {bullets.length > 0 && (
                          <ul className="list-disc pl-4 mt-0.5 space-y-0.5 text-gray-800">
                            {bullets.map((b, i) => (
                              <li key={i}>{b}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {visibleEdu.length > 0 && (
              <section
                data-resume-section-id="education"
                className="cursor-pointer rounded transition-colors hover:bg-[#f9f8f3]"
              >
                {mainHeading("FORMATION")}
                <div className="space-y-2">
                  {visibleEdu.map((edu) => {
                    const bullets = stripHtmlToLines(edu.description);
                    const degreeTitle = [edu.degree, edu.major].filter(Boolean).join(" – ");
                    return (
                      <div key={edu.id}>
                        <div className="font-bold text-gray-900">
                          {degreeTitle || edu.school}
                        </div>
                        <div
                          className="text-[10px] font-semibold"
                          style={{ color: sidebarBg }}
                        >
                          {[
                            degreeTitle ? edu.school : "",
                            formatRegionalPeriod(
                              [edu.startDate, edu.endDate].filter(Boolean).join(" - "),
                              "fr"
                            ),
                          ]
                            .filter(Boolean)
                            .join("  ·  ")}
                        </div>
                        {bullets.length > 0 && (
                          <ul className="list-disc pl-4 mt-0.5 space-y-0.5 text-gray-800">
                            {bullets.map((b, i) => (
                              <li key={i}>{b}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </td>
        </tr>
      </tbody>
    </table>
  );
};

export default React.memo(FRCVTemplate);
