import React from "react";
import type { JpCalendarMode, JpRirekishoPreset, ResumeData } from "@/types/resume";
import type { ResumeTemplate } from "@/types/template";
import {
  calculateAge,
  isPresentToken,
  parseDateParts,
  resolveStableDisplayDate,
  stripHtmlToLines,
} from "@/lib/regionalCompliance";
import {
  formatJapaneseFullDate,
  formatJapaneseYearLabel,
} from "@/lib/jpHelpers";
import { photoImageSource } from "@/utils/imageUtils";

interface Props {
  data: ResumeData;
  template: ResumeTemplate;
}

const PRESENT_RE = /^(現在|present|now|current|至今|现在)$/i;

function splitRange(range?: string): { start: string; end: string } {
  const raw = (range ?? "").trim();
  if (!raw) return { start: "", end: "" };
  const parts = raw.split(/\s*(?:–|—|\s-\s|~|～)\s*/);
  if (parts.length >= 2) {
    return { start: parts[0].trim(), end: parts[parts.length - 1].trim() };
  }
  return { start: raw, end: "" };
}

function toYearMonthCols(
  value: string | undefined,
  calendarMode: JpCalendarMode
): { year: string; month: string } {
  const parts = parseDateParts(value);
  if (!parts) return { year: "", month: "" };
  return {
    year: formatJapaneseYearLabel(parts.year, parts.month, calendarMode, parts.day),
    month: String(parts.month),
  };
}

function toSortKey(value?: string): number {
  const parts = parseDateParts(value);
  if (!parts) return Number.MAX_SAFE_INTEGER;
  return parts.year * 100 + parts.month;
}

function formatGenderValue(basic: ResumeData["basic"]): string {
  if (basic.gender === "male") return "男";
  if (basic.gender === "female") return "女";
  if (basic.gender === "other") return (basic.genderCustom || "").trim();
  return "";
}

