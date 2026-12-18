import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";
import { syncSitemapLastmod } from "../scripts/sitemap-lastmod.mjs";

const rootDir = process.cwd();
const clientDir = resolve(rootDir, "dist/client");
const seoRoutes = JSON.parse(
  readFileSync(resolve(rootDir, "src/config/seo-routes.json"), "utf8"),
);

const publicLocales = seoRoutes.publicLocales || seoRoutes.locales;
const localeOrder = new Map(publicLocales.map((l, i) => [l, i]));
const sortLocales = (items) =>
  Array.from(new Set(items)).sort(
    (a, b) => (localeOrder.get(a) ?? 99) - (localeOrder.get(b) ?? 99),
  );

function buildExpectedRoutes() {
  const bySuffix = new Map();
  const register = (suffix, locales) => {
    const existing = bySuffix.get(suffix);
    if (existing) {
      bySuffix.set(suffix, sortLocales([...existing, ...locales]));
      return;
    }
    bySuffix.set(suffix, sortLocales(locales));
  };

  for (const suffix of [
    "",
    "/templates",
    ...seoRoutes.templates.map((slug) => `/templates/${slug}`),
    "/features",
    ...seoRoutes.features.map((slug) => `/features/${slug}`),
    "/guides",
    ...seoRoutes.guides.map((slug) => `/guides/${slug}`),
    ...seoRoutes.solutions.map((slug) => `/${slug}`),
    ...seoRoutes.examples.map((slug) => `/examples/${slug}`),
    ...seoRoutes.staticPages.map((slug) => `/${slug}`),
  ]) {
    register(suffix, seoRoutes.locales);
  }
  for (const slug of seoRoutes.enSolutions) {
    register(`/${slug}`, ["en"]);
  }
  for (const [locale, suffixes] of Object.entries(seoRoutes.regionalPages || {})) {
    for (const suffix of suffixes) {
      register(suffix, [locale]);
    }
  }

  const routes = [];
  for (const [suffix, publishedLocales] of bySuffix.entries()) {
    for (const locale of publishedLocales) {
      routes.push({
        path: `/${locale}${suffix}`,
        locale,
        suffix,
        publishedLocales,
      });
    }
  }
  return routes;
}

function decodeHtmlEntities(value) {
  return value
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&#x27;", "'");
}

// Bing's URL Inspection / Site Scan reports "Title too long" above 60
// characters and "Meta Description too long or too short" outside 25-160.
const SEO_TITLE_MAX = 60;
const SEO_DESCRIPTION_MIN = 25;
const SEO_DESCRIPTION_MAX = 160;

const HREFLANG_BY_LOCALE = {
  zh: "zh-Hans",
  "zh-hant": "zh-Hant",
  en: "en",
  ja: "ja",
  de: "de",
  fr: "fr",
};

const EXPECTED_BRAND_BY_LOCALE = {
  zh: "EasyResume 简历制作专家",
  "zh-hant": "EasyResume 履歷製作專家",
  en: "EasyResume - Resume Builder",
  ja: "EasyResume - 履歴書作成",
  de: "EasyResume - Lebenslauf-Editor",
  fr: "EasyResume - Créateur de CV",
};

const expectedRoutes = buildExpectedRoutes();
const expectedPaths = expectedRoutes.map((entry) => entry.path);

