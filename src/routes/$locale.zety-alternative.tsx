import { createFileRoute, notFound } from "@tanstack/react-router";
import { RootNotFound } from "./__root";
import { SolutionPageView } from "@/components/home/SeoSolutionPages";
import {
  buildSolutionHeadFromCache,
  ensureSeoSolutions,
} from "@/config/seo-loaders";

export const Route = createFileRoute("/$locale/zety-alternative")({
  loader: async ({ params }) => {
    if (params.locale !== "en") {
      throw notFound();
    }
    await ensureSeoSolutions();
  },
  notFoundComponent: RootNotFound,
  head: () => buildSolutionHeadFromCache("en", "zety-alternative"),
  component: ZetyAlternativePage,
});

function ZetyAlternativePage() {
  return <SolutionPageView locale="en" slug="zety-alternative" />;
}
