import assert from "node:assert/strict";
import test from "node:test";
import { chromium } from "playwright";

// Start the Vite server first. CHROME_PATH can point at a locally installed Chrome.
test("Classic local PDF contains selectable Chinese text and paginates", { timeout: 120_000 }, async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
  try {
    const page = await browser.newPage();
    const requests = [];
    page.on("request", (request) => requests.push(request.url()));
    await page.goto(process.env.PREVIEW_TEST_URL || "http://127.0.0.1:3000");
    const result = await page.evaluate(async () => {
      const { initialResumeState } = await import("/src/config/initialResumeData.ts");
      const { createClassicPdf } = await import("/src/pdf/classic.tsx");
      const pdfjs = await import("/node_modules/pdfjs-dist/legacy/build/pdf.mjs");
      pdfjs.GlobalWorkerOptions.workerSrc = "/node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs";
      const resume = structuredClone(initialResumeState);
      resume.basic.name = "张三";
      resume.skillContent = `<p>${"负责前端开发和项目管理。".repeat(400)}结尾验收标记</p>`;
      resume.menuSections = resume.menuSections.filter((s) => ["basic", "skills"].includes(s.id));
      const blob = await createClassicPdf(resume);
      const data = new Uint8Array(await blob.arrayBuffer());
      const doc = await pdfjs.getDocument({ data, disableWorker: true }).promise;
      let text = "";
      for (let i = 1; i <= doc.numPages; i++) {
        const content = await (await doc.getPage(i)).getTextContent();
        text += content.items.map((item) => item.str ?? "").join("");
      }
      return { pages: doc.numPages, text };
    });
    assert.ok(result.pages > 1, `expected multiple pages, got ${result.pages}`);
    assert.match(result.text, /张三/);
    assert.match(result.text, /负责前端开发和项目管理/);
    assert.match(result.text, /结尾验收标记/);
    assert.equal(requests.some((url) => url.includes("/generate-pdf")), false);
  } finally {
    await browser.close();
  }
});


test("Classic local PDF includes the photo, contact icons and list content", { timeout: 120_000 }, async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
  try {
    const page = await browser.newPage();
    await page.goto(process.env.PREVIEW_TEST_URL || "http://127.0.0.1:3000");
    const result = await page.evaluate(async () => {
      const { initialResumeState } = await import("/src/config/initialResumeData.ts");
      const { createClassicPdf } = await import("/src/pdf/classic.tsx");
      const pdfjs = await import("/node_modules/pdfjs-dist/legacy/build/pdf.mjs");
      pdfjs.GlobalWorkerOptions.workerSrc = "/node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs";
      const blob = await createClassicPdf(structuredClone(initialResumeState));
      const doc = await pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), disableWorker: true }).promise;
      const first = await doc.getPage(1);
      const ops = await first.getOperatorList();
      const content = await first.getTextContent();
      return { images: ops.fnArray.filter((op) => op === pdfjs.OPS.paintImageXObject || op === pdfjs.OPS.paintInlineImageXObject).length, paths: ops.fnArray.filter((op) => op === pdfjs.OPS.constructPath).length, text: content.items.map((item) => item.str ?? "").join("") };
    });
    assert.ok(result.images > 0, "expected the resume photo in the PDF");
    assert.ok(result.paths > 6, "expected contact icon paths");
    assert.match(result.text, /前端框架/);
    assert.match(result.text, /字节跳动/);
    assert.match(result.text, /•/);
  } finally { await browser.close(); }
});