const JPRirekishoTemplate: React.FC<Props> = ({ data }) => {
  const { basic } = data;
  const preset: JpRirekishoPreset =
    data.globalSettings?.jpRirekishoPreset || "mhlw";
  const calendarMode: JpCalendarMode =
    data.globalSettings?.jpCalendarMode || "seireki";
  const isLegacyJis = preset === "jis-legacy";
  const isNoPhoto = preset === "no-photo";
  const isArbeit = preset === "arbeit";
  const isShinsotsu = preset === "shinsotsu";
  const isForeigner = preset === "foreigner";
  const isTenshoku = preset === "tenshoku";

  const fontSize = Math.min(
    11.5,
    Math.max(9.2, (data.globalSettings?.baseFontSize || 14) * 0.71)
  );
  const isSectionEnabled = (id: string) =>
    data.menuSections?.find((s) => s.id === id)?.enabled !== false;

  const submissionDateInput = basic.submissionDate?.trim()
    ? basic.submissionDate
    : resolveStableDisplayDate(data.updatedAt);
  const referenceDate =
    parseDateParts(submissionDateInput) !== null
      ? (() => {
          const p = parseDateParts(submissionDateInput)!;
          return new Date(p.year, p.month - 1, p.day);
        })()
      : resolveStableDisplayDate(data.updatedAt);

  const headerDateText = formatJapaneseFullDate(submissionDateInput, calendarMode);
  const birthDateText = basic.birthDate
    ? formatJapaneseFullDate(basic.birthDate, calendarMode)
    : "";
  const age = calculateAge(basic.birthDate, referenceDate);
  const birthDisplay = birthDateText
    ? `${birthDateText}生${age !== null ? `（満${age}歳）` : ""}`
    : "";
  const genderDisplay = formatGenderValue(basic);

  const visibleEdu = isSectionEnabled("education")
    ? [...(data.education ?? [])]
        .filter((item) => item.visible !== false)
        .sort((a, b) => toSortKey(a.startDate) - toSortKey(b.startDate))
    : [];
  const visibleExp = isSectionEnabled("experience")
    ? [...(data.experience ?? [])]
        .filter((item) => item.visible !== false)
        .sort(
          (a, b) =>
            toSortKey(splitRange(a.date).start) - toSortKey(splitRange(b.date).start)
        )
    : [];
  const awards = Object.entries(data.customData ?? {})
    .filter(([id]) => isSectionEnabled(id))
    .flatMap(([, list]) => list)
    .filter((item) => item.visible !== false)
    .sort((a, b) => toSortKey(a.dateRange) - toSortKey(b.dateRange));

  const licenseSectionId =
    Object.keys(data.customData || {}).find(
      (key) => (data.customData?.[key]?.length ?? 0) > 0
    ) ||
    data.menuSections.find((s) => s.id.startsWith("custom"))?.id ||
    "basic";

  type HistoryRow = {
    year: string;
    month: string;
    text: string;
    centered?: boolean;
    rightAligned?: boolean;
    sectionId: "education" | "experience";
  };

  const historyRows: HistoryRow[] = [];
  if (visibleEdu.length > 0) {
    historyRows.push({ year: "", month: "", text: "学　歴", centered: true, sectionId: "education" });
    for (const edu of visibleEdu) {
      const schoolLabel = [edu.school, edu.major, edu.degree]
        .filter(Boolean)
        .join(" ");
      const startCols = toYearMonthCols(edu.startDate, calendarMode);
      const entrySuffix = (edu.entryLabel || "入学").trim();
      if (schoolLabel) {
        historyRows.push({
          year: startCols.year,
          month: startCols.month,
          text: entrySuffix ? `${schoolLabel} ${entrySuffix}` : schoolLabel,
          sectionId: "education",
        });
      }
      if (edu.endDate && schoolLabel) {
        if (isPresentToken(edu.endDate) || PRESENT_RE.test(edu.endDate.trim())) {
          const exitSuffix = (edu.exitLabel || "在学中").trim();
          historyRows.push({
            year: "",
            month: "",
            text: `${schoolLabel} ${exitSuffix}`,
            sectionId: "education",
          });
        } else {
          const endCols = toYearMonthCols(edu.endDate, calendarMode);
          const exitSuffix = (edu.exitLabel || "卒業").trim();
          historyRows.push({
            year: endCols.year,
            month: endCols.month,
            text: exitSuffix ? `${schoolLabel} ${exitSuffix}` : schoolLabel,
            sectionId: "education",
          });
        }
      }
    }
  }

  if (visibleExp.length > 0) {
    historyRows.push({ year: "", month: "", text: "職　歴", centered: true, sectionId: "experience" });
    for (const exp of visibleExp) {
      const { start, end } = splitRange(exp.date);
      const startCols = toYearMonthCols(start, calendarMode);
      const companyTitle = (exp.company || exp.position || "").trim();
      const entrySuffix = (exp.entryLabel || "入社").trim();
      historyRows.push({
        year: startCols.year,
        month: startCols.month,
        text: entrySuffix ? `${companyTitle} ${entrySuffix}` : companyTitle,
        sectionId: "experience",
      });
      if (end) {
        if (isPresentToken(end) || PRESENT_RE.test(end)) {
          historyRows.push({ year: "", month: "", text: "現在に至る", sectionId: "experience" });
        } else {
          const endCols = toYearMonthCols(end, calendarMode);
          const exitSuffix = (exp.exitLabel || "退社").trim();
          historyRows.push({
            year: endCols.year,
            month: endCols.month,
            text: exitSuffix ? `${companyTitle} ${exitSuffix}` : companyTitle,
            sectionId: "experience",
          });
        }
      }
    }
  }

  const fallbackHistorySection: "education" | "experience" =
    visibleExp.length > 0 ? "experience" : "education";
  if (historyRows.length > 0) {
    historyRows.push({
      year: "",
      month: "",
      text: "以上",
      rightAligned: true,
      sectionId: fallbackHistorySection,
    });
  }

  const minHistoryRows = isArbeit ? 8 : isTenshoku ? 16 : 13;
  const targetMinHistoryRows = Math.max(historyRows.length, minHistoryRows);
  while (historyRows.length < targetMinHistoryRows) {
    historyRows.push({ year: "", month: "", text: "", sectionId: fallbackHistorySection });
  }

  const licenseRows = awards.map((award) => {
    const cols = toYearMonthCols(award.dateRange, calendarMode);
    return {
      year: cols.year,
      month: cols.month,
      text: [award.title, award.subtitle].filter(Boolean).join(" / "),
    };
  });
  const minLicenseRows = isArbeit ? 3 : 6;
  while (licenseRows.length < minLicenseRows) {
    licenseRows.push({ year: "", month: "", text: "" });
  }

  const motivationSource = basic.motivation?.trim()
    ? basic.motivation
    : data.selfEvaluationContent;
  const motivationLines = stripHtmlToLines(motivationSource);
  const personalRequestsLines = stripHtmlToLines(
    basic.personalRequests !== undefined
      ? basic.personalRequests
      : "貴社規定に従います。"
  );

  const showPhotoSlot = !isNoPhoto;
  const showPhotoImage = Boolean(basic.photo) && basic.photoConfig?.visible !== false;

  const isAltContactSame = basic.altContactSameAsCurrent !== false;
  const altContactDisplay = isAltContactSame
    ? "同上"
    : basic.altContactLocation || "";

  const borderStyle = "1px solid #1f2937";
  const thinBorderStyle = "1px solid #9ca3af";
  const yearColWidth = calendarMode === "wareki" ? "60px" : "48px";

  return (
    <div
      className="w-full bg-white text-[#111827]"
      style={{
        fontSize: `${fontSize}px`,
        lineHeight: 1.48,
        lineBreak: "strict",
        overflowWrap: "break-word",
        fontFamily:
          data.globalSettings?.fontFamily ||
          '"Noto Sans JP", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif',
      }}
    >
      <div className="flex items-baseline justify-between mb-1.5">
        <div className="flex items-baseline gap-2.5">
          <h1 className="text-lg font-bold tracking-[0.45em]">履歴書</h1>
          {isForeigner && (
            <span className="text-[9px] text-gray-500">
              （在留資格・語学欄付き）
            </span>
          )}
        </div>
        <span className="text-[10px] text-gray-600">{headerDateText}現在</span>
      </div>

      {/* Personal Info & 3:4 (40x30mm) Photo */}
      <table
        data-resume-section-id="basic"
        className="w-full border-collapse mb-2 cursor-pointer"
        style={{ tableLayout: "fixed" }}
      >
        <tbody>
          <tr>
            <td style={{ verticalAlign: "top" }}>
              <table className="w-full border-collapse" style={{ border: borderStyle }}>
                <tbody>
                  <tr>
                    <td
                      className="px-2 py-1 text-[9px] text-gray-600"
                      style={{
                        width: "76px",
                        borderBottom: thinBorderStyle,
                        borderRight: thinBorderStyle,
                      }}
                    >
                      ふりがな
                    </td>
                    <td
                      colSpan={2}
                      className="px-2 py-1 text-[10px]"
                      style={{ borderBottom: thinBorderStyle }}
                    >
                      {basic.furigana || ""}
                    </td>
                  </tr>
                  <tr>
                    <td
                      className="px-2 py-2 text-[9px] text-gray-600 align-top"
                      style={{
                        borderBottom: borderStyle,
                        borderRight: thinBorderStyle,
                      }}
                    >
                      氏　名
                    </td>
                    <td
                      colSpan={2}
                      className="px-2 py-1.5 text-base font-bold"
                      style={{ borderBottom: borderStyle }}
                    >
                      {basic.name}
                      {isForeigner && basic.commonName?.trim() && (
                        <span className="ml-2 text-[10px] font-normal text-gray-600">
                          （通称名：{basic.commonName.trim()}）
                        </span>
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td
                      className="px-2 py-1.5 text-[9px] text-gray-600"
                      style={{
                        borderBottom: borderStyle,
                        borderRight: thinBorderStyle,
                      }}
                    >
                      生年月日
                    </td>
                    <td
                      className="px-2 py-1.5"
                      style={{
                        borderBottom: borderStyle,
                        borderRight: thinBorderStyle,
                      }}
                    >
                      {birthDisplay}
                    </td>
                    <td
                      className="px-2 py-1 text-center align-middle"
                      style={{ width: "86px", borderBottom: borderStyle }}
                    >
                      <div className="text-[8px] text-gray-500">※性別</div>
                      <div className="text-[10.5px] font-medium min-h-[14px]">
                        {genderDisplay}
                      </div>
                    </td>
                  </tr>
                  <tr>
                    <td
                      className="px-2 py-1 text-[8.5px] text-gray-600"
                      style={{
                        borderBottom: thinBorderStyle,
                        borderRight: thinBorderStyle,
                      }}
                    >
                      ふりがな
                    </td>
                    <td
                      colSpan={2}
                      className="px-2 py-1 text-[9.5px]"
                      style={{ borderBottom: thinBorderStyle }}
                    >
                      {basic.addressFurigana || ""}
                    </td>
                  </tr>
                  <tr>
                    <td
                      className="px-2 py-1.5 text-[9px] text-gray-600 align-top"
                      style={{
                        borderBottom: thinBorderStyle,
                        borderRight: thinBorderStyle,
                      }}
                    >
                      現住所
                    </td>
                    <td
                      colSpan={2}
                      className="px-2 py-1.5"
                      style={{ borderBottom: thinBorderStyle }}
                    >
                      {basic.location}
                    </td>
                  </tr>
                  <tr>
                    <td
                      className="px-2 py-1 text-[9px] text-gray-600"
                      style={{
                        borderBottom: thinBorderStyle,
                        borderRight: thinBorderStyle,
                      }}
                    >
                      電　話
                    </td>
                    <td
                      colSpan={2}
                      className="px-2 py-1"
                      style={{ borderBottom: thinBorderStyle }}
                    >
                      {basic.phone && /\d{3,}/.test(basic.phone) ? (
                        <a
                          href={`tel:${basic.phone.replace(/[^\d+]/g, "")}`}
                          className="text-inherit no-underline hover:underline"
                        >
                          {basic.phone}
                        </a>
                      ) : (
                        basic.phone
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td
                      className="px-2 py-1 text-[9px] text-gray-600"
                      style={{
                        borderBottom: isArbeit ? "none" : borderStyle,
                        borderRight: thinBorderStyle,
                      }}
                    >
                      E-mail
                    </td>
                    <td
                      colSpan={2}
                      className="px-2 py-1"
                      style={{ borderBottom: isArbeit ? "none" : borderStyle }}
                    >
                      {basic.email?.trim() ? (
                        <a
                          href={`mailto:${basic.email.trim()}`}
                          className="text-inherit no-underline hover:underline"
                        >
                          {basic.email}
                        </a>
                      ) : (
                        basic.email
                      )}
                    </td>
                  </tr>
                  {!isArbeit && (
                    <>
                      <tr>
                        <td
                          className="px-2 py-1 text-[8.5px] text-gray-600"
                          style={{
                            borderBottom: thinBorderStyle,
                            borderRight: thinBorderStyle,
                          }}
                        >
                          ふりがな
                        </td>
                        <td
                          colSpan={2}
                          className="px-2 py-1 text-[9px]"
                          style={{ borderBottom: thinBorderStyle }}
                        >
                          {isAltContactSame
                            ? ""
                            : basic.altContactFurigana || ""}
                        </td>
                      </tr>
                      <tr>
                        <td
                          className="px-2 py-1.5 text-[8.5px] text-gray-600 align-top"
                          style={{ borderRight: thinBorderStyle }}
                        >
                          連絡先
                          <div className="text-[7px] leading-tight text-gray-500 mt-0.5">
                            (現住所以外に連絡を希望する場合のみ記入)
                          </div>
                        </td>
                        <td colSpan={2} className="px-2 py-1.5 align-top">
                          <div>{altContactDisplay}</div>
                          {!isAltContactSame &&
                            (basic.altContactPhone || basic.altContactEmail) && (
                              <div className="text-[9px] text-gray-700 mt-0.5">
                                {[basic.altContactPhone, basic.altContactEmail]
                                  .filter(Boolean)
                                  .join(" / ")}
                              </div>
                            )}
                        </td>
                      </tr>
                    </>
                  )}
                </tbody>
              </table>
              <div className="text-[8px] text-gray-500 mt-0.5">
                ※「性別」欄:記載は任意です。未記載とすることも可能です。
              </div>
            </td>
            {showPhotoSlot && (
              <td
                style={{ width: "33mm", verticalAlign: "top", paddingLeft: "3mm" }}
              >
                <div
                  className={
                    showPhotoImage
                      ? "flex items-center justify-center overflow-hidden bg-gray-50"
                      : "flex items-center justify-center overflow-hidden bg-gray-50 text-center text-[7.5px] text-gray-500 px-1"
                  }
                  style={{
                    width: "30mm",
                    height: "40mm",
                    boxSizing: "border-box",
                    border: thinBorderStyle,
                  }}
                >
                  {showPhotoImage ? (
                    <img
                      src={photoImageSource(basic.photo)}
                      alt={basic.name}
                      style={{ width: "100%", height: "100%", display: "block" }}
                      className="object-cover"
                    />
                  ) : (
                    <div className="leading-snug text-left">
                      <div className="font-semibold text-center mb-1">
                        写真をはる位置
                      </div>
                      <div>写真をはる必要がある場合</div>
                      <div>1.縦36～40mm</div>
                      <div>　横24～30mm</div>
                      <div>2.本人単身胸から上</div>
                      <div>3.裏面のりづけ</div>
                    </div>
                  )}
                </div>
              </td>
            )}
          </tr>
        </tbody>
      </table>

      {/* Foreigner visa & language section */}
      {isForeigner && (
        <table
          data-resume-section-id="basic"
          className="w-full border-collapse mb-2 cursor-pointer"
          style={{ border: borderStyle, tableLayout: "fixed" }}
        >
          <tbody>
            <tr>
              <td
                className="px-2 py-1 text-[9px] bg-gray-50 text-gray-700 font-semibold"
                style={{ width: "90px", borderBottom: thinBorderStyle, borderRight: thinBorderStyle }}
              >
                国籍
              </td>
              <td
                className="px-2 py-1"
                style={{ borderBottom: thinBorderStyle, borderRight: thinBorderStyle }}
              >
                {basic.nationality || ""}
              </td>
              <td
                className="px-2 py-1 text-[9px] bg-gray-50 text-gray-700 font-semibold"
                style={{ width: "96px", borderBottom: thinBorderStyle, borderRight: thinBorderStyle }}
              >
                日本語レベル
              </td>
              <td className="px-2 py-1" style={{ borderBottom: thinBorderStyle }}>
                {basic.japaneseLevel || ""}
              </td>
            </tr>
            <tr>
              <td
                className="px-2 py-1 text-[9px] bg-gray-50 text-gray-700 font-semibold"
                style={{ borderRight: thinBorderStyle }}
              >
                在留資格・期限
              </td>
              <td className="px-2 py-1" style={{ borderRight: thinBorderStyle }}>
                {[basic.visaStatus, basic.visaExpiry ? `（期限：${basic.visaExpiry}）` : ""]
                  .filter(Boolean)
                  .join(" ")}
              </td>
              <td
                className="px-2 py-1 text-[9px] bg-gray-50 text-gray-700 font-semibold"
                style={{ borderRight: thinBorderStyle }}
              >
                就労制限・支援
              </td>
              <td className="px-2 py-1">{basic.visaSponsorNeeded || ""}</td>
            </tr>
          </tbody>
        </table>
      )}

      {/* 学歴・職歴 */}
      <table
        className="w-full border-collapse mb-2"
        style={{ border: borderStyle, tableLayout: "fixed" }}
      >
        <thead data-resume-section-id="education" className="cursor-pointer">
          <tr className="bg-gray-50 text-center text-[9px] font-semibold">
            <th
              className="py-1"
              style={{
                width: yearColWidth,
                borderBottom: borderStyle,
                borderRight: thinBorderStyle,
              }}
            >
              年
            </th>
            <th
              className="py-1"
              style={{
                width: "32px",
                borderBottom: borderStyle,
                borderRight: thinBorderStyle,
              }}
            >
              月
            </th>
            <th className="py-1" style={{ borderBottom: borderStyle }}>
              学歴・職歴（各別にまとめて書く）
            </th>
          </tr>
        </thead>
        <tbody>
          {historyRows.map((row, idx) => (
            <tr
              key={idx}
              data-resume-section-id={row.sectionId}
              className="cursor-pointer hover:bg-gray-50/70 transition-colors"
            >
              <td
                className="py-1 text-center"
                style={{
                  borderBottom: thinBorderStyle,
                  borderRight: thinBorderStyle,
                  height: "19px",
                }}
              >
                {row.year}
              </td>
              <td
                className="py-1 text-center"
                style={{
                  borderBottom: thinBorderStyle,
                  borderRight: thinBorderStyle,
                }}
              >
                {row.month}
              </td>
              <td
                className="px-2 py-1"
                style={{
                  borderBottom: thinBorderStyle,
                  textAlign: row.centered
                    ? "center"
                    : row.rightAligned
                      ? "right"
                      : "left",
                  fontWeight: row.centered ? 600 : 400,
                }}
              >
                {row.text}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* 免許・資格 */}
      <table
        data-resume-section-id={licenseSectionId}
        data-spread-break-candidate="true"
        className="w-full border-collapse mb-2 cursor-pointer"
        style={{ border: borderStyle, tableLayout: "fixed" }}
      >
        <thead className="cursor-pointer">
          <tr className="bg-gray-50 text-center text-[9px] font-semibold">
            <th
              className="py-1"
              style={{
                width: yearColWidth,
                borderBottom: borderStyle,
                borderRight: thinBorderStyle,
              }}
            >
              年
            </th>
            <th
              className="py-1"
              style={{
                width: "32px",
                borderBottom: borderStyle,
                borderRight: thinBorderStyle,
              }}
            >
              月
            </th>
            <th className="py-1" style={{ borderBottom: borderStyle }}>
              免許・資格
            </th>
          </tr>
        </thead>
        <tbody>
          {licenseRows.map((row, idx) => (
            <tr key={idx}>
              <td
                className="py-1 text-center"
                style={{
                  borderBottom: thinBorderStyle,
                  borderRight: thinBorderStyle,
                  height: "19px",
                }}
              >
                {row.year}
              </td>
              <td
                className="py-1 text-center"
                style={{
                  borderBottom: thinBorderStyle,
                  borderRight: thinBorderStyle,
                }}
              >
                {row.month}
              </td>
              <td className="px-2 py-1" style={{ borderBottom: thinBorderStyle }}>
                {row.text}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* 志望動機・特技・アピールポイント & 场景专用栏 & 本人希望記入欄 */}
      <table
        data-resume-section-id="basic"
        data-spread-break-candidate="true"
        className="w-full border-collapse cursor-pointer"
        style={{ border: borderStyle, tableLayout: "fixed" }}
      >
        <tbody>
          <tr>
            <td
              colSpan={2}
              className="p-2.5 align-top"
              style={{
                borderBottom: borderStyle,
                height: isShinsotsu ? "128px" : isArbeit ? "88px" : "136px",
              }}
            >
              <div className="text-[9px] font-semibold text-gray-600 mb-1.5">
                志望の動機、特技、好きな学科、アピールポイントなど
              </div>
              {motivationLines.map((line, i) => (
                <p key={i} className="mb-1.5 last:mb-0">
                  {line}
                </p>
              ))}
            </td>
          </tr>

          {isShinsotsu && (
            <tr>
              <td
                colSpan={2}
                className="p-2.5 align-top"
                style={{ borderBottom: borderStyle, height: "72px" }}
              >
                <div className="text-[9px] font-semibold text-gray-600 mb-1">
                  ゼミ・卒業研究・学生時代に力を入れたこと（ガクチカ）
                </div>
                <p className="whitespace-pre-line">{basic.seminarTopic || ""}</p>
              </td>
            </tr>
          )}

          {isArbeit && (
            <tr>
              <td
                colSpan={2}
                className="p-2.5 align-top"
                style={{ borderBottom: borderStyle, height: "54px" }}
              >
                <div className="text-[9px] font-semibold text-gray-600 mb-1">
                  希望勤務曜日・時間帯・勤務開始可能日
                </div>
                <p className="whitespace-pre-line">
                  {basic.shiftAvailability || ""}
                </p>
              </td>
            </tr>
          )}

          {isLegacyJis && (
            <>
              <tr>
                <td
                  className="px-2 py-1.5"
                  style={{
                    borderBottom: thinBorderStyle,
                    borderRight: thinBorderStyle,
                  }}
                >
                  <span className="text-[9px] text-gray-600 mr-2">最寄り駅：</span>
                  <span>{basic.nearestStation || ""}</span>
                </td>
                <td className="px-2 py-1.5" style={{ borderBottom: thinBorderStyle }}>
                  <span className="text-[9px] text-gray-600 mr-2">通勤時間：</span>
                  <span>{basic.commuteTime || ""}</span>
                </td>
              </tr>
              <tr>
                <td
                  className="px-2 py-1.5"
                  style={{
                    borderBottom: borderStyle,
                    borderRight: thinBorderStyle,
                  }}
                >
                  <span className="text-[9px] text-gray-600 mr-2">
                    扶養家族数（配偶者を除く）：
                  </span>
                  <span>{basic.dependentsCount || ""}</span>
                </td>
                <td className="px-2 py-1.5" style={{ borderBottom: borderStyle }}>
                  <span className="text-[9px] text-gray-600 mr-2">配偶者：</span>
                  <span>{basic.hasSpouse || ""}</span>
                </td>
              </tr>
            </>
          )}

          <tr>
            <td colSpan={2} className="p-2.5 align-top" style={{ height: "68px" }}>
              <div className="text-[9px] font-semibold text-gray-600 mb-1">
                本人希望記入欄（特に給料・職種・勤務時間・勤務地・その他についての希望などがあれば記入）
              </div>
              {personalRequestsLines.map((line, i) => (
                <p key={i} className="mb-1 last:mb-0">
                  {line}
                </p>
              ))}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
};

export default React.memo(JPRirekishoTemplate);
