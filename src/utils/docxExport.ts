import type { ResumeData, ResumePageSize } from "@/types/resume";
import { getClassicContacts } from "@/lib/classicContacts";
import {
  formatCefrLevelLabel,
  resolveComplianceMode,
} from "@/lib/regionalCompliance";
import { getProjectLinkMeta } from "@/lib/projectLink";
import { getPublicationPaperLabels, getPublicationStatusLabel } from "@/lib/publication";
import { normalizeLinkHref } from "@/lib/richText";
import { formatDateRange, formatDateString, normalizeDateFormat } from "@/lib/utils";
import { normalizePageSize } from "@/utils/resumeLayout";
import { normalizePdfText } from "@/pdf/metadata";

export interface DocxExportOptions {
  locale?: string;
  translateLabel?: (key: string) => string;
  /** Redact direct personal contact details (email, phone) for recruiter forwarding. */
  redactContacts?: boolean;
}

// ---------- Minimal Zero-Dependency Stored-ZIP Writer (OOXML-compliant) ----------

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

interface ZipEntry {
  name: string;
  data: Uint8Array;
}

function buildZipBytes(entries: ZipEntry[]): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const data = entry.data;
    const checksum = crc32(data);
    const size = data.length;

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true); // Local file header signature
    lv.setUint16(4, 20, true); // Version needed to extract (2.0)
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // Compression method 0 = store
    lv.setUint16(10, 0, true); // Mod time
    lv.setUint16(12, 0x5421, true); // Mod date
    lv.setUint32(14, checksum, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, data);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true); // Central directory file header signature
    cv.setUint16(4, 20, true); // Version made by
    cv.setUint16(6, 20, true); // Version needed
    cv.setUint16(8, 0x0800, true); // UTF-8
    cv.setUint16(10, 0, true); // Store
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, checksum, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + size;
  }

  const centralSize = centralParts.reduce((acc, part) => acc + part.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalSize = offset + centralSize + eocd.length;
  const result = new Uint8Array(totalSize);
  let cursor = 0;
  for (const part of localParts) {
    result.set(part, cursor);
    cursor += part.length;
  }
  for (const part of centralParts) {
    result.set(part, cursor);
    cursor += part.length;
  }
  result.set(eocd, cursor);
  return result;
}

// ---------- XML & OOXML Helpers ----------

