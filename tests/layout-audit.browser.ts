import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import test from "node:test";
import { chromium, type Browser, type Page } from "playwright";
import { DEFAULT_TEMPLATES } from "../src/config";
import { appLocales, type AppLocale } from "../src/i18n/config";
import { createTemplatePreviewData } from "../src/lib/templatePreview";
import { toHtmlLang } from "../src/lib/utils";
import type { ResumeData } from "../src/types/resume";
import {
  annotateViolationsOnPage,
  clearAuditAnnotations,
  runDomLayoutAudit,
  writeAuditReports,
  type AuditScenarioReport,
} from "./helpers/layout-audit";

const REPORT_DIR = path.resolve(process.cwd(), "node_modules/.cache/layout-audit");
const VITE_CLI_FILE = path.resolve(process.cwd(), "node_modules/vite/bin/vite.js");
const AUTO_SERVER_HOST = "127.0.0.1";
const AUTO_SERVER_PORT = 4174;
const AUTO_SERVER_URL = `http://${AUTO_SERVER_HOST}:${AUTO_SERVER_PORT}`;

const INLINE_PHOTO_DATA_URL =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="160" viewBox="0 0 120 160"><rect width="120" height="160" fill="#e5e7eb"/><circle cx="60" cy="58" r="24" fill="#9ca3af"/><path d="M24 146c4-28 20-42 36-42s32 14 36 42z" fill="#9ca3af"/></svg>'
  );

const parseLocaleList = (): AppLocale[] => {
  const raw = process.env.LAYOUT_AUDIT_LOCALES?.trim();
  if (!raw) return [...appLocales];
  const requested = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const valid = requested.filter((l): l is AppLocale =>
    (appLocales as readonly string[]).includes(l)
  );
  if (valid.length === 0) {
    throw new Error(`No valid locales in LAYOUT_AUDIT_LOCALES="${raw}"`);
  }
  return valid;
};

const parseTemplateList = () => {
  const raw = process.env.LAYOUT_AUDIT_TEMPLATES?.trim();
  if (!raw || raw === "all") return DEFAULT_TEMPLATES;
  const ids = new Set(
    raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
  );
  const selected = DEFAULT_TEMPLATES.filter((t) => ids.has(t.id));
  if (selected.length === 0) {
    throw new Error(`No valid templates in LAYOUT_AUDIT_TEMPLATES="${raw}"`);
  }
  return selected;
};

const ALL_SUITES = [
  "workbench",
  "templates",
  "expanded",
  "dialogs",
  "mobile",
  "stress",
] as const;
type AuditSuiteName = (typeof ALL_SUITES)[number];

const parseSuiteSet = (): Set<AuditSuiteName> => {
  const raw = process.env.LAYOUT_AUDIT_SUITES?.trim();
  if (!raw || raw === "all") return new Set(ALL_SUITES);
  const requested = raw
    .split(",")
    .map((s) => s.trim())
    .filter((s): s is AuditSuiteName => (ALL_SUITES as readonly string[]).includes(s));
  if (requested.length === 0) {
    throw new Error(`No valid suites in LAYOUT_AUDIT_SUITES="${raw}"`);
  }
  return new Set(requested);
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const waitForServer = async (url: string, timeoutMs = 45_000) => {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok || res.status === 307 || res.status === 302) return;
    } catch {}
    await sleep(400);
  }
  throw new Error(`Timed out waiting for dev server at ${url}`);
};

const launchChromium = async (): Promise<Browser> => {
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?.trim();
  if (executablePath) {
    return chromium.launch({ executablePath });
  }
  if (process.env.TEST_BROWSER_CHANNEL) {
    return chromium.launch({ channel: process.env.TEST_BROWSER_CHANNEL });
  }
  for (const options of [undefined, { channel: "chromium" }, { channel: "chrome" }] as const) {
    try {
      return await chromium.launch(options);
    } catch {}
  }
  return chromium.launch();
};

const waitForLayoutSettled = async (page: Page) => {
  await page.evaluate(async () => {
    const imgs = Array.from(document.querySelectorAll<HTMLImageElement>("#resume-preview img"));
    await Promise.all(
      imgs.map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise<void>((resolve) => {
              img.addEventListener("load", () => resolve(), { once: true });
              img.addEventListener("error", () => resolve(), { once: true });
            })
      )
    );
  });

  let lastSnapshot = "";
  for (let i = 0; i < 12; i += 1) {
    const snapshot = await page.evaluate(() => {
      const asideChild = document.querySelector("aside > div > div");
      const preview = document.querySelector("#resume-preview");
      const h1 = document.querySelector("#resume-preview h1");
      const dialog = document.querySelector('[role="dialog"]');
      const mainChild = document.querySelector("main > div");
      const mobileTabPanel = document.querySelector("main .flex-1.overflow-hidden.relative > div");
      const aRect = asideChild?.getBoundingClientRect();
      const pRect = preview?.getBoundingClientRect();
      const hRect = h1?.getBoundingClientRect();
      const dRect = dialog?.getBoundingClientRect();
      const mRect = mainChild?.getBoundingClientRect();
      const tRect = mobileTabPanel?.getBoundingClientRect();
      return JSON.stringify([
        aRect ? [Math.round(aRect.left), Math.round(aRect.right)] : null,
        pRect ? [Math.round(pRect.left), Math.round(pRect.right)] : null,
        hRect ? [Math.round(hRect.left), Math.round(hRect.right)] : null,
        dRect ? [Math.round(dRect.left), Math.round(dRect.right)] : null,
        mRect ? [Math.round(mRect.left), Math.round(mRect.right)] : null,
        tRect ? [Math.round(tRect.left), Math.round(tRect.right)] : null,
      ]);
    });
    if (i > 0 && snapshot === lastSnapshot) {
      return;
    }
    lastSnapshot = snapshot;
    await page.waitForTimeout(120);
  }
};

