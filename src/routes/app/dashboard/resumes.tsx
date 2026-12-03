import { createFileRoute } from "@tanstack/react-router";
import ResumesPage from "@/features/dashboard/ResumesDashboardView";

export const Route = createFileRoute("/app/dashboard/resumes")({
  component: ResumesPage
});
