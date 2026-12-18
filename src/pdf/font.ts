import { Font } from "@react-pdf/renderer";
import {
  DEFAULT_FONT_FAMILY,
  analyzeResumeFontSlices,
  getPdfFontSliceSources,
  getPdfFontSources,
  type ResumeFontSliceKey,
} from "@/utils/fonts";

const LATIN_EXT_FALLBACK_FAMILY = "EasyResumeLatinExt";
const LATIN_EXT_NORMAL_URL = "/fonts/ui/newsreader-normal-latin-ext.cbca00118885.woff2";
const LATIN_EXT_ITALIC_URL = "/fonts/ui/newsreader-italic-latin-ext.750e9629f56a.woff2";

const emojiDataUrlCache = new Map<string, string>();
let emojiSourceRegistered = false;
let hyphenationRegistered = false;
const verifiedFontDataUrlCache = new Map<string, string>();
const taggedSliceSources = new WeakSet<object>();

const CJK_CHAR_RE = /[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]/;
const CJK_NO_LINE_START_RE = /^[、。，．・！？：；）」』】〉》〕］｝％%ー々ぁぃぅぇぉっゃゅょァィゥェォッャュョ]$/;

/**
 * Splits CJK words into per-character break points separated by empty-string
 * glue tokens (`""`) so `@react-pdf/textkit` inserts zero-width breakable glue
 * instead of hyphenation penalty dashes (`向-上`) or `.notdef` tofu boxes (`☒`)
 * when a line breaks across WOFF2 font-slice run boundaries (e.g. `100號` in
 * `ext3` followed by `https://...` in `core`).
 */
export function splitCjkSyllablesWithoutHyphen(word: string): string[] {
  if (!CJK_CHAR_RE.test(word)) {
    return [word];
  }
  const chars = Array.from(word);
  if (chars.length <= 1) {
    return [word, ""];
  }
  const tokens: string[] = [];
  let buf = "";
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    const next = chars[i + 1];
    buf += ch;
    const isAsciiRun = !CJK_CHAR_RE.test(ch) && Boolean(next && !CJK_CHAR_RE.test(next));
    const nextNoLineStart = Boolean(next && CJK_NO_LINE_START_RE.test(next));
    if (!isAsciiRun && !nextNoLineStart) {
      tokens.push(buf);
      tokens.push("");
      buf = "";
    }
  }
  if (buf) {
    tokens.push(buf);
    tokens.push("");
  }
  return tokens;
}

export function ensurePdfHyphenationRegistered(): void {
  if (hyphenationRegistered) return;
  Font.registerHyphenationCallback(splitCjkSyllablesWithoutHyphen);
  hyphenationRegistered = true;
}

/**
 * All WOFF2 slices of a CJK font family (`core`, `l2`, `ext1`..`ext4`) share
 * the identical internal PostScript name (e.g. `NotoSansCJKsc-Regular`).
 * pdfkit's `doc.font(fontkitFont)` caches embedded fonts in
 * `doc._fontFamilies[font.postscriptName]`, so slices beyond the first collide
 * on that key, miss the cache on every text run, and embed hundreds of
 * duplicate 23 KB `CIDFontType0C` streams (inflating 1-page Japanese PDFs from
 * ~300 KB to 2–5 MB). Tagging each loaded slice's `postscriptName` with its
 * `sliceKey` gives every slice a stable, unique cache key in pdfkit.
 */
async function ensureSlicePostscriptNamesTagged(
  familyKey: string,
  sliceKey: ResumeFontSliceKey
): Promise<void> {
  const registered = Font.getRegisteredFonts() as Record<
    string,
    {
      sources?: Array<{
        load: () => Promise<void>;
        fontWeight?: number;
        fontStyle?: string;
        data?: {
          postscriptName?: string;
          name?: { records?: { postscriptName?: Record<string, string> } };
          _tables?: { name?: { records?: { postscriptName?: Record<string, string> } } };
        } | null;
      }>;
    }
  >;
  const sources = registered[familyKey]?.sources;
  if (!sources?.length) return;
  await Promise.all(
    sources.map(async (source) => {
      try {
        await source.load();
        const fontData = source.data;
        if (!fontData || taggedSliceSources.has(fontData)) return;
        const orig = fontData.postscriptName;
        const suffix = `-${sliceKey}`;
        if (orig && !orig.endsWith(suffix)) {
          const tagged = `${orig}${suffix}`;
          Object.defineProperty(fontData, "postscriptName", {
            value: tagged,
            configurable: true,
            enumerable: true,
          });
          // Also tag name-table records so pdfkit's isEqualFont & EmbeddedFont see a unique key
          const psRecs =
            fontData.name?.records?.postscriptName ??
            fontData._tables?.name?.records?.postscriptName;
          if (psRecs && typeof psRecs === "object") {
            for (const langKey of Object.keys(psRecs)) {
              if (typeof psRecs[langKey] === "string" && !psRecs[langKey].endsWith(suffix)) {
                psRecs[langKey] = `${psRecs[langKey]}${suffix}`;
              }
            }
          }
        }
        taggedSliceSources.add(fontData);
      } catch {
        // Ignore individual font source load errors; caller falls back gracefully.
      }
    })
  );
}

