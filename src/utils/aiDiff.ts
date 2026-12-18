// Bullet-level and word-level diff utilities for Honest AI Bullet Polish & Master Profile Version Diff.

export interface DiffToken {
  type: "same" | "added" | "removed";
  text: string;
}

export interface BulletDiffItem {
  id: string;
  original: string;
  proposed: string;
  tokens: DiffToken[];
  hasMissingMetricPlaceholder: boolean;
  detectedCliches: string[];
  decision: "pending" | "accepted" | "rejected";
  editedText: string;
}

export const AI_CLICHE_PATTERNS: Array<{ phrase: string; re: RegExp; suggestion: string }> = [
  { phrase: "delve / delved", re: /\bdelv(?:e|ed|ing|es)\b/i, suggestion: "investigated / analyzed" },
  { phrase: "spearheaded synergy", re: /\bspearheaded\b[\s\S]{0,30}\bsynerg/i, suggestion: "led cross-team effort" },
  { phrase: "tapestry", re: /\btapestry\b/i, suggestion: "mix / portfolio" },
  { phrase: "leveraged", re: /\bleverag(?:ed|ing)\b/i, suggestion: "used / applied" },
  { phrase: "results-driven", re: /\bresults[-\s]driven\b/i, suggestion: "show concrete metric instead" },
  { phrase: "detail-oriented", re: /\bdetail[-\s]oriented\b/i, suggestion: "prove with QA/accuracy metric" },
  { phrase: "passionate", re: /\bpassionate\b/i, suggestion: "omit filler adjective" },
  { phrase: "dynamic", re: /\bdynamic\b(?!\s+(?:type|programming|routing|pricing|typing|allocation|linking|import|memory|sql)\b)/i, suggestion: "describe concrete scope" },
  { phrase: "cutting-edge", re: /\bcutting[-\s]edge\b/i, suggestion: "name the actual technology" },
  { phrase: "game-changer", re: /\bgame[-\s]chang(?:er|ing)\b/i, suggestion: "quantify business impact" },
  { phrase: "orchestrated seamlessly", re: /\bseamlessly\b/i, suggestion: "zero-downtime / specific outcome" },
  { phrase: "fostered / cultivating", re: /\b(?:fostered|cultivating)\b/i, suggestion: "built / mentored" },
  { phrase: "robust / scalable solutions", re: /\brobust\b/i, suggestion: "cite uptime/QPS/latency" },
  { phrase: "赋能 / 抓手 / 闭环", re: /(?:赋能|抓手|沉淀方法论|形成闭环|打通链路)/, suggestion: "用具体业务指标替代空泛黑话" },
  { phrase: "卓越 / 极大提升", re: /(?:极大提升|显著提高|卓越贡献|全面负责)/, suggestion: "补充具体数值（如降低 30% / 覆盖 N 人）" },
  { phrase: "賦能 / 抓手 / 閉環", re: /(?:賦能|抓手|沉澱方法論|形成閉環|打通鏈路)/, suggestion: "以具體業務數據取代空泛詞彙" },
  { phrase: "卓越 / 極大提升", re: /(?:極大提升|顯著提高|卓越貢獻|全面負責)/, suggestion: "補充具體數值（如降低 30% / 服務 N 名用戶）" },
  { phrase: "シナジー / コミット", re: /(?:シナジー効果|フルコミット|最大限に活用|圧倒的な成果)/, suggestion: "具体的な数値や担当範囲で表現してください" },
  { phrase: "Synergie / ergebnisorientiert", re: /\b(?:synergien\s+gehoben|ergebnisorientiert|detailorientiert|teamplayer|leidenschaftlich)\b/i, suggestion: "Durch konkrete Zahlen und Projektergebnisse ersetzen" },
  { phrase: "synergie / force de proposition", re: /\b(?:force\s+de\s+proposition|dynamique|rigoureux|polyvalent|synergies)\b/i, suggestion: "Remplacer par des résultats chiffrés concrets" },
];

export function detectAiCliches(text: string): Array<{ phrase: string; suggestion: string }> {
  const hits: Array<{ phrase: string; suggestion: string }> = [];
  for (const item of AI_CLICHE_PATTERNS) {
    if (item.re.test(text)) {
      hits.push({ phrase: item.phrase, suggestion: item.suggestion });
    }
  }
  return hits;
}

export function splitMarkdownToBullets(markdown: string): string[] {
  return markdown
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-*•+]|\d+\.)\s+/, "").trim())
    .filter(Boolean);
}

