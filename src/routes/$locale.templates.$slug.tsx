import { createFileRoute, notFound } from "@tanstack/react-router";
import { RootNotFound } from "./__root";
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildSeoHead,
  resolveSeoLocale,
} from "@/config/seo";
import {
  getPublishedLocalesForSuffix,
  isSuffixPublishedInLocale,
  resolvePublicLink,
} from "@/config/seo-route-map";
import {
  ensureSeoCatalog,
  getCachedSeoCatalog,
} from "@/config/seo-loaders";
import { TemplateDetailView } from "@/components/home/SeoPages";
import type { PublicLocale } from "@/i18n/config";

const HOME_LABEL: Record<PublicLocale, string> = {
  zh: "首页",
  "zh-hant": "首頁",
  en: "Home",
  ja: "ホーム",
  de: "Startseite",
  fr: "Accueil",
};

const TEMPLATES_LABEL: Record<PublicLocale, string> = {
  zh: "简历模板",
  "zh-hant": "履歷範本",
  en: "Resume Templates",
  ja: "テンプレート",
  de: "Vorlagen",
  fr: "Modèles",
};

export const Route = createFileRoute("/$locale/templates/$slug")({
  loader: async ({ params }) => {
    const { getTemplateSeo } = await ensureSeoCatalog();
    const entry = getTemplateSeo(params.slug);
    const suffix = `/templates/${params.slug}`;
    if (
      !entry ||
      !isSuffixPublishedInLocale(suffix, params.locale) ||
      !entry.locales[params.locale as PublicLocale]
    ) {
      throw notFound();
    }
  },
  notFoundComponent: RootNotFound,
  head: ({ params }) => {
    const locale = resolveSeoLocale(params.locale);
    const entry = getCachedSeoCatalog()?.getTemplateSeo(params.slug);
    const data = entry?.locales[locale];
    if (!entry || !data) return { meta: [] };

    const suffix = `/templates/${entry.id}`;
    const snapshotLocale = locale === "zh" || locale === "zh-hant" ? "zh" : "en";

    return buildSeoHead({
      locale,
      pathSuffix: suffix,
      alternateLocales: getPublishedLocalesForSuffix(suffix),
      title: data.seoTitle,
      description: data.seoDescription,
      keywords: data.keywords,
      imagePath: `/landing/${snapshotLocale}-${entry.id}.webp`,
      jsonLd: [
        buildBreadcrumbJsonLd([
          { name: HOME_LABEL[locale], path: `/${locale}` },
          {
            name: TEMPLATES_LABEL[locale],
            path: resolvePublicLink(locale, "/templates"),
          },
          { name: data.name, path: `/${locale}${suffix}` },
        ]),
        buildFaqJsonLd(data.faq),
      ],
    });
  },
  component: TemplateDetailRoute,
});

function TemplateDetailRoute() {
  const { locale, slug } = Route.useParams();
  const resolvedLocale = resolveSeoLocale(locale);
  const entry = getCachedSeoCatalog()?.getTemplateSeo(slug);
  if (!entry || !entry.locales[resolvedLocale]) {
    return <RootNotFound />;
  }
  return <TemplateDetailView locale={resolvedLocale} entry={entry} />;
}
