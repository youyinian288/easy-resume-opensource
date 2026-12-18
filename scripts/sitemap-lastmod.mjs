import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

export const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const HREFLANG_TAG = {
  zh: "zh-Hans",
  "zh-hant": "zh-Hant",
  en: "en",
  ja: "ja",
  de: "de",
  fr: "fr",
};

export const toHrefLang = (locale) => HREFLANG_TAG[locale] ?? locale;

export function resolveSiteUrl(rootDir) {
  const envUrl = process.env.VITE_SITE_URL?.trim();
  if (envUrl) return envUrl.replace(/\/+$/, "");
  const brandSrc = readFileSync(resolve(rootDir, "src/config/brand.ts"), "utf8");
  const match = brandSrc.match(/VITE_SITE_URL\s*\?\?\s*"([^"]+)"/);
  return (match?.[1] ?? "https://cv.oncebench.com").replace(/\/+$/, "");
}

export function buildSuffixEntries(seoRoutes) {
  const publicLocales = seoRoutes.publicLocales || seoRoutes.locales;
  const localeOrder = new Map(publicLocales.map((locale, index) => [locale, index]));
  const sortLocales = (items) =>
    Array.from(new Set(items)).sort(
      (a, b) => (localeOrder.get(a) ?? 99) - (localeOrder.get(b) ?? 99),
    );

  // Every entry merges all published locales for a given path suffix so
  // sitemap.xml, hreflang, and _redirects stay in complete agreement.
  const bySuffix = new Map();
  const register = (suffix, priority, changefreq, locales) => {
    const existing = bySuffix.get(suffix);
    if (existing) {
      existing.locales = sortLocales([...existing.locales, ...locales]);
      return;
    }
    bySuffix.set(suffix, {
      suffix,
      priority,
      changefreq,
      locales: sortLocales(locales),
    });
  };

  const baseLocales = seoRoutes.locales;
  register("", "1.0", "daily", baseLocales);
  register("/templates", "0.9", "weekly", baseLocales);
  for (const slug of seoRoutes.templates) {
    register(`/templates/${slug}`, "0.85", "weekly", baseLocales);
  }
  register("/features", "0.85", "weekly", baseLocales);
  for (const slug of seoRoutes.features) {
    register(`/features/${slug}`, "0.85", "weekly", baseLocales);
  }
  register("/guides", "0.8", "weekly", baseLocales);
  for (const slug of seoRoutes.guides) {
    register(`/guides/${slug}`, "0.8", "monthly", baseLocales);
  }
  for (const slug of seoRoutes.solutions) {
    register(`/${slug}`, "0.85", "monthly", baseLocales);
  }
  for (const slug of seoRoutes.examples) {
    register(`/examples/${slug}`, "0.85", "monthly", baseLocales);
  }
  for (const slug of seoRoutes.staticPages) {
    register(`/${slug}`, "0.7", "monthly", baseLocales);
  }
  for (const slug of seoRoutes.enSolutions) {
    register(`/${slug}`, "0.85", "monthly", ["en"]);
  }

  for (const [locale, suffixes] of Object.entries(seoRoutes.regionalPages || {})) {
    for (const suffix of suffixes) {
      const priority = suffix === "" ? "1.0" : "0.85";
      const changefreq = suffix === "" ? "daily" : "weekly";
      register(suffix, priority, changefreq, [locale]);
    }
  }

  return Array.from(bySuffix.values());
}

export function maxIsoDate(...dates) {
  let latest = null;
  for (const candidate of dates) {
    if (typeof candidate !== "string" || !ISO_DATE_RE.test(candidate)) continue;
    if (!latest || candidate > latest) latest = candidate;
  }
  return latest;
}

export function readExplicitUpdatedAtBySuffix(rootDir) {
  const bySuffix = new Map();
  const sources = [
    { file: "src/config/seo-catalog.ts", prefix: "/guides/" },
    { file: "src/config/seo-solutions.ts", prefix: "/" },
    { file: "src/config/seo-examples.ts", prefix: "/examples/" },
  ];

  for (const { file, prefix } of sources) {
    const fullPath = resolve(rootDir, file);
    if (!existsSync(fullPath)) continue;
    const content = readFileSync(fullPath, "utf8");
    for (const match of content.matchAll(
      /(?:slug|id):\s*"([^"]+)"[\s\S]{0,160}?updatedAt:\s*"(\d{4}-\d{2}-\d{2})"/g,
    )) {
      const [, slug, updatedAt] = match;
      bySuffix.set(`${prefix}${slug}`, updatedAt);
    }
  }

  return bySuffix;
}

export function extractPageContentFingerprint(html) {
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? "";

  let description = "";
  for (const metaMatch of html.matchAll(/<meta\b[^>]*>/gi)) {
    const tag = metaMatch[0];
    if (/\bname=["']description["']/i.test(tag)) {
      description = tag.match(/\bcontent=["']([^"']*)["']/i)?.[1]?.trim() ?? "";
      break;
    }
  }

  const mainRaw = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? "";
  const mainNormalized = mainRaw
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  const jsonLdBlocks = Array.from(
    html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script\s*>/gi),
    (match) => match[1].trim(),
  );

  const payload = JSON.stringify({
    title,
    description,
    main: mainNormalized,
    jsonLd: jsonLdBlocks,
  });

  return createHash("sha256").update(payload).digest("hex");
}

export function readLastmodManifest(manifestPath) {
  if (!existsSync(manifestPath)) {
    return { version: 1, pages: {} };
  }
  const parsed = JSON.parse(readFileSync(manifestPath, "utf8"));
  if (!parsed || typeof parsed !== "object" || typeof parsed.pages !== "object") {
    return { version: 1, pages: {} };
  }
  return { version: 1, pages: parsed.pages };
}

