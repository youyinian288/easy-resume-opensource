import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

const rootDir = process.cwd();
const clientDir = resolve(rootDir, "dist/client");
const seoRoutes = JSON.parse(
  readFileSync(resolve(rootDir, "src/config/seo-routes.json"), "utf8"),
);

const enOnlyPaths = seoRoutes.enSolutions.map((slug) => `/en/${slug}`);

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

const expectedPaths = seoRoutes.locales
  .flatMap((locale) => [
    `/${locale}`,
    `/${locale}/templates`,
    ...seoRoutes.templates.map((slug) => `/${locale}/templates/${slug}`),
    `/${locale}/features`,
    ...seoRoutes.features.map((slug) => `/${locale}/features/${slug}`),
    `/${locale}/guides`,
    ...seoRoutes.guides.map((slug) => `/${locale}/guides/${slug}`),
    ...seoRoutes.solutions.map((slug) => `/${locale}/${slug}`),
    ...seoRoutes.staticPages.map((slug) => `/${locale}/${slug}`),
  ])
  .concat(enOnlyPaths);

test("all 54 public SEO pages are prerendered with metadata and JSON-LD", () => {
  assert.equal(expectedPaths.length, 54);

  for (const routePath of expectedPaths) {
    const htmlPath = resolve(clientDir, `${routePath.slice(1)}.html`);
    assert.ok(existsSync(htmlPath), `Missing prerendered HTML: ${htmlPath}`);

    const html = readFileSync(htmlPath, "utf8");
    assert.ok(!html.includes("\u0000"), `${routePath} contains stray NUL bytes`);
    assert.match(html, /<title>[^<]{10,}<\/title>/, `${routePath} missing title`);
    assert.match(
      html,
      /<meta[^>]+name="description"[^>]+content="[^"]{30,}"/,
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
    const isEnOnly = enOnlyPaths.includes(routePath);
    if (isEnOnly) {
      // English-only pages must not advertise a Chinese translation.
      assert.doesNotMatch(
        html,
        /hrefLang="zh"|hreflang="zh"/i,
        `${routePath} must not link a zh hreflang`,
      );
    } else {
      assert.match(
        html,
        /hrefLang="zh"|hreflang="zh"/i,
        `${routePath} missing zh hreflang`,
      );
    }
    assert.match(html, /hrefLang="en"|hreflang="en"/i, `${routePath} missing en hreflang`);
    assert.match(
      html,
      /hrefLang="x-default"[^>]+href="https?:\/\/[^"]+\/en(?:\/[^"]*)?"|hreflang="x-default"[^>]+href="https?:\/\/[^"]+\/en(?:\/[^"]*)?"/i,
      `${routePath} x-default should point to /en for global reach`,
    );
    assert.match(html, /property="og:title"/, `${routePath} missing og:title`);
    const expectedBrand = routePath.startsWith("/en")
      ? "EasyResume - CV Builder"
      : "EasyResume 简历制作专家";
    assert.ok(html.includes(`property="og:site_name" content="${expectedBrand}"`));
    if (!routePath.includes("/templates/")) {
      const expectedOg = routePath.startsWith("/en") ? "og-image-en.png" : "og-image-zh.png";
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

test("home FAQ answers and the sample PDF are available without JavaScript", () => {
  assert.equal(
    readFileSync(resolve(clientDir, "examples/sample-resume.pdf"), "utf8").slice(0, 5),
    "%PDF-",
  );

  for (const locale of seoRoutes.locales) {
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
  assert.equal(manifest.name, "EasyResume - CV Builder");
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
});

test("llms.txt follows llmstxt.org and links only public pages", () => {
  const llms = readFileSync(resolve(clientDir, "llms.txt"), "utf8");
  const sitemap = readFileSync(resolve(clientDir, "sitemap.xml"), "utf8");
  const siteOrigin = new URL(
    sitemap.match(/<loc>([^<]+)<\/loc>/)[1],
  ).origin;

  assert.match(
    llms,
    /^# EasyResume 简历制作专家 · EasyResume - CV Builder/,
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

  for (const mainPage of ["/zh", "/en", "/zh/templates", "/zh/guides"]) {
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
  for (const slug of seoRoutes.enSolutions) {
    assert.ok(
      llms.includes(`/en/${slug}`),
      `llms.txt missing English-only page ${slug}`,
    );
  }

  const allowedStaticPages = new Set(["/sitemap.xml", "/robots.txt"]);
  const links = Array.from(
    llms.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g),
    (match) => match[1],
  );
  assert.ok(links.length >= 20, "llms.txt should link the main public pages");
  assert.ok(
    llms.includes(`](${siteOrigin}/zh/about)`),
    "llms.txt missing /zh/about",
  );
  assert.ok(
    llms.includes("https://github.com/youyinian288/easy-resume"),
    "llms.txt missing GitHub repository link",
  );

  for (const link of links) {
    const url = new URL(link);
    if (url.origin !== siteOrigin) {
      assert.equal(
        url.origin,
        "https://llmstxt.org",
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
});

test("entity identity, hero semantics, copy, and comparison tables are in sync", () => {
  for (const locale of seoRoutes.locales) {
    const homeHtml = readFileSync(resolve(clientDir, `${locale}.html`), "utf8");
    const heroMatch = homeHtml.match(/<section[^>]*class="studio-hero"[^>]*>([\s\S]*?)<\/section>/);
    assert.ok(heroMatch, `${locale} homepage missing studio-hero`);
    assert.ok(heroMatch[1].includes("EasyResume"), `${locale} hero missing EasyResume definition`);

    const firstH2 = homeHtml.match(/<h2[^>]*>([\s\S]*?)<\/h2>/)?.[1]?.trim() ?? "";
    assert.ok(
      firstH2 !== "林青" && firstH2 !== "Robin Lin",
      `${locale} homepage first <h2> must not be sample persona (${firstH2})`,
    );

    if (locale === "en") {
      assert.ok(
        !homeHtml.includes("more outstanding"),
        "English homepage still contains 'more outstanding'",
      );
    }

    for (const pagePath of [`${locale}.html`, `${locale}/about.html`]) {
      const html = readFileSync(resolve(clientDir, pagePath), "utf8");
      const jsonLdBlocks = [...html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
        .map((m) => JSON.parse(m[1]));
      const org = jsonLdBlocks.find((item) => item["@type"] === "Organization");
      assert.ok(org, `${pagePath} missing Organization JSON-LD`);
      assert.ok(
        Array.isArray(org.sameAs) && org.sameAs.includes("https://github.com/youyinian288/easy-resume"),
        `${pagePath} Organization JSON-LD missing GitHub sameAs`,
      );
    }

    for (const tablePage of [`${locale}/templates.html`, `${locale}/guides/ats-resume-guide.html`]) {
      const html = readFileSync(resolve(clientDir, tablePage), "utf8");
      assert.match(html, /<table\b/, `${tablePage} missing comparison <table>`);
    }
  }
});
