import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const clientDir = new URL("../dist/client/", import.meta.url);
const worker = readFileSync(new URL("./service-worker.js", import.meta.url), "utf8");
const files = readdirSync(clientDir, { recursive: true, encoding: "utf8" });
const offlineFiles = [
  "_shell.html",
  "apple-touch-icon.png",
  "avatar.png",
  "avatar.webp",
  "favicon.ico",
  "icon.png",
  "icon-192.png",
  "icon-48.png",
  "icon-96.webp",
  "manifest.webmanifest",
  "manifest-zh.webmanifest",
  ...files.filter((path) => /^(assets|fonts\/(ui|landing)|landing)\/.+\.(css|m?js|woff2?|png|svg|webp|avif)$/.test(path)),
  ...files.filter((path) => /^fonts\/resume\/.+\.core\..+\.woff2$/.test(path)),
  ...files.filter((path) => /^template-snapshots\/.+\.webp$/.test(path)),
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