const XML_ILLEGAL_CHARS_RE = /[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/g;

function escapeXml(value?: string | null): string {
  return normalizePdfText(value ?? "")
    .replace(XML_ILLEGAL_CHARS_RE, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function getPageTwips(pageSize: ResumePageSize): {
  width: number;
  height: number;
  margin: number;
  rightTabPos: number;
} {
  // 1 inch = 1440 twips, 1 mm ≈ 56.6929 twips
  if (pageSize === "LETTER") {
    const width = 12240; // 8.5 in
    const height = 15840; // 11 in
    const margin = 936; // 0.65 in
    return { width, height, margin, rightTabPos: width - margin * 2 };
  }
  if (pageSize === "B5") {
    const width = 10318; // 182 mm
    const height = 14570; // 257 mm
    const margin = 850;
    return { width, height, margin, rightTabPos: width - margin * 2 };
  }
  // A4: 210mm x 297mm
  const width = 11906;
  const height = 16838;
  const margin = 907; // ~16 mm
  return { width, height, margin, rightTabPos: width - margin * 2 };
}

function runXml(
  text: string,
  opts: {
    bold?: boolean;
    italic?: boolean;
    sizeHalfPt?: number;
    color?: string;
    underline?: boolean;
  } = {}
): string {
  const rPr: string[] = [];
  if (opts.bold) rPr.push("<w:b/>");
  if (opts.italic) rPr.push("<w:i/>");
  if (opts.color) rPr.push(`<w:color w:val="${opts.color.replace(/^#/, "")}"/>`);
  if (opts.sizeHalfPt) {
    rPr.push(`<w:sz w:val="${opts.sizeHalfPt}"/>`, `<w:szCs w:val="${opts.sizeHalfPt}"/>`);
  }
  if (opts.underline) rPr.push('<w:u w:val="single"/>');
  const rPrBlock = rPr.length ? `<w:rPr>${rPr.join("")}</w:rPr>` : "";
  return `<w:r>${rPrBlock}<w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r>`;
}

function cleanColorHex(hex?: string): string {
  const normalized = (hex ?? "#111111").replace(/^#/, "").trim();
  return /^[0-9a-fA-F]{6}$/.test(normalized) ? normalized.toUpperCase() : "111111";
}

function sectionHeadingParagraph(title: string, accentHex: string): string {
  return [
    "<w:p>",
    "<w:pPr>",
    "<w:keepNext/>",
    `<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="3" w:color="${accentHex}"/></w:pBdr>`,
    '<w:spacing w:before="200" w:after="80" w:line="260" w:lineRule="auto"/>',
    "</w:pPr>",
    runXml(title.toUpperCase(), { bold: true, sizeHalfPt: 22, color: accentHex }),
    "</w:p>",
  ].join("");
}

/**
 * Clean, table-free two-sided header row using a right-aligned tab stop.
 * Zero invisible tables — 100% ATS & Workday safe, easily editable in Word/Google Docs.
 */
function entryHeaderParagraph(
  leftPrimary: string,
  leftSecondary: string,
  rightDate: string,
  rightTabPos: number,
  hyperlinkRelId?: string,
  hyperlinkLabel?: string
): string {
  const runs: string[] = [];
  if (leftPrimary) {
    runs.push(runXml(leftPrimary, { bold: true, sizeHalfPt: 21, color: "111111" }));
  }
  if (leftSecondary) {
    if (leftPrimary) {
      runs.push(runXml("  |  ", { sizeHalfPt: 20, color: "666666" }));
    }
    runs.push(runXml(leftSecondary, { italic: true, sizeHalfPt: 20, color: "333333" }));
  }
  if (hyperlinkRelId && hyperlinkLabel) {
    runs.push(runXml("  ·  ", { sizeHalfPt: 19, color: "666666" }));
    runs.push(
      `<w:hyperlink r:id="${hyperlinkRelId}">${runXml(hyperlinkLabel, {
        sizeHalfPt: 19,
        color: "1D4ED8",
        underline: true,
      })}</w:hyperlink>`
    );
  }
  if (rightDate) {
    runs.push("<w:r><w:tab/></w:r>");
    runs.push(runXml(rightDate, { sizeHalfPt: 19, color: "4B5563" }));
  }

  return [
    "<w:p>",
    "<w:pPr>",
    "<w:keepNext/>",
    `<w:tabs><w:tab w:val="right" w:pos="${rightTabPos}"/></w:tabs>`,
    '<w:spacing w:before="110" w:after="40" w:line="260" w:lineRule="auto"/>',
    "</w:pPr>",
    runs.join(""),
    "</w:p>",
  ].join("");
}

function bodyParagraph(text: string, isBullet = false): string {
  if (!text.trim()) return "";
  if (isBullet) {
    return [
      "<w:p>",
      "<w:pPr>",
      '<w:spacing w:before="20" w:after="40" w:line="265" w:lineRule="auto"/>',
      '<w:ind w:left="320" w:hanging="180"/>',
      "</w:pPr>",
      runXml("•  ", { sizeHalfPt: 20, color: "374151" }),
      runXml(text.trim(), { sizeHalfPt: 20, color: "1F2937" }),
      "</w:p>",
    ].join("");
  }
  return [
    "<w:p>",
    "<w:pPr>",
    '<w:spacing w:before="30" w:after="60" w:line="265" w:lineRule="auto"/>',
    "</w:pPr>",
    runXml(text.trim(), { sizeHalfPt: 20, color: "1F2937" }),
    "</w:p>",
  ].join("");
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&#(\d+);/g, (_, dec: string) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&amp;/gi, "&");
}

function htmlToDocxParagraphs(html?: string): string[] {
  if (!html) return [];
  const result: string[] = [];
  let buffer = "";
  let liDepth = 0;

  const flush = (isBullet: boolean) => {
    if (!buffer) return;
    const decoded = decodeHtmlEntities(buffer);
    buffer = "";
    for (const rawLine of decoded.split(/\r?\n/)) {
      const cleaned = rawLine
        .replace(/\s+/g, " ")
        .trim()
        .replace(isBullet ? /^[•\-–]\s*/ : /^$/, "")
        .trim();
      if (cleaned) {
        result.push(bodyParagraph(cleaned, isBullet));
      }
    }
  };

  const tokenRe = /(<\/?[a-zA-Z][^>]*>|<!--[\s\S]*?-->)/g;
  let lastIndex = 0;
  for (const match of html.matchAll(tokenRe)) {
    const index = match.index ?? 0;
    if (index > lastIndex) {
      buffer += html.slice(lastIndex, index);
    }
    lastIndex = index + match[0].length;

    const tag = match[0];
    const tagMatch = tag.match(/^<(\/?)([a-zA-Z0-9]+)/);
    if (!tagMatch) continue;
    const isClosing = tagMatch[1] === "/";
    const tagName = tagMatch[2].toLowerCase();

    if (tagName === "li") {
      if (isClosing) {
        flush(liDepth > 0);
        liDepth = Math.max(0, liDepth - 1);
      } else {
        flush(liDepth > 0);
        liDepth += 1;
      }
    } else if (
      tagName === "br" ||
      tagName === "ul" ||
      tagName === "ol" ||
      (isClosing &&
        (tagName === "p" ||
          tagName === "div" ||
          tagName === "tr" ||
          /^h[1-6]$/.test(tagName)))
    ) {
      flush(liDepth > 0);
    } else if (
      !isClosing &&
      (tagName === "p" || tagName === "div" || /^h[1-6]$/.test(tagName))
    ) {
      flush(liDepth > 0);
    }
  }

  if (lastIndex < html.length) {
    buffer += html.slice(lastIndex);
  }
  flush(liDepth > 0);

  return result.filter(Boolean);
}

/**
 * Generates a clean, table-free, ATS-safe OOXML .docx byte array 100% locally in browser.
 * Uses native paragraph styles + right-aligned tab stops (zero invisible tables or text boxes).
 */
export function buildCleanResumeDocxBytes(
  resume: ResumeData,
  options: DocxExportOptions = {}
): Uint8Array {
  const locale = options.locale ?? "en";
  const g = resume.globalSettings ?? {};
  const pageSize = normalizePageSize(g.pageSize);
  const twips = getPageTwips(pageSize);
  const accentHex = cleanColorHex(g.themeColor);
  const complianceMode = resolveComplianceMode(resume, locale);
  const formatDate = (value: string) => formatDateString(value, locale, g.dateFormat);

  const hyperlinks: { id: string; target: string }[] = [];
  const registerHyperlink = (rawUrl?: string): string | undefined => {
    const normalized = normalizeLinkHref(rawUrl ?? "");
    if (!normalized) return undefined;
    const id = `rIdLink${hyperlinks.length + 1}`;
    hyperlinks.push({ id, target: normalized });
    return id;
  };

  const paragraphs: string[] = [];

  // Header: Candidate Name, Headline, Contact Line
  const candidateName = (resume.basic.name || "").trim();
  const headline = (resume.basic.title || "").trim();
  if (candidateName) {
    paragraphs.push(
      [
        "<w:p>",
        "<w:pPr>",
        '<w:spacing w:before="0" w:after="40" w:line="280" w:lineRule="auto"/>',
        "</w:pPr>",
        runXml(candidateName, { bold: true, sizeHalfPt: 38, color: "111111" }),
        "</w:p>",
      ].join("")
    );
  }
  if (headline) {
    paragraphs.push(
      [
        "<w:p>",
        "<w:pPr>",
        '<w:spacing w:before="0" w:after="60" w:line="260" w:lineRule="auto"/>',
        "</w:pPr>",
        runXml(headline, { sizeHalfPt: 23, color: "374151" }),
        "</w:p>",
      ].join("")
    );
  }

  const rawContacts = getClassicContacts(
    resume.basic,
    locale,
    g.dateFormat,
    options.translateLabel,
    complianceMode
  );
  const visibleContacts = rawContacts.filter((field) => {
    if (!options.redactContacts) return true;
    return field.key !== "email" && field.key !== "phone";
  });

  if (visibleContacts.length > 0) {
    const contactRuns: string[] = [];
    visibleContacts.forEach((field, idx) => {
      if (idx > 0) {
        contactRuns.push(runXml("  |  ", { sizeHalfPt: 19, color: "9CA3AF" }));
      }
      const value = field.value.trim();
      const linkHref =
        field.href ||
        (field.key === "email"
          ? `mailto:${value}`
          : /^https?:\/\//i.test(value)
            ? value
            : undefined);
      const relId = linkHref ? registerHyperlink(linkHref) : undefined;
      if (relId) {
        contactRuns.push(
          `<w:hyperlink r:id="${relId}">${runXml(value, {
            sizeHalfPt: 19,
            color: "1D4ED8",
            underline: true,
          })}</w:hyperlink>`
        );
      } else {
        contactRuns.push(runXml(value, { sizeHalfPt: 19, color: "374151" }));
      }
    });
    paragraphs.push(
      [
        "<w:p>",
        "<w:pPr>",
        '<w:spacing w:before="0" w:after="120" w:line="250" w:lineRule="auto"/>',
        "</w:pPr>",
        contactRuns.join(""),
        "</w:p>",
      ].join("")
    );
  }

  // Body Sections in user-configured order
  const sections = [...(resume.menuSections ?? [])]
    .filter((s) => s.enabled && s.id !== "basic" && s.id !== "certificates")
    .sort((a, b) => a.order - b.order);

  for (const section of sections) {
    const sectionParagraphs: string[] = [];

    switch (section.id) {
      case "selfEvaluation": {
        sectionParagraphs.push(...htmlToDocxParagraphs(resume.selfEvaluationContent));
        break;
      }
      case "experience": {
        for (const exp of resume.experience ?? []) {
          if (exp.visible === false) continue;
          sectionParagraphs.push(
            entryHeaderParagraph(
              exp.company,
              exp.position,
              formatDate(exp.date),
              twips.rightTabPos
            )
          );
          sectionParagraphs.push(...htmlToDocxParagraphs(exp.details));
        }
        break;
      }
      case "projects": {
        for (const proj of resume.projects ?? []) {
          if (proj.visible === false) continue;
          const linkMeta = getProjectLinkMeta(proj, { preferFullUrl: g.centerSubtitle });
          const relId = linkMeta?.href ? registerHyperlink(linkMeta.href) : undefined;
          sectionParagraphs.push(
            entryHeaderParagraph(
              proj.name,
              proj.role,
              formatDate(proj.date),
              twips.rightTabPos,
              relId,
              linkMeta?.label
            )
          );
          sectionParagraphs.push(...htmlToDocxParagraphs(proj.description));
        }
        break;
      }
      case "education": {
        for (const edu of resume.education ?? []) {
          if (edu.visible === false) continue;
          const sub = [edu.degree, edu.major, edu.gpa ? `GPA: ${edu.gpa}` : ""]
            .filter(Boolean)
            .join(" · ");
          sectionParagraphs.push(
            entryHeaderParagraph(
              edu.school,
              sub,
              formatDateRange(edu.startDate, edu.endDate, locale, g.dateFormat),
              twips.rightTabPos
            )
          );
          sectionParagraphs.push(...htmlToDocxParagraphs(edu.description));
        }
        break;
      }
      case "publications": {
        const paperLabel = getPublicationPaperLabels(locale).paper;
        for (const pub of resume.publications ?? []) {
          if (pub.visible === false) continue;
          const relId = pub.link ? registerHyperlink(pub.link) : undefined;
          const dateLabel = normalizeDateFormat(g.dateFormat) ? formatDate(pub.date) : pub.date;
          const statusLabel = getPublicationStatusLabel(pub.status, locale);
          const subtitle = [pub.venue, statusLabel].filter(Boolean).join(" · ");
          sectionParagraphs.push(
            entryHeaderParagraph(
              pub.title,
              subtitle,
              dateLabel,
              twips.rightTabPos,
              relId,
              pub.link ? paperLabel : undefined
            )
          );
          if (pub.authors) sectionParagraphs.push(bodyParagraph(pub.authors, false));
          sectionParagraphs.push(...htmlToDocxParagraphs(pub.description));
        }
        break;
      }
      case "skills": {
        sectionParagraphs.push(...htmlToDocxParagraphs(resume.skillContent));
        const langSummary = (resume.languages ?? [])
          .filter((lang) => lang.visible !== false && lang.name.trim())
          .map((lang) => {
            const level = formatCefrLevelLabel(lang.level, locale);
            return `${lang.name.trim()} (${level}${lang.note?.trim() ? ` · ${lang.note.trim()}` : ""})`;
          })
          .join(", ");
        if (langSummary) {
          const fallbackLangLabel = (() => {
            const norm = locale.trim().toLowerCase();
            if (norm === "zh-hant" || norm.startsWith("zh-tw") || norm.startsWith("zh-hk") || norm.startsWith("zh-mo")) return "語言能力";
            if (norm.startsWith("zh")) return "语言能力";
            if (norm.startsWith("ja") || norm === "jp") return "語学力";
            if (norm.startsWith("de")) return "Sprachen";
            if (norm.startsWith("fr")) return "Langues";
            return "Languages";
          })();
          const label = options.translateLabel?.("languagesLabel") ?? fallbackLangLabel;
          sectionParagraphs.push(bodyParagraph(`${label}: ${langSummary}`, false));
        }
        break;
      }
      default: {
        const items = (resume.customData?.[section.id] ?? []).filter(
          (item) => item.visible !== false
        );
        for (const item of items) {
          sectionParagraphs.push(
            entryHeaderParagraph(
              item.title,
              item.subtitle,
              formatDate(item.dateRange),
              twips.rightTabPos
            )
          );
          sectionParagraphs.push(...htmlToDocxParagraphs(item.description));
        }
        break;
      }
    }

    if (sectionParagraphs.length > 0) {
      paragraphs.push(sectionHeadingParagraph(section.title, accentHex));
      paragraphs.push(...sectionParagraphs);
    }
  }

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
    ${paragraphs.join("\n    ")}
    <w:sectPr>
      <w:pgSz w:w="${twips.width}" w:h="${twips.height}"/>
      <w:pgMar w:top="${twips.margin}" w:right="${twips.margin}" w:bottom="${twips.margin}" w:left="${twips.margin}" w:header="450" w:footer="450" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;

  const eastAsiaFont = (() => {
    const norm = locale.trim().toLowerCase();
    if (norm.startsWith("ja") || norm === "jp") return "Noto Sans JP";
    if (norm === "zh-hant" || norm.startsWith("zh-tw") || norm.startsWith("zh-hk") || norm.startsWith("zh-mo")) return "Noto Sans TC";
    if (norm.startsWith("zh")) return "Noto Sans SC";
    return "Calibri";
  })();

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="${eastAsiaFont}" w:cs="Calibri"/>
        <w:sz w:val="20"/>
        <w:szCs w:val="20"/>
      </w:rPr>
    </w:rPrDefault>
  </w:docDefaults>
</w:styles>`;

  const documentRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
  ${hyperlinks
    .map(
      (link) =>
        `<Relationship Id="${link.id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${escapeXml(link.target)}" TargetMode="External"/>`
    )
    .join("\n  ")}
</Relationships>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
</Relationships>`;

  const nowIso = new Date().toISOString();
  const coreXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <dc:title>${escapeXml(resume.title || candidateName || "Resume")}</dc:title>
  <dc:creator>${escapeXml(candidateName)}</dc:creator>
  <dc:subject>${escapeXml(headline)}</dc:subject>
  <dcterms:created xsi:type="dcterms:W3CDTF">${nowIso}</dcterms:created>
  <dcterms:modified xsi:type="dcterms:W3CDTF">${nowIso}</dcterms:modified>
</cp:coreProperties>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
</Types>`;

  const encoder = new TextEncoder();
  return buildZipBytes([
    { name: "[Content_Types].xml", data: encoder.encode(contentTypesXml) },
    { name: "_rels/.rels", data: encoder.encode(rootRelsXml) },
    { name: "docProps/core.xml", data: encoder.encode(coreXml) },
    { name: "word/document.xml", data: encoder.encode(documentXml) },
    { name: "word/styles.xml", data: encoder.encode(stylesXml) },
    { name: "word/_rels/document.xml.rels", data: encoder.encode(documentRelsXml) },
  ]);
}

export function createCleanResumeDocxBlob(
  resume: ResumeData,
  options: DocxExportOptions = {}
): Blob {
  const bytes = buildCleanResumeDocxBytes(resume, options);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy.buffer], {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
}

export const buildResumeDocxBytes = buildCleanResumeDocxBytes;
export const createResumeDocxBlob = createCleanResumeDocxBlob;