test("all 202 public SEO pages are prerendered with metadata and JSON-LD", () => {
  assert.equal(expectedRoutes.length, 202);

  for (const entry of expectedRoutes) {
    const { path: routePath, locale, publishedLocales } = entry;
    const htmlPath = resolve(clientDir, `${routePath.slice(1)}.html`);
    assert.ok(existsSync(htmlPath), `Missing prerendered HTML: ${htmlPath}`);

    const html = readFileSync(htmlPath, "utf8");
    assert.ok(!html.includes("\u0000"), `${routePath} contains stray NUL bytes`);
    assert.match(html, /<title>[^<]{10,}<\/title>/, `${routePath} missing title`);
    assert.match(
      html,
      /<meta[^>]+name="description"[^>]+content="[^"]{25,}"/,
      `${routePath} missing meta description`,
    );

    const title = decodeHtmlEntities(html.match(/<title>([^<]*)<\/title>/)[1]);
    const description = decodeHtmlEntities(
      html.match(/<meta[^>]+name="description"[^>]+content="([^"]*)"/)[1],
    );
    assert.ok(
      title.length <= SEO_TITLE_MAX,
      `${routePath} title is ${title.length} characters (max ${SEO_TITLE_MAX}): ${title}`,
    );
    assert.ok(
      description.length >= SEO_DESCRIPTION_MIN &&
        description.length <= SEO_DESCRIPTION_MAX,
      `${routePath} meta description is ${description.length} characters (${SEO_DESCRIPTION_MIN}-${SEO_DESCRIPTION_MAX}): ${description}`,
    );
    assert.match(
      html,
      /<link[^>]+rel="canonical"[^>]+href="https?:\/\/[^"]+"/,
      `${routePath} missing canonical`,
    );

    for (const candidateLocale of publicLocales) {
      const expectedHrefLang = HREFLANG_BY_LOCALE[candidateLocale] ?? candidateLocale;
      const hrefLangRegex = new RegExp(
        `hrefLang="${expectedHrefLang}"|hreflang="${expectedHrefLang}"`,
      );
      if (publishedLocales.includes(candidateLocale)) {
        assert.match(
          html,
          hrefLangRegex,
          `${routePath} missing ${expectedHrefLang} hreflang`,
        );
      } else {
        assert.doesNotMatch(
          html,
          hrefLangRegex,
          `${routePath} must not advertise unpublished ${expectedHrefLang} hreflang`,
        );
      }
    }

    const xDefaultLocale = publishedLocales.includes("en")
      ? "en"
      : publishedLocales[0];
    assert.match(
      html,
      new RegExp(
        `hrefLang="x-default"[^>]+href="https?:\\/\\/[^"]+\\/${xDefaultLocale}(?:\\/[^"]*)?"|hreflang="x-default"[^>]+href="https?:\\/\\/[^"]+\\/${xDefaultLocale}(?:\\/[^"]*)?"`,
        "i",
      ),
      `${routePath} x-default should point to /${xDefaultLocale}`,
    );

    assert.match(html, /property="og:title"/, `${routePath} missing og:title`);
    assert.ok(
      html.includes(`property="og:site_name" content="${EXPECTED_BRAND_BY_LOCALE[locale]}"`),
      `${routePath} missing expected og:site_name`,
    );
    if (!routePath.includes("/templates/")) {
      const expectedOg = `og-image-${locale}.png`;
      assert.ok(
        html.includes(expectedOg),
        `${routePath} should use locale-specific ${expectedOg}`,
      );
    }
    assert.match(html, /name="twitter:card"/, `${routePath} missing twitter:card`);
    assert.match(
      html,
      /<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/,
      `${routePath} missing JSON-LD structured data`,
    );

    // Ensure every JSON-LD block parses as valid JSON.
    const jsonLdMatches = Array.from(
      html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g),
    );
    assert.ok(jsonLdMatches.length >= 1, `${routePath} should contain JSON-LD`);
    for (const match of jsonLdMatches) {
      assert.doesNotThrow(
        () => JSON.parse(match[1]),
        `${routePath} contains invalid JSON-LD`,
      );
    }

    // Keep public SEO pages free of editor bundle leaks and deprecated HowTo schema.
    assert.ok(!html.includes('"@type":"HowTo"'), `${routePath} must not emit deprecated HowTo JSON-LD`);
    assert.ok(!html.includes("app-providers"), `${routePath} must not load app-providers`);
    assert.ok(!html.includes("useResumeStore"), `${routePath} must not load useResumeStore`);
  }
});

const privatePaths = ["/app/", "/api/", "/auth/"];

test("home FAQ answers across all 5 locales and the sample PDF are available without JavaScript", () => {
  assert.equal(
    readFileSync(resolve(clientDir, "examples/sample-resume.pdf"), "utf8").slice(0, 5),
    "%PDF-",
  );

  for (const locale of publicLocales) {
    const html = readFileSync(resolve(clientDir, `${locale}.html`), "utf8");
    const messages = JSON.parse(
      readFileSync(resolve(rootDir, `src/i18n/locales/${locale}.json`), "utf8"),
    );
    const faq = html.match(/<section[^>]*id="faq"[^>]*>([\s\S]*?)<\/section>/)?.[1];
    assert.ok(faq, `${locale} homepage is missing its FAQ section`);
    const answers = [...faq.matchAll(/<details[^>]*>[\s\S]*?<p>([^<]+)<\/p>\s*<\/details>/g)];
    assert.equal(answers.length, messages.home.faq.items.length);
    assert.match(html, /href="\/examples\/sample-resume\.pdf"/);
  }
});

