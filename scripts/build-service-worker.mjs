import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const clientDir = new URL("../dist/client/", import.meta.url);
const worker = readFileSync(new URL("./service-worker.js", import.meta.url), "utf8");
const files = readdirSync(clientDir, { recursive: true, encoding: "utf8" });

// Heavy export-only, online-only AI, SEO catalog, and secondary locale chunks
// are cached on demand at runtime by sw.js instead of downloading megabytes in
// the background during a user's very first landing page visit.
const SKIP_PRECACHE_ASSET_RE =
  /^assets\/(?:font-[^/]+\.js|jspdf\.es\.min-[^/]+\.js|html2canvas\.esm-[^/]+\.js|index\.es-[^/]+\.js|purify\.es-[^/]+\.js|(?:classic|template|packet)-[^/]+\.js|AIPolishDialog-[^/]+\.js|AITranslateResumeDialog-[^/]+\.js|seo-(?:catalog|examples|solutions|growth-pages)-[^/]+\.js|Seo(?:Pages|SolutionPages|RoleExamplePage)-[^/]+\.js|LegalPage-[^/]+\.js|_locale\.(?:about|cv-maker|developer-resume|examples|features|guides|privacy|resume-builder|student-resume|templates|terms)[^/]*\.js|(?:ja|de|fr|zh-hant)-[^/]+\.js)$/;

// PDF.js and its worker are only needed for parsing an existing PDF.
const PDF_PARSER_ASSET_RE = /^assets\/pdf(?:\.worker\.min)?-[^/]+\.m?js$/;

const offlineFiles = [
  "_shell.html",
  "apple-touch-icon.png",
  "avatar.webp",
  "favicon.ico",
  "icon-192.png",
  "icon-48.png",
  "icon-96.webp",
  "manifest.webmanifest",
  "manifest-zh.webmanifest",
  ...files.filter(
    (path) =>
      /^assets\/.+\.(css|m?js|woff2?|png|svg|webp|avif)$/.test(path) &&
      !SKIP_PRECACHE_ASSET_RE.test(path) &&
      !PDF_PARSER_ASSET_RE.test(path),
  ),
  ...files.filter((path) => /^fonts\/ui\/newsreader-normal-latin\..+\.woff2$/.test(path)),
  ...files.filter((path) => /^fonts\/resume\/NotoSansSC-(?:Regular|Bold)\.core\..+\.woff2$/.test(path)),
].sort();

const revision = createHash("sha256").update(worker);
for (const path of offlineFiles) {
  revision.update(path).update(readFileSync(new URL(path, clientDir)));
}
const version = revision.digest("hex").slice(0, 16);
const urls = offlineFiles.map((path) => `/${path}`);

writeFileSync(new URL("sw.js", clientDir),
  `const PRECACHE_VERSION = ${JSON.stringify(version)};\nconst PRECACHE_URLS = ${JSON.stringify(urls)};\n${worker}`,
);
console.log(`[offline] Prepared ${urls.length} resources (${version}).`);