const waitForPageLocaleReady = async (page: Page, expectedLocale: AppLocale) => {
  const expectedLang = toHtmlLang(expectedLocale);
  await page.waitForSelector("main", { timeout: 25_000 });
  await page.waitForFunction(
    (lang) => document.documentElement.lang === lang,
    expectedLang,
    { timeout: 15_000 }
  );
  await page.evaluate(() => document.fonts.ready);
  await waitForLayoutSettled(page);
};

const waitForWorkbenchReady = async (page: Page, expectedLocale: AppLocale) => {
  const expectedLang = toHtmlLang(expectedLocale);
  await page.waitForSelector("#resume-preview", { timeout: 25_000 });
  await page.waitForFunction(
    (lang) => document.documentElement.lang === lang,
    expectedLang,
    { timeout: 15_000 }
  );
  await page.evaluate(() => document.fonts.ready);
  await waitForLayoutSettled(page);
};

const openWorkbenchPanel = async (page: Page, panel: "outline" | "edit") => {
  const index = panel === "outline" ? 0 : 1;
  const button = page
    .locator("main .bg-canvas > div:first-child button[aria-expanded]")
    .nth(index);
  await button.waitFor({ state: "visible", timeout: 15_000 });
  const expanded = await button.getAttribute("aria-expanded");
  if (expanded !== "true") {
    await button.click();
  }
  await page.locator("aside").waitFor({ state: "visible", timeout: 15_000 });
  await waitForLayoutSettled(page);
};

const seedContextResumes = async (
  page: Page,
  baseUrl: string,
  locale: AppLocale,
  resumes: ResumeData[]
) => {
  const originUrl = new URL(baseUrl).origin;
  await page.context().addCookies([
    {
      name: "NEXT_LOCALE",
      value: locale,
      url: originUrl,
    },
  ]);
  await page.goto(`${baseUrl}/app/dashboard`, { waitUntil: "domcontentloaded" });
  const resumeMap = Object.fromEntries(resumes.map((r) => [r.id, r]));
  await page.evaluate(
    ({ map, firstId }) => {
      localStorage.clear();
      localStorage.setItem(
        "resume-storage",
        JSON.stringify({
          state: {
            resumes: map,
            activeResumeId: firstId,
          },
          version: 0,
        })
      );
    },
    { map: resumeMap, firstId: resumes[0].id }
  );
};

const sanitizeSlug = (value: string) =>
  value.replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "");

const auditAndRecord = async (
  page: Page,
  reports: AuditScenarioReport[],
  params: {
    scenario: string;
    locale: AppLocale;
    templateId: string;
    viewport: { width: number; height: number };
    activeSection?: string;
    panel?: string;
    scopes: string[];
  }
) => {
  const result = await runDomLayoutAudit(page, { scopes: params.scopes });
  let screenshotPath: string | undefined;

  if (result.violations.length > 0) {
    await annotateViolationsOnPage(page, { scopes: params.scopes });
    const filename = `${sanitizeSlug(params.scenario)}_${params.locale}_${params.templateId}_${params.viewport.width}x${params.viewport.height}.png`;
    screenshotPath = path.join(REPORT_DIR, "screenshots", filename);
    await mkdir(path.dirname(screenshotPath), { recursive: true });
    await page.screenshot({ path: screenshotPath, fullPage: false });
    await clearAuditAnnotations(page);
  }

  reports.push({
    scenario: params.scenario,
    locale: params.locale,
    templateId: params.templateId,
    viewport: params.viewport,
    activeSection: params.activeSection,
    panel: params.panel,
    checkedElements: result.checkedElements,
    violations: result.violations,
    screenshotPath,
  });

  return result;
};

const localesToAudit = parseLocaleList();
const templatesToAudit = parseTemplateList();
const enabledSuites = parseSuiteSet();
const reportOnly = process.env.LAYOUT_AUDIT_REPORT_ONLY === "1";