const aiCrawlerAgents = [
  "OAI-SearchBot",
  "ChatGPT-User",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Kimi-SearchBot",
  "Googlebot",
  "bingbot",
  "Baiduspider",
  "Bytespider",
  "Sogou web spider",
  "Yeti",
];

function findRobotsGroup(robots, userAgent) {
  return robots
    .split(/\n{2,}/)
    .find((block) =>
      block
        .split("\n")
        .some(
          (line) =>
            line.trim().toLowerCase() === `user-agent: ${userAgent.toLowerCase()}`,
        ),
    );
}

test("robots.txt opens public pages to search and AI crawlers but guards private paths", () => {
  const robots = readFileSync(resolve(clientDir, "robots.txt"), "utf8");

  const assertGroupAllowsPublicButNotPrivate = (userAgent) => {
    const group = findRobotsGroup(robots, userAgent);
    assert.ok(group, `robots.txt is missing a group for ${userAgent}`);
    assert.match(group, /^Allow:\s*\/$/m, `${userAgent} should allow public pages`);
    assert.match(
      group,
      /^Content-Signal:\s*ai-train=yes,\s*search=yes,\s*ai-input=yes$/m,
      `${userAgent} should declare Content-Signal`,
    );
    for (const privatePath of privatePaths) {
      assert.match(
        group,
        new RegExp(`^Disallow:\\s*${privatePath.replaceAll("/", "\\/")}$`, "m"),
        `${userAgent} should disallow ${privatePath}`,
      );
    }
  };

  assertGroupAllowsPublicButNotPrivate("*");
  for (const agent of aiCrawlerAgents) {
    assertGroupAllowsPublicButNotPrivate(agent);
  }
});

test("sitemap.xml, robots.txt, _redirects, and manifest.webmanifest are in sync", () => {
  const sitemap = readFileSync(resolve(clientDir, "sitemap.xml"), "utf8");
  const robots = readFileSync(resolve(clientDir, "robots.txt"), "utf8");
  const redirects = readFileSync(resolve(clientDir, "_redirects"), "utf8");
  const manifest = JSON.parse(
    readFileSync(resolve(clientDir, "manifest.webmanifest"), "utf8"),
  );
  const zhManifest = JSON.parse(
    readFileSync(resolve(clientDir, "manifest-zh.webmanifest"), "utf8"),
  );

  assert.match(robots, /Disallow:\s*\/app\//);
  assert.match(robots, /Sitemap:\s*https?:\/\/.+\/sitemap\.xml/);
  assert.equal(manifest.start_url, "/");
  assert.equal(manifest.name, "EasyResume - Resume Builder");
  assert.equal(zhManifest.start_url, "/");
  assert.equal(zhManifest.name, "EasyResume 简历制作专家");
  assert.match(
    sitemap,
    /<xhtml:link rel="alternate" hreflang="x-default" href="https?:\/\/[^"]+\/en" \/>/,
  );

  for (const routePath of expectedPaths) {
    assert.ok(
      sitemap.includes(`${routePath}</loc>`),
      `sitemap.xml missing ${routePath}`,
    );
    assert.ok(
      redirects.includes(`${routePath} ${routePath}.html 200`),
      `_redirects missing static rewrite for ${routePath}`,
    );
  }

  for (const rule of seoRoutes.legacyRedirects || []) {
    assert.ok(
      redirects.includes(`${rule.from} ${rule.to} 301`),
      `_redirects missing 301 redirect for ${rule.from}`,
    );
    assert.ok(
      redirects.includes(`${rule.from}/ ${rule.to} 301`),
      `_redirects missing trailing-slash 301 redirect for ${rule.from}`,
    );
  }
});

