import { createFileRoute, notFound } from "@tanstack/react-router";
import { RootNotFound } from "./__root";
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildSeoHead,
  resolveSeoLocale,
} from "@/config/seo";
import {
  getPublishedLocalesForSuffix,
  isSuffixPublishedInLocale,
} from "@/config/seo-route-map";
import {
  ensureSeoCatalog,
  getCachedSeoCatalog,
} from "@/config/seo-loaders";
import { FeatureDetailView } from "@/components/home/SeoPages";
import type { PublicLocale } from "@/i18n/config";

const HOME_LABEL: Record<PublicLocale, string> = {
  zh: "首页",
  "zh-hant": "首頁",
  en: "Home",
  ja: "ホーム",
  de: "Startseite",
  fr: "Accueil",
};

export const Route = createFileRoute("/$locale/features/$slug")({
  loader: async ({ params }) => {
    const { getFeatureSeo } = await ensureSeoCatalog();
    const entry = getFeatureSeo(params.slug);
    const suffix = `/features/${params.slug}`;
    if (
      !entry ||
      !isSuffixPublishedInLocale(suffix, params.locale) ||
      !entry.locales[params.locale as PublicLocale]
    ) {
      throw notFound();
    }
  },
  notFoundComponent: RootNotFound,
  head: ({ params }) => {
    const locale = resolveSeoLocale(params.locale);
    const entry = getCachedSeoCatalog()?.getFeatureSeo(params.slug);
    const data = entry?.locales[locale];
    if (!entry || !data) return { meta: [] };

    const suffix = `/features/${entry.slug}`;

    return buildSeoHead({
      locale,
      pathSuffix: suffix,
      alternateLocales: getPublishedLocalesForSuffix(suffix),
      title: data.seoTitle,
      description: data.seoDescription,
      keywords: data.keywords,
      jsonLd: [
        buildBreadcrumbJsonLd([
          { name: HOME_LABEL[locale], path: `/${locale}` },
          { name: data.title, path: `/${locale}${suffix}` },
        ]),
        buildFaqJsonLd(data.faq),
      ],
    });
  },
  component: FeatureDetailRoute,
});

function FeatureDetailRoute() {
  const { locale, slug } = Route.useParams();
  const resolvedLocale = resolveSeoLocale(locale);
  const entry = getCachedSeoCatalog()?.getFeatureSeo(slug);
  if (!entry || !entry.locales[resolvedLocale]) {
    return <RootNotFound />;
  }
  return <FeatureDetailView locale={resolvedLocale} entry={entry} />;
}
