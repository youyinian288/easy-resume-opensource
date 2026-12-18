import { createFileRoute, notFound } from "@tanstack/react-router";
import { RootNotFound } from "./__root";
import JpMicroToolPage from "@/components/home/JpMicroToolPage";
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
  JP_MICRO_TOOLS,
  JP_TOOLS_UI_COPY,
  type JpMicroToolSlug,
} from "@/config/jp-pages-copy";

function isToolSlug(value: string): value is JpMicroToolSlug {
  return value in JP_MICRO_TOOLS;
}

export const Route = createFileRoute("/$locale/tools/$slug")({
  loader: ({ params }) => {
    const suffix = `/tools/${params.slug}`;
    if (
      !isToolSlug(params.slug) ||
      !isSuffixPublishedInLocale(suffix, params.locale)
    ) {
      throw notFound();
    }
  },
  notFoundComponent: RootNotFound,
  head: ({ params }) => {
    if (!isToolSlug(params.slug)) return { meta: [] };
    const locale = resolveSeoLocale(params.locale);
    const meta = JP_MICRO_TOOLS[params.slug];
    const suffix = `/tools/${params.slug}`;
    return buildSeoHead({
      locale,
      pathSuffix: suffix,
      alternateLocales: getPublishedLocalesForSuffix(suffix),
      title: meta.seoTitle,
      description: meta.seoDescription,
      keywords: meta.keywords,
      jsonLd: [
        buildBreadcrumbJsonLd([
          { name: JP_TOOLS_UI_COPY.homeCrumb, path: `/${locale}` },
          { name: meta.h1, path: `/${locale}${suffix}` },
        ]),
        buildFaqJsonLd(meta.faq),
      ],
    });
  },
  component: JpMicroToolRoute,
});

function JpMicroToolRoute() {
  const { slug } = Route.useParams();
  if (!isToolSlug(slug)) return <RootNotFound />;
  return <JpMicroToolPage slug={slug} />;
}
