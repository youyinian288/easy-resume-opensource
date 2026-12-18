import { createFileRoute, notFound } from "@tanstack/react-router";
import { RootNotFound } from "./__root";
import { RoleExamplePageView } from "@/components/home/SeoRoleExamplePage";
import { resolveSeoLocale } from "@/config/seo";
import {
  buildRoleExampleHeadFromCache,
  ensureSeoExamples,
  getCachedSeoExamples,
} from "@/config/seo-loaders";
import { isSuffixPublishedInLocale } from "@/config/seo-route-map";
import { toSeoCoreLocale } from "@/i18n/config";

export const Route = createFileRoute("/$locale/examples/$slug")({
  loader: async ({ params }) => {
    const { getRoleExampleSeo } = await ensureSeoExamples();
    const entry = getRoleExampleSeo(params.slug);
    const suffix = `/examples/${params.slug}`;
    if (!entry || !isSuffixPublishedInLocale(suffix, params.locale)) {
      throw notFound();
    }
  },
  notFoundComponent: RootNotFound,
  head: ({ params }) =>
    buildRoleExampleHeadFromCache(
      toSeoCoreLocale(resolveSeoLocale(params.locale)),
      params.slug,
    ),
  component: RoleExampleRoute,
});

function RoleExampleRoute() {
  const { locale, slug } = Route.useParams();
  const resolvedLocale = toSeoCoreLocale(resolveSeoLocale(locale));
  if (!getCachedSeoExamples()?.getRoleExampleSeo(slug)) {
    return <RootNotFound />;
  }
  return <RoleExamplePageView locale={resolvedLocale} slug={slug} />;
}
