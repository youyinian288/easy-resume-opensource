// Pure-browser PDF raw text extraction & ATS parsing diagnostics using pdfjs-dist.
// 100% client-side: uploaded PDFs never leave the user's browser.

export interface PdfParsingIssue {
  id:
    | "scannedOrImagePdf"
    | "multiColumnRisk"
    | "oversizedForJapan"
    | "oversizedForWeb"
    | "missingEmail"
    | "missingPhone"
    | "garbledSpacing"
    | "aiMetadataFootprint"
    | "ligatureCorruption"
    | "emDashHazard";
  severity: "fail" | "warn" | "pass";
  detail?: string;
}

export interface PdfAtsInspectionResult {
  fileName: string;
  fileSizeBytes: number;
  pageCount: number;
  rawText: string;
  pageTexts: string[];
  pagePreviews: string[];
  totalCharacters: number;
  estimatedColumns: number;
  isLikelyCanvaOrDesignTool: boolean;
  producer: string;
  creator: string;
  author: string;
  title: string;
  subject: string;
  hasAiOrToolFootprint: boolean;
  ligatureCount: number;
  emDashCount: number;
  issues: PdfParsingIssue[];
}

interface PositionedToken {
  str: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

let workerConfigured = false;

async function loadPdfJs() {
  const pdfjs = await import("pdfjs-dist");
  if (!workerConfigured && typeof window !== "undefined") {
    try {
      const workerUrl = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
      pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
    } catch {
      // Fallback: let pdfjs use fake worker in environments without worker bundling
    }
    workerConfigured = true;
  }
  return pdfjs;
}

const CJK_COMPAT_OR_RADICAL_RE = /[\u2E80-\u2FD5\uF900-\uFAFF]/g;
const CJK_IDEOGRAPH_END_RE = /[\u3040-\u30ff\u3400-\u9fff\uff00-\uffef]$/;
const CJK_IDEOGRAPH_START_RE = /^[\u3040-\u30ff\u3400-\u9fff\uff00-\uffef]/;

export function normalizePdfCjkCompatChars(input: string): string {
  return input.replace(CJK_COMPAT_OR_RADICAL_RE, (ch) => ch.normalize("NFKC"));
}

function buildLineFromRow(row: PositionedToken[]): {
  text: string;
  hasLargeGap: boolean;
} {
  const sortedRow = [...row].sort((a, b) => a.x - b.x);
  let line = "";
  let hasLargeGap = false;
  for (let i = 0; i < sortedRow.length; i += 1) {
    const cur = sortedRow[i];
    const prev = sortedRow[i - 1];
    const curStr = normalizePdfCjkCompatChars(cur.str);
    if (prev) {
      const gap = cur.x - (prev.x + prev.width);
      const minH = Math.min(prev.height || 10, cur.height || 10);
      const colGapThreshold = Math.max(24, minH * 2.4);
      const isAdjacentCjk =
        CJK_IDEOGRAPH_END_RE.test(line) && CJK_IDEOGRAPH_START_RE.test(curStr);
      const spaceThreshold = isAdjacentCjk ? Math.max(5.5, minH * 0.5) : 2.5;
      if (gap > 90) {
        hasLargeGap = true;
        line += "   |   ";
      } else if (gap > colGapThreshold) {
        line += "   |   ";
      } else if (gap > spaceThreshold && !line.endsWith(" ") && !curStr.startsWith(" ")) {
        line += " ";
      }
    }
    line += curStr;
  }
  const trimmed = line.replace(/\s{2,}/g, (m) => (m.includes("|") ? "  |  " : " ")).trim();
  return { text: trimmed, hasLargeGap };
}

function clusterTokensByY(tokens: PositionedToken[], tolerance = 3.5): PositionedToken[][] {
  const sorted = [...tokens].sort((a, b) => b.y - a.y || a.x - b.x);
  const rows: PositionedToken[][] = [];
  for (const token of sorted) {
    const lastRow = rows[rows.length - 1];
    if (lastRow && Math.abs(lastRow[0].y - token.y) <= tolerance) {
      lastRow.push(token);
    } else {
      rows.push([token]);
    }
  }
  return rows;
}

function detectTwoColumnSplitX(tokens: PositionedToken[]): number | null {
  if (tokens.length < 8) return null;
  const minX = Math.min(...tokens.map((t) => t.x));
  const maxRight = Math.max(...tokens.map((t) => t.x + t.width));
  const spanX = maxRight - minX;
  if (spanX < 260) return null;

  const minY = Math.min(...tokens.map((t) => t.y));
  const maxY = Math.max(...tokens.map((t) => t.y));
  const spanY = Math.max(1, maxY - minY);

  const searchMinX = minX + spanX * 0.2;
  const searchMaxX = minX + spanX * 0.58;

  // Candidate gutter boundaries come from right edges of tokens within the left-to-mid band.
  const candidateEdges = Array.from(
    new Set(
      tokens
        .map((t) => Math.round(t.x + t.width))
        .filter((edge) => edge >= searchMinX && edge <= searchMaxX)
    )
  ).sort((a, b) => a - b);

  let bestSplitX: number | null = null;
  let bestScore = 0;

  for (const leftEdge of candidateEdges) {
    const probeX = leftEdge + 2;
    const crossing = tokens.filter(
      (t) => t.x < probeX - 1 && t.x + t.width > probeX + 1
    );
    if (crossing.length > 0) continue;

    const leftTokens = tokens.filter((t) => t.x + t.width <= probeX + 1);
    const rightTokens = tokens.filter((t) => t.x >= probeX - 1);
    if (leftTokens.length < 4 || rightTokens.length < 4) continue;

    const actualLeftMax = Math.max(...leftTokens.map((t) => t.x + t.width));
    const actualRightMin = Math.min(...rightTokens.map((t) => t.x));
    const gutterWidth = actualRightMin - actualLeftMax;
    if (gutterWidth < 18) continue;

    const leftSpanY =
      Math.max(...leftTokens.map((t) => t.y)) - Math.min(...leftTokens.map((t) => t.y));
    const rightSpanY =
      Math.max(...rightTokens.map((t) => t.y)) - Math.min(...rightTokens.map((t) => t.y));
    const minColSpanY = Math.max(60, spanY * 0.2);
    if (leftSpanY < minColSpanY || rightSpanY < minColSpanY) continue;

    // Require genuine side-by-side vertical overlap between the two columns.
    const leftTop = Math.max(...leftTokens.map((t) => t.y));
    const leftBottom = Math.min(...leftTokens.map((t) => t.y));
    const rightTop = Math.max(...rightTokens.map((t) => t.y));
    const rightBottom = Math.min(...rightTokens.map((t) => t.y));
    const overlapY = Math.min(leftTop, rightTop) - Math.max(leftBottom, rightBottom);
    if (overlapY < minColSpanY) continue;

    // Require at least 3 tokens on both sides that sit in overlapping vertical bands
    // and ensure right column isn't just a narrow date column (< 120pt wide).
    const rightSpanX =
      Math.max(...rightTokens.map((t) => t.x + t.width)) - actualRightMin;
    if (rightSpanX < 140) continue;

    const score = gutterWidth * Math.min(leftTokens.length, rightTokens.length);
    if (score > bestScore) {
      bestScore = score;
      bestSplitX = (actualLeftMax + actualRightMin) / 2;
    }
  }

  return bestSplitX;
}

function reconstructLinesFromColumnTokens(tokens: PositionedToken[]): string[] {
  const rows = clusterTokensByY(tokens, 3.5);
  const out: string[] = [];
  for (const row of rows) {
    const { text } = buildLineFromRow(row);
    if (text) out.push(text);
  }
  return out;
}

export function reconstructLinesFromTokens(tokens: PositionedToken[]): {
  lines: string[];
  multiColumnRows: number;
  totalRows: number;
} {
  if (tokens.length === 0) {
    return { lines: [], multiColumnRows: 0, totalRows: 0 };
  }

  // Detect a 2-column resume header at the top of the page (e.g. Classic PDF:
  // large-font Name + medium-font Title on the left, smaller Contact grid on the right).
  // Separating left identity from right contacts prevents emails from becoming line 0
  // and keeps multi-line wrapped names intact.
  const heights = tokens
    .map((t) => t.height)
    .filter((h) => Number.isFinite(h) && h > 0)
    .sort((a, b) => a - b);
  const medianHeight = heights[Math.floor(heights.length / 2)] ?? 10;
  const maxY = Math.max(...tokens.map((t) => t.y));
  const minY = Math.min(...tokens.map((t) => t.y));
  const pageSpanY = Math.max(1, maxY - minY);
  const headerBandMinY = maxY - Math.min(180, pageSpanY * 0.28);

  const topTokens = tokens.filter((t) => t.y >= headerBandMinY);
  const largeNameTokens = topTokens.filter(
    (t) => t.height >= Math.max(16, medianHeight * 1.45)
  );

  let remainingTokens = tokens;
  const headerOutLines: string[] = [];
  let multiColumnRows = 0;
  let extraHeaderRowCount = 0;

  const SECTION_HEADING_TOKEN_RE =
    /^(?:summary|professional summary|profile|about me|objective|experience|work experience|professional experience|employment history|employment|projects|selected projects|education|academic background|skills|technical skills|core competencies|publications|languages|certifications|awards|berufserfahrung|ausbildung|kenntnisse|projekte|sprachen|expériences?\s*professionnelles?|formation|compétences|projets|langues|学歴|職歴|職務経歴|資格|免許|スキル|工作经历|工作经验|工作經歷|工作經驗|教育背景|學歷|學歷背景|项目经历|项目经验|專案經驗|專案經歷|专业技能|專業技能)[:：]?$/i;

  if (largeNameTokens.length > 0 && topTokens.length >= 4) {
    const nameMinX = Math.min(...largeNameTokens.map((t) => t.x));
    const nameMaxRight = Math.max(...largeNameTokens.map((t) => t.x + t.width));
    const nameMinY = Math.min(...largeNameTokens.map((t) => t.y));
    const nameMaxY = Math.max(...largeNameTokens.map((t) => t.y));

    // Never allow header extraction to cross into the first body section heading.
    const sectionHeadingRows = clusterTokensByY(
      tokens.filter((t) => t.y < nameMinY - 4),
      3.5
    );
    let firstSectionY = -Infinity;
    for (const row of sectionHeadingRows) {
      const rowText = [...row]
        .sort((a, b) => a.x - b.x)
        .map((t) => t.str)
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
      if (SECTION_HEADING_TOKEN_RE.test(rowText)) {
        firstSectionY = Math.max(...row.map((t) => t.y));
        break;
      }
    }

    // Look for right-hand contact column tokens sitting to the right of the name block
    // within the header vertical band (strictly above the first section heading).
    const initialSplitX = nameMaxRight + 10;
    const rightHeaderTokens = topTokens.filter(
      (t) =>
        t.x >= initialSplitX &&
        t.height < Math.max(15, medianHeight * 1.35) &&
        t.y > firstSectionY + 4
    );

    if (rightHeaderTokens.length > 0) {
      const rightMaxY = Math.max(...rightHeaderTokens.map((t) => t.y));
      const rightMinY = Math.min(...rightHeaderTokens.map((t) => t.y));
      const rightMinX = Math.min(...rightHeaderTokens.map((t) => t.x));
      // A true 2-column header has right-hand contacts sitting BESIDE the name
      // vertically (overlapping the name Y band), not a stacked single-column
      // contact bar sitting entirely below the name and title.
      const overlapsNameVertically = rightMaxY >= nameMinY - 6;
      // Use the actual right-column left edge as the horizontal split so a job title
      // wider than the candidate's short name (e.g. "Senior Backend Engineer" under
      // "Ethan Lin") stays in the left identity column instead of leaking right.
      const splitX = Math.max(initialSplitX, rightMinX - 8);
      // Include title tokens directly under the name on the left side, clamped strictly
      // above the first section heading (e.g. "Experience").
      const rawHeaderBottomY = Math.min(nameMinY - 24, rightMinY - 4);
      const headerBottomY =
        firstSectionY > -Infinity
          ? Math.max(rawHeaderBottomY, firstSectionY + 4)
          : rawHeaderBottomY;
      const headerTokens = tokens.filter((t) => t.y >= headerBottomY && t.y <= maxY + 4);
      const leftHeaderTokens = headerTokens.filter(
        (t) => t.x < splitX && t.x + t.width <= splitX + 12
      );
      const rightColumnTokens = headerTokens.filter(
        (t) => !leftHeaderTokens.includes(t)
      );

      // Only apply header separation if right column actually contains contact-like items
      // and there is a clear horizontal split between left identity and right contacts.
      const rightText = rightColumnTokens.map((t) => t.str).join(" ");
      const looksLikeContactColumn =
        /@|https?:\/\/|linkedin\.com|github\.com|\+?\(?\d[\d\s().-]{6,}\d/i.test(rightText);

      if (overlapsNameVertically && looksLikeContactColumn && leftHeaderTokens.length > 0 && nameMinX < splitX) {
        const leftNameTokens = leftHeaderTokens.filter(
          (t) => t.height >= Math.max(16, medianHeight * 1.45)
        );
        const leftTitleTokens = leftHeaderTokens.filter(
          (t) => !leftNameTokens.includes(t) && t.y <= nameMaxY + 2
        );

        const nameRows = clusterTokensByY(leftNameTokens, 4);
        const fullName = nameRows
          .map((row) => buildLineFromRow(row).text)
          .filter(Boolean)
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();
        if (fullName) {
          headerOutLines.push(fullName);
          extraHeaderRowCount += 1;
        }

        if (leftTitleTokens.length > 0) {
          const titleRows = clusterTokensByY(leftTitleTokens, 4);
          const fullTitle = titleRows
            .map((row) => buildLineFromRow(row).text)
            .filter(Boolean)
            .join(" ")
            .replace(/\s+/g, " ")
            .trim();
          if (fullTitle) {
            headerOutLines.push(fullTitle);
            extraHeaderRowCount += 1;
          }
        }

        const rightRows = clusterTokensByY(rightColumnTokens, 3.5);
        for (const row of rightRows) {
          const { text, hasLargeGap } = buildLineFromRow(row);
          if (hasLargeGap && row.length >= 2) {
            multiColumnRows += 1;
          }
          if (text) {
            headerOutLines.push(text);
          }
          extraHeaderRowCount += 1;
        }

        const headerSet = new Set(headerTokens);
        remainingTokens = tokens.filter((t) => !headerSet.has(t));
      }
    }
  }

  // Sort strictly by descending Y (PDF origin is bottom-left) for a valid total order,
  // then cluster nearby Y coordinates into rows and sort each row left-to-right.
  const rows = clusterTokensByY(remainingTokens, 3.5);
  for (const row of rows) {
    const { hasLargeGap } = buildLineFromRow(row);
    if (hasLargeGap && row.length >= 2) {
      multiColumnRows += 1;
    }
  }

  const lines: string[] = [...headerOutLines];

  // Detect true 2-column body layouts (e.g. Canva left-sidebar + right-main resumes)
  // and linearize each column independently so sidebar Contact/Skills/Education lines
  // do not interleave with right-column Name/Experience/Projects lines.
  const bodySplitX = detectTwoColumnSplitX(remainingTokens);
  if (bodySplitX !== null) {
    const leftColTokens = remainingTokens.filter((t) => t.x + t.width <= bodySplitX);
    const rightColTokens = remainingTokens.filter((t) => t.x >= bodySplitX);

    const colTopBandY = maxY - Math.min(200, pageSpanY * 0.32);
    const leftTopMaxHeight = Math.max(
      0,
      ...leftColTokens.filter((t) => t.y >= colTopBandY).map((t) => t.height)
    );
    const rightTopMaxHeight = Math.max(
      0,
      ...rightColTokens.filter((t) => t.y >= colTopBandY).map((t) => t.height)
    );

    const rightHasPrimaryName =
      headerOutLines.length === 0 && rightTopMaxHeight > leftTopMaxHeight * 1.15;

    const firstCol = rightHasPrimaryName ? rightColTokens : leftColTokens;
    const secondCol = rightHasPrimaryName ? leftColTokens : rightColTokens;

    lines.push(...reconstructLinesFromColumnTokens(firstCol));
    lines.push(...reconstructLinesFromColumnTokens(secondCol));

    return {
      lines,
      multiColumnRows: Math.max(multiColumnRows, Math.ceil(rows.length * 0.35)),
      totalRows: rows.length + extraHeaderRowCount,
    };
  }

  for (const row of rows) {
    const { text } = buildLineFromRow(row);
    if (text) {
      lines.push(text);
    }
  }

  return { lines, multiColumnRows, totalRows: rows.length + extraHeaderRowCount };
}

export async function inspectPdfForAts(
  file: File,
  options: { renderPreviews?: boolean; maxPreviewPages?: number } = {}
): Promise<PdfAtsInspectionResult> {
  const { renderPreviews = true, maxPreviewPages = 4 } = options;
  const pdfjs = await loadPdfJs();
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(arrayBuffer) });
  const pdf = await loadingTask.promise;