const assertNoViolations = (reports: AuditScenarioReport[], label: string) => {
  if (reportOnly) return;
  const failed = reports.filter((r) => r.violations.length > 0);
  assert.equal(
    failed.length,
    0,
    `${label} violations detected in ${failed.length} scenario(s). See ${path.join(REPORT_DIR, "report.md")}\n` +
      failed
        .slice(0, 8)
        .map(
          (f) =>
            `  - ${f.scenario} [${f.locale}/${f.templateId} @ ${f.viewport.width}x${f.viewport.height}]: ` +
            f.violations.map((v) => `${v.kind} ${v.selector} (${v.detail})`).join("; ")
        )
        .join("\n")
  );
};

let serverProcess: ChildProcess | null = null;
let baseUrl = (process.env.TEST_BASE_URL || process.env.PREVIEW_TEST_URL || "").trim();
let browser: Browser;
const allReports: AuditScenarioReport[] = [];

test.before(async () => {
  await mkdir(REPORT_DIR, { recursive: true });
  if (!baseUrl) {
    baseUrl = AUTO_SERVER_URL;
    serverProcess = spawn(
      process.execPath,
      [
        VITE_CLI_FILE,
        "dev",
        "--host",
        AUTO_SERVER_HOST,
        "--port",
        String(AUTO_SERVER_PORT),
        "--strictPort",
      ],
      {
        cwd: process.cwd(),
        stdio: "pipe",
        env: process.env,
      }
    );
    await waitForServer(baseUrl);
  } else {
    await waitForServer(baseUrl);
  }
  browser = await launchChromium();
});

test.after(async () => {
  await writeAuditReports(REPORT_DIR, allReports);
  if (browser) {
    await browser.close();
  }
  if (serverProcess && serverProcess.exitCode === null) {
    serverProcess.kill("SIGTERM");
  }
});

test(
  "multi-locale workbench edit panels and jp-rirekisho layout audit",
  { timeout: 300_000, skip: !enabledSuites.has("workbench") },
  async () => {
    const suiteReports: AuditScenarioReport[] = [];
    const viewports = [
      { width: 1280, height: 800 },
      { width: 960, height: 768 },
    ];

    const jpTemplate = DEFAULT_TEMPLATES.find((t) => t.id === "jp-rirekisho")!;
    const classicTemplate = DEFAULT_TEMPLATES.find((t) => t.id === "classic")!;

    for (const locale of localesToAudit) {
      const jpEmptyPhoto = createTemplatePreviewData(jpTemplate, locale);
      jpEmptyPhoto.id = `audit-${locale}-jp-empty-photo`;
      jpEmptyPhoto.activeSection = "basic";
      jpEmptyPhoto.basic = { ...jpEmptyPhoto.basic, photo: "" };

      const jpWithPhoto = createTemplatePreviewData(jpTemplate, locale);
      jpWithPhoto.id = `audit-${locale}-jp-with-photo`;
      jpWithPhoto.activeSection = "basic";
      jpWithPhoto.basic = { ...jpWithPhoto.basic, photo: INLINE_PHOTO_DATA_URL };

      const jpEducation = createTemplatePreviewData(jpTemplate, locale);
      jpEducation.id = `audit-${locale}-jp-education`;
      jpEducation.activeSection = "education";

      const classicBasic = createTemplatePreviewData(classicTemplate, locale);
      classicBasic.id = `audit-${locale}-classic-basic`;
      classicBasic.activeSection = "basic";

      const classicExperience = createTemplatePreviewData(classicTemplate, locale);
      classicExperience.id = `audit-${locale}-classic-experience`;
      classicExperience.activeSection = "experience";

      const classicProjects = createTemplatePreviewData(classicTemplate, locale);
      classicProjects.id = `audit-${locale}-classic-projects`;
      classicProjects.activeSection = "projects";

      const classicSkills = createTemplatePreviewData(classicTemplate, locale);
      classicSkills.id = `audit-${locale}-classic-skills`;
      classicSkills.activeSection = "skills";

      const regionalExtraId =
        locale === "de"
          ? "de-lebenslauf"
          : locale === "fr"
            ? "fr-cv"
            : locale === "ja"
              ? "jp-shokumukeirekisho"
              : null;
      const regionalExtra = regionalExtraId
        ? (() => {
            const tpl = DEFAULT_TEMPLATES.find((t) => t.id === regionalExtraId)!;
            const d = createTemplatePreviewData(tpl, locale);
            d.id = `audit-${locale}-${regionalExtraId}-basic`;
            d.activeSection = "basic";
            return d;
          })()
        : null;

      const context = await browser.newContext({
        viewport: viewports[0],
        reducedMotion: "reduce",
      });
      try {
        const page = await context.newPage();
        await seedContextResumes(page, baseUrl, locale, [
          jpEmptyPhoto,
          jpWithPhoto,
          jpEducation,
          classicBasic,
          classicExperience,
          classicProjects,
          classicSkills,
          ...(regionalExtra ? [regionalExtra] : []),
        ]);

        // 1. Check jp-rirekisho empty photo + JapaneseToolsCard across viewports
        for (const viewport of viewports) {
          await page.setViewportSize(viewport);
          await page.goto(`${baseUrl}/app/workbench/${jpEmptyPhoto.id}`, {
            waitUntil: "domcontentloaded",
          });
          await waitForWorkbenchReady(page, locale);
          await openWorkbenchPanel(page, "edit");

          await auditAndRecord(page, suiteReports, {
            scenario: "jp-rirekisho-empty-photo-edit-basic",
            locale,
            templateId: "jp-rirekisho",
            viewport,
            activeSection: "basic",
            panel: "edit",
            scopes: ["#resume-preview", "aside", "header"],
          });
        }

        // 2. Check jp-rirekisho with uploaded photo
        await page.setViewportSize(viewports[0]);
        await page.goto(`${baseUrl}/app/workbench/${jpWithPhoto.id}`, {
          waitUntil: "domcontentloaded",
        });
        await waitForWorkbenchReady(page, locale);
        await openWorkbenchPanel(page, "edit");
        await auditAndRecord(page, suiteReports, {
          scenario: "jp-rirekisho-with-photo-edit-basic",
          locale,
          templateId: "jp-rirekisho",
          viewport: viewports[0],
          activeSection: "basic",
          panel: "edit",
          scopes: ["#resume-preview"],
        });

        // 3. Check narrow sidebar across key edit panels & outline panel
        const narrowViewport = viewports[1];
        await page.setViewportSize(narrowViewport);

        for (const item of [
          { doc: jpEducation, scenario: "jp-education-edit", section: "education" },
          { doc: classicBasic, scenario: "classic-basic-edit", section: "basic" },
          { doc: classicExperience, scenario: "classic-experience-edit", section: "experience" },
          { doc: classicProjects, scenario: "classic-projects-edit", section: "projects" },
          { doc: classicSkills, scenario: "classic-skills-edit", section: "skills" },
          ...(regionalExtra
            ? [{ doc: regionalExtra, scenario: `${regionalExtraId}-basic-edit`, section: "basic" }]
            : []),
        ]) {
          await page.goto(`${baseUrl}/app/workbench/${item.doc.id}`, {
            waitUntil: "domcontentloaded",
          });
          await waitForWorkbenchReady(page, locale);
          await openWorkbenchPanel(page, "edit");
          await auditAndRecord(page, suiteReports, {
            scenario: item.scenario,
            locale,
            templateId: item.doc.templateId || "classic",
            viewport: narrowViewport,
            activeSection: item.section,
            panel: "edit",
            scopes: ["aside", "header"],
          });
        }

        // 4. Outline (SidePanel) check in narrow viewport
        await openWorkbenchPanel(page, "outline");
        await auditAndRecord(page, suiteReports, {
          scenario: "outline-panel",
          locale,
          templateId: "classic",
          viewport: narrowViewport,
          panel: "outline",
          scopes: ["aside", "header"],
        });
      } finally {
        await context.close();
      }
    }

    allReports.push(...suiteReports);
    assertNoViolations(suiteReports, "Workbench");
  }
);

