import { mkdir, copyFile, readFile, readdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

// Optimize default avatar: keep a compact standard RGBA/RGB PNG for @react-pdf/renderer
// compatibility while also emitting a tiny WebP variant for HTML UI rendering.
const avatarPngPath = fileURLToPath(new URL("../public/avatar.png", import.meta.url));
const avatarWebpPath = fileURLToPath(new URL("../public/avatar.webp", import.meta.url));
if (existsSync(avatarPngPath)) {
  const avatarMeta = await sharp(avatarPngPath).metadata();
  if ((avatarMeta.width ?? 0) > 400) {
    const resizedPng = await sharp(avatarPngPath)
      .resize({ width: 360, height: 360, fit: "cover" })
      .png({ compressionLevel: 9, adaptiveFiltering: true })
      .toBuffer();
    await writeFile(avatarPngPath, resizedPng);
    console.log(`public/avatar.png resized to 360x360: ${resizedPng.byteLength} bytes`);
  }
  const webpResult = await sharp(avatarPngPath)
    .resize({ width: 240, height: 240, fit: "cover" })
    .webp({ quality: 84, effort: 6 })
    .toFile(avatarWebpPath);
  console.log(`public/avatar.webp: ${webpResult.size} bytes`);
}

// Keep the original public images for social previews and reproducible exports.
const output = new URL("../src/assets/landing/", import.meta.url);
await mkdir(output, { recursive: true });
for (const width of [640, 1280, 2560]) {
  const result = await sharp(fileURLToPath(new URL("../public/web-shot.png", import.meta.url)))
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 85, effort: 6 })
    .toFile(fileURLToPath(new URL(`editor-${width}.webp`, output)));
  console.log(`editor-${width}.webp: ${result.size} bytes`);
}
await sharp(fileURLToPath(new URL("../public/landing/unfold.webp", import.meta.url)))
  .resize({ width: 768 })
  .webp({ quality: 85, effort: 6 })
  .toFile(fileURLToPath(new URL("unfold-768.webp", output)));
await copyFile(
  new URL("../public/landing/unfold.webp", import.meta.url),
  new URL("unfold-1536.webp", output),
);

// Generate lightweight WebP previews (800w + 400w thumbnails + LQIP) for all templates in both locales.
const seoRoutes = JSON.parse(
  await readFile(new URL("../src/config/seo-routes.json", import.meta.url), "utf8"),
);
const zhSnapshotDir = fileURLToPath(new URL("../public/template-snapshots/zh", import.meta.url));
const capturedTemplateIds = existsSync(zhSnapshotDir)
  ? (await readdir(zhSnapshotDir))
      .filter((name) => name.endsWith(".png"))
      .map((name) => name.slice(0, -4))
      .sort()
  : [];
const templateIds = Array.from(new Set([...seoRoutes.templates, ...capturedTemplateIds]));

const manifestPath = fileURLToPath(
  new URL("../src/generated/templateSnapshotManifest.ts", import.meta.url),
);
let prevGeneratedAt = null;
if (existsSync(manifestPath)) {
  const prevRaw = await readFile(manifestPath, "utf8");
  const match = prevRaw.match(/"generatedAt"\s*:\s*"([^"]+)"/);
  if (match?.[1]) prevGeneratedAt = match[1];
}
const generatedAt = process.env.SNAPSHOT_VERSION?.trim() || prevGeneratedAt || new Date().toISOString();
const nextManifest = {
  version: 1,
  generatedAt,
  locales: { zh: {}, en: {} },
  thumbnails: { zh: {}, en: {} },
  placeholders: { zh: {}, en: {} },
};

for (const locale of ["zh", "en"]) {
  for (const id of templateIds) {
    const srcPath = fileURLToPath(
      new URL(`../public/template-snapshots/${locale}/${id}.png`, import.meta.url),
    );
    if (!existsSync(srcPath)) throw new Error(`Missing template snapshot: ${srcPath}`);
    const destPath = fileURLToPath(
      new URL(`../public/landing/${locale}-${id}.webp`, import.meta.url),
    );
    const destThumbPath = fileURLToPath(
      new URL(`../public/landing/${locale}-${id}-400w.webp`, import.meta.url),
    );
    const snapshotWebpPath = fileURLToPath(
      new URL(`../public/template-snapshots/${locale}/${id}.webp`, import.meta.url),
    );
    const snapshotThumbPath = fileURLToPath(
      new URL(`../public/template-snapshots/${locale}/${id}-400w.webp`, import.meta.url),
    );
    const result = await sharp(srcPath)
      .resize({ width: 800, withoutEnlargement: true })
      .webp({ quality: 84, effort: 6 })
      .toFile(destPath);
    await copyFile(destPath, snapshotWebpPath);

    const thumbResult = await sharp(srcPath)
      .resize({ width: 400, withoutEnlargement: true })
      .webp({ quality: 80, effort: 6 })
      .toFile(destThumbPath);
    await copyFile(destThumbPath, snapshotThumbPath);

    const lqipBuffer = await sharp(srcPath)
      .resize({ width: 20, withoutEnlargement: true })
      .blur(1)
      .webp({ quality: 25, effort: 4 })
      .toBuffer();

    const fileHash = createHash("sha256")
      .update(await readFile(snapshotWebpPath))
      .digest("hex")
      .slice(0, 10);
    const versionQuery = `?v=${fileHash}`;

    nextManifest.locales[locale][id] = `/template-snapshots/${locale}/${id}.webp${versionQuery}`;
    nextManifest.thumbnails[locale][id] = `/template-snapshots/${locale}/${id}-400w.webp${versionQuery}`;
    nextManifest.placeholders[locale][id] = `data:image/webp;base64,${lqipBuffer.toString("base64")}`;

    console.log(
      `public/landing/${locale}-${id}.webp: ${result.size}B (400w: ${thumbResult.size}B)`,
    );
  }
}

