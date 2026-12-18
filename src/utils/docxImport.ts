import { parseMarkdownToResume } from "@/mcp/resumeTransform";
import type { ResumeData } from "@/types/resume";
import { decodeUtf8, readZipEntries } from "@/utils/zip";

function decodeCodePoint(codePoint: number, fallback: string): string {
  if (
    !Number.isInteger(codePoint) ||
    codePoint < 0 ||
    codePoint > 0x10ffff ||
    (codePoint >= 0xd800 && codePoint <= 0xdfff)
  ) {
    return fallback;
  }
  try {
    return String.fromCodePoint(codePoint);
  } catch {
    return fallback;
  }
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (full, num: string) =>
      decodeCodePoint(Number.parseInt(num, 10), full)
    )
    .replace(/&#x([0-9a-fA-F]+);/g, (full, hex: string) =>
      decodeCodePoint(Number.parseInt(hex, 16), full)
    )
    .replace(/&amp;/g, "&");
}

export function extractLinesFromDocxXml(documentXml: string): string[] {
  const paragraphs: string[] = [];
  const pMatches = documentXml.match(/<w:p\b[\s\S]*?<\/w:p>/g) ?? [];
  const tokenRegex =
    /<w:t\b[^>]*>([\s\S]*?)<\/w:t>|<w:(tab|br|cr)\b[^>]*?(?:\/>|><\/w:\2>)/g;

  for (const pXml of pMatches) {
    const textRuns: string[] = [];
    tokenRegex.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = tokenRegex.exec(pXml)) !== null) {
      if (match[1] !== undefined) {
        textRuns.push(decodeXmlEntities(match[1]));
      } else if (match[2] === "tab") {
        textRuns.push(" ");
      } else if (match[2] === "br" || match[2] === "cr") {
        textRuns.push("\n");
      }
    }

    const joined = textRuns.join("");
    for (const part of joined.split("\n")) {
      const line = part.replace(/\s+/g, " ").trim();
      if (line) {
        paragraphs.push(line);
      }
    }
  }
  return paragraphs;
}

export async function extractTextFromDocxBuffer(
  buffer: ArrayBuffer | Uint8Array
): Promise<{ rawText: string; lines: string[] }> {
  const entries = await readZipEntries(buffer);
  const docBytes = entries.get("word/document.xml");
  if (!docBytes) {
    throw new Error("Invalid DOCX file: word/document.xml missing");
  }
  const xml = decodeUtf8(docBytes);
  const lines = extractLinesFromDocxXml(xml);
  return {
    lines,
    rawText: lines.join("\n"),
  };
}

const SECTION_PATTERNS: Array<{ heading: string; re: RegExp }> = [
  {
    heading: "Contact",
    re: /^(?:contact|contact info|contact information|personal info|personal details|联系方式|聯絡方式|基本信息|基本資訊|連絡先|kontakt|coordonnées)$/i,
  },
  {
    heading: "Summary",
    re: /^(?:summary|professional summary|profile|about me|objective|career objective|profil|über mich|kurzprofil|à propos|résumé|自己PR|職務要約|个人总结|自我评价|個人簡介|自我評價|個人總結)$/i,
  },
  {
    heading: "Experience",
    re: /^(?:experience|work experience|professional experience|employment history|employment|berufserfahrung|praxiserfahrung|expériences?\s*professionnelles?|職歴|職務経歴|工作经历|工作经验|工作經歷|工作經驗|实习经历|實習經歷)$/i,
  },
  {
    heading: "Projects",
    re: /^(?:projects|selected projects|key projects|projekte|projets|プロジェクト|项目经历|项目经验|專案經驗|專案經歷|項目經驗|項目經歷)$/i,
  },
  {
    heading: "Education",
    re: /^(?:education|academic background|ausbildung|studium|bildung|formation|études|学歴|教育背景|教育经历|學歷|學歷背景|教育經歷)$/i,
  },
  {
    heading: "Skills",
    re: /^(?:skills|technical skills|core competencies|technologies|kenntnisse|fähigkeiten|compétences|スキル|技術スタック|专业技能|技能清单|專業技能|技能清單|核心技能)$/i,
  },
  {
    heading: "Publications",
    re: /^(?:publications|papers|research|publikationen|論文|论文|发表论文|學術論文|發表論文)$/i,
  },
  {
    heading: "Languages",
    re: /^(?:languages|sprachen|langues|語学|语言能力|語言能力)$/i,
  },
];

