const HTML_TAG_REGEX = /<\/?[a-z][\s\S]*>/i;
const EMPTY_PARAGRAPH_REGEX = /<p>(?:\s|&nbsp;|<br\s*\/?>)*<\/p>/gi;
const HTML_BREAK_REGEX = /<br\s*\/?>/gi;
const HTML_ANY_TAG_REGEX = /<\/?[^>]+>/g;
const INVISIBLE_WHITESPACE_REGEX = /[\s\u200B-\u200D\uFEFF]/g;
const TRAILING_LIST_PARAGRAPH_REGEX =
  /(<\/(?:ul|ol)>)\s*<p>(?:\s|&nbsp;|<br\s*\/?>)*<\/p>\s*$/i;
const RICH_TEXT_ANCHOR_REGEX = /<a\b([^>]*)>/gi;
const CLASS_ATTRIBUTE_REGEX = /\bclass\s*=\s*("([^"]*)"|'([^']*)')/i;
const CLASS_ATTRIBUTE_GLOBAL_REGEX = /\bclass\s*=\s*("([^"]*)"|'([^']*)')/gi;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DOMAIN_REGEX =
  /^(?:www\.)?[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+(?:[/?#][^\s]*)?$/i;
const SAFE_LINK_PROTOCOL_REGEX = /^(https?:|mailto:|tel:)/i;
const ANY_PROTOCOL_REGEX = /^[a-z][a-z\d+\-.]*:/i;
const LEGACY_RICH_TEXT_CLASSES = new Set(["custom-list", "custom-list-ordered"]);

const escapeHtml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const escapeAttr = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const decodeBasicHtmlEntities = (text: string) =>
  text
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : "";
    })
    .replace(/&#(\d+);?/g, (_, dec: string) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : "";
    });

const ALLOWED_RICH_TEXT_TAGS = new Set([
  "p",
  "br",
  "ul",
  "ol",
  "li",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "del",
  "code",
  "pre",
  "span",
  "div",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "blockquote",
  "a",
]);

const DANGEROUS_CONTAINER_REGEX =
  /<(script|style|iframe|object|embed|svg|math|noscript|template|textarea|title)\b[^>]*>[\s\S]*?<\/\1\s*>/gi;
const DANGEROUS_UNCLOSED_REGEX =
  /<\/?(?:script|style|iframe|object|embed|svg|math|noscript|template|textarea|title|form|input|button|select|option|meta|link|base)\b[^>]*>/gi;