test(
  "all templates preview layout audit across locales",
  { timeout: 300_000, skip: !enabledSuites.has("templates") },
  async () => {
    const templateReports: AuditScenarioReport[] = [];
    const viewport = { width: 1280, height: 800 };

    for (const locale of localesToAudit) {
      const seededDocs = templatesToAudit.map((template) => {
        const doc = createTemplatePreviewData(template, locale);
        doc.id = `tpl-audit-${locale}-${template.id}`;
        doc.activeSection = "basic";
        return doc;
      });

      const context = await browser.newContext({
        viewport,
        reducedMotion: "reduce",
      });
      try {
        const page = await context.newPage();
        await seedContextResumes(page, baseUrl, locale, seededDocs);

        for (const doc of seededDocs) {
          await page.goto(`${baseUrl}/app/workbench/${doc.id}`, {
            waitUntil: "domcontentloaded",
          });
          await waitForWorkbenchReady(page, locale);
          await auditAndRecord(page, templateReports, {
            scenario: "template-preview",
            locale,
            templateId: doc.templateId || "classic",
            viewport,
            activeSection: "basic",
            scopes: ["#resume-preview"],
          });
        }
      } finally {
        await context.close();
      }
    }

    allReports.push(...templateReports);
    assertNoViolations(templateReports, "Template preview");
  }
);

