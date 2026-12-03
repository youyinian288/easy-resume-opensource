import { createFileRoute, notFound } from "@tanstack/react-router";
import { RootNotFound } from "./__root";
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildSeoHead,
  resolveSeoLocale,
} from "@/config/seo";
import { getTemplateSeo } from "@/config/seo-catalog";
import { TemplateDetailView } from "@/features/landing/SeoPages";

export const Route = createFileRoute("/$locale/templates/$slug")({
  loader: ({ params }) => {
    if (!getTemplateSeo(params.slug)) {
      throw notFound();
    }
  },
  notFoundComponent: RootNotFound,
  head: ({ params }) => {
    const locale = resolveSeoLocale(params.locale);
    const entry = getTemplateSeo(params.slug);
    if (!entry) return { meta: [] };

    const data = entry.locales[locale];
    const isEn = locale === "en";

    return buildSeoHead({
      locale,
      pathSuffix: `/templates/${entry.id}`,
      title: data.seoTitle,
      description: data.seoDescription,
      keywords: data.keywords,
      imagePath: `/landing/${locale}-${entry.id}.webp`,
      jsonLd: [
        buildBreadcrumbJsonLd([
          { name: isEn ? "Home" : "首页", path: `/${locale}` },
          {
            name: isEn ? "Resume Templates" : "简历模板",
            path: `/${locale}/templates`,
          },
          { name: data.name, path: `/${locale}/templates/${entry.id}` },
        ]),
        buildFaqJsonLd(data.faq),
      ],
    });
  },
  component: TemplateDetailRoute,
});

function TemplateDetailRoute() {
  const { locale, slug } = Route.useParams();
  const entry = getTemplateSeo(slug);
  if (!entry) {
    return <RootNotFound />;
  }
  return <TemplateDetailView locale={resolveSeoLocale(locale)} entry={entry} />;
}