function tokenizeWords(text: string): string[] {
  // Split preserving spaces and handling CJK characters individually for clean diffs
  return text.match(/[\u4e00-\u9fff\u3040-\u30ff]|[A-Za-z0-9_+#.-]+|\s+|[^\sA-Za-z0-9\u4e00-\u9fff\u3040-\u30ff]/g) ?? [];
}

function mergeAdjacentDiffTokens(raw: DiffToken[]): DiffToken[] {
  const merged: DiffToken[] = [];
  for (const token of raw) {
    if (!token.text) continue;
    const prev = merged[merged.length - 1];
    if (prev && prev.type === token.type) {
      prev.text += token.text;
    } else {
      merged.push({ ...token });
    }
  }
  return merged;
}

function diffSequenceLcs(a: string[], b: string[]): DiffToken[] {
  const m = a.length;
  const n = b.length;
  const dp: Uint16Array[] = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      if (a[i] === b[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const raw: DiffToken[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      raw.push({ type: "same", text: a[i] });
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      raw.push({ type: "removed", text: a[i] });
      i += 1;
    } else {
      raw.push({ type: "added", text: b[j] });
      j += 1;
    }
  }
  while (i < m) {
    raw.push({ type: "removed", text: a[i] });
    i += 1;
  }
  while (j < n) {
    raw.push({ type: "added", text: b[j] });
    j += 1;
  }
  return raw;
}

export function computeWordDiff(original: string, revised: string): DiffToken[] {
  if (original === revised) {
    return original ? [{ type: "same", text: original }] : [];
  }
  const a = tokenizeWords(original);
  const b = tokenizeWords(revised);

  // Trim identical prefix and suffix tokens first so 1-line edits inside long
  // resumes shrink the DP matrix to only the changed span.
  let prefixLen = 0;
  const minLen = Math.min(a.length, b.length);
  while (prefixLen < minLen && a[prefixLen] === b[prefixLen]) {
    prefixLen += 1;
  }
  let suffixLen = 0;
  while (
    suffixLen < minLen - prefixLen &&
    a[a.length - 1 - suffixLen] === b[b.length - 1 - suffixLen]
  ) {
    suffixLen += 1;
  }

  const midA = a.slice(prefixLen, a.length - suffixLen);
  const midB = b.slice(prefixLen, b.length - suffixLen);
  const m = midA.length;
  const n = midB.length;

  const prefixText = prefixLen > 0 ? a.slice(0, prefixLen).join("") : "";
  const suffixText = suffixLen > 0 ? a.slice(a.length - suffixLen).join("") : "";

  let midTokens: DiffToken[];
  if (m === 0 && n === 0) {
    midTokens = [];
  } else if (m * n > 90_000) {
    const midOrig = midA.join("");
    const midRev = midB.join("");
    if (midOrig.includes("\n") || midRev.includes("\n")) {
      midTokens = computeDocumentDiff(midOrig, midRev);
    } else {
      midTokens = [];
      if (midOrig) midTokens.push({ type: "removed", text: midOrig });
      if (midRev) midTokens.push({ type: "added", text: midRev });
    }
  } else {
    midTokens = diffSequenceLcs(midA, midB);
  }

  const raw: DiffToken[] = [];
  if (prefixText) raw.push({ type: "same", text: prefixText });
  raw.push(...midTokens);
  if (suffixText) raw.push({ type: "same", text: suffixText });
  return mergeAdjacentDiffTokens(raw);
}

/**
 * Line-aware document diff for comparing full resumes (e.g. ResumeDiffDialog).
 * Diffs line-by-line first so unchanged lines always stay `"same"`, then runs
 * fine-grained word diff inside paired changed blocks.
 */
export function computeDocumentDiff(original: string, revised: string): DiffToken[] {
  if (original === revised) {
    return original ? [{ type: "same", text: original }] : [];
  }
  const splitKeepingNewlines = (text: string): string[] =>
    text.match(/[^\n]*\n|[^\n]+/g) ?? [];

  const aLines = splitKeepingNewlines(original);
  const bLines = splitKeepingNewlines(revised);

  let prefixLen = 0;
  const minLines = Math.min(aLines.length, bLines.length);
  while (prefixLen < minLines && aLines[prefixLen] === bLines[prefixLen]) {
    prefixLen += 1;
  }
  let suffixLen = 0;
  while (
    suffixLen < minLines - prefixLen &&
    aLines[aLines.length - 1 - suffixLen] === bLines[bLines.length - 1 - suffixLen]
  ) {
    suffixLen += 1;
  }

  const midA = aLines.slice(prefixLen, aLines.length - suffixLen);
  const midB = bLines.slice(prefixLen, bLines.length - suffixLen);

  const raw: DiffToken[] = [];
  if (prefixLen > 0) {
    raw.push({ type: "same", text: aLines.slice(0, prefixLen).join("") });
  }

  let lineDiff: DiffToken[];
  if (midA.length * midB.length > 90_000) {
    lineDiff = [];
    if (midA.length > 0) lineDiff.push({ type: "removed", text: midA.join("") });
    if (midB.length > 0) lineDiff.push({ type: "added", text: midB.join("") });
  } else {
    lineDiff = mergeAdjacentDiffTokens(diffSequenceLcs(midA, midB));
  }

  for (let i = 0; i < lineDiff.length; i += 1) {
    const cur = lineDiff[i];
    const next = lineDiff[i + 1];
    if (cur.type === "removed" && next?.type === "added") {
      // Refine paired removed+added line block at word granularity when bounded.
      const aWords = tokenizeWords(cur.text);
      const bWords = tokenizeWords(next.text);
      if (aWords.length * bWords.length <= 90_000) {
        raw.push(...computeWordDiff(cur.text, next.text));
      } else {
        raw.push(cur, next);
      }
      i += 1;
    } else {
      raw.push(cur);
    }
  }

  if (suffixLen > 0) {
    raw.push({ type: "same", text: aLines.slice(aLines.length - suffixLen).join("") });
  }
  return mergeAdjacentDiffTokens(raw);
}

function extractSimilarityTokens(text: string): string[] {
  const lower = text.toLowerCase();
  const tokens: string[] = [];
  const cjkRuns = lower.match(/[\u4e00-\u9fff\u3040-\u30ff]+/g) ?? [];
  for (const run of cjkRuns) {
    if (run.length === 1) {
      tokens.push(run);
    } else {
      for (let i = 0; i < run.length - 1; i += 1) {
        tokens.push(run.slice(i, i + 2));
      }
    }
  }
  const nonCjk = lower.replace(/[\u4e00-\u9fff\u3040-\u30ff]+/g, " ");
  const words = nonCjk.match(/[\p{L}\p{N}_+#.-]+/gu) ?? [];
  for (const word of words) {
    tokens.push(word);
  }
  return tokens;
}

function lineSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const tokA = extractSimilarityTokens(a);
  const tokB = extractSimilarityTokens(b);
  if (tokA.length === 0 || tokB.length === 0) return 0;

  const counts = new Map<string, number>();
  for (const t of tokA) {
    counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  let shared = 0;
  for (const t of tokB) {
    const remaining = counts.get(t) ?? 0;
    if (remaining > 0) {
      shared += 1;
      counts.set(t, remaining - 1);
    }
  }
  return (2 * shared) / (tokA.length + tokB.length);
}

function alignBulletLines(
  origLines: string[],
  propLines: string[]
): Array<{ original: string; proposed: string }> {
  const m = origLines.length;
  const n = propLines.length;
  if (m === 0) {
    return propLines.map((proposed) => ({ original: "", proposed }));
  }
  if (n === 0) {
    return origLines.map((original) => ({ original, proposed: "" }));
  }

  // Guard against extreme line counts
  if (m * n > 40_000) {
    const count = Math.max(m, n);
    return Array.from({ length: count }, (_, i) => ({
      original: origLines[i] ?? "",
      proposed: propLines[i] ?? "",
    }));
  }

  // Weighted order-preserving alignment (Needleman-Wunsch with zero gap penalty
  // and small positive pair bonus so equal-count rewrites stay paired while
  // insertions/deletions/merges align by token similarity).
  const BASE_PAIR_BONUS = 0.05;
  const dp: Float64Array[] = Array.from(
    { length: m + 1 },
    () => new Float64Array(n + 1)
  );
  // 0 = pair (i,j), 1 = delete orig[i], 2 = insert prop[j]
  const choice: Uint8Array[] = Array.from(
    { length: m + 1 },
    () => new Uint8Array(n + 1)
  );

  for (let i = m - 1; i >= 0; i -= 1) {
    choice[i][n] = 1;
  }
  for (let j = n - 1; j >= 0; j -= 1) {
    choice[m][j] = 2;
  }

  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      const pairVal = BASE_PAIR_BONUS + lineSimilarity(origLines[i], propLines[j]) + dp[i + 1][j + 1];
      const delVal = dp[i + 1][j];
      const insVal = dp[i][j + 1];

      if (pairVal >= delVal && pairVal >= insVal) {
        dp[i][j] = pairVal;
        choice[i][j] = 0;
      } else if (delVal >= insVal) {
        dp[i][j] = delVal;
        choice[i][j] = 1;
      } else {
        dp[i][j] = insVal;
        choice[i][j] = 2;
      }
    }
  }

  const aligned: Array<{ original: string; proposed: string }> = [];
  let i = 0;
  let j = 0;
  while (i < m || j < n) {
    if (i < m && j < n && choice[i][j] === 0) {
      aligned.push({ original: origLines[i], proposed: propLines[j] });
      i += 1;
      j += 1;
    } else if (i < m && (j >= n || choice[i][j] === 1)) {
      aligned.push({ original: origLines[i], proposed: "" });
      i += 1;
    } else {
      aligned.push({ original: "", proposed: propLines[j] });
      j += 1;
    }
  }
  return aligned;
}

export function buildBulletDiffItems(
  originalMarkdown: string,
  polishedMarkdown: string
): BulletDiffItem[] {
  const origLines = splitMarkdownToBullets(originalMarkdown);
  const propLines = splitMarkdownToBullets(polishedMarkdown);
  const aligned = alignBulletLines(origLines, propLines);

  return aligned.map(({ original, proposed }, i) => {
    const cliches = proposed ? detectAiCliches(proposed).map((c) => c.phrase) : [];
    return {
      id: `bullet-${i}`,
      original,
      proposed,
      tokens: computeWordDiff(original, proposed),
      hasMissingMetricPlaceholder: proposed
        ? /\[(?:X%|N\b|metric|\?|待补充|待補充|数値|指標|指标|Zahl|chiffre)[^\]]*\]/i.test(proposed)
        : false,
      detectedCliches: cliches,
      decision: "accepted",
      editedText: proposed,
    };
  });
}

const UNORDERED_BULLET_RE = /^\s*[-*•+]\s+/;
const ORDERED_LIST_RE = /^\s*\d+\.\s+/;
const HEADING_RE = /^\s*#{1,6}\s+/;

/**
 * Reconstructs Markdown from reviewed bullet diff items while preserving the
 * original document structure (unordered lists, numbered lists, headings, or
 * plain paragraphs).
 */
export function applyBulletDiffItems(
  originalMarkdown: string,
  diffItems: BulletDiffItem[]
): string {
  const rawOrigLines = originalMarkdown
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const allUnordered =
    rawOrigLines.length > 0 &&
    rawOrigLines.every((line) => UNORDERED_BULLET_RE.test(line));
  const allOrdered =
    rawOrigLines.length > 0 &&
    rawOrigLines.every((line) => ORDERED_LIST_RE.test(line));

  const origUnorderedSet = new Set<string>();
  const origOrderedSet = new Set<string>();
  for (const rawLine of rawOrigLines) {
    if (UNORDERED_BULLET_RE.test(rawLine)) {
      origUnorderedSet.add(rawLine.replace(UNORDERED_BULLET_RE, "").trim());
    } else if (ORDERED_LIST_RE.test(rawLine)) {
      origOrderedSet.add(rawLine.replace(ORDERED_LIST_RE, "").trim());
    }
  }

  const chosen = diffItems
    .map((item) => ({
      item,
      text: (item.decision === "rejected" ? item.original : item.editedText).trim(),
    }))
    .filter((entry) => entry.text.length > 0);

  if (chosen.length === 0) return "";

  if (allUnordered) {
    return chosen
      .map(({ text }) => {
        if (
          HEADING_RE.test(text) ||
          UNORDERED_BULLET_RE.test(text) ||
          ORDERED_LIST_RE.test(text)
        ) {
          return text;
        }
        return `- ${text}`;
      })
      .join("\n");
  }

  if (allOrdered) {
    let orderIdx = 0;
    return chosen
      .map(({ text }) => {
        if (HEADING_RE.test(text) || UNORDERED_BULLET_RE.test(text)) {
          return text;
        }
        if (ORDERED_LIST_RE.test(text)) {
          orderIdx += 1;
          return text;
        }
        orderIdx += 1;
        return `${orderIdx}. ${text}`;
      })
      .join("\n");
  }

  const formatted: Array<{ text: string; isListItem: boolean }> = [];
  let mixedOrderIdx = 0;
  for (const { item, text } of chosen) {
    if (HEADING_RE.test(text)) {
      mixedOrderIdx = 0;
      formatted.push({ text, isListItem: false });
    } else if (UNORDERED_BULLET_RE.test(text)) {
      mixedOrderIdx = 0;
      formatted.push({ text, isListItem: true });
    } else if (ORDERED_LIST_RE.test(text)) {
      mixedOrderIdx += 1;
      formatted.push({ text, isListItem: true });
    } else if (item.original && origUnorderedSet.has(item.original)) {
      mixedOrderIdx = 0;
      formatted.push({ text: `- ${text}`, isListItem: true });
    } else if (item.original && origOrderedSet.has(item.original)) {
      mixedOrderIdx += 1;
      formatted.push({ text: `${mixedOrderIdx}. ${text}`, isListItem: true });
    } else {
      mixedOrderIdx = 0;
      formatted.push({ text, isListItem: false });
    }
  }

  let out = "";
  for (let i = 0; i < formatted.length; i += 1) {
    const cur = formatted[i];
    if (i > 0) {
      const prev = formatted[i - 1];
      out += prev.isListItem && cur.isListItem ? "\n" : "\n\n";
    }
    out += cur.text;
  }
  return out;
}