test(
  "expanded item forms, remaining edit panels, and jp presets layout audit",
  { timeout: 300_000, skip: !enabledSuites.has("expanded") },
  async () => {
    const expandedReports: AuditScenarioReport[] = [];
    const narrowViewport = { width: 960, height: 768 };
    const jpTemplate = DEFAULT_TEMPLATES.find((t) => t.id === "jp-rirekisho")!;
    const classicTemplate = DEFAULT_TEMPLATES.find((t) => t.id === "classic")!;
    const presetLocales = new Set<AppLocale>(["ja", "en", "de"]);

    for (const locale of localesToAudit) {
      const selfEvalDoc = createTemplatePreviewData(classicTemplate, locale);
      selfEvalDoc.id = `exp-${locale}-self-eval`;
      selfEvalDoc.activeSection = "selfEvaluation";
      selfEvalDoc.menuSections = selfEvalDoc.menuSections.map((s) =>
        s.id === "selfEvaluation" ? { ...s, enabled: true } : s
      );
      selfEvalDoc.selfEvaluationContent =
        selfEvalDoc.selfEvaluationContent || "<p>Systems-oriented engineer focused on reliability and cross-functional delivery.</p>";

      const certDoc = createTemplatePreviewData(classicTemplate, locale);
      certDoc.id = `exp-${locale}-certificates`;
      certDoc.activeSection = "certificates";
      certDoc.menuSections = certDoc.menuSections.map((s) =>
        s.id === "certificates" ? { ...s, enabled: true } : s
      );
      certDoc.certificates = [
        { id: "cert-audit-1", url: INLINE_PHOTO_DATA_URL, width: 100 },
      ];

      const pubDoc = createTemplatePreviewData(classicTemplate, locale);
      pubDoc.id = `exp-${locale}-publications`;
      pubDoc.activeSection = "publications";
      pubDoc.menuSections = pubDoc.menuSections.map((s) =>
        s.id === "publications" ? { ...s, enabled: true } : s
      );
      pubDoc.publications = [
        {
          id: "pub-audit-1",
          title: "Scalable Cross-Locale Layout Verification for Rich Web Document Editors",
          authors: `${pubDoc.basic.name}, A. Collaborator`,
          venue: "International Symposium on Web Engineering",
          date: "2026-05",
          status: "published",
          link: "https://example.com/papers/layout-verification",
          summary: "<p>Automated geometric verification across multi-script UIs.</p>",
          visible: true,
        },
      ];

      const customDoc = createTemplatePreviewData(classicTemplate, locale);
      customDoc.id = `exp-${locale}-custom`;
      customDoc.activeSection = "custom-1";
      customDoc.menuSections = [
        ...customDoc.menuSections,
        {
          id: "custom-1",
          title: "Awards & Volunteering",
          icon: "🏆",
          enabled: true,
          order: customDoc.menuSections.length,
        },
      ];
      customDoc.customData = {
        ...customDoc.customData,
        "custom-1": [
          {
            id: "custom-item-1",
            title: "Open Source Layout Maintainer",
            subtitle: "Core Contributor",
            dateRange: "2024 - Present",
            description: "<p>Maintained responsive layout audits across 6 locales.</p>",
            visible: true,
          },
        ],
      };

      const jpEduDoc = createTemplatePreviewData(jpTemplate, locale);
      jpEduDoc.id = `exp-${locale}-jp-edu`;
      jpEduDoc.activeSection = "education";

      const classicExpDoc = createTemplatePreviewData(classicTemplate, locale);
      classicExpDoc.id = `exp-${locale}-classic-exp`;
      classicExpDoc.activeSection = "experience";

      const classicProjDoc = createTemplatePreviewData(classicTemplate, locale);
      classicProjDoc.id = `exp-${locale}-classic-proj`;
      classicProjDoc.activeSection = "projects";

      const presetDocs = presetLocales.has(locale)
        ? (["shinsotsu", "arbeit", "foreigner", "jis-legacy"] as const).map((preset) => {
            const d = createTemplatePreviewData(jpTemplate, locale);
            d.id = `exp-${locale}-jp-${preset}`;
            d.activeSection = "basic";
            d.globalSettings = {
              ...d.globalSettings,
              jpRirekishoPreset: preset,
            };
            if (preset === "foreigner") {
              d.basic = {
                ...d.basic,
                gender: "other",
                genderCustom: "Non-binary",
                altContactSameAsCurrent: false,
                altContactFurigana: "とうきょうとしぶやく",
                altContactLocation: "東京都渋谷区神南2-2-2",
                altContactPhone: "03-5555-1234",
                altContactEmail: "alt.contact@example.jp",
                nationality: "Canada",
                japaneseLevel: "JLPT N1",
                visaStatus: "技術・人文知識・国際業務",
                visaExpiry: "2029-04",
                visaSponsorNeeded: "就労制限なし・更新支援不要",
              };
            }
            return d;
          })
        : [];

      const context = await browser.newContext({
        viewport: narrowViewport,
        reducedMotion: "reduce",
      });
      try {
        const page = await context.newPage();
        await seedContextResumes(page, baseUrl, locale, [
          selfEvalDoc,
          certDoc,
          pubDoc,
          customDoc,
          jpEduDoc,
          classicExpDoc,
          classicProjDoc,
          ...presetDocs,
        ]);

        // Remaining edit panels
        for (const item of [
          { doc: selfEvalDoc, scenario: "panel-self-evaluation", section: "selfEvaluation" },
          { doc: certDoc, scenario: "panel-certificates", section: "certificates" },
        ]) {
          await page.goto(`${baseUrl}/app/workbench/${item.doc.id}`, {
            waitUntil: "domcontentloaded",
          });
          await waitForWorkbenchReady(page, locale);
          await openWorkbenchPanel(page, "edit");
          await auditAndRecord(page, expandedReports, {
            scenario: item.scenario,
            locale,
            templateId: "classic",
            viewport: narrowViewport,
            activeSection: item.section,
            panel: "edit",
            scopes: ["aside"],
          });
        }

        // Publications (expanded)
        await page.goto(`${baseUrl}/app/workbench/${pubDoc.id}`, {
          waitUntil: "domcontentloaded",
        });
        await waitForWorkbenchReady(page, locale);
        await openWorkbenchPanel(page, "edit");
        const pubExpandBtn = page.locator('aside button[aria-expanded="false"]').first();
        if (await pubExpandBtn.isVisible()) {
          await pubExpandBtn.click();
          await waitForLayoutSettled(page);
        }
        await auditAndRecord(page, expandedReports, {
          scenario: "panel-publications-expanded",
          locale,
          templateId: "classic",
          viewport: narrowViewport,
          activeSection: "publications",
          panel: "edit",
          scopes: ["aside"],
        });

        // Custom section (expanded)
        await page.goto(`${baseUrl}/app/workbench/${customDoc.id}`, {
          waitUntil: "domcontentloaded",
        });
        await waitForWorkbenchReady(page, locale);
        await openWorkbenchPanel(page, "edit");
        const customHeader = page.locator("aside div.cursor-pointer.select-none").first();
        if (await customHeader.isVisible()) {
          await customHeader.click();
          await waitForLayoutSettled(page);
        }
        await auditAndRecord(page, expandedReports, {
          scenario: "panel-custom-expanded",
          locale,
          templateId: "classic",
          viewport: narrowViewport,
          activeSection: "custom-1",
          panel: "edit",
          scopes: ["aside"],
        });

        // Education (JP auto-calc + EducationEditor expanded)
        await page.goto(`${baseUrl}/app/workbench/${jpEduDoc.id}`, {
          waitUntil: "domcontentloaded",
        });
        await waitForWorkbenchReady(page, locale);
        await openWorkbenchPanel(page, "edit");
        const autoCalcToggle = page
          .locator("aside .rounded-xl:has(svg.lucide-calculator) button")
          .first();
        if (await autoCalcToggle.isVisible()) {
          await autoCalcToggle.click();
          await waitForLayoutSettled(page);
        }
        const eduHeader = page.locator("aside div.cursor-pointer.select-none").first();
        if (await eduHeader.isVisible()) {
          await eduHeader.click();
          await waitForLayoutSettled(page);
        }
        await auditAndRecord(page, expandedReports, {
          scenario: "panel-education-expanded",
          locale,
          templateId: "jp-rirekisho",
          viewport: narrowViewport,
          activeSection: "education",
          panel: "edit",
          scopes: ["aside"],
        });

        // Experience & Projects expanded editors
        for (const item of [
          { doc: classicExpDoc, scenario: "panel-experience-expanded", section: "experience" },
          { doc: classicProjDoc, scenario: "panel-projects-expanded", section: "projects" },
        ]) {
          await page.goto(`${baseUrl}/app/workbench/${item.doc.id}`, {
            waitUntil: "domcontentloaded",
          });
          await waitForWorkbenchReady(page, locale);
          await openWorkbenchPanel(page, "edit");
          const itemHeader = page.locator("aside div.cursor-pointer.select-none").first();
          if (await itemHeader.isVisible()) {
            await itemHeader.click();
            await waitForLayoutSettled(page);
          }
          await auditAndRecord(page, expandedReports, {
            scenario: item.scenario,
            locale,
            templateId: "classic",
            viewport: narrowViewport,
            activeSection: item.section,
            panel: "edit",
            scopes: ["aside"],
          });
        }

        // JP Rirekisho presets (preview + edit panel)
        for (const pDoc of presetDocs) {
          await page.goto(`${baseUrl}/app/workbench/${pDoc.id}`, {
            waitUntil: "domcontentloaded",
          });
          await waitForWorkbenchReady(page, locale);
          await openWorkbenchPanel(page, "edit");
          await auditAndRecord(page, expandedReports, {
            scenario: `jp-preset-${pDoc.globalSettings?.jpRirekishoPreset}`,
            locale,
            templateId: "jp-rirekisho",
            viewport: narrowViewport,
            activeSection: "basic",
            panel: "edit",
            scopes: ["#resume-preview", "aside"],
          });
        }
      } finally {
        await context.close();
      }
    }

    allReports.push(...expandedReports);
    assertNoViolations(expandedReports, "Expanded panels & presets");
  }
);

