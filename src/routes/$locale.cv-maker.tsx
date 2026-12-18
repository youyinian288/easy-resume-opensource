import { createFileRoute, notFound } from "@tanstack/react-router";
import { RootNotFound } from "./__root";
import { SolutionPageView } from "@/components/home/SeoSolutionPages";
import {
  buildSolutionHeadFromCache,
  ensureSeoSolutions,
} from "@/config/seo-loaders";

// English-only keyword page: a Chinese twin would compete with the /zh homepage
// for "online resume builder", so the other locales return 404.
export const Route = createFileRoute("/$locale/cv-maker")({
  loader: async ({ params }) => {
    if (params.locale !== "en") {
      throw notFound();
    }
    await ensureSeoSolutions();
  },
  notFoundComponent: RootNotFound,
  head: () => buildSolutionHeadFromCache("en", "cv-maker"),
  component: CvMakerPage,
});

function CvMakerPage() {
  return <SolutionPageView locale="en" slug="cv-maker" />;
}
