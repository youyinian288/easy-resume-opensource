import fontManifest from "@/generated/resume-fonts.json";

export interface FontAssetDescriptor {
  family: string;
  originalUrl: string;
  url: string;
  format: "truetype" | "opentype" | "woff" | "woff2";
  weight: string;
  style: "normal" | "italic";
  unicodeRange?: string;
}

interface FontCatalogItem {
  labelKey: string;
  cssFamily: string;
  legacyAliases: readonly string[];
  files: ReadonlyArray<{
    fileName: string;
    weight: string;
    style?: "normal" | "italic";
  }>;
  pdfFamily: string;
}

export interface GetFontFaceCssOptions {
  inline?: boolean;
  baseUrl?: string;
}

interface ManifestPayload {
  ranges?: Record<string, string>;
  fonts?: Record<string, Array<{ url: string; range: string }>>;
  [key: string]: unknown;
}

export const DEFAULT_FONT_FAMILY =
  '"Noto Sans SC", "Noto Sans CJK SC", sans-serif';

const SERIF_FONT_FAMILY = '"Source Han Serif SC", "Noto Serif SC", serif';

const FONT_CATALOG: readonly FontCatalogItem[] = [
  {
    labelKey: "notosanssc",
    cssFamily: DEFAULT_FONT_FAMILY,
    pdfFamily: "Noto Sans SC",
    legacyAliases: [
      '"Noto Sans SC", "Noto Sans CJK SC", sans-serif',
      "Noto Sans SC, sans-serif",
      "Alibaba PuHuiTi, sans-serif",
      '"Alibaba PuHuiTi", sans-serif',
      '"MiSans", "Microsoft YaHei", "微软雅黑", sans-serif',
      '"Microsoft YaHei", "微软雅黑", sans-serif',
      '"Microsoft YaHei Local", "Microsoft YaHei", "微软雅黑", sans-serif',
      '"MiSans", sans-serif',
      "MiSans, sans-serif",
      "Microsoft YaHei, sans-serif",
    ],
    files: [
      { fileName: "NotoSansSC-Regular.otf", weight: "400" },
      { fileName: "NotoSansSC-Medium.otf", weight: "500" },
      { fileName: "NotoSansSC-Bold.otf", weight: "700" },
    ],
  },
  {
    labelKey: "sourcehanserifsc",
    cssFamily: SERIF_FONT_FAMILY,
    pdfFamily: "Source Han Serif SC",
    legacyAliases: [
      '"Source Han Serif SC", "Noto Serif SC", serif',
      '"Noto Serif SC", "Source Han Serif SC", serif',
      "Source Han Serif SC, serif",
      "Noto Serif SC, serif",
    ],
    files: [
      { fileName: "SourceHanSerifSC-Regular.otf", weight: "400" },
      { fileName: "SourceHanSerifSC-Medium.otf", weight: "500" },
      { fileName: "SourceHanSerifSC-Bold.otf", weight: "700" },
    ],
  },
];

const manifest = fontManifest as ManifestPayload;
const encodedFontCache = new Map<string, Promise<string>>();
const preloadCache = new Map<string, Promise<void>>();

function resolveDescriptorsForItem(
  item: FontCatalogItem
): FontAssetDescriptor[] {
  const rangeMap = manifest.ranges ?? {};
  const result: FontAssetDescriptor[] = [];

  for (const spec of item.files) {
    const slices = manifest.fonts?.[spec.fileName];
    const originalUrl = `/fonts/${spec.fileName}`;
    const style = spec.style ?? "normal";

    if (Array.isArray(slices) && slices.length > 0) {
      for (const slice of slices) {
        result.push({
          family: item.pdfFamily,
          originalUrl,
          url: slice.url,
          format: "woff2",
          weight: spec.weight,
          style,
          unicodeRange: rangeMap[slice.range] || slice.range,
        });
      }
      continue;
    }

    const legacyEntry = manifest[spec.fileName];
    result.push({
      family: item.pdfFamily,
      originalUrl,
      url: typeof legacyEntry === "string" ? legacyEntry : "",
      format: "woff2",
      weight: spec.weight,
      style,
    });
  }

  return result;
}