await writeFile(
  manifestPath,
  `export const TEMPLATE_SNAPSHOT_MANIFEST = ${JSON.stringify(nextManifest, null, 2)} as const;\n`,
  "utf8",
);

// Compose OpenGraph cards with template previews in all 5 public locales.
const socialCopy = {
  zh: {
    badge: "免费 · 免登录 · 本地保存",
    headline: "免费在线简历制作",
    features: "15 套 ATS 与多国合规模板 · 实时 A4 预览",
    export: "无水印 PDF · 投递套包 · Web/iOS 跨端同步",
    backImg: "template-snapshots/zh/classic.png",
    frontImg: "template-snapshots/zh/editorial.png",
  },
  en: {
    badge: "FREE · NO SIGN-UP · LOCAL FIRST",
    headline: "Free Online Resume Builder",
    features: "15 ATS & regional templates · Live A4 preview",
    export: "Watermark-free PDF · Packets · Web/iOS sync",
    backImg: "template-snapshots/en/classic.png",
    frontImg: "template-snapshots/en/editorial.png",
  },
  ja: {
    badge: "無料 · 登録不要 · 透かしなしPDF",
    headline: "JIS 履歴書・職務経歴書作成",
    features: "日本JIS規格 · US/DE/FR対応の15種テンプレート",
    export: "ブラウザ完結 · DeepSeek AI添削 · iOS連携",
    backImg: "template-snapshots/en/jp-rirekisho.png",
    frontImg: "template-snapshots/en/jp-shokumukeirekisho.png",
  },
  de: {
    badge: "KOSTENLOS · OHNE ANMELDUNG",
    headline: "Lebenslauf & Anschreiben PDF",
    features: "15 Vorlagen · DIN-Lebenslauf & Bewerbungsmappe",
    export: "Kein Wasserzeichen · DeepSeek KI · Web/iOS Sync",
    backImg: "template-snapshots/en/de-lebenslauf.png",
    frontImg: "template-snapshots/en/de-anschreiben.png",
  },
  fr: {
    badge: "GRATUIT · SANS INSCRIPTION",
    headline: "CV & Lettre de motivation PDF",
    features: "15 modèles · CV français et dossier complet",
    export: "Sans filigrane · DeepSeek IA · Sync Web/iOS",
    backImg: "template-snapshots/en/fr-cv.png",
    frontImg: "template-snapshots/en/fr-lettre-motivation.png",
  },
};

const escapeXml = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");

const publicUrl = new URL("../public/", import.meta.url);
for (const [locale, copy] of Object.entries(socialCopy)) {
  const localeUrl = new URL(`../src/i18n/locales/${locale}.json`, import.meta.url);
  const messages = JSON.parse(await readFile(localeUrl, "utf8"));
  const back = await sharp(fileURLToPath(new URL(copy.backImg, publicUrl)))
    .resize({ width: 310, height: 438, fit: "cover", position: "top" })
    .png()
    .toBuffer();
  const front = await sharp(fileURLToPath(new URL(copy.frontImg, publicUrl)))
    .resize({ width: 340, height: 480, fit: "cover", position: "top" })
    .png()
    .toBuffer();

  const svg = Buffer.from(`
<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="#f2eee6" />
  <g font-family="Helvetica, Arial, PingFang SC, Hiragino Sans, Noto Sans CJK SC, sans-serif">
    <rect x="64" y="112" width="340" height="38" rx="19" fill="#e6ddd0" />
    <text x="234" y="136" text-anchor="middle" font-size="15" font-weight="600" fill="#7c3321">${escapeXml(copy.badge)}</text>
    <text x="64" y="238" font-size="44" font-weight="700" fill="#1c1917">${escapeXml(messages.common.title)}</text>
    <text x="64" y="304" font-size="30" font-weight="500" fill="#44403c">${escapeXml(copy.headline)}</text>
    <text x="64" y="360" font-size="22" fill="#57534e">${escapeXml(copy.features)}</text>
    <text x="64" y="396" font-size="22" fill="#57534e">${escapeXml(copy.export)}</text>
  </g>
  <rect x="668" y="114" width="318" height="446" rx="8" fill="#dfd7c9" />
  <rect x="814" y="72" width="348" height="488" rx="8" fill="#d3c9b8" />
</svg>
`);

  const filename = `og-image-${locale}.png`;
  const path = new URL(filename, publicUrl);
  const result = await sharp(svg)
    .composite([
      { input: back, left: 660, top: 106 },
      { input: front, left: 806, top: 64 },
    ])
    .png({ compressionLevel: 9, palette: true, quality: 85 })
    .toFile(fileURLToPath(path));
  console.log(`public/${filename}: ${result.size} bytes`);
  if (locale === "zh") {
    await copyFile(path, new URL("og-image.png", publicUrl));
  }
}