test("llms.txt follows llmstxt.org and links only public pages", () => {
  const llms = readFileSync(resolve(clientDir, "llms.txt"), "utf8");
  const sitemap = readFileSync(resolve(clientDir, "sitemap.xml"), "utf8");
  const siteOrigin = new URL(
    sitemap.match(/<loc>([^<]+)<\/loc>/)[1],
  ).origin;

  assert.match(
    llms,
    /^# EasyResume 简历制作专家 · EasyResume - Resume Builder/,
    "llms.txt must start with an H1 title",
  );
  assert.match(llms, /^> .+$/m, "llms.txt must include a blockquote summary");
  assert.match(
    llms,
    /https:\/\/llmstxt\.org\//,
    "llms.txt must reference the llmstxt.org proposal",
  );
  assert.ok(
    llms.includes(`网站：${siteOrigin}/`),
    "llms.txt must publish the canonical site URL",
  );

  for (const mainPage of ["/zh", "/zh-hant", "/en", "/ja", "/de", "/fr", "/zh/templates", "/zh/guides"]) {
    assert.ok(
      llms.includes(`](${siteOrigin}${mainPage})`),
      `llms.txt missing main page ${mainPage}`,
    );
  }
  for (const slug of seoRoutes.templates) {
    assert.ok(
      llms.includes(`/zh/templates/${slug}`),
      `llms.txt missing template ${slug}`,
    );
  }
  for (const slug of seoRoutes.features) {
    assert.ok(
      llms.includes(`/zh/features/${slug}`),
      `llms.txt missing feature ${slug}`,
    );
  }
  for (const slug of seoRoutes.guides) {
    assert.ok(
      llms.includes(`/zh/guides/${slug}`),
      `llms.txt missing guide ${slug}`,
    );
  }
  for (const slug of seoRoutes.solutions) {
    assert.ok(
      llms.includes(`/zh/${slug}`),
      `llms.txt missing solution page ${slug}`,
    );
  }
  for (const slug of seoRoutes.examples) {
    assert.ok(
      llms.includes(`/zh/examples/${slug}`),
      `llms.txt missing role example page ${slug}`,
    );
  }
  for (const slug of seoRoutes.enSolutions) {
    assert.ok(
      llms.includes(`/en/${slug}`),
      `llms.txt missing English-only page ${slug}`,
    );
  }

  assert.ok(!llms.includes("markdown-to-resume"), "llms.txt must not reference retired markdown-to-resume");
  assert.ok(!llms.includes("pdf-resume-import"), "llms.txt must not reference retired pdf-resume-import");

  const allowedStaticPages = new Set([
    "/sitemap.xml",
    "/robots.txt",
    "/llms-full.txt",
    "/skill.md",
    "/.well-known/mcp.json",
    "/.well-known/skills/index.json",
    "/.well-known/agent-card.json",
  ]);
  const links = Array.from(
    llms.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g),
    (match) => match[1],
  );
  assert.ok(links.length >= 25, "llms.txt should link the main public pages");
  assert.ok(
    llms.includes(`](${siteOrigin}/zh/about)`),
    "llms.txt missing /zh/about",
  );
  assert.ok(
    llms.includes("https://github.com/youyinian288/easy-resume-opensource"),
    "llms.txt missing GitHub repository link",
  );

  for (const link of links) {
    const url = new URL(link);
    if (url.origin !== siteOrigin) {
      assert.ok(
        url.origin === "https://llmstxt.org" || url.origin === "https://github.com",
        `llms.txt has an unexpected external link: ${link}`,
      );
      continue;
    }
    assert.ok(
      allowedStaticPages.has(url.pathname) ||
        expectedPaths.includes(url.pathname),
      `llms.txt links to a non-public page: ${link}`,
    );
    for (const privatePath of privatePaths) {
      assert.ok(
        !url.pathname.startsWith(privatePath),
        `llms.txt must not link ${privatePath}`,
      );
    }
  }

  const llmsFull = readFileSync(resolve(clientDir, "llms-full.txt"), "utf8");
  assert.ok(llmsFull.includes("name: easy-resume"), "llms-full.txt must embed SKILL.md");
  const skillMd = readFileSync(resolve(clientDir, "skill.md"), "utf8");
  assert.ok(skillMd.includes("audit_resume_ats"), "dist/client/skill.md missing audit_resume_ats");
  const wellKnownSkill = readFileSync(
    resolve(clientDir, ".well-known/skills/easy-resume/SKILL.md"),
    "utf8",
  );
  assert.equal(wellKnownSkill, skillMd);
  const skillsIndex = JSON.parse(
    readFileSync(resolve(clientDir, ".well-known/skills/index.json"), "utf8"),
  );
  assert.equal(skillsIndex.skills[0]?.name, "easy-resume");
  for (const mdLocale of ["en", "zh", "ja"]) {
    const mdDoc = readFileSync(resolve(clientDir, `${mdLocale}.md`), "utf8");
    assert.ok(mdDoc.includes("/mcp"), `${mdLocale}.md missing /mcp reference`);
  }
});

