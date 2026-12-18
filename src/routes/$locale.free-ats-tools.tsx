import { createFileRoute, notFound } from "@tanstack/react-router";
import { RootNotFound } from "./__root";
import { SolutionPageView } from "@/components/home/SeoSolutionPages";
import {
  buildSolutionHeadFromCache,
  ensureSeoSolutions,
} from "@/config/seo-loaders";

export const Route = createFileRoute("/$locale/free-ats-tools")({
  loader: async ({ params }) => {
    if (params.locale !== "en") {
      throw notFound();
    }
    await ensureSeoSolutions();
  },
  notFoundComponent: RootNotFound,
  head: () => buildSolutionHeadFromCache("en", "free-ats-tools"),
  component: FreeAtsToolsPage,
});

function FreeAtsToolsPage() {
  return <SolutionPageView locale="en" slug="free-ats-tools" />;
}