const TRANSPARENT_1X1_PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

function renderEmojiToPngDataUrl(codePoints: string): string {
  const cached = emojiDataUrlCache.get(codePoints);
  if (cached) return cached;

  if (typeof document === "undefined") {
    return TRANSPARENT_1X1_PNG;
  }

  try {
    const cps = codePoints
      .split("-")
      .map((hex) => Number.parseInt(hex, 16))
      .filter((cp) => Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff);
    if (cps.length === 0) return TRANSPARENT_1X1_PNG;

    const emoji = String.fromCodePoint(...cps);
    const size = 64;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return TRANSPARENT_1X1_PNG;

    ctx.clearRect(0, 0, size, size);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `${Math.round(size * 0.78)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", "Twemoji Mozilla", sans-serif`;
    ctx.fillText(emoji, size / 2, size / 2 + 2);

    const dataUrl = canvas.toDataURL("image/png");
    canvas.width = 0;
    canvas.height = 0;
    emojiDataUrlCache.set(codePoints, dataUrl);
    return dataUrl;
  } catch {
    return TRANSPARENT_1X1_PNG;
  }
}

export function ensurePdfEmojiRegistered(): void {
  if (emojiSourceRegistered) return;
  Font.registerEmojiSource({
    format: "png",
    builder: renderEmojiToPngDataUrl,
  });
  emojiSourceRegistered = true;
}

async function fetchFontAsDataUrl(url: string, retries = 2): Promise<string | null> {
  if (verifiedFontDataUrlCache.has(url)) {
    return verifiedFontDataUrlCache.get(url)!;
  }
  if (typeof fetch !== "function" || typeof window === "undefined") {
    return url;
  }

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await fetch(url, { cache: "force-cache" });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const buffer = await response.arrayBuffer();
      if (buffer.byteLength < 64) {
        throw new Error("Empty font payload");
      }
      const bytes = new Uint8Array(buffer);
      let binary = "";
      const chunkSize = 0x8000;
      for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
      }
      const mime = url.endsWith(".woff2")
        ? "font/woff2"
        : url.endsWith(".otf")
          ? "font/otf"
          : "font/ttf";
      const dataUrl = `data:${mime};base64,${btoa(binary)}`;
      verifiedFontDataUrlCache.set(url, dataUrl);
      return dataUrl;
    } catch {
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 150 * (attempt + 1)));
      }
    }
  }
  return null;
}

function ensureFullFamilyRegistered(selection?: string): string {
  const sources = getPdfFontSources(selection);
  const family = sources[0].family;
  if (!Font.getRegisteredFontFamilies().includes(family)) {
    Font.register({
      family,
      fonts: sources.flatMap((source) =>
        (["normal", "italic"] as const).map((fontStyle) => ({
          src: verifiedFontDataUrlCache.get(source.originalUrl) ?? source.originalUrl,
          fontWeight: Number(source.weight),
          fontStyle,
        }))
      ),
    });
  }
  return family;
}

function ensureSliceRegistered(
  selection: string | undefined,
  sliceKey: ResumeFontSliceKey,
  regularOnly = false
): string | null {
  const allSources = getPdfFontSliceSources(selection, sliceKey);
  const sources = regularOnly
    ? allSources.filter((s) => s.weight === 400)
    : allSources;
  const resolvedSources = sources.length > 0 ? sources : allSources;
  if (!resolvedSources.length) {
    return null;
  }
  const familyKey = regularOnly
    ? `${resolvedSources[0].family}::${sliceKey}::reg`
    : `${resolvedSources[0].family}::${sliceKey}`;
  if (!Font.getRegisteredFontFamilies().includes(familyKey)) {
    Font.register({
      family: familyKey,
      fonts: resolvedSources.flatMap((source) =>
        (regularOnly ? (["normal"] as const) : (["normal", "italic"] as const)).map((fontStyle) => ({
          src: verifiedFontDataUrlCache.get(source.url) ?? source.url,
          fontWeight: source.weight,
          fontStyle,
        }))
      ),
    });
  }
  return familyKey;
}

