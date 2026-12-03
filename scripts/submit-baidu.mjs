import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const baiduToken = process.env.BAIDU_PUSH_TOKEN?.trim();
if (!baiduToken) process.exit(0);

const sitemapPath = resolve(process.cwd(), "public/sitemap.xml");
const sitemapXml = readFileSync(sitemapPath, "utf8");
const urls = Array.from(sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g), (m) => m[1]);

if (urls.length === 0) {
  console.error("[seo:submit] No URLs found in public/sitemap.xml. Run pnpm generate:seo first.");
  process.exit(1);
}

const firstUrl = new URL(urls[0]);
if (firstUrl.hostname.endsWith("example.com")) {
  console.error(
    `[seo:submit] Refusing to submit placeholder domain (${firstUrl.hostname}). Rebuild with VITE_SITE_URL=https://your-domain.com first.`,
  );
  process.exit(1);
}

const endpoint = `http://data.zz.baidu.com/urls?site=${encodeURIComponent(firstUrl.origin)}&token=${encodeURIComponent(baiduToken)}`;
const response = await fetch(endpoint, {
  method: "POST",
  headers: { "content-type": "text/plain" },
  body: urls.join("\n"),
});
console.log(`[seo:submit] Baidu push status: ${response.status}`, await response.text());
if (!response.ok) {
  process.exitCode = 1;
}
