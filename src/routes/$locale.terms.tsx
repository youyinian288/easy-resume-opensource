import { createFileRoute } from "@tanstack/react-router";
import LegalPage, { legalTitle } from "@/features/landing/LegalPage";
import { brandName } from "@/config/brand";
import { resolveSeoLocale } from "@/config/seo";

export const Route = createFileRoute("/$locale/terms")({
  head: ({ params }) => {
    const locale = resolveSeoLocale(params.locale);
    return { meta: [{ title: `${legalTitle(locale, "terms")} | ${brandName(locale)}` }] };
  },
  component: () => <LegalPage kind="terms" />,
});
