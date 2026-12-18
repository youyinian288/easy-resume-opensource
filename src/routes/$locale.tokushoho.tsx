import { createFileRoute, notFound } from "@tanstack/react-router";
import { RootNotFound } from "./__root";
import TokushohoPage from "@/components/home/TokushohoPage";
import {
  buildBreadcrumbJsonLd,
  buildOrganizationJsonLd,
  buildSeoHead,
  resolveSeoLocale,
} from "@/config/seo";
import {
  getPublishedLocalesForSuffix,
  isSuffixPublishedInLocale,
} from "@/config/seo-route-map";
import { JP_TOKUSHOHO_SEO } from "@/config/jp-pages-copy";

export const Route = createFileRoute("/$locale/tokushoho")({
  loader: ({ params }) => {
    if (!isSuffixPublishedInLocale("/tokushoho", params.locale)) {
      throw notFound();
    }
  },
  notFoundComponent: RootNotFound,
  head: ({ params }) => {
    const locale = resolveSeoLocale(params.locale);
    return buildSeoHead({
      locale,
      pathSuffix: "/tokushoho",
      alternateLocales: getPublishedLocalesForSuffix("/tokushoho"),
      title: JP_TOKUSHOHO_SEO.title,
      description: JP_TOKUSHOHO_SEO.description,
      keywords: JP_TOKUSHOHO_SEO.keywords,
      jsonLd: [
        buildBreadcrumbJsonLd([
          { name: JP_TOKUSHOHO_SEO.homeCrumb, path: `/${locale}` },
          { name: JP_TOKUSHOHO_SEO.crumb, path: `/${locale}/tokushoho` },
        ]),
        buildOrganizationJsonLd("ja"),
      ],
    });
  },
  component: TokushohoPage,
});
