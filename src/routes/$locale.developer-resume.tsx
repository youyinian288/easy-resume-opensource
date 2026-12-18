import { createFileRoute, notFound } from "@tanstack/react-router";
import { RootNotFound } from "./__root";
import { SolutionPageView } from "@/components/home/SeoSolutionPages";
import { resolveSeoLocale } from "@/config/seo";
import {
  buildSolutionHeadFromCache,
  ensureSeoSolutions,
} from "@/config/seo-loaders";
import { isSuffixPublishedInLocale } from "@/config/seo-route-map";
import { toSeoCoreLocale } from "@/i18n/config";

export const Route = createFileRoute("/$locale/developer-resume")({
  loader: async ({ params }) => {
    if (!isSuffixPublishedInLocale("/developer-resume", params.locale)) {
      throw notFound();
    }
    await ensureSeoSolutions();
  },
  notFoundComponent: RootNotFound,
  head: ({ params }) =>
    buildSolutionHeadFromCache(
      toSeoCoreLocale(resolveSeoLocale(params.locale)),
      "developer-resume",
    ),
  component: DeveloperResumePage,
});

function DeveloperResumePage() {
  const { locale } = Route.useParams();
  return (
    <SolutionPageView
      locale={toSeoCoreLocale(resolveSeoLocale(locale))}
      slug="developer-resume"
    />
  );
}
