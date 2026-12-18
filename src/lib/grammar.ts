const GENERIC_REASON_LABELS = new Set([
  "错别字",
  "标点符号",
  "錯別字",
  "標點符號",
  "誤字脱字",
  "誤字",
  "脱字",
  "句読点",
  "スペル",
  "spelling",
  "typo",
  "punctuation",
  "rechtschreibung",
  "zeichensetzung",
  "orthographe",
  "ponctuation",
]);

export function isRedundantGrammarReason(
  reason: string | undefined,
  localizedSpelling: string,
  localizedPunctuation: string
): boolean {
  if (!reason) return true;
  const normalized = reason.trim().toLowerCase();
  if (!normalized) return true;
  if (GENERIC_REASON_LABELS.has(normalized)) return true;
  return (
    normalized === localizedSpelling.trim().toLowerCase() ||
    normalized === localizedPunctuation.trim().toLowerCase()
  );
}
