import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/app/dashboard/ai")({
  beforeLoad: () => {
    throw redirect({ to: "/app/dashboard/settings" });
  },
  component: () => null,
});
