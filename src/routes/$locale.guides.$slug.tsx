import { createFileRoute, notFound } from "@tanstack/react-router";
import { RootNotFound } from "./__root";
import {
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildSeoHead,
  resolveSeoLocale,
} from "@/config/seo";
import { getGuideSeo } from "@/config/seo-catalog";
import { GuideDetailView } from "@/features/landing/SeoPages";

export const Route = createFileRoute("/$locale/guides/$slug")({
  loader: ({ params }) => {
    if (!getGuideSeo(params.slug)) {
      throw notFound();
    }
  },
  notFoundComponent: RootNotFound,
  head: ({ params }) => {
    const locale = resolveSeoLocale(params.locale);
    const entry = getGuideSeo(params.slug);
    if (!entry) return { meta: [] };

    const data = entry.locales[locale];
    const isEn = locale === "en";
    const path = `/${locale}/guides/${entry.slug}`;

    return buildSeoHead({
      locale,
      pathSuffix: `/guides/${entry.slug}`,
      title: data.seoTitle,
      description: data.seoDescription,
      keywords: data.keywords,
      ogType: "article",
      jsonLd: [
        buildBreadcrumbJsonLd([
          { name: isEn ? "Home" : "首页", path: `/${locale}` },
          {
            name: isEn ? "Guides" : "求职指南",
            path: `/${locale}/guides`,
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
  const entry = getGuideSeo(slug);
  if (!entry) {
    return <RootNotFound />;
  }
  return <GuideDetailView locale={resolveSeoLocale(locale)} entry={entry} />;
}
