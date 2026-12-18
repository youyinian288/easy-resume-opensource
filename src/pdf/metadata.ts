import type { ResumeData } from "@/types/resume";

export interface CleanPdfMetadata {
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  producer: string;
}

const LIGATURE_REPLACEMENTS: Record<string, string> = {
  "\uFB00": "ff",
  "\uFB01": "fi",
  "\uFB02": "fl",
  "\uFB03": "ffi",
  "\uFB04": "ffl",
  "\uFB05": "ft",
  "\uFB06": "st",
};

const LIGATURE_RE = /[\uFB00-\uFB06]/g;

/**
 * Normalizes text before PDF rendering so ATS extractors never lose characters
 * to Unicode ligature codepoints (fi/fl/ffi) or stray zero-width characters.
 */
export function normalizePdfText(value?: string | null): string {
  if (!value) return "";
  return value
    .replace(LIGATURE_RE, (ch) => LIGATURE_REPLACEMENTS[ch] ?? ch)
    .replace(/[\u200B-\u200D\uFEFF]/g, "");
}

/**
 * Produces clean, candidate-owned PDF metadata so @react-pdf/renderer does not
 * leave default "react-pdf" / "React" tool fingerprints in Author/Creator/Producer.
 */
export function buildCleanPdfMetadata(
  resume?: Pick<ResumeData, "title" | "basic"> | null,
  fallbackTitle?: string
): CleanPdfMetadata {
  const author = (resume?.basic?.name ?? "").trim();
  const role = (resume?.basic?.title ?? "").trim();
  const rawTitle = (resume?.title ?? fallbackTitle ?? "").trim();
  const title =
    rawTitle ||
    (author && role ? `${author} - ${role}` : author ? `${author} Resume` : "Resume");

  return {
    title: normalizePdfText(title),
    author: normalizePdfText(author),
    subject: normalizePdfText(role),
    keywords: "",
    // Explicitly override react-pdf defaults with empty/neutral values.
    creator: author ? normalizePdfText(author) : "Document",
    producer: "PDF",
  };
}
