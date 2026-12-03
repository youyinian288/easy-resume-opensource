const HTML_TAG_PATTERN = /<\/?[a-z][\s\S]*>/i;
const EMPTY_P_PATTERN = /<p>(?:\s|&nbsp;|<br\s*\/?>)*<\/p>/gi;
const BR_PATTERN = /<br\s*\/?>/gi;
const STRIP_TAGS_PATTERN = /<\/?[^>]+>/g;
const INVISIBLE_CHARS_PATTERN = /[\s\u200B-\u200D\uFEFF]/g;
const TRAILING_LIST_EMPTY_P_PATTERN =
  /(<\/(?:ul|ol)>)\s*<p>(?:\s|&nbsp;|<br\s*\/?>)*<\/p>\s*$/i;
const ANCHOR_OPEN_TAG_PATTERN = /<a\b([^>]*)>/gi;
const SINGLE_CLASS_ATTR_PATTERN = /\bclass\s*=\s*("([^"]*)"|'([^']*)')/i;
const ALL_CLASS_ATTR_PATTERN = /\bclass\s*=\s*("([^"]*)"|'([^']*)')/gi;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HOST_DOMAIN_PATTERN =
  /^(?:www\.)?[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+(?:[/?#][^\s]*)?$/i;
const ALLOWED_PROTOCOLS_PATTERN = /^(https?:|mailto:|tel:)/i;
const SCHEME_PREFIX_PATTERN = /^[a-z][a-z\d+\-.]*:/i;
const RETIRED_RICH_CLASSES = new Set(["custom-list", "custom-list-ordered"]);

function escapePlainTextToHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function ensureRichTextLinkClass(html: string): string {
  return html.replace(ANCHOR_OPEN_TAG_PATTERN, (fullTag, attrs: string) => {
    if (!SINGLE_CLASS_ATTR_PATTERN.test(attrs)) {
      return `<a class="rich-text-link"${attrs}>`;
    }
    return fullTag.replace(
      SINGLE_CLASS_ATTR_PATTERN,
      (_m, quoted, dbl, sgl) => {
        const list = String(dbl ?? sgl ?? quoted ?? "")
          .split(/\s+/)
          .filter(Boolean);
        if (!list.includes("rich-text-link")) {
          list.push("rich-text-link");
        }
        return `class="${list.join(" ")}"`;
      }
    );
  });
}

export function stripLegacyRichTextClasses(content?: string): string {
  if (!content) return "";
  return content.replace(
    ALL_CLASS_ATTR_PATTERN,
    (_m, quoted, dbl, sgl) => {
      const remaining = String(dbl ?? sgl ?? quoted ?? "")
        .split(/\s+/)
        .filter((token) => Boolean(token) && !RETIRED_RICH_CLASSES.has(token));
      return remaining.length ? `class="${remaining.join(" ")}"` : "";
    }
  );
}

export function stripTrailingListParagraph(content?: string): string {
  if (!content) return "";
  let out = content;
  while (TRAILING_LIST_EMPTY_P_PATTERN.test(out)) {
    out = out.replace(TRAILING_LIST_EMPTY_P_PATTERN, "$1");
  }
  return out;
}

export function normalizeLinkHref(href?: string): string | null {
  const trimmed = href?.trim();
  if (!trimmed) return null;

  if (ALLOWED_PROTOCOLS_PATTERN.test(trimmed)) {
    return trimmed;
  }
  if (trimmed.startsWith("//")) {
    return `https:${trimmed}`;
  }
  if (EMAIL_PATTERN.test(trimmed)) {
    return `mailto:${trimmed}`;
  }
  if (HOST_DOMAIN_PATTERN.test(trimmed)) {
    return `https://${trimmed}`;
  }
  if (SCHEME_PREFIX_PATTERN.test(trimmed)) {
    return null;
  }
  return null;
}

export function normalizeRichTextContent(content?: string): string {
  if (!content) return "";
  const prepared = HTML_TAG_PATTERN.test(content)
    ? content
    : escapePlainTextToHtml(content).replace(/\r\n|\r|\n/g, "<br />");

  const cleaned = stripTrailingListParagraph(
    stripLegacyRichTextClasses(prepared)
  );
  return ensureRichTextLinkClass(cleaned).replace(
    EMPTY_P_PATTERN,
    "<p><br /></p>"
  );
}

export function hasMeaningfulRichTextContent(content?: string): boolean {
  if (!content) return false;
  if (!HTML_TAG_PATTERN.test(content)) {
    return content.replace(INVISIBLE_CHARS_PATTERN, "").length > 0;
  }

  const text = content
    .replace(EMPTY_P_PATTERN, "")
    .replace(BR_PATTERN, "")
    .replace(/&nbsp;/gi, " ")
    .replace(STRIP_TAGS_PATTERN, "")
    .replace(INVISIBLE_CHARS_PATTERN, "");

  return text.length > 0;
}
