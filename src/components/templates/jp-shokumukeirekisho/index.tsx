import React from "react";
import type { JpCalendarMode, JpShokumuFormat, ResumeData } from "@/types/resume";
import type { ResumeTemplate } from "@/types/template";
import {
  parseDateParts,
  resolveStableDisplayDate,
  stripHtmlToLines,
} from "@/lib/regionalCompliance";
import {
  calculateJapaneseTenure,
  formatJapaneseFullDate,
  formatJapanesePeriod,
} from "@/lib/jpHelpers";
import { getCustomFieldDisplayText, getCustomFieldHref } from "@/lib/customField";

interface Props {
  data: ResumeData;
  template: ResumeTemplate;
}

function getStartSortKey(range?: string): number {
  const raw = (range ?? "").trim();
  const first = raw.split(/\s*(?:–|—|\s-\s|~|～)\s*/)[0] ?? "";
  const parts = parseDateParts(first);
  if (!parts) return 0;
  return parts.year * 100 + parts.month;
}

const JPShokumukeirekishoTemplate: React.FC<Props> = ({ data, template }) => {
  const accent = data.globalSettings?.themeColor || template.colorScheme.primary;
  const calendarMode: JpCalendarMode =
    data.globalSettings?.jpCalendarMode || "seireki";
  const formatMode: JpShokumuFormat =
    data.globalSettings?.jpShokumuFormat || "reverse-chronological";

  const fontSize = Math.min(
    12.5,
    Math.max(9.5, (data.globalSettings?.baseFontSize || 14) * 0.78)
  );
  const isSectionEnabled = (id: string) =>
    data.menuSections?.find((s) => s.id === id)?.enabled !== false;

  const submissionDateInput = data.basic.submissionDate?.trim()
    ? data.basic.submissionDate
    : resolveStableDisplayDate(data.updatedAt);
  const submissionDateParts = parseDateParts(submissionDateInput);
  const referenceDate = submissionDateParts
    ? new Date(
        submissionDateParts.year,
        submissionDateParts.month - 1,
        submissionDateParts.day
      )
    : resolveStableDisplayDate(data.updatedAt);
  const headerDateText = formatJapaneseFullDate(submissionDateInput, calendarMode);

  const summaryLines = isSectionEnabled("selfEvaluation")
    ? stripHtmlToLines(data.selfEvaluationContent)
    : [];
  const skillLines = isSectionEnabled("skills")
    ? stripHtmlToLines(data.skillContent)
    : [];
  const rawExp = isSectionEnabled("experience")
    ? (data.experience ?? []).filter((e) => e.visible !== false)
    : [];
  const visibleExp = [...rawExp].sort((a, b) =>
    formatMode === "chronological"
      ? getStartSortKey(a.date) - getStartSortKey(b.date)
      : getStartSortKey(b.date) - getStartSortKey(a.date)
  );
  const visibleProjects = isSectionEnabled("projects")
    ? (data.projects ?? []).filter((p) => p.visible !== false)
    : [];
  const visibleEdu = isSectionEnabled("education")
    ? (data.education ?? []).filter((e) => e.visible !== false)
    : [];
  const awards = Object.entries(data.customData ?? {})
    .filter(([id]) => isSectionEnabled(id))
    .flatMap(([, list]) => list)
    .filter((item) => item.visible !== false);
  const selfPrLines = stripHtmlToLines(data.basic.shokumuSelfPr);
  const webLinkItems = (data.basic.customFields ?? [])
    .filter((f) => f.visible !== false && Boolean(getCustomFieldDisplayText(f)))
    .map((f) => ({
      id: f.id,
      text: getCustomFieldDisplayText(f),
      href: getCustomFieldHref(f),
    }));
  const phoneHref =
    data.basic.phone && /\d{3,}/.test(data.basic.phone)
      ? `tel:${data.basic.phone.replace(/[^\d+]/g, "")}`
      : null;

  const headingStyle: React.CSSProperties = {
    color: accent,
    borderBottom: `1.5px solid ${accent}`,
    paddingBottom: "3px",
    marginBottom: "8px",
    fontWeight: 700,
    fontSize: `${fontSize + 1.5}px`,
  };

  // Career-style groups experiences by position/role track
  const careerGroups = React.useMemo(() => {
    if (formatMode !== "career") return [];
    const map = new Map<string, typeof visibleExp>();
    for (const exp of visibleExp) {
      const key = (exp.position || "主な担当業務").trim();
      const existing = map.get(key);
      if (existing) existing.push(exp);
      else map.set(key, [exp]);
    }
    return Array.from(map.entries());
  }, [formatMode, visibleExp]);

  const renderExperienceCard = (exp: (typeof visibleExp)[number]) => {
    const bullets = stripHtmlToLines(exp.details);
    const tenure = calculateJapaneseTenure(exp.date, referenceDate);
    const metaParts = [
      exp.employmentType ? `雇用形態：${exp.employmentType}` : "",
      exp.companyBusiness ? `事業内容：${exp.companyBusiness}` : "",
      exp.companyEmployees ? `従業員数：${exp.companyEmployees}` : "",
      exp.companyCapital ? `資本金・上場：${exp.companyCapital}` : "",
    ].filter(Boolean);

    return (
      <div key={exp.id} className="border border-gray-300">
        <div className="flex justify-between items-baseline bg-gray-50 px-2.5 py-1.5 border-b border-gray-300 font-semibold gap-2">
          <span>{exp.company}</span>
          <span className="text-[10px] text-gray-600 shrink-0">
            {formatJapanesePeriod(exp.date, calendarMode)}
            {tenure ? `（${tenure}）` : ""}
          </span>
        </div>
        {metaParts.length > 0 && (
          <div className="px-2.5 py-1 bg-gray-50/50 border-b border-gray-200 text-[9.5px] text-gray-600">
            {metaParts.join(" ／ ")}
          </div>
        )}
        <div className="px-2.5 py-2">
          {exp.position && (
            <div className="font-semibold text-gray-900 mb-1">
              役職・担当：{exp.position}
            </div>
          )}
          {exp.techStack && (
            <div className="text-[10px] text-gray-700 mb-1.5">
              <span className="font-semibold">使用技術・ツール：</span>
              {exp.techStack}
            </div>
          )}
          {bullets.length > 0 && (
            <ul className="list-disc pl-4 space-y-0.5 text-gray-800">
              {bullets.map((line, idx) => (
                <li key={idx}>{line}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className="w-full bg-white text-[#111827]"
      style={{
        fontSize: `${fontSize}px`,
        lineHeight: 1.55,
        lineBreak: "strict",
        overflowWrap: "break-word",
        fontFamily:
          data.globalSettings?.fontFamily ||
          '"Noto Sans JP", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif',
      }}
    >
      <div className="text-center mb-2">
        <h1 className="text-xl font-bold tracking-[0.35em]" style={{ color: accent }}>
          職務経歴書
        </h1>
      </div>

      <div
        data-resume-section-id="basic"
        className="flex justify-between items-end text-[10.5px] text-gray-700 mb-4 pb-2 border-b border-gray-300 cursor-pointer"
      >
        <div className="min-w-0 pr-3">
          {data.basic.title && (
            <div className="font-semibold text-gray-900">{data.basic.title}</div>
          )}
          {(data.basic.email || data.basic.phone || webLinkItems.length > 0) && (
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[9.5px] text-gray-600 mt-1">
              {data.basic.email?.trim() && (
                <a
                  href={`mailto:${data.basic.email.trim()}`}
                  className="text-inherit no-underline hover:underline"
                >
                  {data.basic.email}
                </a>
              )}
              {data.basic.phone?.trim() &&
                (phoneHref ? (
                  <a
                    href={phoneHref}
                    className="text-inherit no-underline hover:underline"
                  >
                    {data.basic.phone}
                  </a>
                ) : (
                  <span>{data.basic.phone}</span>
                ))}
              {webLinkItems.map((item) =>
                item.href ? (
                  <a
                    key={item.id}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-inherit no-underline hover:underline"
                  >
                    {item.text}
                  </a>
                ) : (
                  <span key={item.id}>{item.text}</span>
                )
              )}
            </div>
          )}
        </div>
        <div className="text-right shrink-0">
          <div>{headerDateText}現在</div>
          <div className="font-bold text-sm text-gray-900 mt-0.5">
            氏名：{data.basic.name}
          </div>
        </div>
      </div>

      {summaryLines.length > 0 && (
        <section data-resume-section-id="selfEvaluation" className="mb-4 cursor-pointer">
          <h2 style={headingStyle}>■ 職務要約</h2>
          <div className="space-y-1 text-gray-800">
            {summaryLines.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </div>
        </section>
      )}

      {/* Career format puts skills & projects higher up before role-grouped history */}
      {formatMode === "career" && skillLines.length > 0 && (
        <section data-resume-section-id="skills" className="mb-4 cursor-pointer">
          <h2 style={headingStyle}>■ 活かせる経験・知識・技術</h2>
          <ul className="list-disc pl-4 space-y-0.5 text-gray-800">
            {skillLines.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </section>
      )}

      {visibleExp.length > 0 && (
        <section data-resume-section-id="experience" className="mb-4 cursor-pointer">
          <h2 style={headingStyle}>
            {formatMode === "career" ? "■ 職種・領域別 職務経歴" : "■ 職務経歴"}
          </h2>
          {formatMode === "career" ? (
            <div className="space-y-3.5">
              {careerGroups.map(([roleName, items]) => (
                <div key={roleName} className="space-y-2">
                  <div className="text-[11px] font-bold text-gray-900 border-l-2 pl-2" style={{ borderColor: accent }}>
                    {roleName}
                  </div>
                  <div className="space-y-2.5">
                    {items.map((exp) => renderExperienceCard(exp))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {visibleExp.map((exp) => renderExperienceCard(exp))}
            </div>
          )}
        </section>
      )}

      {visibleProjects.length > 0 && (
        <section data-resume-section-id="projects" className="mb-4 cursor-pointer">
          <h2 style={headingStyle}>■ プロジェクト実績</h2>
          <div className="space-y-2">
            {visibleProjects.map((proj) => {
              const bullets = stripHtmlToLines(proj.description);
              return (
                <div key={proj.id}>
                  <div className="flex justify-between items-baseline font-semibold">
                    <span>
                      {proj.name}
                      {proj.role ? `（${proj.role}）` : ""}
                    </span>
                    <span className="text-[10px] text-gray-600">
                      {formatJapanesePeriod(proj.date, calendarMode)}
                    </span>
                  </div>
                  {bullets.length > 0 && (
                    <ul className="list-disc pl-4 mt-0.5 space-y-0.5 text-gray-800">
                      {bullets.map((line, idx) => (
                        <li key={idx}>{line}</li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {formatMode !== "career" && skillLines.length > 0 && (
        <section data-resume-section-id="skills" className="mb-4 cursor-pointer">
          <h2 style={headingStyle}>■ 活かせる経験・知識・技術</h2>
          <ul className="list-disc pl-4 space-y-0.5 text-gray-800">
            {skillLines.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </section>
      )}

      {(visibleEdu.length > 0 || awards.length > 0) && (
        <section data-resume-section-id="education" className="mb-4 cursor-pointer">
          <h2 style={headingStyle}>■ 保有資格・語学・学歴</h2>
          <ul
            className="space-y-0.5 text-gray-800"
            style={{ listStyle: "none", paddingLeft: 0, margin: 0 }}
          >
            {awards.map((award) => (
              <li key={award.id}>
                {[award.title, award.subtitle].filter(Boolean).join(" / ")}
                {award.dateRange
                  ? `（${formatJapanesePeriod(award.dateRange, calendarMode)}）`
                  : ""}
              </li>
            ))}
            {visibleEdu.map((edu) => (
              <li key={edu.id}>
                {[edu.school, edu.major, edu.degree].filter(Boolean).join(" ")}
                {edu.startDate || edu.endDate
                  ? `（${formatJapanesePeriod(
                      [edu.startDate, edu.endDate].filter(Boolean).join(" - "),
                      calendarMode
                    )}）`
                  : ""}
              </li>
            ))}
          </ul>
        </section>
      )}

      {selfPrLines.length > 0 && (
        <section data-resume-section-id="basic" className="mb-3 cursor-pointer">
          <h2 style={headingStyle}>■ 自己PR</h2>
          <div className="space-y-1 text-gray-800">
            {selfPrLines.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </div>
        </section>
      )}

      <div className="text-right font-medium mt-3">以上</div>
    </div>
  );
};

export default React.memo(JPShokumukeirekishoTemplate);
