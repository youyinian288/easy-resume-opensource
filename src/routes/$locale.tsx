import { createFileRoute, notFound, Outlet } from "@tanstack/react-router";
import landingCss from "@/components/home/landing.css?url";
import { publicLocales, type PublicLocale } from "@/i18n/config";
import { RootNotFound } from "./__root";

export const Route = createFileRoute("/$locale")({
  // Use a loader (not beforeLoad) so a missing locale renders inside the
  // root document instead of walking up and replacing the whole tree.
  loader: ({ params }) => {
    if (!publicLocales.includes(params.locale as PublicLocale)) {
      throw notFound();
    }
  },
  head: () => ({
    links: [
      {
        rel: "stylesheet",
        href: landingCss,
      },
    ],
  }),
  component: LocaleLayout,
  notFoundComponent: RootNotFound,
});

function LocaleLayout() {
  return <Outlet />;
}