test(
  "workbench dialogs and modals layout audit",
  { timeout: 300_000, skip: !enabledSuites.has("dialogs") },
  async () => {
    const dialogReports: AuditScenarioReport[] = [];
    const viewports = [
      { width: 1280, height: 800 },
      { width: 960, height: 768 },
    ];
    const jpTemplate = DEFAULT_TEMPLATES.find((t) => t.id === "jp-rirekisho")!;

    for (const locale of localesToAudit) {
      const doc = createTemplatePreviewData(jpTemplate, locale);
      doc.id = `dlg-${locale}-jp`;
      doc.activeSection = "basic";

      const context = await browser.newContext({
        viewport: viewports[0],
        reducedMotion: "reduce",
      });
      try {
        const page = await context.newPage();
        await seedContextResumes(page, baseUrl, locale, [doc]);

        for (const viewport of viewports) {
          await page.setViewportSize(viewport);
          await page.goto(`${baseUrl}/app/workbench/${doc.id}`, {
            waitUntil: "domcontentloaded",
          });
          await waitForWorkbenchReady(page, locale);

          const actionButtons = page.locator(
            "header > div > div:last-child > div:last-child > button"
          );
          const count = await actionButtons.count();
          for (let i = 0; i < count; i += 1) {
            const btn = actionButtons.nth(i);
            if (!(await btn.isVisible())) continue;
            await btn.click();
            const dialog = page.locator('[role="dialog"]').last();
            await dialog.waitFor({ state: "visible", timeout: 15_000 });
            await waitForLayoutSettled(page);
            await auditAndRecord(page, dialogReports, {
              scenario: `header-dialog-${i}`,
              locale,
              templateId: "jp-rirekisho",
              viewport,
              scopes: ['[role="dialog"]'],
            });
            await page.keyboard.press("Escape");
            await dialog.waitFor({ state: "hidden", timeout: 10_000 }).catch(() => {});
            await waitForLayoutSettled(page);
          }

          if (viewport.width >= 1280) {
            const backupBtn = page
              .locator(
                "header button:has(svg.lucide-shield-alert), header button:has(svg.lucide-shield-check)"
              )
              .first();
            if (await backupBtn.isVisible()) {
              await backupBtn.click();
              const dialog = page.locator('[role="dialog"]').last();
              await dialog.waitFor({ state: "visible", timeout: 15_000 });
              await waitForLayoutSettled(page);
              await auditAndRecord(page, dialogReports, {
                scenario: "local-backup-dialog",
                locale,
                templateId: "jp-rirekisho",
                viewport,
                scopes: ['[role="dialog"]'],
              });
              await page.keyboard.press("Escape");
              await dialog.waitFor({ state: "hidden", timeout: 10_000 }).catch(() => {});
            }
          }
        }
      } finally {
        await context.close();
      }
    }

    allReports.push(...dialogReports);
    assertNoViolations(dialogReports, "Dialogs");
  }
);

