import { createFileRoute } from "@tanstack/react-router";
import SettingsPage from "@/features/preferences/PreferencesView";

export const Route = createFileRoute("/app/dashboard/settings")({
  component: SettingsPage
});
