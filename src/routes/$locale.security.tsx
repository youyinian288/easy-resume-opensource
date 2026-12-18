import { createFileRoute, notFound } from "@tanstack/react-router";
import { RootNotFound } from "./__root";
import SecurityPage from "@/components/home/SecurityPage";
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
import { JP_SECURITY_SEO } from "@/config/jp-pages-copy";

export const Route = createFileRoute("/$locale/security")({
  loader: ({ params }) => {
    if (!isSuffixPublishedInLocale("/security", params.locale)) {
      throw notFound();
    }
  },
  notFoundComponent: RootNotFound,
  head: ({ params }) => {
    const locale = resolveSeoLocale(params.locale);
    return buildSeoHead({
      locale,
      pathSuffix: "/security",
      alternateLocales: getPublishedLocalesForSuffix("/security"),
      title: JP_SECURITY_SEO.title,
      description: JP_SECURITY_SEO.description,
      keywords: JP_SECURITY_SEO.keywords,
      jsonLd: [
        buildBreadcrumbJsonLd([
          { name: JP_SECURITY_SEO.homeCrumb, path: `/${locale}` },
          { name: JP_SECURITY_SEO.crumb, path: `/${locale}/security` },
        ]),
        buildOrganizationJsonLd("ja"),
      ],
    });
  },
  component: SecurityPage,
});