test(
  "mobile workbench and dashboard multi-locale layout audit",
  { timeout: 300_000, skip: !enabledSuites.has("mobile") },
  async () => {
    const mobileReports: AuditScenarioReport[] = [];
    const mobileViewport = { width: 390, height: 844 };
    const desktopViewport = { width: 1280, height: 800 };
    const jpTemplate = DEFAULT_TEMPLATES.find((t) => t.id === "jp-rirekisho")!;
    const classicTemplate = DEFAULT_TEMPLATES.find((t) => t.id === "classic")!;

    for (const locale of localesToAudit) {
      const jpDoc = createTemplatePreviewData(jpTemplate, locale);
      jpDoc.id = `mob-${locale}-jp`;
      jpDoc.activeSection = "basic";

      const classicDoc = createTemplatePreviewData(classicTemplate, locale);
      classicDoc.id = `mob-${locale}-classic`;
      classicDoc.activeSection = "basic";

      // Mobile context (mobile workbench + mobile dashboard)
      const mobileContext = await browser.newContext({
        viewport: mobileViewport,
        isMobile: true,
        hasTouch: true,
        reducedMotion: "reduce",
      });
      try {
        const page = await mobileContext.newPage();
        await seedContextResumes(page, baseUrl, locale, [jpDoc, classicDoc]);

        for (const doc of [jpDoc, classicDoc]) {
          await page.goto(`${baseUrl}/app/workbench/${doc.id}`, {
            waitUntil: "domcontentloaded",
          });
          await waitForWorkbenchReady(page, locale);
          await auditAndRecord(page, mobileReports, {
            scenario: "mobile-workbench-preview",
            locale,
            templateId: doc.templateId || "classic",
            viewport: mobileViewport,
            scopes: ["header", "main"],
          });

          const bottomNavButtons = page.locator(
            "main > div:last-child > div > div:last-child button"
          );
          const navCount = await bottomNavButtons.count();
          assert.ok(navCount >= 3, `Expected >= 3 mobile bottom nav buttons, got ${navCount}`);

          // Content tab (index 0)
          await bottomNavButtons.nth(0).click();
          await waitForLayoutSettled(page);
          await auditAndRecord(page, mobileReports, {
            scenario: "mobile-workbench-content",
            locale,
            templateId: doc.templateId || "classic",
            viewport: mobileViewport,
            activeSection: "basic",
            scopes: ["header", "main"],
          });

          // Style tab (index 1)
          await bottomNavButtons.nth(1).click();
          await waitForLayoutSettled(page);
          await auditAndRecord(page, mobileReports, {
            scenario: "mobile-workbench-style",
            locale,
            templateId: doc.templateId || "classic",
            viewport: mobileViewport,
            scopes: ["header", "main"],
          });
        }

        for (const route of [
          "/app/dashboard/resumes",
          "/app/dashboard/templates",
          "/app/dashboard/settings",
        ]) {
          await page.goto(`${baseUrl}${route}`, { waitUntil: "domcontentloaded" });
          await waitForPageLocaleReady(page, locale);
          await auditAndRecord(page, mobileReports, {
            scenario: `dashboard-mobile-${route.split("/").pop()}`,
            locale,
            templateId: "dashboard",
            viewport: mobileViewport,
            scopes: ["main"],
          });
        }
      } finally {
        await mobileContext.close();
      }

      // Desktop dashboard context
      const desktopContext = await browser.newContext({
        viewport: desktopViewport,
        reducedMotion: "reduce",
      });
      try {
        const page = await desktopContext.newPage();
        await seedContextResumes(page, baseUrl, locale, [classicDoc]);
        for (const route of [
          "/app/dashboard/resumes",
          "/app/dashboard/templates",
          "/app/dashboard/settings",
        ]) {
          await page.goto(`${baseUrl}${route}`, { waitUntil: "domcontentloaded" });
          await waitForPageLocaleReady(page, locale);
          await auditAndRecord(page, mobileReports, {
            scenario: `dashboard-desktop-${route.split("/").pop()}`,
            locale,
            templateId: "dashboard",
            viewport: desktopViewport,
            scopes: ["main"],
          });
        }
      } finally {
        await desktopContext.close();
      }
    }

    allReports.push(...mobileReports);
    assertNoViolations(mobileReports, "Mobile & Dashboard");
  }
);

