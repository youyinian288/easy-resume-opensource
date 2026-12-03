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
  await page.goto(`${origin}/zh`);
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === "activated", undefined, { timeout: 60_000 });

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
