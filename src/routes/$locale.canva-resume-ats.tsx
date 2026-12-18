import { createFileRoute, notFound } from "@tanstack/react-router";
import { RootNotFound } from "./__root";
import { SolutionPageView } from "@/components/home/SeoSolutionPages";
import {
  buildSolutionHeadFromCache,
  ensureSeoSolutions,
} from "@/config/seo-loaders";

export const Route = createFileRoute("/$locale/canva-resume-ats")({
  loader: async ({ params }) => {
    if (params.locale !== "en") {
      throw notFound();
    }
    await ensureSeoSolutions();
  },
  notFoundComponent: RootNotFound,
  head: () => buildSolutionHeadFromCache("en", "canva-resume-ats"),
  component: CanvaResumeAtsPage,
});

function CanvaResumeAtsPage() {
  return <SolutionPageView locale="en" slug="canva-resume-ats" />;
}
