import { createFileRoute } from "@tanstack/react-router";
import {
  SolutionPageView,
  buildSolutionHead,
} from "@/features/landing/SeoSolutionPages";
import { resolveSeoLocale } from "@/config/seo";

export const Route = createFileRoute("/$locale/student-resume")({
  head: ({ params }) =>
    buildSolutionHead(resolveSeoLocale(params.locale), "student-resume"),
  component: StudentResumePage,
});

function StudentResumePage() {
  const { locale } = Route.useParams();
  return (
    <SolutionPageView locale={resolveSeoLocale(locale)} slug="student-resume" />
  );
}