  let producer = "";
  let creator = "";
  let author = "";
  let title = "";
  let subject = "";
  let pageCount = 0;
  const pageTexts: string[] = [];
  const pagePreviews: string[] = [];
  let totalMultiColumnRows = 0;
  let totalRows = 0;

  try {
    pageCount = pdf.numPages;
    try {
      const meta = await pdf.getMetadata();
      const info = meta?.info as Record<string, unknown> | undefined;
      producer = typeof info?.Producer === "string" ? info.Producer : "";
      creator = typeof info?.Creator === "string" ? info.Creator : "";
      author = typeof info?.Author === "string" ? info.Author : "";
      title = typeof info?.Title === "string" ? info.Title : "";
      subject = typeof info?.Subject === "string" ? info.Subject : "";
    } catch {
      // Metadata optional
    }

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
      const page = await pdf.getPage(pageNum);
      try {
        const textContent = await page.getTextContent();
        const tokens: PositionedToken[] = [];

        for (const rawItem of textContent.items) {
          if (!("str" in rawItem)) continue;
          const str = rawItem.str ?? "";
          if (!str.trim()) continue;
          const transform = rawItem.transform ?? [1, 0, 0, 1, 0, 0];
          tokens.push({
            str,
            x: Number(transform[4] ?? 0),
            y: Number(transform[5] ?? 0),
            width: Number(rawItem.width ?? 0),
            height: Number(rawItem.height ?? Math.abs(transform[3] ?? 10)),
          });
        }

        const { lines, multiColumnRows, totalRows: pageRows } =
          reconstructLinesFromTokens(tokens);
        totalMultiColumnRows += multiColumnRows;
        totalRows += pageRows;
        pageTexts.push(lines.join("\n"));

        if (renderPreviews && typeof document !== "undefined" && pageNum <= maxPreviewPages) {
          const viewport = page.getViewport({ scale: 1.35 });
          const canvas = document.createElement("canvas");
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);
          const ctx = canvas.getContext("2d");
          if (ctx) {
            await page.render({ canvasContext: ctx, viewport, canvas }).promise;
            pagePreviews.push(canvas.toDataURL("image/jpeg", 0.86));
          }
          canvas.width = 0;
          canvas.height = 0;
        }
      } finally {
        page.cleanup();
      }
    }
  } finally {
    await pdf.destroy();
  }

  const rawText = pageTexts.join("\n\n--- Page Break ---\n\n").trim();
  const totalCharacters = rawText.replace(/\s+/g, "").length;
  const multiColumnRatio = totalRows > 0 ? totalMultiColumnRows / totalRows : 0;
  const estimatedColumns = multiColumnRatio >= 0.2 ? 2 : 1;
  const isLikelyCanvaOrDesignTool =
    /canva|figma|illustrator|indesign|photoshop|pages/i.test(`${producer} ${creator}`);

  const issues: PdfParsingIssue[] = [];

  if (totalCharacters < 80) {
    issues.push({
      id: "scannedOrImagePdf",
      severity: "fail",
      detail: `${totalCharacters} chars`,
    });
  }

  if (estimatedColumns >= 2 || isLikelyCanvaOrDesignTool) {
    issues.push({
      id: "multiColumnRisk",
      severity: estimatedColumns >= 2 ? "warn" : "warn",
      detail: isLikelyCanvaOrDesignTool
        ? `${creator || producer}`
        : `${Math.round(multiColumnRatio * 100)}% split rows`,
    });
  }

  if (file.size > 2 * 1024 * 1024) {
    issues.push({
      id: "oversizedForJapan",
      severity: "fail",
      detail: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
    });
  } else if (file.size > 500 * 1024) {
    issues.push({
      id: "oversizedForWeb",
      severity: "warn",
      detail: `${Math.round(file.size / 1024)} KB`,
    });
  }

  if (!/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(rawText)) {
    issues.push({ id: "missingEmail", severity: "warn" });
  }

  if (!/(?:\+?\d[\d\s().-]{7,}\d)/.test(rawText)) {
    issues.push({ id: "missingPhone", severity: "warn" });
  }

  // Detect spaced-out broken kerning common in design-tool PDFs (e.g. "E x p e r i e n c e")
  if (/(?:\b[A-Za-z]\s){5,}[A-Za-z]\b/.test(rawText)) {
    issues.push({ id: "garbledSpacing", severity: "warn" });
  }

  const metaCombined = `${author} ${creator} ${producer} ${title}`;
  const hasAiOrToolFootprint =
    /\b(react(?:-pdf)?|jobright|teal|zety|resume\.io|wonsulting|kickresume|novoresume|rezi|enhancv|canva|tppdf|chatgpt|openai)\b/i.test(
      metaCombined
    );
  if (hasAiOrToolFootprint) {
    issues.push({
      id: "aiMetadataFootprint",
      severity: "warn",
      detail: [author && `Author: ${author}`, creator && `Creator: ${creator}`, producer && `Producer: ${producer}`]
        .filter(Boolean)
        .join(" · "),
    });
  }

  const ligatureCount = (rawText.match(/[\uFB00-\uFB06]/g) ?? []).length;
  if (ligatureCount > 0) {
    issues.push({
      id: "ligatureCorruption",
      severity: "warn",
      detail: `${ligatureCount} ligature(s)`,
    });
  }

  const emDashCount = (rawText.match(/—/g) ?? []).length;
  if (emDashCount > 0) {
    issues.push({
      id: "emDashHazard",
      severity: "warn",
      detail: `${emDashCount} em-dash(es)`,
    });
  }

  return {
    fileName: file.name,
    fileSizeBytes: file.size,
    pageCount,
    rawText,
    pageTexts,
    pagePreviews,
    totalCharacters,
    estimatedColumns,
    isLikelyCanvaOrDesignTool,
    producer,
    creator,
    author,
    title,
    subject,
    hasAiOrToolFootprint,
    ligatureCount,
    emDashCount,
    issues,
  };
}

