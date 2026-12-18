import fontManifest from "@/generated/resume-fonts.json";

type FontSource = {
  family: string;
  originalUrl: string;
  url: string;
  format: "truetype" | "opentype" | "woff" | "woff2";
  weight: string;
  style: "normal" | "italic";
  sliceKey?: ResumeFontSliceKey;
  unicodeRange?: string;
};

export type ResumeFontSliceKey = "core" | "l2" | "ext1" | "ext2" | "ext3" | "ext4";

export type PdfFontSliceSource = {
  family: string;
  sliceKey: ResumeFontSliceKey;
  url: string;
  weight: number;
};

type FontDefinition = {
  labelKey: string;
  value: string;
  aliases: string[];
  sources: FontSource[];
};

export const DEFAULT_FONT_FAMILY = "\"Noto Sans SC\", \"Noto Sans CJK SC\", sans-serif";

type ManifestFontSlice = {
  url: string;
  range: string;
};

type FontManifestData = {
  ranges?: Record<string, string>;
  fonts?: Record<string, ManifestFontSlice[]>;
} & Record<string, unknown>;

const manifestData = fontManifest as FontManifestData;

const expandFontSources = (
  family: string,
  fileKey: string,
  weight: string,
  style: "normal" | "italic" = "normal"
): FontSource[] => {
  const slices = manifestData.fonts?.[fileKey];
  const ranges = manifestData.ranges ?? {};
  if (Array.isArray(slices) && slices.length > 0) {
    return slices.map((slice) => ({
      family,
      originalUrl: `/fonts/${fileKey}`,
      url: slice.url,
      format: "woff2",
      weight,
      style,
      sliceKey: slice.range as ResumeFontSliceKey,
      unicodeRange: ranges[slice.range] || slice.range,
    }));
  }

  const fallbackUrl =
    typeof manifestData[fileKey] === "string"
      ? (manifestData[fileKey] as string)
      : "";
  return [
    {
      family,
      originalUrl: `/fonts/${fileKey}`,
      url: fallbackUrl,
      format: "woff2",
      weight,
      style,
    },
  ];
};

const FONT_DEFINITIONS: FontDefinition[] = [
  {
    labelKey: "notosanssc",
    value: DEFAULT_FONT_FAMILY,
    aliases: [
      "\"Noto Sans SC\", \"Noto Sans CJK SC\", sans-serif",
      "Noto Sans SC, sans-serif",
      // Retired families stay as aliases so resumes saved before they were
      // removed keep rendering with a predictable fallback.
      "Alibaba PuHuiTi, sans-serif",
      "\"Alibaba PuHuiTi\", sans-serif",
      "\"MiSans\", \"Microsoft YaHei\", \"微软雅黑\", sans-serif",
      "\"Microsoft YaHei\", \"微软雅黑\", sans-serif",
      "\"Microsoft YaHei Local\", \"Microsoft YaHei\", \"微软雅黑\", sans-serif",
      "\"MiSans\", sans-serif",
      "MiSans, sans-serif",
      "Microsoft YaHei, sans-serif"
    ],
    sources: [
      ...expandFontSources("Noto Sans SC", "NotoSansSC-Regular.otf", "400"),
      ...expandFontSources("Noto Sans SC", "NotoSansSC-Medium.otf", "500"),
      ...expandFontSources("Noto Sans SC", "NotoSansSC-Bold.otf", "700")
    ]
  },
  {
    labelKey: "sourcehanserifsc",
    value: "\"Source Han Serif SC\", \"Noto Serif SC\", serif",
    aliases: [
      "\"Source Han Serif SC\", \"Noto Serif SC\", serif",
      "\"Noto Serif SC\", \"Source Han Serif SC\", serif",
      "Source Han Serif SC, serif",
      "Noto Serif SC, serif"
    ],
    sources: [
      ...expandFontSources("Source Han Serif SC", "SourceHanSerifSC-Regular.otf", "400"),
      ...expandFontSources("Source Han Serif SC", "SourceHanSerifSC-Medium.otf", "500"),
      ...expandFontSources("Source Han Serif SC", "SourceHanSerifSC-Bold.otf", "700")
    ]
  }
];

