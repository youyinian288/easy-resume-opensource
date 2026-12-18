import { createFileRoute, notFound } from "@tanstack/react-router";
import { RootNotFound } from "./__root";
import { AlternativeLandingPageView } from "@/components/home/GrowthLandingPage";
import { buildAlternativeHead } from "@/config/growth-routes";

export const Route = createFileRoute("/$locale/alternatives/$slug")({
  loader: async ({ params }) => {
    const { findAlternativePage } = await import("@/config/seo-growth-pages");
    const page = findAlternativePage(params.locale, params.slug);
    if (!page) {
      throw notFound();
    }
    return page;
  },
  notFoundComponent: RootNotFound,
  head: ({ loaderData }) => loaderData ? buildAlternativeHead(loaderData) : { meta: [] },
  component: AlternativeDetailRoute,
});

function AlternativeDetailRoute() {
  return <AlternativeLandingPageView page={Route.useLoaderData()} />;
}