/**
 * Performs a length-preserving, in-place PDF metadata scrub of literal string
 * Info dictionary fields (/Author, /Creator, /Producer, /Keywords, /Subject)
 * so byte offsets in the xref table remain 100% valid without re-encoding pages.
 */
export function scrubPdfMetadataInPlace(
  inputBytes: Uint8Array,
  options: { author?: string; title?: string } = {}
): { bytes: Uint8Array; scrubbedFields: string[] } {
  const output = new Uint8Array(inputBytes);
  // Decode as latin1 (1 byte = 1 char) so string indices map 1:1 to byte offsets.
  let latin = "";
  for (let i = 0; i < output.length; i += 1) {
    latin += String.fromCharCode(output[i]);
  }

  const scrubbedFields: string[] = [];
  const replacements: Array<[string, string]> = [
    ["Author", (options.author ?? "").replace(/[()\\]/g, "").trim()],
    ["Title", (options.title ?? "").replace(/[()\\]/g, "").trim()],
    ["Creator", ""],
    ["Producer", ""],
    ["Keywords", ""],
    ["Subject", ""],
  ];

  for (const [key, desired] of replacements) {
    const pattern = new RegExp(`(\\/${key}\\s*\\()([^()\\\\]{1,240})(\\))`, "g");
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(latin)) !== null) {
      const prefixLen = match[1].length;
      const oldContent = match[2];
      const startByte = match.index + prefixLen;
      const len = oldContent.length;
      // Preserve exact byte length by truncating or right-padding with spaces
      const safeDesired = desired
        .split("")
        .filter((ch) => ch.charCodeAt(0) >= 32 && ch.charCodeAt(0) <= 126)
        .join("");
      const padded =
        safeDesired.length >= len
          ? safeDesired.slice(0, len)
          : safeDesired + " ".repeat(len - safeDesired.length);
      for (let k = 0; k < len; k += 1) {
        output[startByte + k] = padded.charCodeAt(k);
      }
      if (!scrubbedFields.includes(key)) {
        scrubbedFields.push(key);
      }
    }
  }

  return { bytes: output, scrubbedFields };
}