function matchCatalogItem(fontFamily?: string): FontCatalogItem {
  const target = fontFamily?.trim();
  if (!target) {
    return FONT_CATALOG[0];
  }

  for (const entry of FONT_CATALOG) {
    if (entry.cssFamily === target) return entry;
    if (entry.legacyAliases.includes(target)) return entry;
    if (
      entry.legacyAliases.some((alias) =>
        target.includes(alias.replace(/"/g, ""))
      )
    ) {
      return entry;
    }
  }

  return FONT_CATALOG[0];
}

async function fetchAsDataUrl(url: string): Promise<string> {
  const existing = encodedFontCache.get(url);
  if (existing) {
    return existing;
  }

  const pending = (async () => {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to load font: ${url}`);
    }
    const blob = await response.blob();
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result ?? ""));
      reader.onerror = () => reject(new Error(`Failed to read font: ${url}`));
      reader.readAsDataURL(blob);
    });
  })();

  encodedFontCache.set(url, pending);
  return pending;
}

export function getPdfFontSources(fontFamily?: string): FontAssetDescriptor[] {
  const entry = matchCatalogItem(fontFamily);
  const descriptors = resolveDescriptorsForItem(entry);
  const deduped = new Map<string, FontAssetDescriptor>();
  for (const descriptor of descriptors) {
    if (!deduped.has(descriptor.originalUrl)) {
      deduped.set(descriptor.originalUrl, descriptor);
    }
  }
  return Array.from(deduped.values());
}

export function normalizeFontFamily(fontFamily?: string): string {
  return matchCatalogItem(fontFamily).cssFamily;
}

export async function preloadFontFamily(fontFamily?: string): Promise<void> {
  if (typeof document === "undefined" || !document.fonts?.load) {
    return;
  }

  const entry = matchCatalogItem(fontFamily);
  let task = preloadCache.get(entry.cssFamily);

  if (!task) {
    const descriptors = resolveDescriptorsForItem(entry);
    const primary =
      descriptors.find((d) => d.weight === "400") ?? descriptors[0];
    task = (
      primary
        ? document.fonts.load(`${primary.weight} 14px "${primary.family}"`, " ")
        : Promise.resolve([])
    )
      .then(() => undefined)
      .catch((error) => {
        preloadCache.delete(entry.cssFamily);
        throw error;
      });
    preloadCache.set(entry.cssFamily, task);
  }

  await task;
}

export function getFontOptions(translate: (key: string) => string) {
  return FONT_CATALOG.map((entry) => ({
    value: entry.cssFamily,
    label: translate(entry.labelKey),
  }));
}

export async function getFontFaceCss(
  fontFamily?: string,
  inlineOrOptions: boolean | GetFontFaceCssOptions = false
): Promise<string> {
  const options: GetFontFaceCssOptions =
    typeof inlineOrOptions === "boolean"
      ? { inline: inlineOrOptions }
      : inlineOrOptions;

  const entry = matchCatalogItem(fontFamily);
  const descriptors = resolveDescriptorsForItem(entry);

  const rules = await Promise.all(
    descriptors.map(async (descriptor) => {
      let href = descriptor.url;
      if (options.inline) {
        href = await fetchAsDataUrl(descriptor.url);
      } else if (options.baseUrl) {
        href = new URL(descriptor.url, options.baseUrl).href;
      }

      const lines = [
        `  font-family: "${descriptor.family}";`,
        `  src: url("${href}") format("${descriptor.format}");`,
        `  font-weight: ${descriptor.weight};`,
        `  font-style: ${descriptor.style};`,
        `  font-display: swap;`,
      ];
      if (descriptor.unicodeRange) {
        lines.push(`  unicode-range: ${descriptor.unicodeRange};`);
      }
      return `@font-face {\n${lines.join("\n")}\n}`;
    })
  );

  return rules.join("\n");
}
