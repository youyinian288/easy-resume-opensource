import { createFileRoute } from "@tanstack/react-router";
import LegalPage, { legalTitle } from "@/components/home/LegalPage";
import { brandName } from "@/config/brand";
import { legalDescription } from "@/config/legal-titles";
import { buildSeoHead, resolveSeoLocale } from "@/config/seo";
import { publicLocales } from "@/i18n/config";

export const Route = createFileRoute("/$locale/terms")({
  head: ({ params }) => {
    const locale = resolveSeoLocale(params.locale);
    return buildSeoHead({
      locale,
      pathSuffix: "/terms",
      alternateLocales: [...publicLocales],
      title: `${legalTitle(locale, "terms")} | ${brandName(locale)}`,
      description: legalDescription(locale, "terms"),
    });
  },
  component: () => <LegalPage kind="terms" />,
});
