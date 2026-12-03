import { createFileRoute, notFound, Outlet } from "@tanstack/react-router";
import { locales } from "@/i18n/localeConfig";
import { RootNotFound } from "./__root";

export const Route = createFileRoute("/$locale")({
  // Use a loader (not beforeLoad) so a missing locale renders inside the
  // root document instead of walking up and replacing the whole tree.
  loader: ({ params }) => {
    if (!locales.includes(params.locale as (typeof locales)[number])) {
      throw notFound();
    }
  },
  component: LocaleLayout,
  notFoundComponent: RootNotFound,
});

function LocaleLayout() {
  return <Outlet />;
}
