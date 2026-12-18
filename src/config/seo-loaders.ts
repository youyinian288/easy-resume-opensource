import type { SeoCoreLocale } from "@/i18n/config";
import seoRoutes from "./seo-routes.json";
import {
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildItemListJsonLd,
  buildSeoHead,
} from "./seo";

type SeoCatalogModule = typeof import("./seo-catalog");
type SeoSolutionsModule = typeof import("./seo-solutions");
type SeoExamplesModule = typeof import("./seo-examples");

let cachedCatalog: SeoCatalogModule | null = null;
let cachedSolutions: SeoSolutionsModule | null = null;
let cachedExamples: SeoExamplesModule | null = null;

export async function ensureSeoCatalog(): Promise<SeoCatalogModule> {
  if (cachedCatalog) return cachedCatalog;
  cachedCatalog = await import("./seo-catalog");
  return cachedCatalog;
}

export function getCachedSeoCatalog(): SeoCatalogModule | null {
  return cachedCatalog;
}

export async function ensureSeoSolutions(): Promise<SeoSolutionsModule> {
  if (cachedSolutions) return cachedSolutions;
  cachedSolutions = await import("./seo-solutions");
  return cachedSolutions;
}

export function getCachedSeoSolutions(): SeoSolutionsModule | null {
  return cachedSolutions;
}

export async function ensureSeoExamples(): Promise<SeoExamplesModule> {
  if (cachedExamples) return cachedExamples;
  cachedExamples = await import("./seo-examples");
  return cachedExamples;
}

export function getCachedSeoExamples(): SeoExamplesModule | null {
  return cachedExamples;
}

const PUBLIC_LOCALE_PREFIX_RE = /^\/(?:zh-hant|zh|en|ja|de|fr)(?=\/|$)/;

const SOLUTION_SUFFIXES = new Set<string>([
  ...seoRoutes.solutions.map((slug) => `/${slug}`),
  ...seoRoutes.enSolutions
    .filter((slug) => !slug.includes("/"))
    .map((slug) => `/${slug}`),
]);

/**
 * Preload lazy SEO catalog/solution/example modules required by `pathname` before
 * `hydrateRoot`, because TanStack Router skips re-running SSR-resolved loaders
 * on initial hydration and route components read from module-level caches.
 */
export async function ensureSeoDataForPathname(pathname: string): Promise<void> {
  const localeMatch = pathname.match(PUBLIC_LOCALE_PREFIX_RE);
  if (!localeMatch) return;

  const rawSuffix = pathname.slice(localeMatch[0].length).replace(/\.html$/i, "");
  const suffix = rawSuffix.replace(/\/+$/, "");
  if (!suffix) return;

  if (
    suffix === "/features" ||
    suffix.startsWith("/features/") ||
    suffix === "/templates" ||
    suffix.startsWith("/templates/") ||
    suffix === "/guides" ||
    suffix.startsWith("/guides/")
  ) {
    await ensureSeoCatalog();
    return;
  }

  if (suffix === "/examples") {
    await Promise.all([ensureSeoSolutions(), ensureSeoExamples()]);
    return;
  }

  if (suffix.startsWith("/examples/")) {
    await ensureSeoExamples();
    return;
  }

  if (SOLUTION_SUFFIXES.has(suffix)) {
    await ensureSeoSolutions();
  }
}

const HOME_CRUMB: Record<SeoCoreLocale, string> = {
  zh: "首页",
  en: "Home",
  ja: "ホーム",
};

const EXAMPLES_CRUMB: Record<SeoCoreLocale, string> = {
  zh: "优秀简历案例",
  en: "Resume Examples",
  ja: "職種別履歴書・職務経歴書サンプル",
};

const EXAMPLES_LIST_NAME: Record<SeoCoreLocale, string> = {
  zh: "分职位简历范例列表",
  en: "Role-Specific Resume Examples",
  ja: "職種別履歴書・職務経歴書サンプル一覧",
};

export function buildSolutionHeadFromCache(locale: SeoCoreLocale, slug: string) {
  const entry = cachedSolutions?.getSolutionSeo(slug);
  if (!entry) {
    return { meta: [] };
  }

  const data = entry.content[locale];
  if (!data) {
    return { meta: [] };
  }
  const examples = cachedExamples?.ROLE_EXAMPLE_SEO_CATALOG ?? [];

  return buildSeoHead({
    locale,
    pathSuffix: `/${entry.slug}`,
    alternateLocales: entry.locales,
    title: data.seoTitle,
    description: data.seoDescription,
    keywords: data.keywords,
    jsonLd: [
      buildBreadcrumbJsonLd([
        { name: HOME_CRUMB[locale], path: `/${locale}` },
        { name: data.title, path: `/${locale}/${entry.slug}` },
      ]),
      ...(entry.slug === "examples"
        ? [
            buildItemListJsonLd(
              EXAMPLES_LIST_NAME[locale],
              examples.map((role) => ({
                name: role.locales[locale].roleName,
                path: `/${locale}/examples/${role.slug}`,
              })),
            ),
          ]
        : []),
      buildFaqJsonLd(data.faq),
    ],
  });
}

export function buildRoleExampleHeadFromCache(locale: SeoCoreLocale, slug: string) {
  const entry = cachedExamples?.getRoleExampleSeo(slug);
  if (!entry) {
    return { meta: [] };
  }
  const data = entry.locales[locale];
  const path = `/${locale}/examples/${entry.slug}`;

  return buildSeoHead({
    locale,
    pathSuffix: `/examples/${entry.slug}`,
    alternateLocales: ["zh", "en", "ja"],
    title: data.seoTitle,
    description: data.seoDescription,
    keywords: data.keywords,
    ogType: "article",
    jsonLd: [
      buildBreadcrumbJsonLd([
        { name: HOME_CRUMB[locale], path: `/${locale}` },
        {
          name: EXAMPLES_CRUMB[locale],
          path: `/${locale}/examples`,
        },
        { name: data.roleName, path },
      ]),
      buildArticleJsonLd({
        locale,
        title: data.title,
        description: data.seoDescription,
        path,
        updatedAt: entry.updatedAt,
      }),
      buildFaqJsonLd(data.faq),
    ],
  });
}
