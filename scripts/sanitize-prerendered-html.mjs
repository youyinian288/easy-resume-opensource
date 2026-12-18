import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { syncSitemapLastmod } from "./sitemap-lastmod.mjs";

/**
 * Strips stray NUL (0x00) chunk-padding bytes that React 18 streaming SSR can
 * emit on 2048-byte UTF-8 multibyte boundaries under newer Node.js versions,
 * and syncs per-page sitemap <lastmod> dates against substantive HTML hashes.
 */
const rootDir = process.cwd();
const clientDir = resolve(rootDir, "dist/client");
const publicDir = resolve(rootDir, "public");

function walkHtml(dir, results = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      walkHtml(fullPath, results);
    } else if (entry.name.endsWith(".html")) {
      results.push(fullPath);
    }
  }
  return results;
}

let cleanedCount = 0;
for (const htmlFile of walkHtml(clientDir)) {
  const original = readFileSync(htmlFile, "utf8");
  if (original.includes("\u0000")) {
    const sanitized = original.replace(/\u0000+/g, "");
    writeFileSync(htmlFile, sanitized, "utf8");
    cleanedCount += 1;
  }
}

if (cleanedCount > 0) {
  console.log(`[seo] Sanitized stray NUL padding bytes in ${cleanedCount} prerendered HTML files.`);
}

const sitemapSync = syncSitemapLastmod({
  rootDir,
  clientDir,
  publicDir,
});
if (sitemapSync.updatedPaths.length > 0) {
  console.log(
    `[seo] Updated sitemap <lastmod> for ${sitemapSync.updatedPaths.length} changed page(s).`,
  );
} else {
  console.log(
    `[seo] Sitemap <lastmod> unchanged across all ${sitemapSync.urlCount} pages.`,
  );
}

// Write the verification file directly to the deployed assets.
const indexNowKey = process.env.INDEXNOW_KEY?.trim();
if (indexNowKey) {
  if (/^[a-zA-Z0-9-]{8,128}$/.test(indexNowKey)) {
    writeFileSync(join(clientDir, `${indexNowKey}.txt`), indexNowKey, "utf8");
  } else {
    console.warn("[seo] Skipped the verification file because INDEXNOW_KEY is invalid.");
  }
}
