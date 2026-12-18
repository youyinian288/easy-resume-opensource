import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import {
  ALTERNATIVE_PAGES,
  GROWTH_LANDING_PAGES,
  findGrowthPage,
} from "../src/config/seo-growth-pages";
import {
  buildSolutionHeadFromCache,
  ensureSeoDataForPathname,
} from "../src/config/seo-loaders";
import { getFeatureSeo } from "../src/config/seo-catalog";
import {
  isSuffixPublishedInLocale,
  resolvePublicLink,
} from "../src/config/seo-route-map";
import { buildArticleJsonLd } from "../src/config/seo";
import type { PublicLocale } from "../src/i18n/config";

const rootDir = process.cwd();

test("ensureSeoDataForPathname preloads seo-solutions for all new English solution routes", async () => {
  const newSolutionSlugs = [
    "free-ats-tools",
    "zety-alternative",
    "resume-io-alternative",
    "canva-resume-ats",
  ];

  for (const slug of newSolutionSlugs) {
    await ensureSeoDataForPathname(`/en/${slug}`);
    const head = buildSolutionHeadFromCache("en", slug);
    assert.ok(
      head.meta.length > 0,
      `Expected non-empty SEO head after preloading /en/${slug}`,
    );
    assert.ok(
      head.meta.some((m) => typeof m.title === "string" && m.title.length > 10),
      `Expected title meta tag for /en/${slug}`,
    );
  }
});

test("resolvePublicLink prefers zh over en for zh-hant fallback links", () => {
  assert.equal(resolvePublicLink("zh-hant", "/templates"), "/zh-hant/templates");
  assert.equal(resolvePublicLink("zh-hant", "/features"), "/zh/features");
  assert.equal(resolvePublicLink("zh-hant", "/guides"), "/zh/guides");
  assert.equal(resolvePublicLink("zh-hant", "/about"), "/zh/about");
  assert.equal(resolvePublicLink("zh-hant", "/student-resume"), "/zh/student-resume");
  // Published zh-hant routes remain on zh-hant
  assert.equal(resolvePublicLink("zh-hant", "/templates/classic"), "/zh-hant/templates/classic");
  assert.equal(
    resolvePublicLink("zh-hant", "/features/free-no-login-resume"),
    "/zh-hant/features/free-no-login-resume",
  );
  // German/French /templates hubs are published natively; other unlocalized routes fall back to English
  assert.equal(resolvePublicLink("de", "/about"), "/en/about");
  assert.equal(resolvePublicLink("fr", "/features"), "/en/features");
  assert.equal(resolvePublicLink("fr", "/templates"), "/fr/templates");
  assert.equal(resolvePublicLink("de", "/templates"), "/de/templates");
});

test("buildArticleJsonLd uses localized /about URL via resolvePublicLink", () => {
  const jaArticle = buildArticleJsonLd({
    locale: "ja",
    title: "Test JA",
    description: "Test description",
    path: "/ja/guides/jis-rirekisho-guide",
    updatedAt: "2026-12-14",
  });
  assert.ok(jaArticle.author.url.endsWith("/ja/about"), jaArticle.author.url);

  const zhHantArticle = buildArticleJsonLd({
    locale: "zh-hant",
    title: "Test ZH-Hant",
    description: "Test description",
    path: "/zh-hant/guides/ats-resume-guide",
    updatedAt: "2026-12-14",
  });
  assert.ok(zhHantArticle.author.url.endsWith("/zh/about"), zhHantArticle.author.url);

  const deArticle = buildArticleJsonLd({
    locale: "de",
    title: "Test DE",
    description: "Test description",
    path: "/de/lebenslauf-ohne-abo",
    updatedAt: "2026-12-14",
  });
  assert.ok(deArticle.author.url.endsWith("/en/about"), deArticle.author.url);
});

test("feature detail secondaryCtaHref never points to unpublished 404 routes", () => {
  const freeFeature = getFeatureSeo("free-no-login-resume");
  assert.ok(freeFeature);
  assert.equal(freeFeature.secondaryCtaHref("zh"), "/zh/templates");
  assert.equal(freeFeature.secondaryCtaHref("en"), "/en/templates");
  assert.equal(freeFeature.secondaryCtaHref("ja"), "/ja/templates");
  assert.equal(freeFeature.secondaryCtaHref("zh-hant"), "/zh-hant/templates");
  assert.equal(freeFeature.secondaryCtaHref("de"), "/de");
  assert.equal(freeFeature.secondaryCtaHref("fr"), "/fr");

  const packetFeature = getFeatureSeo("regional-application-packet");
  assert.ok(packetFeature);
  assert.equal(packetFeature.secondaryCtaHref("zh"), "/zh/templates");
  assert.equal(packetFeature.secondaryCtaHref("en"), "/en/templates");
  assert.equal(packetFeature.secondaryCtaHref("ja"), "/ja/templates");
  assert.equal(packetFeature.secondaryCtaHref("de"), "/de");
  assert.equal(packetFeature.secondaryCtaHref("fr"), "/fr");

  const allLocales: PublicLocale[] = ["zh", "zh-hant", "en", "ja", "de", "fr"];
  for (const feat of [freeFeature, packetFeature]) {
    for (const loc of allLocales) {
      const href = feat.secondaryCtaHref(loc);
      const match = href.match(/^\/(zh-hant|zh|en|ja|de|fr)(\/.*)?$/);
      assert.ok(match, `Invalid href ${href}`);
      const targetLocale = match[1];
      const targetSuffix = match[2] ?? "";
      assert.equal(
        isSuffixPublishedInLocale(targetSuffix, targetLocale),
        true,
        `${feat.slug} secondaryCtaHref(${loc}) -> ${href} is not published`,
      );
    }
  }
});

