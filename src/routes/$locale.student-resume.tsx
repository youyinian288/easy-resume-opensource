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

export const Route = createFileRoute("/$locale/student-resume")({
  loader: async ({ params }) => {
    if (!isSuffixPublishedInLocale("/student-resume", params.locale)) {
      throw notFound();
    }
    await ensureSeoSolutions();
  },
  notFoundComponent: RootNotFound,
  head: ({ params }) =>
    buildSolutionHeadFromCache(
      toSeoCoreLocale(resolveSeoLocale(params.locale)),
      "student-resume",
    ),
  component: StudentResumePage,
});

function StudentResumePage() {
  const { locale } = Route.useParams();
  return (
    <SolutionPageView
      locale={toSeoCoreLocale(resolveSeoLocale(locale))}
      slug="student-resume"
    />
  );
}
