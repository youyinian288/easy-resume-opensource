import { createFileRoute } from "@tanstack/react-router";
import LegalPage, { legalTitle } from "@/features/landing/LegalPage";
import { brandName } from "@/config/brand";
import { resolveSeoLocale } from "@/config/seo";

export const Route = createFileRoute("/$locale/privacy")({
  head: ({ params }) => {
    const locale = resolveSeoLocale(params.locale);
    return { meta: [{ title: `${legalTitle(locale, "privacy")} | ${brandName(locale)}` }] };
  },
  component: () => <LegalPage kind="privacy" />,
});