test("entity identity, hero semantics, copy, and comparison tables are in sync across all 6 locales", () => {
  const samplePersonas = new Set([
    "林青",
    "陳思穎",
    "Robin Lin",
    "佐藤 健太",
    "Lukas Weber",
    "Camille Laurent",
  ]);

  for (const locale of publicLocales) {
    const homeHtml = readFileSync(resolve(clientDir, `${locale}.html`), "utf8");
    const heroMatch = homeHtml.match(/<section[^>]*class="studio-hero"[^>]*>([\s\S]*?)<\/section>/);
    assert.ok(heroMatch, `${locale} homepage missing studio-hero`);
    assert.ok(heroMatch[1].includes("EasyResume"), `${locale} hero missing EasyResume definition`);

    const firstH2 = homeHtml.match(/<h2[^>]*>([\s\S]*?)<\/h2>/)?.[1]?.trim() ?? "";
    assert.ok(
      !samplePersonas.has(firstH2),
      `${locale} homepage first <h2> must not be sample persona (${firstH2})`,
    );

    if (locale === "en") {
      assert.ok(
        !homeHtml.includes("more outstanding"),
        "English homepage still contains 'more outstanding'",
      );
    }

    const html = readFileSync(resolve(clientDir, `${locale}.html`), "utf8");
    const jsonLdBlocks = [...html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
      .map((m) => JSON.parse(m[1]));
    const org = jsonLdBlocks.find((item) => item["@type"] === "Organization");
    assert.ok(org, `${locale}.html missing Organization JSON-LD`);
    assert.ok(
      Array.isArray(org.sameAs) &&
        org.sameAs.includes("https://github.com/youyinian288/easy-resume-opensource") &&
        org.sameAs.includes("https://apps.apple.com/app/id1517364362"),
      `${locale}.html Organization JSON-LD missing GitHub or App Store sameAs`,
    );
    assert.match(
      html,
      /<meta[^>]+name="apple-itunes-app"[^>]+content="app-id=1517364362"/,
      `${locale}.html missing iOS Smart App Banner meta tag`,
    );
    const mobileApp = jsonLdBlocks.find((item) => item["@type"] === "MobileApplication");
    assert.ok(mobileApp, `${locale}.html missing MobileApplication JSON-LD`);
    const webApp = jsonLdBlocks.find((item) => item["@type"] === "WebApplication");
    assert.ok(webApp, `${locale}.html missing WebApplication JSON-LD`);
    assert.ok(
      Array.isArray(webApp.potentialAction) && webApp.potentialAction.length >= 1,
      `${locale}.html WebApplication JSON-LD missing potentialAction`,
    );
  }

  for (const locale of seoRoutes.locales) {
    const aboutHtml = readFileSync(resolve(clientDir, `${locale}/about.html`), "utf8");
    const jsonLdBlocks = [...aboutHtml.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
      .map((m) => JSON.parse(m[1]));
    const org = jsonLdBlocks.find((item) => item["@type"] === "Organization");
    assert.ok(org, `${locale}/about.html missing Organization JSON-LD`);

    for (const tablePage of [`${locale}/templates.html`, `${locale}/guides/ats-resume-guide.html`]) {
      const tableHtml = readFileSync(resolve(clientDir, tablePage), "utf8");
      assert.match(tableHtml, /<table\b/, `${tablePage} missing comparison <table>`);
    }
  }
});

test("sitemap lastmod tracks per-page content hashes and only changes on substantive updates", (t) => {
  const manifest = JSON.parse(
    readFileSync(resolve(rootDir, "src/config/sitemap-lastmod.json"), "utf8"),
  );
  const sitemap = readFileSync(resolve(clientDir, "sitemap.xml"), "utf8");
  const sitemapDates = new Map();
  for (const match of sitemap.matchAll(
    /<url>\s*<loc>https?:\/\/[^<]+?(\/[^<]+)<\/loc>\s*<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>/g,
  )) {
    sitemapDates.set(match[1], match[2]);
  }

  assert.equal(sitemapDates.size, expectedPaths.length);
  for (const routePath of expectedPaths) {
    const manifestEntry = manifest.pages?.[routePath];
    assert.ok(manifestEntry, `sitemap-lastmod.json missing ${routePath}`);
    assert.match(manifestEntry.lastmod, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(
      sitemapDates.get(routePath),
      manifestEntry.lastmod,
      `sitemap.xml lastmod mismatch for ${routePath}`,
    );
  }

  // Distinct historical content dates must survive builds instead of all sharing one build stamp.
  assert.ok(
    new Set(sitemapDates.values()).size >= 2,
    "sitemap.xml should preserve distinct per-page lastmod dates instead of stamping one build date",
  );

  // Verify rebuilds on a future date leave unchanged pages untouched and only bump modified pages.
  const sandbox = mkdtempSync(join(tmpdir(), "sitemap-lastmod-test-"));
  t.after(() => rmSync(sandbox, { recursive: true, force: true }));
  const sandboxClient = join(sandbox, "client");
  const sandboxManifest = join(sandbox, "sitemap-lastmod.json");
  mkdirSync(join(sandboxClient, "en"), { recursive: true });
  mkdirSync(join(sandboxClient, "zh"), { recursive: true });

  const miniRoutes = {
    locales: ["zh", "en"],
    publicLocales: ["zh", "en"],
    templates: [],
    features: [],
    guides: [],
    solutions: [],
    examples: [],
    enSolutions: [],
    staticPages: ["about"],
    regionalPages: {},
  };
  const renderPage = (title, body, assetHash) =>
    `<!doctype html><html><head><title>${title}</title><meta name="description" content="Desc for ${title}"><link rel="stylesheet" href="/assets/app-${assetHash}.css"></head><body><header>Nav</header><main><h1>${title}</h1><p>${body}</p></main><script src="/assets/app-${assetHash}.js"></script></body></html>`;

  const writeMiniSite = (assetHash, enBody = "Original English home") => {
    for (const locale of ["zh", "en"]) {
      writeFileSync(
        join(sandboxClient, `${locale}.html`),
        renderPage(locale.toUpperCase(), locale === "en" ? enBody : "Original ZH", assetHash),
      );
      for (const page of ["about", "templates", "features", "guides"]) {
        writeFileSync(
          join(sandboxClient, `${locale}/${page}.html`),
          renderPage(`${locale.toUpperCase()} ${page}`, `${page} ${locale}`, assetHash),
        );
      }
    }
  };

  writeMiniSite("build1");
  const initial = syncSitemapLastmod({
    rootDir: sandbox,
    clientDir: sandboxClient,
    manifestPath: sandboxManifest,
    seoRoutes: miniRoutes,
    siteUrl: "https://resume.test",
    today: "2026-12-01",
    writeManifest: true,
    seedDatesByPath: {
      "/zh": "2026-11-20",
      "/en": "2026-11-24",
      "/zh/about": "2026-11-28",
      "/en/about": "2026-11-28",
    },
  });
  assert.equal(initial.lastmodByPath["/en"], "2026-11-24");

  // Rebuilding on a later date with new asset hashes must NOT touch any lastmod.
  writeMiniSite("build2");
  const unchanged = syncSitemapLastmod({
    rootDir: sandbox,
    clientDir: sandboxClient,
    manifestPath: sandboxManifest,
    seoRoutes: miniRoutes,
    siteUrl: "https://resume.test",
    today: "2099-01-01",
    writeManifest: true,
  });
  assert.deepEqual(unchanged.updatedPaths, []);
  assert.deepEqual(unchanged.lastmodByPath, initial.lastmodByPath);

  // Editing only /en must bump only /en and leave the other 3 URLs unchanged.
  writeMiniSite("build3", "Substantively updated English home copy");
  const updated = syncSitemapLastmod({
    rootDir: sandbox,
    clientDir: sandboxClient,
    manifestPath: sandboxManifest,
    seoRoutes: miniRoutes,
    siteUrl: "https://resume.test",
    today: "2099-01-02",
    writeManifest: true,
  });
  assert.deepEqual(updated.updatedPaths, ["/en"]);
  assert.equal(updated.lastmodByPath["/en"], "2099-01-02");
  assert.equal(updated.lastmodByPath["/zh"], "2026-11-20");
  assert.equal(updated.lastmodByPath["/zh/about"], "2026-11-28");
  assert.equal(updated.lastmodByPath["/en/about"], "2026-11-28");
});

test("dist/server/server.js exports only default.fetch for Cloudflare Workers compatibility", async () => {
  const serverPath = resolve(rootDir, "dist/server/server.js");
  assert.ok(existsSync(serverPath), `Missing built server entry: ${serverPath}`);

  const mod = await import(pathToFileURL(serverPath).href);
  assert.deepEqual(Object.keys(mod), ["default"]);
  assert.equal(typeof mod.default?.fetch, "function");
});
