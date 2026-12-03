import { createFileRoute, notFound } from "@tanstack/react-router";
import { RootNotFound } from "./__root";
import {
  SolutionPageView,
  buildSolutionHead,
} from "@/features/landing/SeoSolutionPages";
import { resolveSeoLocale } from "@/config/seo";

// English-only keyword page: a Chinese twin would compete with the /zh homepage
// for "online resume builder", so the other locales return 404.
export const Route = createFileRoute("/$locale/resume-builder")({
  loader: ({ params }) => {
    if (params.locale !== "en") {
      throw notFound();
    }
  },
  notFoundComponent: RootNotFound,
  head: ({ params }) =>
    buildSolutionHead(resolveSeoLocale(params.locale), "resume-builder"),
  component: ResumeBuilderPage,
});

function ResumeBuilderPage() {
  const { locale } = Route.useParams();
  return (
    <SolutionPageView locale={resolveSeoLocale(locale)} slug="resume-builder" />
  );
}