export function resolveLastmodByPath({
  suffixEntries,
  manifest,
  explicitUpdatedAtBySuffix,
  fallbackDate,
}) {
  const lastmodByPath = {};
  for (const entry of suffixEntries) {
    const explicit = explicitUpdatedAtBySuffix.get(entry.suffix);
    for (const locale of entry.locales) {
      const routePath = `/${locale}${entry.suffix}`;
      const stored = manifest.pages?.[routePath]?.lastmod;
      lastmodByPath[routePath] = maxIsoDate(stored, explicit) ?? fallbackDate;
    }
  }
  return lastmodByPath;
}

export function renderSitemapXml({
  siteUrl,
  suffixEntries,
  lastmodByPath,
  fallbackDate,
}) {
  const urlBlocks = [];
  for (const entry of suffixEntries) {
    const { suffix, priority, changefreq, locales } = entry;
    const xDefaultLocale = locales.includes("en") ? "en" : locales[0];
    const alternates = locales.map(
      (locale) =>
        `    <xhtml:link rel="alternate" hreflang="${toHrefLang(locale)}" href="${siteUrl}/${locale}${suffix}" />`,
    );
    alternates.push(
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${siteUrl}/${xDefaultLocale}${suffix}" />`,
    );
    for (const locale of locales) {
      const routePath = `/${locale}${suffix}`;
      const lastmod = lastmodByPath[routePath] ?? fallbackDate;
      urlBlocks.push(
        `  <url>
    <loc>${siteUrl}${routePath}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
${alternates.join("\n")}
  </url>`,
      );
    }
  }

  return {
    urlCount: urlBlocks.length,
    xml: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urlBlocks.join("\n")}
</urlset>
`,
  };
}

export function syncSitemapLastmod({
  rootDir,
  clientDir,
  publicDir = null,
  manifestPath = resolve(rootDir, "src/config/sitemap-lastmod.json"),
  seoRoutes = null,
  siteUrl = null,
  today = process.env.SITEMAP_TODAY?.trim() || new Date().toISOString().slice(0, 10),
  writeManifest = !process.env.CI,
  seedDatesByPath = null,
}) {
  const routesConfig =
    seoRoutes ?? JSON.parse(readFileSync(resolve(rootDir, "src/config/seo-routes.json"), "utf8"));
  const resolvedSiteUrl = (siteUrl ?? resolveSiteUrl(rootDir)).replace(/\/+$/, "");
  const suffixEntries = buildSuffixEntries(routesConfig);
  const explicitUpdatedAtBySuffix = readExplicitUpdatedAtBySuffix(rootDir);
  const prevManifestExists = existsSync(manifestPath);
  const prevManifest = readLastmodManifest(manifestPath);

  const nextPages = {};
  const lastmodByPath = {};
  const updatedPaths = [];

  const allRoutes = [];
  for (const entry of suffixEntries) {
    for (const locale of entry.locales) {
      allRoutes.push({
        routePath: `/${locale}${entry.suffix}`,
        suffix: entry.suffix,
      });
    }
  }
  allRoutes.sort((a, b) => a.routePath.localeCompare(b.routePath));

  for (const { routePath, suffix } of allRoutes) {
    const htmlPath = resolve(clientDir, `${routePath.slice(1)}.html`);
    if (!existsSync(htmlPath)) {
      throw new Error(`[seo] Missing prerendered HTML for sitemap lastmod sync: ${htmlPath}`);
    }
    const html = readFileSync(htmlPath, "utf8");
    const hash = extractPageContentFingerprint(html);
    const prev = prevManifest.pages?.[routePath];
    const explicit = explicitUpdatedAtBySuffix.get(suffix);

    let lastmod;
    if (prev && prev.hash === hash && ISO_DATE_RE.test(prev.lastmod)) {
      lastmod = maxIsoDate(prev.lastmod, explicit) ?? prev.lastmod;
      if (lastmod !== prev.lastmod) {
        updatedPaths.push(routePath);
      }
    } else if (!prev) {
      lastmod = maxIsoDate(seedDatesByPath?.[routePath], explicit) ?? today;
      updatedPaths.push(routePath);
    } else {
      lastmod = maxIsoDate(today, explicit) ?? today;
      updatedPaths.push(routePath);
    }

    nextPages[routePath] = { lastmod, hash };
    lastmodByPath[routePath] = lastmod;
  }

  const { xml, urlCount } = renderSitemapXml({
    siteUrl: resolvedSiteUrl,
    suffixEntries,
    lastmodByPath,
    fallbackDate: today,
  });

  const clientSitemapPath = resolve(clientDir, "sitemap.xml");
  const prevClientSitemap = existsSync(clientSitemapPath)
    ? readFileSync(clientSitemapPath, "utf8")
    : null;
  if (prevClientSitemap !== xml) {
    writeFileSync(clientSitemapPath, xml, "utf8");
  }

  const nextManifestJson = `${JSON.stringify({ version: 1, pages: nextPages }, null, 2)}\n`;
  const prevManifestJson = prevManifestExists ? readFileSync(manifestPath, "utf8") : null;
  const manifestChanged = nextManifestJson !== prevManifestJson;

  if (writeManifest && manifestChanged) {
    writeFileSync(manifestPath, nextManifestJson, "utf8");
    if (publicDir) {
      const publicSitemapPath = resolve(publicDir, "sitemap.xml");
      const prevPublicSitemap = existsSync(publicSitemapPath)
        ? readFileSync(publicSitemapPath, "utf8")
        : null;
      if (prevPublicSitemap !== xml) {
        writeFileSync(publicSitemapPath, xml, "utf8");
      }
    }
  }

  return {
    urlCount,
    updatedPaths,
    manifestChanged,
    lastmodByPath,
    xml,
  };
}
