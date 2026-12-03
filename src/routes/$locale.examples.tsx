import { createFileRoute } from "@tanstack/react-router";
import {
  SolutionPageView,
  buildSolutionHead,
} from "@/features/landing/SeoSolutionPages";
import { resolveSeoLocale } from "@/config/seo";

export const Route = createFileRoute("/$locale/examples")({
  head: ({ params }) =>
    buildSolutionHead(resolveSeoLocale(params.locale), "examples"),
  component: ResumeExamplesPage,
});

function ResumeExamplesPage() {
  const { locale } = Route.useParams();
  return (
    <SolutionPageView locale={resolveSeoLocale(locale)} slug="examples" />
  );
}