test("Classic PDF preserves contact and project links, selected fonts, dates and nested lists", { timeout: 120_000 }, async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
  try {
    const page = await browser.newPage();
    await page.goto(process.env.PREVIEW_TEST_URL || "http://127.0.0.1:3000");
    for (const [font, embeddedName] of [
      ["Source Han Serif SC, serif", "SourceHanSerifCN"],
      ["Noto Sans SC, sans-serif", "NotoSans"],
    ]) {
      const result = await page.evaluate(async (font) => {
        const { initialResumeState } = await import("/src/config/initialResumeData.ts");
        const { createClassicPdf } = await import("/src/pdf/classic.tsx");
        const pdfjs = await import("/node_modules/pdfjs-dist/legacy/build/pdf.mjs");
        pdfjs.GlobalWorkerOptions.workerSrc = "/node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs";
        const resume = structuredClone(initialResumeState);
        resume.menuSections = resume.menuSections.filter(s => ["basic", "projects"].includes(s.id));
        delete resume.basic.fieldOrder;
        resume.basic.email = "test@example.com";
        resume.basic.customFields = [{ id: "work", label: "Portfolio", value: "example.com/me", displayLabel: true }];
        Object.assign(resume.globalSettings, { fontFamily: font, dateFormat: "short-month", useIconMode: false, centerSubtitle: false });
        resume.projects = [{
          id: "sample", visible: true, name: "城市交通数据分析与可视化平台", role: "Developer", date: "2025-04",
          link: "example.com/demo", linkLabel: "View demo",
          description: '<ul><li><p>Parent</p><ol start="3"><li><p>Child</p></li></ol><p>After list</p></li></ul><p><a href="https://example.com/docs">Documentation</a></p>',
        }];
        const blob = await createClassicPdf(resume, "en", key => key === "email" ? "Email" : key);
        const data = new Uint8Array(await blob.arrayBuffer());
        const fontNames = new TextDecoder("latin1").decode(data).match(/\/BaseFont\s+\/[^\s]+/g);
        const doc = await pdfjs.getDocument({ data }).promise;
        const first = await doc.getPage(1);
        const annotations = await first.getAnnotations();
        const content = await first.getTextContent();
        const items = content.items.filter(item => item.str);
        return {
          text: items.map(item => item.str).join(""),
          links: annotations.map(a => a.url),
          parentX: items.find(item => item.str.includes("Parent"))?.transform[4],
          childX: items.find(item => item.str.includes("Child"))?.transform[4],
          fontNames,
        };
      }, font);
      for (const text of ["Email", "test@example.com", "Portfolio", "View demo", "Apr 2025", "3.", "After list", "Documentation"]) {
        assert.ok(result.text.includes(text), `Missing ${text} in ${result.text}`);
      }
      assert.doesNotMatch(result.text, /example\.com\/(demo|me)/);
      for (const url of ["mailto:test@example.com", "https://example.com/me", "https://example.com/demo", "https://example.com/docs"]) {
        assert.ok(result.links.includes(url), `Missing link ${url} in ${result.links}`);
      }
      assert.ok(result.childX > result.parentX, "Expected the nested item to be indented");
      assert.match(result.fontNames.join(" "), new RegExp(embeddedName));
    }
  } finally {
    await browser.close();
  }
});

test("every template downloads from the local PDF card with rendering services blocked", { timeout: 180_000 }, async (t) => {
  const { readFile } = await import("node:fs/promises");
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  const base = process.env.PREVIEW_TEST_URL || "http://127.0.0.1:3000";
  await page.goto(base + "/app/dashboard");
  const resumes = await page.evaluate(async () => {
    const { useResumeStore } = await import("/src/store/useResumeStore.ts");
    const { DEFAULT_TEMPLATES } = await import("/src/config/index.ts");
    const store = useResumeStore.getState();
    return DEFAULT_TEMPLATES.map(template => {
      const id = store.createResume(null);
      store.setTemplate(template.id);
      store.updateResume(id, { skillContent: '<p><a href="https://example.com/portfolio">作品样例</a></p>' });
      return { id, template: template.id };
    });
  });
  const uploads = [];
  page.on("console", msg => { if (msg.type() === "error") t.diagnostic(msg.text()); });
  page.on("pageerror", err => t.diagnostic(err.message));
  await page.route("**/*", route => {
    const req = route.request();
    if (req.method() === "POST" || req.url().includes("/generate-pdf")) uploads.push(req.url());
    if (!/^https?:/.test(req.url())) return route.continue();
    if (req.method() === "POST" || new URL(req.url()).origin !== new URL(base).origin) return route.abort();
    return route.continue();
  });
  for (const { id, template } of resumes) {
    await t.test(template, async () => {
      await page.goto(base + "/app/workbench/" + id);
      await page.locator("#resume-preview").getByText("作品样例").first().waitFor();
      if (template === "modern") await page.locator("#resume-preview table td").first().waitFor();
      await page.getByRole("button", { name: /^(导出|Export)$/ }).first().click();
      const modal = page.getByRole("dialog");
      assert.equal(await modal.getByRole("heading", { name: "PDF", exact: true }).count(), 0);
      const download = page.waitForEvent("download", { timeout: 15000 });
      await modal.getByRole("button", { name: /^(本地 PDF|Local PDF)/ }).click();
      const file = await download;
      const doc = await getDocument({ data: new Uint8Array(await readFile(await file.path())) }).promise;
      try {
        let text = "";
        const urls = [];
        for (let n = 1; n <= doc.numPages; n++) {
          const pdfPage = await doc.getPage(n);
          const viewport = pdfPage.getViewport({ scale: 1 });
          assert.ok(Math.abs(viewport.width - 595.28) < 0.1 && Math.abs(viewport.height - 841.89) < 0.1, "Expected an A4 page");
          text += (await pdfPage.getTextContent()).items.map(item => item.str).join("");
          urls.push(...(await pdfPage.getAnnotations()).map(a => a.url));
        }
        assert.match(text, /作品样例/);
        assert.ok(urls.includes("https://example.com/portfolio"));
      } finally {
        await doc.destroy();
        await page.keyboard.press("Escape");
      }
    });
  }
  assert.deepEqual(uploads, []);
});
