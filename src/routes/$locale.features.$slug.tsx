import { createFileRoute, notFound } from "@tanstack/react-router";
import { RootNotFound } from "./__root";
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildSeoHead,
  resolveSeoLocale,
} from "@/config/seo";
import { getFeatureSeo } from "@/config/seo-catalog";
import { FeatureDetailView } from "@/features/landing/SeoPages";

export const Route = createFileRoute("/$locale/features/$slug")({
  loader: ({ params }) => {
    if (!getFeatureSeo(params.slug)) {
      throw notFound();
    }
  },
  notFoundComponent: RootNotFound,
  head: ({ params }) => {
    const locale = resolveSeoLocale(params.locale);
    const entry = getFeatureSeo(params.slug);
    if (!entry) return { meta: [] };

    const data = entry.locales[locale];
    const isEn = locale === "en";

    return buildSeoHead({
      locale,
      pathSuffix: `/features/${entry.slug}`,
      title: data.seoTitle,
      description: data.seoDescription,
      keywords: data.keywords,
      jsonLd: [
        buildBreadcrumbJsonLd([
          { name: isEn ? "Home" : "首页", path: `/${locale}` },
          { name: data.title, path: `/${locale}/features/${entry.slug}` },
        ]),
        buildFaqJsonLd(data.faq),
      ],
    });
  },
  component: FeatureDetailRoute,
});

function FeatureDetailRoute() {
  const { locale, slug } = Route.useParams();
  const entry = getFeatureSeo(slug);
  if (!entry) {
    return <RootNotFound />;
  }
  return <FeatureDetailView locale={resolveSeoLocale(locale)} entry={entry} />;
}
