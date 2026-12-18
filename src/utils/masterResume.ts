import { stripHtmlToLines } from "@/lib/regionalCompliance";
import type { Experience, HiddenBullet, Project, ResumeData } from "@/types/resume";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Keep the original markup, including nested lists, links and list attributes.
// Only the outermost item is selectable, so a child never overlaps its parent.
function bulletRanges(html: string) {
  const ranges: { start: number; end: number; text: string }[] = [];
  const add = (start: number, end: number) => {
    const text = stripHtmlToLines(html.slice(start, end)).join(" ");
    if (text) ranges.push({ start, end, text });
  };
  const blocks = /<(\/?)(li|p|div|h[1-6]|blockquote|pre)\b[^>]*>/gi;
  let depth = 0;
  let start = 0;
  for (const match of html.matchAll(blocks)) {
    if (!match[1]) {
      if (depth++ === 0) start = match.index;
    } else if (depth && --depth === 0) {
      add(start, match.index + match[0].length);
    }
  }
  if (!ranges.length) {
    for (const line of html.matchAll(/[^\r\n]+/g)) {
      add(line.index, line.index + line[0].length);
    }
  }
  return ranges;
}

export function extractActiveBullets(html = ""): string[] {
  return bulletRanges(html).map(({ text }) => text);
}

export function hiddenBulletText(item: HiddenBullet) {
  return typeof item === "string" ? item : stripHtmlToLines(item.html).join(" ");
}

export function hideBulletAt(
  html = "",
  hiddenBullets: HiddenBullet[] = [],
  activeIndex: number
) {
  const hidden = [...hiddenBullets];
  const range = bulletRanges(html)[activeIndex];
  if (!range) return { html, hiddenBullets: hidden };
  const { start, end } = range;
  // Coincident offsets are ordered by their position in the original document.
  const next = hidden.findIndex(item => typeof item !== "string" && item.offset > start);
  const at = next < 0 ? hidden.length : next;
  for (let i = at; i < hidden.length; i++) {
    const item = hidden[i];
    if (typeof item !== "string") {
      hidden[i] = { ...item, offset: Math.max(start, item.offset - (end - start)) };
    }
  }
  hidden.splice(at, 0, { html: html.slice(start, end), offset: start });
  return { html: html.slice(0, start) + html.slice(end), hiddenBullets: hidden };
}

export function restoreHiddenBulletAt(
  html = "",
  hiddenBullets: HiddenBullet[] = [],
  hiddenIndex: number
) {
  const hidden = [...hiddenBullets];
  if (!hidden[hiddenIndex]) return { html, hiddenBullets: hidden };
  const [item] = hidden.splice(hiddenIndex, 1);
  if (typeof item === "string") {
    const end = html.search(/<\/(ul|ol)>\s*$/i);
    const li = `<li><p>${escapeHtml(item)}</p></li>`;
    const restored = end < 0 ? html + `<ul>${li}</ul>` : html.slice(0, end) + li + html.slice(end);
    return { html: restored, hiddenBullets: hidden };
  }
  // The visible text may have been edited since hiding. Never splice into a tag.
  const listItem = /^<li\b/i.test(item.html);
  const ranges = bulletRanges(html);
  const positions = ranges
    .filter(r => /^<li\b/i.test(html.slice(r.start)) === listItem)
    .flatMap(r => [r.start, r.end]);
  if (listItem) {
    for (const match of html.matchAll(/<(ul|ol)\b[^>]*>(\s*)(?=<\/\1>)/gi)) {
      positions.push(match.index + match[0].length - match[2].length, match.index + match[0].length);
    }
  } else {
    positions.push(0, html.length);
    for (const match of html.matchAll(/<\/?(?:ol|ul)\b[^>]*>|\r?\n/gi)) {
      if (ranges.some(r => r.start < match.index && match.index < r.end)) continue;
      if (match[0].startsWith("<") && !match[0].startsWith("</")) positions.push(match.index);
      else positions.push(match.index + match[0].length);
    }
  }
  const offset = positions.reduce((a, b) =>
    Math.abs(b - item.offset) < Math.abs(a - item.offset) ? b : a, positions[0] ?? html.length);
  const fragment = positions.length ? item.html : `<ul>${item.html}</ul>`;
  for (let i = hiddenIndex; i < hidden.length; i++) {
    const later = hidden[i];
    if (typeof later !== "string") hidden[i] = { ...later, offset: later.offset + fragment.length };
  }
  return { html: html.slice(0, offset) + fragment + html.slice(offset), hiddenBullets: hidden };
}

export function parseTagsInput(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(/[,，、;]+/)
        .map((tag) => tag.trim())
        .filter(Boolean)
    )
  );
}

export function formatTagsInput(tags?: string[]): string {
  return (tags ?? []).join(", ");
}

export function collectAllResumeTags(resume: ResumeData): string[] {
  const tagSet = new Set<string>();
  for (const exp of resume.experience ?? []) {
    for (const tag of exp.tags ?? []) {
      if (tag.trim()) tagSet.add(tag.trim());
    }
  }
  for (const proj of resume.projects ?? []) {
    for (const tag of proj.tags ?? []) {
      if (tag.trim()) tagSet.add(tag.trim());
    }
  }
  return Array.from(tagSet).sort((a, b) => a.localeCompare(b));
}

export function filterEntriesByTag<T extends Pick<Experience | Project, "tags" | "visible" | "hiddenByTag">>(
  entries: T[],
  tag: string | null
): T[] {
  const needle = tag?.toLowerCase();
  return entries.map((entry) => {
    const manual = entry.visible === false && !entry.hiddenByTag;
    const excluded = Boolean(needle && entry.tags?.length &&
      !entry.tags.some(t => t.toLowerCase() === needle));
    const next = { ...entry };
    if (entry.hiddenByTag) {
      delete next.hiddenByTag;
      next.visible = true;
    }
    if (!manual && excluded) {
      next.hiddenByTag = true;
      next.visible = false;
    }
    return next;
  });
}
