import { createFileRoute, notFound } from "@tanstack/react-router";
import { RootNotFound } from "./__root";
import { SolutionPageView } from "@/components/home/SeoSolutionPages";
import { resolveSeoLocale } from "@/config/seo";
import {
  buildSolutionHeadFromCache,
  ensureSeoExamples,
  ensureSeoSolutions,
} from "@/config/seo-loaders";
import { isSuffixPublishedInLocale } from "@/config/seo-route-map";
import { toSeoCoreLocale } from "@/i18n/config";

export const Route = createFileRoute("/$locale/examples/")({
  loader: async ({ params }) => {
    if (!isSuffixPublishedInLocale("/examples", params.locale)) {
      throw notFound();
    }
    await Promise.all([ensureSeoSolutions(), ensureSeoExamples()]);
  },
  notFoundComponent: RootNotFound,
  head: ({ params }) =>
    buildSolutionHeadFromCache(
      toSeoCoreLocale(resolveSeoLocale(params.locale)),
      "examples",
    ),
  component: ResumeExamplesPage,
});

function ResumeExamplesPage() {
  const { locale } = Route.useParams();
  return (
    <SolutionPageView
      locale={toSeoCoreLocale(resolveSeoLocale(locale))}
      slug="examples"
    />
  );
}