const HTML_COMMENT_REGEX = /<!--[\s\S]*?-->/g;
const TAG_TOKEN_REGEX =
  /<(\/?)([a-zA-Z][a-zA-Z0-9:-]*)((?:\s+[^\s"'=<>`]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*\/?>/g;
const ATTR_TOKEN_REGEX =
  /([^\s"'=<>`]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

export const sanitizeRichTextHtml = (content?: string): string => {
  if (!content) return "";

  let working = content;
  for (let pass = 0; pass < 4; pass++) {
    const previous = working;
    working = working
      .replace(HTML_COMMENT_REGEX, "")
      .replace(DANGEROUS_CONTAINER_REGEX, "")
      .replace(DANGEROUS_UNCLOSED_REGEX, "");
    if (working === previous) break;
  }

  working = working.replace(
    TAG_TOKEN_REGEX,
    (_full, slash: string, rawTag: string, rawAttrs: string) => {
      const tag = rawTag.toLowerCase();
      if (!ALLOWED_RICH_TEXT_TAGS.has(tag)) {
        return "";
      }
      if (slash) {
        return tag === "br" ? "" : `</${tag}>`;
      }
      if (tag === "br") {
        return "<br />";
      }

      const keptAttrs: string[] = [];
      let safeHref: string | null = null;
      let targetBlank = false;

      if (rawAttrs) {
        ATTR_TOKEN_REGEX.lastIndex = 0;
        let attrMatch: RegExpExecArray | null;
        while ((attrMatch = ATTR_TOKEN_REGEX.exec(rawAttrs)) !== null) {
          const attrName = attrMatch[1].toLowerCase();
          const rawVal = attrMatch[2] ?? attrMatch[3] ?? attrMatch[4] ?? "";
          if (attrName === "class") {
            const safeClasses = rawVal
              .split(/\s+/)
              .filter((cls) => /^[a-zA-Z0-9_-]+$/.test(cls));
            if (safeClasses.length > 0) {
              keptAttrs.push(`class="${safeClasses.join(" ")}"`);
            }
          } else if (tag === "a" && attrName === "href") {
            const decoded = decodeBasicHtmlEntities(rawVal).replace(
              /[\u0000-\u0020\u007F]+/g,
              ""
            );
            safeHref = normalizeLinkHref(decoded);
          } else if (tag === "a" && attrName === "target") {
            if (rawVal.trim().toLowerCase() === "_blank") {
              targetBlank = true;
            }
          }
        }
      }

      if (tag === "a") {
        if (safeHref) {
          keptAttrs.push(`href="${escapeAttr(safeHref)}"`);
        }
        if (targetBlank) {
          keptAttrs.push('target="_blank"');
          keptAttrs.push('rel="noopener noreferrer"');
        }
      }

      return keptAttrs.length > 0
        ? `<${tag} ${keptAttrs.join(" ")}>`
        : `<${tag}>`;
    }
  );

  // Neutralize any unclosed/malformed `<` fragments (e.g. `<img src=x onerror=...`)
  return working.replace(/<(?!\/?(?:p|br|ul|ol|li|strong|b|em|i|u|s|del|code|pre|span|div|h[1-6]|blockquote|a)(?:\s|>|\/))/gi, "&lt;");
};

const decorateRichTextAnchors = (content: string) =>
  content.replace(RICH_TEXT_ANCHOR_REGEX, (match, attrs: string) => {
    if (CLASS_ATTRIBUTE_REGEX.test(attrs)) {
      return match.replace(CLASS_ATTRIBUTE_REGEX, (_classMatch, quotedValue, doubleQuoted, singleQuoted) => {
        const currentValue = doubleQuoted ?? singleQuoted ?? quotedValue ?? "";
        const classes = currentValue.split(/\s+/).filter(Boolean);

        if (!classes.includes("rich-text-link")) {
          classes.push("rich-text-link");
        }

        return `class="${classes.join(" ")}"`;
      });
    }

    return `<a class="rich-text-link"${attrs}>`;
  });

export const stripLegacyRichTextClasses = (content?: string) => {
  if (!content) return "";

  return content.replace(
    CLASS_ATTRIBUTE_GLOBAL_REGEX,
    (_match, quotedValue, doubleQuoted, singleQuoted) => {
      const currentValue = doubleQuoted ?? singleQuoted ?? quotedValue ?? "";
      const classes = currentValue
        .split(/\s+/)
        .filter(Boolean)
        .filter((className: string) => !LEGACY_RICH_TEXT_CLASSES.has(className));

      return classes.length ? `class="${classes.join(" ")}"` : "";
    }
  );
};

export const stripTrailingListParagraph = (content?: string) => {
  if (!content) return "";

  let normalized = content;

  while (TRAILING_LIST_PARAGRAPH_REGEX.test(normalized)) {
    normalized = normalized.replace(TRAILING_LIST_PARAGRAPH_REGEX, "$1");
  }

  return normalized;
};

export const normalizeLinkHref = (href?: string) => {
  if (!href) return null;

  const value = href.trim();
  if (!value) return null;

  if (SAFE_LINK_PROTOCOL_REGEX.test(value)) {
    return value;
  }

  if (value.startsWith("//")) {
    return `https:${value}`;
  }

  if (EMAIL_REGEX.test(value)) {
    return `mailto:${value}`;
  }

  if (DOMAIN_REGEX.test(value)) {
    return `https://${value}`;
  }

  if (ANY_PROTOCOL_REGEX.test(value)) {
    return null;
  }

  return null;
};

const RICH_TEXT_CACHE_LIMIT = 256;
const normalizedRichTextCache = new Map<string, string>();

/**
 * 规范化富文本内容，解决以下问题：
 * 1. 纯文本中的换行无法在 HTML 中展示；
 * 2. TipTap 产生的空 <p> 标签没有高度。
 */
export const normalizeRichTextContent = (content?: string) => {
  if (!content) return "";

  const cached = normalizedRichTextCache.get(content);
  if (cached !== undefined) {
    return cached;
  }

  let normalized = content;

  if (!HTML_TAG_REGEX.test(content)) {
    normalized = escapeHtml(content).replace(/\r\n|\r|\n/g, "<br />");
  } else {
    normalized = sanitizeRichTextHtml(content);
  }

  const result = decorateRichTextAnchors(
    stripTrailingListParagraph(stripLegacyRichTextClasses(normalized))
  ).replace(
    EMPTY_PARAGRAPH_REGEX,
    "<p><br /></p>"
  );

  if (normalizedRichTextCache.size >= RICH_TEXT_CACHE_LIMIT) {
    const oldestKey = normalizedRichTextCache.keys().next().value;
    if (oldestKey !== undefined) {
      normalizedRichTextCache.delete(oldestKey);
    }
  }
  normalizedRichTextCache.set(content, result);

  return result;
};

export const hasMeaningfulRichTextContent = (content?: string) => {
  if (!content) return false;

  if (!HTML_TAG_REGEX.test(content)) {
    return content.replace(INVISIBLE_WHITESPACE_REGEX, "").length > 0;
  }

  const plainText = content
    .replace(EMPTY_PARAGRAPH_REGEX, "")
    .replace(HTML_BREAK_REGEX, "")
    .replace(/&nbsp;/gi, " ")
    .replace(HTML_ANY_TAG_REGEX, "")
    .replace(INVISIBLE_WHITESPACE_REGEX, "");

  return plainText.length > 0;
};
