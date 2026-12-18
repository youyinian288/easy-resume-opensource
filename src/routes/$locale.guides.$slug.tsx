import { createFileRoute, notFound } from "@tanstack/react-router";
import { RootNotFound } from "./__root";
import {
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildSeoHead,
  resolveSeoLocale,
} from "@/config/seo";
import {
  getPublishedLocalesForSuffix,
  isSuffixPublishedInLocale,
  resolvePublicLink,
} from "@/config/seo-route-map";
import {
  ensureSeoCatalog,
  getCachedSeoCatalog,
} from "@/config/seo-loaders";
import { GuideDetailView } from "@/components/home/SeoPages";
import { GrowthLandingPageView } from "@/components/home/GrowthLandingPage";
import { buildGrowthHead } from "@/config/growth-routes";
import seoRoutes from "@/config/seo-routes.json";
import type { PublicLocale } from "@/i18n/config";

const HOME_LABEL: Record<PublicLocale, string> = {
  zh: "首页",
  "zh-hant": "首頁",
  en: "Home",
  ja: "ホーム",
  de: "Startseite",
  fr: "Accueil",
};

const GUIDES_LABEL: Record<PublicLocale, string> = {
  zh: "求职指南",
  "zh-hant": "求職指南",
  en: "Guides",
  ja: "ガイド",
  de: "Ratgeber",
  fr: "Guides",
};

async function findEnglishGuideGrowthPage(slug: string) {
  const { findGrowthPage } = await import("@/config/seo-growth-pages");
  const growth = findGrowthPage("en", slug);
  return growth && growth.routePath === `/en/guides/${slug}`
    ? growth
    : undefined;
}

export const Route = createFileRoute("/$locale/guides/$slug")({
  loader: async ({ params }) => {
    if (params.locale === "en" && seoRoutes.enSolutions.includes(`guides/${params.slug}`)) {
      const growth = await findEnglishGuideGrowthPage(params.slug);
      if (growth) return growth;
    }
    const { getGuideSeo } = await ensureSeoCatalog();
    const entry = getGuideSeo(params.slug);
    const suffix = `/guides/${params.slug}`;
    if (
      !entry ||
      !isSuffixPublishedInLocale(suffix, params.locale) ||
      !entry.locales[params.locale as PublicLocale]
    ) {
      throw notFound();
    }
  },
  notFoundComponent: RootNotFound,
  head: ({ params, loaderData }) => {
    if (loaderData) return buildGrowthHead(loaderData);
    const locale = resolveSeoLocale(params.locale);
    const entry = getCachedSeoCatalog()?.getGuideSeo(params.slug);
    const data = entry?.locales[locale];
    if (!entry || !data) return { meta: [] };

    const suffix = `/guides/${entry.slug}`;
    const path = `/${locale}${suffix}`;

    return buildSeoHead({
      locale,
      pathSuffix: suffix,
      alternateLocales: getPublishedLocalesForSuffix(suffix),
      title: data.seoTitle,
      description: data.seoDescription,
      keywords: data.keywords,
      ogType: "article",
      jsonLd: [
        buildBreadcrumbJsonLd([
          { name: HOME_LABEL[locale], path: `/${locale}` },
          {
            name: GUIDES_LABEL[locale],
            path: resolvePublicLink(locale, "/guides"),
          },
          { name: data.title, path },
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
  },
  component: GuideDetailRoute,
});

function GuideDetailRoute() {
  const { locale, slug } = Route.useParams();
  const growth = Route.useLoaderData();
  if (growth) return <GrowthLandingPageView page={growth} />;
  const resolvedLocale = resolveSeoLocale(locale);
  const entry = getCachedSeoCatalog()?.getGuideSeo(slug);
  if (!entry || !entry.locales[resolvedLocale]) {
    return <RootNotFound />;
  }
  return <GuideDetailView locale={resolvedLocale} entry={entry} />;
}
