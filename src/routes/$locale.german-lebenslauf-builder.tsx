import { createFileRoute } from "@tanstack/react-router";
import { RootNotFound } from "./__root";
import { GrowthLandingPageView } from "@/components/home/GrowthLandingPage";
import { buildGrowthHead, loadGrowthPage } from "@/config/growth-routes";

export const Route = createFileRoute("/$locale/german-lebenslauf-builder")({
  loader: ({ params }) => loadGrowthPage(params.locale, "german-lebenslauf-builder"),
  notFoundComponent: RootNotFound,
  head: ({ loaderData }) => loaderData ? buildGrowthHead(loaderData) : { meta: [] },
  component: GrowthPageRoute,
});

function GrowthPageRoute() {
  return <GrowthLandingPageView page={Route.useLoaderData()} />;
}