function ensureLatinExtFallbackRegistered(): string {
  if (!Font.getRegisteredFontFamilies().includes(LATIN_EXT_FALLBACK_FAMILY)) {
    Font.register({
      family: LATIN_EXT_FALLBACK_FAMILY,
      fonts: ([400, 500, 700] as const).flatMap((fontWeight) => [
        {
          src: verifiedFontDataUrlCache.get(LATIN_EXT_NORMAL_URL) ?? LATIN_EXT_NORMAL_URL,
          fontWeight,
          fontStyle: "normal" as const,
        },
        {
          src: verifiedFontDataUrlCache.get(LATIN_EXT_ITALIC_URL) ?? LATIN_EXT_ITALIC_URL,
          fontWeight,
          fontStyle: "italic" as const,
        },
      ]),
    });
  }
  return LATIN_EXT_FALLBACK_FAMILY;
}

/**
 * Pre-fetches required WOFF2 slices into verified data URLs before registering
 * them with @react-pdf/font so a transient network error cannot permanently
 * poison @react-pdf/font's internal cached loadResultPromise across retries.
 */
export async function prepareResumeFontAsync(
  selection?: string,
  text?: string,
  options?: { regularOnly?: boolean }
): Promise<string[]> {
  const regularOnly = Boolean(options?.regularOnly);
  ensurePdfEmojiRegistered();
  ensurePdfHyphenationRegistered();
  if (typeof text === "string") {
    const plan = analyzeResumeFontSlices(text, selection);
    const candidateSlices: Array<{ selection: string | undefined; sliceKey: ResumeFontSliceKey }> = [
      ...plan.primarySlices.map((sliceKey) => ({ selection, sliceKey })),
      ...plan.fallbackSansSlices.map((sliceKey) => ({
        selection: DEFAULT_FONT_FAMILY,
        sliceKey,
      })),
    ];

    const sliceChecks = await Promise.all(
      candidateSlices.map(async (entry) => {
        const allSources = getPdfFontSliceSources(entry.selection, entry.sliceKey);
        const sources = regularOnly
          ? allSources.filter((s) => s.weight === 400)
          : allSources;
        const target = sources.length > 0 ? sources : allSources;
        if (!target.length) return { ...entry, ok: false };
        const loaded = await Promise.all(
          target.map((s) => fetchFontAsDataUrl(s.url))
        );
        return { ...entry, ok: loaded.every(Boolean) };
      })
    );

    const families: string[] = [];
    const registeredSlices: Array<{ familyKey: string; sliceKey: ResumeFontSliceKey }> = [];
    for (const check of sliceChecks) {
      if (!check.ok) continue;
      const registered = ensureSliceRegistered(check.selection, check.sliceKey, regularOnly);
      if (registered && !families.includes(registered)) {
        families.push(registered);
        registeredSlices.push({ familyKey: registered, sliceKey: check.sliceKey });
      }
    }

    if (families.length > 0) {
      await Promise.all(
        registeredSlices.map(({ familyKey, sliceKey }) =>
          ensureSlicePostscriptNamesTagged(familyKey, sliceKey)
        )
      );
      if (plan.needsLatinExt) {
        const [norm, ital] = await Promise.all([
          fetchFontAsDataUrl(LATIN_EXT_NORMAL_URL),
          fetchFontAsDataUrl(LATIN_EXT_ITALIC_URL),
        ]);
        if (norm && ital) {
          families.push(ensureLatinExtFallbackRegistered());
        }
      }
      return families;
    }
  }

  return registerResumeFont(selection, text);
}

/**
 * Registers only the WOFF2 font slices actually required for `text` (reusing the
 * cached `/fonts/resume/*.woff2` slices already fetched by the preview) instead
 * of downloading complete 11–16 MB `.otf` files. Falls back to the full font
 * files only when `text` is omitted or no slices exist in the manifest.
 */
export function registerResumeFont(selection?: string, text?: string): string[] {
  ensurePdfEmojiRegistered();
  ensurePdfHyphenationRegistered();
  if (typeof text === "string") {
    const plan = analyzeResumeFontSlices(text, selection);
    const families: string[] = [];

    for (const sliceKey of plan.primarySlices) {
      const registered = ensureSliceRegistered(selection, sliceKey);
      if (registered && !families.includes(registered)) {
        families.push(registered);
      }
    }

    if (families.length > 0) {
      for (const sliceKey of plan.fallbackSansSlices) {
        const registered = ensureSliceRegistered(DEFAULT_FONT_FAMILY, sliceKey);
        if (registered && !families.includes(registered)) {
          families.push(registered);
        }
      }

      if (plan.needsLatinExt) {
        families.push(ensureLatinExtFallbackRegistered());
      }

      return families;
    }
  }

  const primary = ensureFullFamilyRegistered(selection);
  const families: string[] = [primary];

  const defaultSans = ensureFullFamilyRegistered(DEFAULT_FONT_FAMILY);
  if (!families.includes(defaultSans)) {
    families.push(defaultSans);
  }

  families.push(ensureLatinExtFallbackRegistered());
  return families;
}
