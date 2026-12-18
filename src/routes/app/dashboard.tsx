import { createFileRoute, Outlet } from "@tanstack/react-router";
import appCss from "@/app/globals.css?url";
import DashboardLayout from "@/app/app/dashboard/client";

export const Route = createFileRoute("/app/dashboard")({
  head: () => ({
    meta: [{ name: "robots", content: "noindex,nofollow" }],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  ssr: false,
  component: DashboardRouteLayout
});

function DashboardRouteLayout() {
  return (
    <DashboardLayout>
      <Outlet />
    </DashboardLayout>
  );
}
