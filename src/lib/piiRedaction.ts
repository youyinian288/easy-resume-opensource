export interface PiiRedactionResult {
  redactedText: string;
  tokenMap: Record<string, string>;
  redactedCount: number;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isLikelyDateOrDateRange(raw: string): boolean {
  const s = raw.trim();
  if (!s) return false;
  // Year range: 2020-2024, 2020 - 2024
  if (/^(?:19|20)\d{2}\s*[-–—~～/.]\s*(?:19|20)\d{2}$/.test(s)) return true;
  // YYYY[./-]MM(-DD)? range: 2024.01-2026.03, 2022/01 - 2024/06, 2022-01 - 2025-01
  if (
    /^(?:19|20)\d{2}[./-](?:0?[1-9]|1[0-2])(?:[./-](?:0?[1-9]|[12]\d|3[01]))?\s*[-–—~～]\s*(?:19|20)\d{2}[./-](?:0?[1-9]|1[0-2])(?:[./-](?:0?[1-9]|[12]\d|3[01]))?$/.test(
      s
    )
  ) {
    return true;
  }
  // MM[./-]YYYY range: 01/2022 - 06/2024, 01.2022-06.2024
  if (
    /^(?:0?[1-9]|1[0-2])[./-](?:19|20)\d{2}\s*[-–—~～]\s*(?:0?[1-9]|1[0-2])[./-](?:19|20)\d{2}$/.test(
      s
    )
  ) {
    return true;
  }
  // Compact YYYYMM-YYYYMM or YYYYMMDD-YYYYMMDD
  if (
    /^(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])?\s*[-–—~～]\s*(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])?$/.test(
      s
    )
  ) {
    return true;
  }
  // Single ISO date: 2024-01-15, 2024.01.15, 2024/01/15
  if (
    /^(?:19|20)\d{2}[./-](?:0?[1-9]|1[0-2])[./-](?:0?[1-9]|[12]\d|3[01])$/.test(s)
  ) {
    return true;
  }
  const digits = s.replace(/\D/g, "");
  if (
    /^(?:19|20)\d{2}(?:19|20)\d{2}$/.test(digits) ||
    /^(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:19|20)\d{2}(?:0[1-9]|1[0-2])$/.test(digits) ||
    /^(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])$/.test(
      digits
    )
  ) {
    return true;
  }
  return false;
}

function getEnclosingNumericSpan(text: string, start: number, end: number): string {
  let left = start;
  while (left > 0 && /[\d./-]/.test(text[left - 1])) {
    left -= 1;
  }
  let right = end;
  while (right < text.length && /[\d./-]/.test(text[right])) {
    right += 1;
  }
  return text.slice(left, right).replace(/[./-]+$/, "");
}

/**
 * Masks personal identifying information (emails, phone numbers, and candidate
 * name) locally in the browser before any text snippet is sent to an AI model.
 */
export function redactPiiForAi(
  text: string,
  knownName?: string
): PiiRedactionResult {
  if (!text) {
    return { redactedText: "", tokenMap: {}, redactedCount: 0 };
  }

  const tokenMap: Record<string, string> = {};
  let redactedCount = 0;
  let output = text;

  let emailIdx = 0;
  output = output.replace(
    /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
    (match) => {
      emailIdx += 1;
      redactedCount += 1;
      const token = `[EMAIL_${emailIdx}]`;
      tokenMap[token] = match;
      return token;
    }
  );

  let phoneIdx = 0;
  output = output.replace(
    /(?<!\d)(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)|\d{2,4})[\s.-]?\d{3,4}[\s.-]?\d{3,4}(?!\d)/g,
    (match, offset: number, fullText: string) => {
      const digits = match.replace(/\D/g, "");
      if (digits.length < 9 || digits.length > 15) {
        return match;
      }
      const enclosing = getEnclosingNumericSpan(
        fullText,
        offset,
        offset + match.length
      );
      if (isLikelyDateOrDateRange(match) || isLikelyDateOrDateRange(enclosing)) {
        return match;
      }
      phoneIdx += 1;
      redactedCount += 1;
      const token = `[PHONE_${phoneIdx}]`;
      tokenMap[token] = match;
      return token;
    }
  );

  const trimmedName = (knownName ?? "").trim();
  if (trimmedName.length >= 2) {
    const startsWithLatinOrDigit = /^[A-Za-z0-9\u00C0-\u024F]/.test(trimmedName);
    const endsWithLatinOrDigit = /[A-Za-z0-9\u00C0-\u024F]$/.test(trimmedName);
    const prefix = startsWithLatinOrDigit ? "(?<![A-Za-z0-9\\u00C0-\\u024F])" : "";
    const suffix = endsWithLatinOrDigit ? "(?![A-Za-z0-9\\u00C0-\\u024F])" : "";
    const nameRe = new RegExp(`${prefix}${escapeRegExp(trimmedName)}${suffix}`, "gi");

    let nameMatched = false;
    output = output.replace(nameRe, () => {
      nameMatched = true;
      redactedCount += 1;
      return "[CANDIDATE_NAME]";
    });
    if (nameMatched) {
      tokenMap["[CANDIDATE_NAME]"] = trimmedName;
    }
  }

  return { redactedText: output, tokenMap, redactedCount };
}

/**
 * Restores locally masked PII tokens back to their original values after
 * receiving the model's polished output.
 */
export function restorePiiFromAi(
  text: string,
  tokenMap: Record<string, string>
): string {
  if (!text || Object.keys(tokenMap).length === 0) return text;
  let output = text;
  for (const [token, original] of Object.entries(tokenMap)) {
    output = output.split(token).join(original);
  }
  return output;
}
