import { createFileRoute, notFound } from "@tanstack/react-router";
import { RootNotFound } from "./__root";
import { SolutionPageView } from "@/components/home/SeoSolutionPages";
import {
  buildSolutionHeadFromCache,
  ensureSeoSolutions,
} from "@/config/seo-loaders";

export const Route = createFileRoute("/$locale/resume-io-alternative")({
  loader: async ({ params }) => {
    if (params.locale !== "en") {
      throw notFound();
    }
    await ensureSeoSolutions();
  },
  notFoundComponent: RootNotFound,
  head: () => buildSolutionHeadFromCache("en", "resume-io-alternative"),
  component: ResumeIoAlternativePage,
});

function ResumeIoAlternativePage() {
  return <SolutionPageView locale="en" slug="resume-io-alternative" />;
}
