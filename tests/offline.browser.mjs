import assert from "node:assert/strict";
import test from "node:test";
import { chromium } from "playwright";

// Run against `pnpm build` followed by `pnpm start`.
const origin = process.env.PREVIEW_TEST_URL || "http://127.0.0.1:3000";

test("first online visit enables offline launch, editing, refresh and reopening", { timeout: 90_000 }, async (t) => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  t.after(() => browser.close());
  const context = await browser.newContext({ locale: "zh-CN", viewport: { width: 1440, height: 900 } });
  context.setDefaultTimeout(12_000);
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  const unnecessaryDownloads = [];
  context.on("request", (request) => {
    const { pathname } = new URL(request.url());
    if (/^\/assets\/(?:pdf(?:\.worker\.min)?|seo-growth-pages)-.+\.m?js$/.test(pathname)) {
      unnecessaryDownloads.push(pathname);
    }
  });
  await page.goto(`${origin}/zh`);
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === "activated", undefined, { timeout: 60_000 });

  assert.deepEqual(unnecessaryDownloads, []);
  await context.setOffline(true);
  const start = await page.goto(`${origin}/`);
  assert.ok(start?.fromServiceWorker());
  await page.waitForURL(`${origin}/zh`);
  await page.locator("h1").waitFor();

  const dashboard = await page.goto(`${origin}/app/dashboard/resumes?template=classic`);
  assert.ok(dashboard?.fromServiceWorker());
  await page.waitForURL("**/app/workbench/*");
  const workbench = page.url();
  const experienceSelector = '#resume-preview [data-resume-section-id="experience"]';
  const experience = page.locator(experienceSelector).first();
  await experience.click();
  const panel = page.locator("main aside").last();
  await panel.locator("li h3").first().click();
  const edit = "断网编辑已保存";
  await panel.locator(".tiptap").first().fill(edit);
  await experience.filter({ hasText: edit }).waitFor();
  await page.waitForFunction(() => [...document.fonts].some((font) => (
    font.family.includes("Noto Sans SC") && font.status === "loaded"
  )));

  const refreshed = await page.reload();
  assert.ok(refreshed?.fromServiceWorker());
  await experience.filter({ hasText: edit }).waitFor();
  await page.close();

  const reopened = await context.newPage();
  reopened.on("pageerror", (error) => pageErrors.push(error.message));
  const direct = await reopened.goto(workbench);
  assert.ok(direct?.fromServiceWorker());
  await reopened.locator(experienceSelector).first().filter({ hasText: edit }).waitFor();
  assert.equal(await reopened.evaluate(() => fetch("/api/school-logos?q=test").then(() => true, () => false)), false);
  assert.deepEqual(pageErrors, []);
});

test("offline locale changes preserve the current language and stale preferences can still boot", { timeout: 90_000 }, async (t) => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  t.after(() => browser.close());
  const context = await browser.newContext({ locale: "zh-CN" });
  context.setDefaultTimeout(12_000);
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  const language = (locale) => page.locator(`input[name="language"][value="${locale}"]`);
  const localeCookie = async () => (await context.cookies(origin))
    .find(({ name }) => name === "NEXT_LOCALE")?.value;

  await page.goto(`${origin}/zh`);
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === "activated", undefined, { timeout: 60_000 });
  await context.setOffline(true);
  await page.goto(`${origin}/app/dashboard/settings`);
  await page.locator("label").filter({ has: language("fr") }).click();
  await page.getByText("语言包加载失败。请检查网络，刷新后重试。").waitFor();
  assert.equal(await localeCookie(), "zh");

  await page.reload();
  await language("zh").and(page.locator(":checked")).waitFor({ state: "attached" });

  // A previous version could persist this preference without caching the bundle.
  await context.addCookies([{ name: "NEXT_LOCALE", value: "fr", url: origin }]);
  await page.reload();
  await language("en").and(page.locator(":checked")).waitFor({ state: "attached" });
  assert.equal(await localeCookie(), "fr");

  await context.setOffline(false);
  await page.reload();
  await language("fr").and(page.locator(":checked")).waitFor({ state: "attached" });
  await page.waitForFunction(async () => {
    const keys = await caches.keys();
    for (const name of keys.filter((key) => key.endsWith("-assets"))) {
      const cache = await caches.open(name);
      if ((await cache.keys()).some(({ url }) => /\/assets\/fr-[\w-]+\.js$/.test(url))) {
        return true;
      }
    }
    return false;
  });
  await page.locator("label").filter({ has: language("zh") }).click();
  await language("zh").and(page.locator(":checked")).waitFor({ state: "attached" });
  await page.locator("label").filter({ has: language("fr") }).click();
  await language("fr").and(page.locator(":checked")).waitFor({ state: "attached" });
  assert.equal(await localeCookie(), "fr");
  await context.setOffline(true);
  await page.reload();
  await language("fr").and(page.locator(":checked")).waitFor({ state: "attached" });
  assert.deepEqual(pageErrors, []);
});

test("ATS preview loads the PDF parser only after file selection", async (t) => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  t.after(() => browser.close());
  const page = await browser.newPage({ locale: "en-US" });
  page.setDefaultTimeout(12_000);
  const errors = [];
  const parserRequests = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    const { pathname } = new URL(request.url());
    if (/^\/assets\/pdf-.+\.js$/.test(pathname)) parserRequests.push(pathname);
  });
  await page.goto(`${origin}/en/ats-parser-preview`);
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === "activated",
    undefined, { timeout: 60_000 });
  assert.deepEqual(parserRequests, []);
  await page.locator('input[type="file"]').setInputFiles("public/examples/sample-resume.pdf");
  await page.locator(".seo-tool-stat-grid").waitFor();
  assert.equal(parserRequests.length, 1);
  assert.deepEqual(errors, []);
});
