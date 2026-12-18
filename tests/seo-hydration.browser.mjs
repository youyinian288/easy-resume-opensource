import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, "..");
const DEFAULT_CHROME_PATH = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

function resolveExecutablePath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  if (existsSync(DEFAULT_CHROME_PATH)) return DEFAULT_CHROME_PATH;
  return undefined;
}

async function waitForServer(url, timeoutMs = 20_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry until server is ready
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Server did not respond with 200 at ${url} within ${timeoutMs}ms`);
}

test(
  "direct visits to prerendered SEO detail pages hydrate without flashing 404",
  { timeout: 90_000 },
  async (t) => {
    const port = Number(process.env.SEO_HYDRATION_PORT || 3295);
    const origin = process.env.PREVIEW_TEST_URL || `http://127.0.0.1:${port}`;

    let server = null;
    if (!process.env.PREVIEW_TEST_URL) {
      server = spawn("node", ["server.mjs"], {
        cwd: rootDir,
        env: { ...process.env, PORT: String(port) },
        stdio: ["ignore", "pipe", "pipe"],
      });
      t.after(() => server?.kill("SIGTERM"));
      await waitForServer(`${origin}/en`);
    }

    const browser = await chromium.launch({ executablePath: resolveExecutablePath() });
    t.after(() => browser.close());

    const routesToCheck = [
      {
        path: "/en/features/ats-resume-checker",
        expectedTitle: "ATS Resume Checker",
        expectedHeading: "Free ATS Resume Checker",
      },
      {
        path: "/zh/features/ats-resume-checker",
        expectedTitle: "ATS",
        expectedHeading: "免费 ATS 简历体检",
      },
      {
        path: "/ja/templates/jp-rirekisho",
        expectedTitle: "JIS",
        expectedHeading: "JIS規格",
      },
      {
        path: "/en/guides/ats-resume-guide",
        expectedTitle: "ATS",
        expectedHeading: "ATS",
      },
      {
        path: "/en/examples/software-engineer",
        expectedTitle: "Software Engineer",
        expectedHeading: "Software Engineer",
      },
      {
        path: "/en/resume-builder",
        expectedTitle: "Resume Builder",
        expectedHeading: "Resume Builder",
      },
    ];

    for (const check of routesToCheck) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const page = await context.newPage();
      const pageErrors = [];
      page.on("pageerror", (error) => pageErrors.push(error.message));

      const response = await page.goto(`${origin}${check.path}`, { waitUntil: "networkidle" });
      assert.equal(response?.status(), 200, `${check.path} should return HTTP 200`);

      // Wait past client hydration so any hydration-triggered 404 override would be caught.
      await page.waitForTimeout(800);

      const title = await page.title();
      const h1Text = (await page.locator("h1").first().innerText()).trim();
      const bodyText = await page.locator("body").innerText();

      assert.ok(
        !bodyText.includes("Page not found") && !bodyText.includes("页面未找到"),
        `${check.path} hydrated into 404 Not Found: ${bodyText.slice(0, 200)}`,
      );
      assert.ok(
        title.includes(check.expectedTitle),
        `${check.path} title "${title}" missing "${check.expectedTitle}"`,
      );
      assert.ok(
        h1Text.includes(check.expectedHeading),
        `${check.path} h1 "${h1Text}" missing "${check.expectedHeading}"`,
      );
      assert.deepEqual(pageErrors, [], `${check.path} threw page errors: ${pageErrors.join("; ")}`);

      await context.close();
    }

    // Verify landing page does not eagerly fetch seo-catalog during hydration.
    const homeContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const homePage = await homeContext.newPage();
    const requestedScripts = [];
    homePage.on("request", (req) => {
      if (req.resourceType() === "script") requestedScripts.push(req.url());
    });
    const homeErrors = [];
    homePage.on("pageerror", (err) => homeErrors.push(err.message));

    await homePage.goto(`${origin}/en`, { waitUntil: "networkidle" });
    await homePage.waitForTimeout(500);

    assert.equal(
      requestedScripts.some((url) => url.includes("seo-catalog")),
      false,
      `/en homepage should not eagerly load seo-catalog script: ${requestedScripts.join(", ")}`,
    );
    assert.deepEqual(homeErrors, []);
    await homeContext.close();
  },
);
