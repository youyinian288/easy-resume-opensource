import type { JpCalendarMode, ResumeData } from "@/types/resume";
import { formatJapaneseFullDate } from "@/lib/jpHelpers";

export interface SofujoInput {
  dateText: string;
  recipientCompany: string;
  recipientDepartment: string;
  senderPostalAndAddress: string;
  senderName: string;
  senderPhone: string;
  senderEmail: string;
  positionTitle: string;
  bodyHighlight: string;
  enclosures: string[];
  subject?: string;
  salutation?: string;
}

export function buildDefaultSofujoFromResume(
  resume?: ResumeData | null,
  now?: Date
): SofujoInput {
  const calendarMode: JpCalendarMode =
    resume?.globalSettings?.jpCalendarMode || "seireki";
  const dateText = resume
    ? formatJapaneseFullDate(
        resume.basic?.submissionDate?.trim() || now || new Date(),
        calendarMode
      )
    : now
      ? formatJapaneseFullDate(now, calendarMode)
      : "";
  const company = resume?.basic?.targetCompany?.trim() || "株式会社〇〇";
  const position = resume?.basic?.title?.trim() || "募集職種";
  const customSubject = resume?.basic?.coverLetterSubject?.trim();
  const customSalutation = resume?.basic?.coverLetterSalutation?.trim();
  const customBody = resume?.basic?.coverLetterContent?.trim();

  return {
    dateText,
    recipientCompany: company,
    recipientDepartment: customSalutation || "採用ご担当者様",
    senderPostalAndAddress: resume?.basic?.location?.trim() || "〒150-0041 東京都渋谷区〇〇",
    senderName: resume?.basic?.name?.trim() || "山田 太郎",
    senderPhone: resume?.basic?.phone?.trim() || "090-0000-0000",
    senderEmail: resume?.basic?.email?.trim() || "taro.yamada@example.jp",
    positionTitle: position,
    bodyHighlight:
      customBody ||
      `貴社の${position}の求人を拝見し、これまでの実務経験を活かして貢献したく応募いたしました。`,
    enclosures: ["履歴書　1通", "職務経歴書　1通"],
    ...(customSubject ? { subject: customSubject } : {}),
    ...(customSalutation ? { salutation: customSalutation } : {}),
  };
}

export function buildApplicationEmailTemplate(input: SofujoInput): {
  subject: string;
  body: string;
} {
  const subject =
    input.subject?.trim() ||
    `【応募書類の送付】${input.positionTitle}／${input.senderName}`;
  const recipientLine =
    input.salutation?.trim() || input.recipientDepartment;
  const enclosureLines = input.enclosures.map((item) => `・${item}`).join("\n");
  const body = `${input.recipientCompany}
${recipientLine}

お世話になっております。${input.senderName}と申します。

${input.bodyHighlight}
つきましては、下記の応募書類をPDFファイルにて添付いたしましたので、ご査収のほどよろしくお願い申し上げます。

【添付書類】
${enclosureLines}

ご多忙の折、大変恐縮ではございますが、面接の機会をいただけますと幸いです。
何卒よろしくお願い申し上げます。

----------------------------------------
${input.senderName}
住所：${input.senderPostalAndAddress}
電話：${input.senderPhone}
E-mail：${input.senderEmail}
----------------------------------------`;

  return { subject, body };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function printSofujoDocument(input: SofujoInput): void {
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.left = "-9999px";
  iframe.style.width = "1px";
  iframe.style.height = "1px";
  document.body.appendChild(iframe);

  const win = iframe.contentWindow;
  if (!win) {
    document.body.removeChild(iframe);
    return;
  }

  const enclosureHtml = input.enclosures
    .filter((line) => line.trim())
    .map((line) => `<li>${escapeHtml(line)}</li>`)
    .join("");
  const subjectText = input.subject?.trim() || "応募書類の送付について";
  const recipientLine = input.salutation?.trim() || input.recipientDepartment;
  const bodyParagraphsHtml = input.bodyHighlight
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => `<p style="text-indent: 1em;">${escapeHtml(line)}</p>`)
    .join("\n  ");

  const html = `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8" />
<title>送付状_${escapeHtml(input.senderName)}</title>
<style>
  @page { size: A4; margin: 24mm 22mm; }
  body {
    font-family: "Noto Serif JP", "Hiragino Mincho ProN", "Yu Mincho", serif;
    color: #111827;
    font-size: 11pt;
    line-height: 1.9;
    margin: 0;
  }
  .right { text-align: right; }
  .sender { text-align: right; margin-top: 14px; font-size: 10.5pt; line-height: 1.65; }
  .subject { text-align: center; font-size: 14pt; font-weight: 700; letter-spacing: 0.25em; margin: 28px 0 22px; }
  .ki { text-align: center; letter-spacing: 0.5em; margin: 26px 0 12px; font-weight: 600; }
  .enclosures { width: 260px; margin: 0 auto; padding-left: 18px; line-height: 1.8; }
  .end { text-align: right; margin-top: 26px; }
</style>
</head>
<body>
  <div class="right">${escapeHtml(input.dateText)}</div>
  <div style="margin-top: 16px;">
    <div>${escapeHtml(input.recipientCompany)}</div>
    <div>${escapeHtml(recipientLine)}</div>
  </div>
  <div class="sender">
    <div>${escapeHtml(input.senderPostalAndAddress)}</div>
    <div style="font-weight: 700; font-size: 11.5pt;">${escapeHtml(input.senderName)}</div>
    <div>TEL：${escapeHtml(input.senderPhone)}</div>
    <div>E-mail：${escapeHtml(input.senderEmail)}</div>
  </div>

  <div class="subject">${escapeHtml(subjectText)}</div>

  <p>拝啓　時下ますますご清栄のこととお慶び申し上げます。</p>
  ${bodyParagraphsHtml}
  <p style="text-indent: 1em;">つきましては、応募書類一式を送付いたしますので、ご査収のほどよろしくお願い申し上げます。ご多忙の折、大変恐縮ではございますが、面接の機会をいただけますと幸いです。</p>
  <p style="text-indent: 1em;">まずは略儀ながら書中をもちましてご挨拶申し上げます。</p>
  <div class="right">敬具</div>

  <div class="ki">記</div>
  <ul class="enclosures">${enclosureHtml}</ul>
  <div class="end">以上</div>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    win.removeEventListener("afterprint", cleanup);
    window.removeEventListener("afterprint", cleanup);
    if (document.body.contains(iframe)) {
      document.body.removeChild(iframe);
    }
  };

  const triggerPrint = async () => {
    try {
      if (win.document.fonts?.ready) {
        await Promise.race([
          win.document.fonts.ready,
          new Promise((resolve) => setTimeout(resolve, 3000)),
        ]);
      }
    } catch {
      // Proceed to print even if font readiness fails
    }
    if (cleaned || !document.body.contains(iframe)) return;
    win.addEventListener("afterprint", cleanup);
    window.addEventListener("afterprint", cleanup);
    win.focus();
    win.print();
    setTimeout(cleanup, 60_000);
  };

  void triggerPrint();
}