const UNICODE_IMPORT_NORMALIZE_RE = /[\u2E80-\u2FD5\uF900-\uFAFF\uFB00-\uFB06]/g;

function normalizeImportLine(raw: string): string {
  return raw
    .replace(UNICODE_IMPORT_NORMALIZE_RE, (ch) => ch.normalize("NFKC"))
    .replace(/\s+/g, " ")
    .trim();
}

function collapseSpacedHeading(line: string): string {
  // Collapse design-tool tracked-out headings like "E X P E R I E N C E" or "W O R K   E X P E R I E N C E"
  if (/^(?:[A-Za-z]\s){3,}[A-Za-z]$/.test(line)) {
    return line.replace(/\s+/g, "");
  }
  return line;
}

function matchSectionHeading(line: string): string | null {
  const rawCleaned = line
    .replace(/^#+\s*/, "")
    .replace(/[:：]+$/, "")
    .trim();
  if (!rawCleaned || rawCleaned.length > 56) return null;
  const candidates = [rawCleaned];
  const collapsed = collapseSpacedHeading(rawCleaned);
  if (collapsed !== rawCleaned) {
    candidates.push(collapsed);
  }
  // Also allow spaces inside short CJK section titles (e.g. "工 作 经 历" -> "工作经历")
  if (/^[\u4e00-\u9fff\s]{3,16}$/.test(rawCleaned) && rawCleaned.includes(" ")) {
    candidates.push(rawCleaned.replace(/\s+/g, ""));
  }
  for (const candidate of candidates) {
    for (const entry of SECTION_PATTERNS) {
      if (entry.re.test(candidate)) {
        return entry.heading;
      }
    }
  }
  return null;
}

const MONTH_TOKEN =
  "(?:Jan(?:uary|v\\.?|vier)?|Feb(?:ruary)?|Fév(?:r\\.?|rier)?|Mar(?:ch)?|Mär(?:z)?|Apr(?:il)?|Avr(?:il)?|May|Mai|Jun(?:e)?|Juin|Jul(?:y)?|Juil(?:let)?|Aug(?:ust)?|Août|Sep(?:t(?:ember|embre)?)?|Oct(?:ober|obre)?|Okt(?:ober)?|Nov(?:ember|embre)?|Dec(?:ember)?|Déc(?:embre)?|Dez(?:ember)?)";
const DATE_POINT =
  `(?:(?:${MONTH_TOKEN}\\.?\\s+(?:19|20)\\d{2})|(?:(?:19|20)\\d{2}(?:[./-]\\d{1,2}|年\\d{1,2}月?)?))`;
const DATE_END_POINT =
  `(?:${DATE_POINT}|present|now|current|heute|aktuell|présent|現在|至今|现在)`;

const DATE_HINT_RE = new RegExp(
  `${DATE_POINT}\\s*(?:[-–—~～]|to|bis|à)\\s*${DATE_END_POINT}`,
  "i"
);

const STANDALONE_DATE_LINE_RE = new RegExp(
  `^${DATE_POINT}\\s*(?:[-–—~～]|to|bis|à)\\s*${DATE_END_POINT}$`,
  "i"
);

const PAGE_BREAK_LINE_RE = /^-{2,}\s*page\s*break\s*-{2,}$/i;

const CONTACT_SEGMENT_RE =
  /^(?:[^\s@]+@[^\s@]+\.[^\s@]+|https?:\/\/\S+|(?:www\.|linkedin\.com|github\.com|gitlab\.com|bitbucket\.org|x\.com|twitter\.com|medium\.com|portfolio\.)\S+|(?:\+?\(\d{2,4}\)|\+?\d)[\d\s().-]{5,}\d|(?:email|e-mail|phone|tel|mobile|location|address|city|github|linkedin|website|portfolio|blog|邮箱|郵箱|電子郵件|電郵|电话|電話|手机|手機|地址|城市|地点|地點|所在地|メール|現住所)\s*[:：].+|〒\d{3}-?\d{4}.*)$/i;

const US_CITY_STATE_RE = /^[A-Z][a-zA-Z.\s'-]{1,28},\s*[A-Z]{2}(?:\s+\d{5})?$/;

const TITLE_HINT_RE =
  /\b(?:engineer|developer|architect|manager|director|lead|designer|scientist|analyst|consultant|specialist|intern|officer|vp|cto|ceo|founder|researcher|professor|product|software|frontend|backend|fullstack|full-stack|devops|sre|mobile|ios|android|data|ml|ai)\b|工程师|工程師|開發|开发|经理|經理|總監|总监|架构师|架構師|设计师|設計師|エンジニア|マネージャー/i;

function isContactLikeSegment(seg: string): boolean {
  const s = seg.trim();
  if (!s) return true;
  if (CONTACT_SEGMENT_RE.test(s)) return true;
  if (US_CITY_STATE_RE.test(s)) return true;
  // Bare domain URL without protocol
  if (!/\s/.test(s) && /^[a-z0-9-]+\.[a-z]{2,}(?:\/\S*)?$/i.test(s)) return true;
  return false;
}

function isLikelyEntryHeading(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return false;
  // Never split numbered or bulleted list items into new experience entries
  if (/^(?:[•·▪◦‣*\-–—]|\d+[.)])\s+/.test(trimmed)) return false;
  // Very long narrative sentences ending with period are descriptions, not headings
  const endsWithSentencePeriod =
    /[.。!?]$/.test(trimmed) &&
    !/(?:Inc|Ltd|Corp|Co|LLC|L\.L\.C|Pte|GmbH|AG|S\.A|B\.V)\.$/.test(trimmed);
  if (endsWithSentencePeriod && trimmed.length > 90) return false;
  // Lowercase-starting line is almost always a wrapped continuation of a bullet/paragraph
  if (/^[a-z]/.test(trimmed)) return false;

  const dateMatch = DATE_HINT_RE.exec(trimmed);
  if (dateMatch) {
    // Only treat as entry heading if the date range appears near the end or after a separator
    const afterDate = trimmed.slice(dateMatch.index + dateMatch[0].length).trim();
    if (afterDate.length <= 24) {
      return true;
    }
  }

  if (trimmed.includes("|")) {
    const parts = trimmed.split("|").map((p) => p.trim()).filter(Boolean);
    if (parts.length >= 2 && parts.length <= 4 && !endsWithSentencePeriod) {
      // Pipe-separated structured heading (e.g. "Acme Corp | Senior Engineer | 2022-2025")
      return true;
    }
  }

  return false;
}

export function rawLinesToStructuredMarkdown(lines: string[]): string {
  const cleaned = lines
    .map((line) => normalizeImportLine(line))
    .filter((line) => Boolean(line) && !PAGE_BREAK_LINE_RE.test(line));
  if (cleaned.length === 0) return "";

  const out: string[] = [];
  const preSectionLines: string[] = [];
  let firstSectionIdx = cleaned.length;

  for (let i = 0; i < cleaned.length; i += 1) {
    if (matchSectionHeading(cleaned[i])) {
      firstSectionIdx = i;
      break;
    }
    preSectionLines.push(cleaned[i]);
  }

  // Classify pre-section lines so emails/phones/URLs are never misidentified as the name,
  // and wrapped multi-line names are preserved cleanly.
  if (preSectionLines.length > 0) {
    const identityCandidates: string[] = [];
    const contactSegments: string[] = [];

    for (const rawLine of preSectionLines) {
      const segments = rawLine
        .split(/\s*\|\s*/)
        .map((s) => s.replace(/^#+\s*/, "").trim())
        .filter(Boolean);
      for (const seg of segments) {
        if (isContactLikeSegment(seg)) {
          contactSegments.push(seg);
        } else {
          identityCandidates.push(seg);
        }
      }
    }

    let name = "";
    let title = "";
    const leftoverIdentity: string[] = [];

    if (identityCandidates.length > 0) {
      // Check if candidate 0 and candidate 1 are actually a wrapped 2-line name
      // (neither looks like a job title, both are short name fragments).
      name = identityCandidates[0];
      let nextIdx = 1;
      if (
        identityCandidates.length >= 2 &&
        !TITLE_HINT_RE.test(identityCandidates[0]) &&
        !TITLE_HINT_RE.test(identityCandidates[1]) &&
        identityCandidates[0].split(/\s+/).length <= 3 &&
        identityCandidates[1].split(/\s+/).length <= 2 &&
        identityCandidates[1].length <= 24 &&
        identityCandidates.length >= 3 &&
        TITLE_HINT_RE.test(identityCandidates[2])
      ) {
        name = `${identityCandidates[0]} ${identityCandidates[1]}`;
        nextIdx = 2;
      }

      if (nextIdx < identityCandidates.length) {
        title = identityCandidates[nextIdx];
        nextIdx += 1;
      }
      for (let j = nextIdx; j < identityCandidates.length; j += 1) {
        leftoverIdentity.push(identityCandidates[j]);
      }
    }

    if (name) {
      out.push(`# ${name}`);
    }
    if (title) {
      out.push(title);
    }
    for (const extra of leftoverIdentity) {
      contactSegments.push(extra);
    }
    if (contactSegments.length > 0) {
      out.push(contactSegments.join(" | "));
    }
  }

  let inSection: string | null = null;

  for (let i = firstSectionIdx; i < cleaned.length; i += 1) {
    const line = cleaned[i];
    const section = matchSectionHeading(line);
    if (section) {
      inSection = section;
      out.push("", `## ${section}`);
      continue;
    }

    const isBullet = /^[•·▪◦‣*\-–—]\s+/.test(line);
    if (isBullet) {
      out.push(`- ${line.replace(/^[•·▪◦‣*\-–—]\s+/, "")}`);
      continue;
    }

    const isNumberedItem = /^\d+[.)]\s+/.test(line);
    if (isNumberedItem && inSection && inSection !== "Skills") {
      out.push(`- ${line.replace(/^\d+[.)]\s+/, "")}`);
      continue;
    }

    if (
      inSection === "Experience" ||
      inSection === "Projects" ||
      inSection === "Education"
    ) {
      const nextLine = cleaned[i + 1];
      const nextNextLine = cleaned[i + 2];
      const isShortNonBulletHeading = (candidate: string | undefined) =>
        Boolean(
          candidate &&
            candidate.length <= 90 &&
            !/^(?:[•·▪◦‣*\-–—]|\d+[.)])\s+/.test(candidate) &&
            !matchSectionHeading(candidate) &&
            !STANDALONE_DATE_LINE_RE.test(candidate) &&
            !/[.。!?]$/.test(candidate)
        );

      // Handle 3-line Education / Experience blocks:
      //   UC Berkeley
      //   B.A. Cognitive Science
      //   Sep 2015 - May 2019
      if (
        isShortNonBulletHeading(line) &&
        isShortNonBulletHeading(nextLine) &&
        nextNextLine &&
        STANDALONE_DATE_LINE_RE.test(nextNextLine)
      ) {
        out.push("", `### ${line} | ${nextLine} | ${nextNextLine}`);
        i += 2;
        continue;
      }

      // Handle 2-line Experience / Project / Education blocks:
      //   Apex Cloud Inc. - Staff Product Designer
      //   Mar 2022 - Present
      if (
        isShortNonBulletHeading(line) &&
        nextLine &&
        STANDALONE_DATE_LINE_RE.test(nextLine)
      ) {
        out.push("", `### ${line} | ${nextLine}`);
        i += 1;
        continue;
      }

      if (isLikelyEntryHeading(line)) {
        out.push("", `### ${line}`);
        continue;
      }
    }

    if (inSection === "Skills") {
      out.push(`- ${line}`);
      continue;
    }

    out.push(line);
  }

  return out.join("\n").trim();
}

export function parseRawResumeTextToResume(
  rawText: string,
  options: {
    locale?: string;
    templateId?: string;
    title?: string;
  } = {}
): ResumeData {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const markdown = rawLinesToStructuredMarkdown(lines);
  return parseMarkdownToResume(markdown, {
    locale: options.locale,
    templateId: options.templateId ?? "classic",
    title: options.title,
  });
}
