import { createFileRoute, notFound } from "@tanstack/react-router";
import { RootNotFound } from "./__root";
import {
  buildBreadcrumbJsonLd,
  buildItemListJsonLd,
  buildSeoHead,
  resolveSeoLocale,
} from "@/config/seo";
import { isSuffixPublishedInLocale } from "@/config/seo-route-map";
import {
  ensureSeoCatalog,
  getCachedSeoCatalog,
} from "@/config/seo-loaders";
import { toSeoCoreLocale, type SeoCoreLocale } from "@/i18n/config";
import { GuidesHubView } from "@/components/home/SeoPages";

const GUIDES_HUB_META: Record<
  SeoCoreLocale,
  {
    title: string;
    description: string;
    keywords: string[];
    homeCrumb: string;
    crumb: string;
    listName: string;
  }
> = {
  en: {
    title: "Resume Writing, ATS & JIS Guides | EasyResume",
    description:
      "Practical guides on passing ATS scanners, writing STAR method bullets, structuring new grad, developer & Japanese JIS Rirekisho resumes, and sharp PDFs.",
    keywords: [
      "resume writing guide",
      "ATS resume tips",
      "STAR method resume",
      "software engineer resume guide",
      "japanese rirekisho guide",
    ],
    homeCrumb: "Home",
    crumb: "Resume Guides",
    listName: "Resume Guides",
  },
  zh: {
    title: "简历写作与求职攻略：ATS、STAR 法则与日本 JIS 指南 | EasyResume",
    description:
      "汇总求职实战简历写作指南：ATS 避坑、STAR 法则项目经历范例、应届生与程序员简历、日本 JIS 履历书规范与 PDF 导出检查清单。",
    keywords: [
      "简历怎么写",
      "简历写作指南",
      "ATS简历攻略",
      "STAR法则范例",
      "日本履历书怎么写",
    ],
    homeCrumb: "首页",
    crumb: "求职指南",
    listName: "简历写作与求职指南",
  },
  ja: {
    title: "履歴書・職務経歴書の書き方ガイド（厚労省様式例・ATS）",
    description:
      "厚生労働省履歴書様式例と旧JISの違い、コンビニ20円印刷、営業電話なしツールの選び方、在日外国人向け書き方、STAR法・ATS対策を実践解説。",
    keywords: [
      "履歴書 書き方 ガイド",
      "厚生労働省 履歴書 様式例",
      "職務経歴書 書き方",
      "履歴書 コンビニ 印刷",
      "英文履歴書 ATS 対策",
    ],
    homeCrumb: "ホーム",
    crumb: "書き方ガイド",
    listName: "履歴書・職務経歴書の書き方ガイド一覧",
  },
};

export const Route = createFileRoute("/$locale/guides/")({
  loader: async ({ params }) => {
    if (!isSuffixPublishedInLocale("/guides", params.locale)) {
      throw notFound();
    }
    await ensureSeoCatalog();
  },
  notFoundComponent: RootNotFound,
  head: ({ params }) => {
    const coreLocale = toSeoCoreLocale(resolveSeoLocale(params.locale));
    const meta = GUIDES_HUB_META[coreLocale];

    return buildSeoHead({
      locale: coreLocale,
      pathSuffix: "/guides",
      title: meta.title,
      description: meta.description,
      keywords: meta.keywords,
      jsonLd: [
        buildBreadcrumbJsonLd([
          { name: meta.homeCrumb, path: `/${coreLocale}` },
          {
            name: meta.crumb,
            path: `/${coreLocale}/guides`,
          },
        ]),
        buildItemListJsonLd(
          meta.listName,
          (getCachedSeoCatalog()?.GUIDE_SEO_CATALOG ?? [])
            .filter((guide) => Boolean(guide.locales[coreLocale]))
            .map((guide) => ({
              name: guide.locales[coreLocale]!.title,
              path: `/${coreLocale}/guides/${guide.slug}`,
            })),
        ),
      ],
    });
  },
  component: GuidesHubRoute,
});

function GuidesHubRoute() {
  const { locale } = Route.useParams();
  return <GuidesHubView locale={toSeoCoreLocale(resolveSeoLocale(locale))} />;
}
