import { createFileRoute } from "@tanstack/react-router";
import ProToolsPage from "@/app/app/dashboard/pro/page";

export const Route = createFileRoute("/app/dashboard/pro")({
  component: ProToolsPage,
});