test(
  "extreme stress fixture layout audit",
  { timeout: 300_000, skip: !enabledSuites.has("stress") },
  async () => {
    const stressReports: AuditScenarioReport[] = [];
    const viewport = { width: 1280, height: 800 };
    const stressTemplateIds = [
      "classic",
      "modern",
      "left-right",
      "timeline",
      "swiss",
      "jp-rirekisho",
      "de-lebenslauf",
      "fr-cv",
    ];
    const stressTemplates = DEFAULT_TEMPLATES.filter((t) =>
      stressTemplateIds.includes(t.id)
    );
    const stressLocales = localesToAudit.filter((l) =>
      (["zh", "en", "ja", "de"] as const).includes(l as "zh" | "en" | "ja" | "de")
    );
    const targetLocales = stressLocales.length > 0 ? stressLocales : localesToAudit.slice(0, 2);

    for (const locale of targetLocales) {
      const seededDocs = stressTemplates.map((template) => {
        const doc = createTemplatePreviewData(template, locale);
        doc.id = `stress-${locale}-${template.id}`;
        doc.activeSection = "basic";
        doc.basic = {
          ...doc.basic,
          name: "Alexandra Maximilian Schwarzenberger-Takahashi",
          title: "Principal Distributed Systems & Cross-Platform Architecture Engineer",
          email:
            "alexandra.maximilian.schwarzenberger-engineering@international-enterprise-systems.example.co.jp",
          location:
            "〒150-0041 Metropolitan Innovation Tower 42F, 1-1-1 Jinnan, Shibuya-ku, Tokyo",
          customFields: [
            {
              id: "stress-url",
              label: "Portfolio",
              value:
                "https://very-long-subdomain.enterprise-portfolio-example.com/projects/architecture/2026/resume-overflow-stress-test",
              icon: "Globe",
              visible: true,
              displayLabel: true,
            },
          ],
        };
        return doc;
      });

      const context = await browser.newContext({
        viewport,
        reducedMotion: "reduce",
      });
      try {
        const page = await context.newPage();
        await seedContextResumes(page, baseUrl, locale, seededDocs);

        for (const doc of seededDocs) {
          await page.goto(`${baseUrl}/app/workbench/${doc.id}`, {
            waitUntil: "domcontentloaded",
          });
          await waitForWorkbenchReady(page, locale);
          await auditAndRecord(page, stressReports, {
            scenario: "stress-preview",
            locale,
            templateId: doc.templateId || "classic",
            viewport,
            activeSection: "basic",
            scopes: ["#resume-preview"],
          });
        }
      } finally {
        await context.close();
      }
    }

    allReports.push(...stressReports);
    assertNoViolations(stressReports, "Stress fixture");
  }
);