const fontDataUrlCache = new Map<string, Promise<string>>();
const fontLoads = new Map<string, Promise<void>>();

const toDataUrl = async (url: string) => {
  if (!fontDataUrlCache.has(url)) {
    fontDataUrlCache.set(
      url,
      fetch(url)
        .then((response) => {
          if (!response.ok) {
            throw new Error(`Failed to load font: ${url}`);
          }
          return response.blob();
        })
        .then(
          (blob) =>
            new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onloadend = () => resolve(reader.result as string);
              reader.onerror = () => reject(new Error(`Failed to read font: ${url}`));
              reader.readAsDataURL(blob);
            })
        )
    );
  }

  return fontDataUrlCache.get(url)!;
};

const findFontDefinition = (fontFamily?: string) => {
  const normalizedValue = fontFamily?.trim();
  if (!normalizedValue) {
    return FONT_DEFINITIONS[0];
  }
  const normalizedUnquoted = normalizedValue.replace(/"/g, "");

  return (
    FONT_DEFINITIONS.find(
      (definition) =>
        definition.value === normalizedValue ||
        normalizedValue.includes(definition.value) ||
        normalizedUnquoted.includes(definition.value.replace(/"/g, "")) ||
        definition.aliases.includes(normalizedValue) ||
        definition.aliases.some((alias) =>
          normalizedUnquoted.includes(alias.replace(/"/g, ""))
        )
    ) || FONT_DEFINITIONS[0]
  );
};

const buildFontFaceRule = (source: FontSource, resolvedUrl: string) => `@font-face {
  font-family: "${source.family}";
  src: url("${resolvedUrl}") format("${source.format}");
  font-weight: ${source.weight};
  font-style: ${source.style};
  font-display: swap;${source.unicodeRange ? `\n  unicode-range: ${source.unicodeRange};` : ""}
}`;

// The PDF renderer embeds complete font files instead of CSS unicode-range slices.
export const getPdfFontSources = (fontFamily?: string) => {
  const { sources } = findFontDefinition(fontFamily);
  return Array.from(new Map(sources.map(source => [source.originalUrl, source])).values());
};

type CodePointRange = readonly [number, number];

let parsedCoreRanges: CodePointRange[] | null = null;
let parsedL2Ranges: CodePointRange[] | null = null;

const parseUnicodeRange = (spec?: string): CodePointRange[] => {
  if (!spec) return [];
  const ranges: CodePointRange[] = [];
  for (const rawPart of spec.split(",")) {
    const part = rawPart.trim();
    if (!part.startsWith("U+") && !part.startsWith("u+")) continue;
    const body = part.slice(2);
    const dashIndex = body.indexOf("-");
    if (dashIndex === -1) {
      const value = parseInt(body, 16);
      if (!Number.isNaN(value)) ranges.push([value, value]);
    } else {
      const start = parseInt(body.slice(0, dashIndex), 16);
      const end = parseInt(body.slice(dashIndex + 1), 16);
      if (!Number.isNaN(start) && !Number.isNaN(end)) {
        ranges.push([start, end]);
      }
    }
  }
  ranges.sort((a, b) => a[0] - b[0]);
  return ranges;
};

const inCodePointRanges = (ranges: CodePointRange[], cp: number): boolean => {
  let lo = 0;
  let hi = ranges.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    const [start, end] = ranges[mid];
    if (cp < start) {
      hi = mid - 1;
    } else if (cp > end) {
      lo = mid + 1;
    } else {
      return true;
    }
  }
  return false;
};

const getCoreRanges = () => {
  if (!parsedCoreRanges) {
    parsedCoreRanges = parseUnicodeRange(manifestData.ranges?.core);
  }
  return parsedCoreRanges;
};

const getL2Ranges = () => {
  if (!parsedL2Ranges) {
    parsedL2Ranges = parseUnicodeRange(manifestData.ranges?.l2);
  }
  return parsedL2Ranges;
};

const isIgnorableCodePoint = (cp: number): boolean =>
  cp < 0x20 ||
  cp === 0x7f ||
  cp === 0xad ||
  (cp >= 0x200b && cp <= 0x200f) ||
  (cp >= 0xfe00 && cp <= 0xfe0f) ||
  cp === 0xfeff ||
  // Pictograph emojis are absent from Noto Sans SC and Source Han Serif SC;
  // do not download the 3MB+ ext4 slice for them.
  (cp >= 0x1f300 && cp <= 0x1faff);

const isHangulCodePoint = (cp: number): boolean =>
  (cp >= 0x1100 && cp <= 0x11ff) ||
  (cp >= 0x3130 && cp <= 0x318f) ||
  (cp >= 0xa960 && cp <= 0xa97f) ||
  (cp >= 0xac00 && cp <= 0xd7ff);

const mayNeedLatinExtFallback = (cp: number): boolean =>
  (cp >= 0x0100 && cp <= 0x036f && cp !== 0x0152 && cp !== 0x0153) ||
  (cp >= 0x1e00 && cp <= 0x1eff) ||
  (cp >= 0x20a0 && cp <= 0x20cf && cp !== 0x20ac);

export interface ResumeFontSlicePlan {
  primarySlices: ResumeFontSliceKey[];
  fallbackSansSlices: ResumeFontSliceKey[];
  needsLatinExt: boolean;
}

const SLICE_PRIORITY: ResumeFontSliceKey[] = ["core", "l2", "ext1", "ext2", "ext3", "ext4"];

export const analyzeResumeFontSlices = (
  text: string,
  fontFamily?: string
): ResumeFontSlicePlan => {
  const definition = findFontDefinition(fontFamily);
  const isDefaultSans = definition.value === DEFAULT_FONT_FAMILY;
  const coreRanges = getCoreRanges();
  const l2Ranges = getL2Ranges();

  const primarySet = new Set<ResumeFontSliceKey>(["core"]);
  const fallbackSansSet = new Set<ResumeFontSliceKey>();
  let needsLatinExt = false;

  for (const char of text) {
    const cp = char.codePointAt(0);
    if (cp === undefined || isIgnorableCodePoint(cp)) continue;

    if (mayNeedLatinExtFallback(cp)) {
      needsLatinExt = true;
    }

    if (inCodePointRanges(coreRanges, cp)) {
      primarySet.add("core");
      if (!isDefaultSans && cp === 0xffa0) {
        fallbackSansSet.add("core");
      }
      continue;
    }

    if (inCodePointRanges(l2Ranges, cp)) {
      primarySet.add("l2");
      continue;
    }

    const extSlice: ResumeFontSliceKey =
      cp < 0x6300
        ? "ext1"
        : cp < 0x7800
          ? "ext2"
          : cp < 0x8d00
            ? "ext3"
            : "ext4";

    if (!isDefaultSans && isHangulCodePoint(cp)) {
      // Source Han Serif SC has no Hangul glyphs; load only the Noto Sans SC slice.
      fallbackSansSet.add(extSlice);
    } else {
      primarySet.add(extSlice);
      if (!isDefaultSans) {
        fallbackSansSet.add(extSlice);
      }
    }
  }

  return {
    primarySlices: SLICE_PRIORITY.filter((key) => primarySet.has(key)),
    fallbackSansSlices: SLICE_PRIORITY.filter((key) => fallbackSansSet.has(key)),
    needsLatinExt,
  };
};

export const getPdfFontSliceSources = (
  fontFamily: string | undefined,
  sliceKey: ResumeFontSliceKey
): PdfFontSliceSource[] => {
  const { sources } = findFontDefinition(fontFamily);
  return sources
    .filter((source) => source.sliceKey === sliceKey && Boolean(source.url))
    .map((source) => ({
      family: source.family,
      sliceKey,
      url: source.url,
      weight: Number(source.weight),
    }));
};

export const isFontFamilyDeclared = (fontFamily?: string): boolean => {
  if (typeof document === "undefined" || !document.fonts) {
    return false;
  }
  const primaryName = findFontDefinition(fontFamily).sources[0]?.family;
  if (!primaryName) {
    return false;
  }
  for (const face of document.fonts) {
    if (face.family.replace(/["']/g, "").trim() === primaryName) {
      return true;
    }
  }
  return false;
};

export function resolveResumeLang(options: {
  locale?: string | null;
  templateId?: string | null;
  complianceMode?: string | null;
}): string {
  const { locale, templateId, complianceMode } = options;
  if (templateId?.startsWith("jp-") || complianceMode === "jp-jis" || locale === "ja") {
    return "ja";
  }
  if (templateId?.startsWith("de-") || complianceMode === "de-din" || locale === "de") {
    return "de";
  }
  if (templateId?.startsWith("fr-") || complianceMode === "fr-cv" || locale === "fr") {
    return "fr";
  }
  if (locale === "zh-hant" || locale === "zh-Hant") {
    return "zh-Hant";
  }
  if (locale === "zh" || locale === "zh-Hans") {
    return "zh-Hans";
  }
  return "en";
}

export const normalizeFontFamily = (fontFamily?: string, lang?: string) => {
  const definition = findFontDefinition(fontFamily);
  const isSerif = definition.labelKey === "sourcehanserifsc";
  if (lang === "ja") {
    return isSerif
      ? `"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", ${definition.value}`
      : `"Hiragino Kaku Gothic ProN", "Yu Gothic", "Meiryo", "Noto Sans JP", ${definition.value}`;
  }
  if (lang === "zh-Hant" || lang === "zh-hant") {
    return isSerif
      ? `"PingFang TC", "Noto Serif TC", "PMingLiU", ${definition.value}`
      : `"PingFang TC", "Microsoft JhengHei", "Noto Sans TC", ${definition.value}`;
  }
  if (lang === "en" || lang === "fr" || lang === "de") {
    return isSerif
      ? `Georgia, "Times New Roman", ${definition.value}`
      : `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, ${definition.value}`;
  }
  return definition.value;
};

export const preloadFontFamily = async (fontFamily?: string) => {
  if (typeof document === "undefined" || !document.fonts?.load) {
    return;
  }

  const definition = findFontDefinition(fontFamily);
  let pending = fontLoads.get(definition.value);
  if (!pending) {
    const primarySource =
      definition.sources.find((source) => source.weight === "400") ||
      definition.sources[0];
    pending = (
      primarySource
        ? document.fonts.load(
            `${primarySource.weight} 14px "${primarySource.family}"`,
            " "
          )
        : Promise.resolve([])
    )
      .then(() => {})
      .catch((error) => {
        fontLoads.delete(definition.value);
        throw error;
      });
    fontLoads.set(definition.value, pending);
  }
  await pending;
};

export const getFontOptions = (t: (key: string) => string) =>
  FONT_DEFINITIONS.map((definition) => ({
    value: definition.value,
    label: t(definition.labelKey)
  }));

export interface GetFontFaceCssOptions {
  inline?: boolean;
  baseUrl?: string;
}

const resolveFontSourceUrl = (
  url: string,
  options: GetFontFaceCssOptions
): Promise<string> | string => {
  if (options.inline) {
    return toDataUrl(url);
  }
  if (options.baseUrl) {
    return new URL(url, options.baseUrl).href;
  }
  return url;
};

export const getFontFaceCss = async (
  fontFamily?: string,
  inlineOrOptions: boolean | GetFontFaceCssOptions = false
) => {
  const options: GetFontFaceCssOptions =
    typeof inlineOrOptions === "boolean"
      ? { inline: inlineOrOptions }
      : inlineOrOptions;
  const definition = findFontDefinition(fontFamily);

  const rules = await Promise.all(
    definition.sources.map(async (source) => {
      const resolvedUrl = await resolveFontSourceUrl(source.url, options);
      return buildFontFaceRule(source, resolvedUrl);
    })
  );

  return rules.join("\n");
};