test("growth and alternative seoDescriptions are complete sentences within 25-160 chars", () => {
  const truncatedEndingRe =
    /\b(?:and|into|into a|from|across|hidden|smart|or|with|to|for)\.$|\+\.$|\b100%\.$/i;

  const allPages = [
    ...GROWTH_LANDING_PAGES.map((p) => ({
      id: p.routePath,
      desc: p.seoDescription,
      title: p.seoTitle,
    })),
    ...ALTERNATIVE_PAGES.map((p) => ({
      id: `/${p.locale}/alternatives/${p.slug}`,
      desc: p.seoDescription,
      title: p.seoTitle,
    })),
  ];

  for (const page of allPages) {
    assert.ok(
      page.title.length <= 60,
      `${page.id} seoTitle exceeds 60 chars (${page.title.length}): ${page.title}`,
    );
    assert.ok(
      page.desc.length >= 25 && page.desc.length <= 160,
      `${page.id} seoDescription length ${page.desc.length} out of 25-160 range: ${page.desc}`,
    );
    assert.doesNotMatch(
      page.desc,
      truncatedEndingRe,
      `${page.id} seoDescription looks truncated: ${page.desc}`,
    );
  }
});

test("guide route guard only matches growth pages whose routePath is under /en/guides/", () => {
  const guideGrowth = findGrowthPage("en", "ats-pdf-parsing-benchmark-2026");
  assert.ok(guideGrowth);
  assert.equal(guideGrowth.routePath, "/en/guides/ats-pdf-parsing-benchmark-2026");

  const nonGuideGrowth = findGrowthPage("en", "ats-parser-preview");
  assert.ok(nonGuideGrowth);
  assert.notEqual(nonGuideGrowth.routePath, "/en/guides/ats-parser-preview");

  const routeSource = readFileSync(
    resolve(rootDir, "src/routes/$locale.guides.$slug.tsx"),
    "utf8",
  );
  assert.match(routeSource, /routePath === `\/en\/guides\/\$\{slug\}`/);
});

test("public SEO pages and tools follow CSS, bundle, and hydration safety constraints", () => {
  const securitySrc = readFileSync(
    resolve(rootDir, "src/components/home/SecurityPage.tsx"),
    "utf8",
  );
  assert.ok(securitySrc.includes("wipeAllLocalUserData"));
  assert.ok(!securitySrc.includes("useResumeStore"));
  assert.ok(!securitySrc.includes("landing-btn"));
  assert.ok(!securitySrc.includes("seo-card-grid"));

  const atsSrc = readFileSync(
    resolve(rootDir, "src/components/home/AtsParserPreviewTool.tsx"),
    "utf8",
  );
  assert.doesNotMatch(atsSrc, /^import\s+.*useResumeStore/m);
  assert.ok(atsSrc.includes('import("@/store/useResumeStore")'));
  assert.ok(!atsSrc.includes("toast."));
  assert.ok(!atsSrc.includes('className="hidden"'));

  const anonSrc = readFileSync(
    resolve(rootDir, "src/components/home/AnonymizeResumeTool.tsx"),
    "utf8",
  );
  assert.ok(!anonSrc.includes("toast."));
  assert.ok(!anonSrc.includes('className="hidden"'));

  const freeToolsSrc = readFileSync(
    resolve(rootDir, "src/components/home/FreeLocalToolsSection.tsx"),
    "utf8",
  );
  assert.ok(!freeToolsSrc.includes('className="hidden"'));
  const inspectIdx = freeToolsSrc.indexOf("await inspectPdfForAts(");
  const setBytesIdx = freeToolsSrc.indexOf("setRawPdfBytes(new Uint8Array(buffer))");
  assert.ok(inspectIdx > 0 && setBytesIdx > inspectIdx, "setRawPdfBytes must run after inspectPdfForAts succeeds");

  const growthSrc = readFileSync(
    resolve(rootDir, "src/components/home/GrowthLandingPage.tsx"),
    "utf8",
  );
  assert.ok(growthSrc.includes('className="landing-page"'));
  assert.ok(growthSrc.includes('id="main-content"'));
  assert.ok(growthSrc.includes("React.lazy"));

  const jpToolSrc = readFileSync(
    resolve(rootDir, "src/components/home/JpMicroToolPage.tsx"),
    "utf8",
  );
  assert.ok(jpToolSrc.includes('dateText: ""'));
  assert.ok(jpToolSrc.includes("useEffect("));

  const roleSrc = readFileSync(
    resolve(rootDir, "src/components/home/SeoRoleExamplePage.tsx"),
    "utf8",
  );
  assert.ok(!roleSrc.includes("buildRoleExampleHead"));

  const solSrc = readFileSync(
    resolve(rootDir, "src/components/home/SeoSolutionPages.tsx"),
    "utf8",
  );
  assert.ok(!solSrc.includes("buildSolutionHead"));
});
