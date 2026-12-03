import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

// Run against `wrangler dev --local` after building, so these checks exercise
// Cloudflare's asset routing rather than Vite's development SSR middleware.
const origin = process.env.LANDING_TEST_URL ?? "http://localhost:4311";
const brandSrc = await readFile(new URL("../src/config/brand.ts", import.meta.url), "utf8");
const fallbackSiteUrl = brandSrc.match(/VITE_SITE_URL\s*\?\?\s*"([^"]+)"/)?.[1] ?? "https://resume.zijingling.cn";
const expectedSiteUrl = (process.env.VITE_SITE_URL ?? fallbackSiteUrl).replace(/\/+$/, "");

for (const locale of ["zh", "en"]) {
  test(`${locale} document is served from the prerendered asset`, async () => {
    const html = await readFile(new URL(`../dist/client/${locale}.html`, import.meta.url), "utf8");
    const response = await fetch(`${origin}/${locale}?source=static-test`, {
      headers: { cookie: `NEXT_LOCALE=${locale === "zh" ? "en" : "zh"}` },
    });
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /text\/html/);
    assert.equal(await response.text(), html);
    assert.match(html, new RegExp(`<html[^>]+lang="${locale}"`));
    assert.ok(!html.includes("__name("), "inline theme script must be self-contained");
    assert.ok(!html.includes("app-providers"), "landing must not preload editor providers");
    assert.ok(!html.includes("useResumeStore"), "landing must not preload resume data");
    assert.match(html, new RegExp(`rel="canonical" href="${expectedSiteUrl}/${locale}"`));
    const head = await fetch(`${origin}/${locale}`, { method: "HEAD" });
    assert.equal(head.status, 200);
    assert.equal(await head.text(), "");
    const canonical = await fetch(`${origin}/${locale}/`, { redirect: "manual" });
    assert.equal(canonical.status, 307);
    assert.equal(new URL(canonical.headers.get("location"), origin).pathname, `/${locale}`);
  });
}

test("prerendered paper sample exposes both entry points", async () => {
  const html = await readFile(new URL("../dist/client/zh.html", import.meta.url), "utf8");
  assert.match(html, /class="studio-excerpt"/);
  assert.match(html, /href="\/app\/dashboard\/resumes\?action=import"/);
  assert.match(html, /href="\/app\/dashboard\/resumes\?action=create"/);
  assert.ok(!html.includes('src="/web-shot.png"'));
  const stylesheet = html.match(/href="(\/assets\/landing-[^"]+\.css)"/)?.[1];
  assert.ok(stylesheet);
  const asset = await fetch(origin + stylesheet);
  assert.equal(asset.status, 200);
  assert.match(asset.headers.get("cache-control"), /max-age=31536000.*immutable/);
});

test("dynamic API still executes and is not statically cached", async () => {
  const response = await fetch(`${origin}/api/models`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
  });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).code, "invalidProvider");
  assert.doesNotMatch(response.headers.get("cache-control") ?? "", /immutable|public/);
  const unknown = await fetch(`${origin}/nonexistent/performance-test`);
  assert.equal(unknown.status, 404, "unknown routes must not become a static SPA fallback");
});

test("search engine verification keeps its literal HTML URL", async () => {
  const path = "/baidu_verify_codeva-ly6KgIVLbt.html";
  const response = await fetch(`${origin}${path}`, { redirect: "manual" });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("location"), null);
  assert.equal(await response.text(), await readFile(new URL(`../public${path}`, import.meta.url), "utf8"));
});
