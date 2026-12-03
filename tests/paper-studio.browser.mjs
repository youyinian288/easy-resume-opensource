import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { chromium } from "playwright";

const origin = process.env.PREVIEW_TEST_URL || "http://127.0.0.1:3000";

test("edit a paper section, reload, export, then edit on mobile", { timeout: 120_000 }, async t => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  page.setDefaultTimeout(12_000);
  await page.goto(origin + "/zh", { waitUntil: "networkidle" });
  await page.locator(".studio-excerpt").click();
  await page.locator(".studio-input textarea").fill("纸稿验收");
  assert.match(await page.locator(".studio-excerpt").innerText(), /纸稿验收/);
  await page.locator('a[href$="action=import"]').click();
  await page.getByRole("dialog").waitFor();
  await page.keyboard.press("Escape");
  const id = await page.evaluate(async () => {
    const { useResumeStore } = await import("/src/store/useResumeStore.ts");
    return useResumeStore.getState().createResume("classic");
  });
  await page.goto(origin + "/app/workbench/" + id);
  const experience = page.locator('#resume-preview [data-resume-section-id="experience"]').first();
  await experience.click();
  const panel = page.locator("main aside").last();
  await panel.locator("li h3").first().click();
  await panel.locator(".tiptap").first().fill("Improved checkout completion.");
  await page.waitForFunction(() => document.querySelector("#resume-preview")?.textContent.includes("Improved checkout completion."));
  await page.reload();
  await experience.waitFor();
  assert.match(await experience.innerText(), /Improved checkout completion/);
  await page.locator("header").getByRole("button", { name: "导出" }).click();
  const download = page.waitForEvent("download");
  await page.locator(".group.cursor-pointer").filter({ has: page.getByText("JSON配置", { exact: true }) }).click();
  const file = await download;
  assert.match(await readFile(await file.path(), "utf8"), /Improved checkout completion/);
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 390, height: 844 });
  await experience.click();
  const sheet = page.getByRole("dialog");
  await sheet.locator("li h3").first().click();
  await sheet.locator(".tiptap").first().fill("Mobile edit retained.");
  await sheet.getByRole("button", { name: "Close" }).click();
  await sheet.waitFor({ state: "hidden" });
  assert.match(await experience.innerText(), /Mobile edit retained/);
  const paper = await page.locator("#resume-preview").boundingBox();
  assert.ok(paper.x >= 0 && paper.x + paper.width <= 390);
  await page.goto(origin + "/app/dashboard/resumes");
  await page.getByText("最近编辑", { exact: true }).waitFor();
});

test("preview existing content in a template and create a copy", { timeout: 60_000 }, async t => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.goto(origin + "/app/dashboard/templates");
  const id = await page.evaluate(async () => {
    const { useResumeStore } = await import("/src/store/useResumeStore.ts");
    const store = useResumeStore.getState();
    const id = store.createResume("classic");
    const resume = useResumeStore.getState().resumes[id];
    store.updateResume(id, { experience: resume.experience.map(item => ({ ...item, details: "<p>Template copy verification</p>" })) });
    return id;
  });
  await page.getByRole("button", { name: "查看全部版式" }).click();
  await page.getByRole("button", { name: "只看精选版式" }).click();
  await page.getByRole("button", { name: "预览", exact: true }).first().click();
  const templateDialog = page.getByRole("dialog");
  await templateDialog.getByRole("combobox").selectOption(id);
  assert.match(await templateDialog.locator('[data-resume-section-id="experience"]').innerText(), /Template copy verification/);
  await templateDialog.getByRole("button", { name: "用此版式创建副本" }).click();
  await page.waitForURL("**/app/workbench/**");
  assert.notEqual(new URL(page.url()).pathname.split("/").pop(), id);
  assert.match(await page.locator('#resume-preview [data-resume-section-id="experience"]').innerText(), /Template copy verification/);
});
