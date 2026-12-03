import { createFileRoute } from "@tanstack/react-router";
import {
  SolutionPageView,
  buildSolutionHead,
} from "@/features/landing/SeoSolutionPages";
import { resolveSeoLocale } from "@/config/seo";

export const Route = createFileRoute("/$locale/developer-resume")({
  head: ({ params }) =>
    buildSolutionHead(resolveSeoLocale(params.locale), "developer-resume"),
  component: DeveloperResumePage,
});

function DeveloperResumePage() {
  const { locale } = Route.useParams();
  return (
    <SolutionPageView locale={resolveSeoLocale(locale)} slug="developer-resume" />
  );
}
