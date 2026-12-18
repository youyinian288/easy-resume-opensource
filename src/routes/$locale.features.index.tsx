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
import { FeaturesHubView } from "@/components/home/SeoPages";

const FEATURES_HUB_META: Record<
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
  zh: {
    title: "简历制作功能：ATS 体检、多国合规套包与 AI 润色 | EasyResume",
    description:
      "五大核心功能说明：本地 ATS 体检与 JD 匹配、美/日/德/法合规与投递套包 PDF、Web/iOS 跨端同步、DeepSeek AI 润色与免登录无水印导出。",
    keywords: [
      "简历制作功能",
      "ATS简历体检",
      "多国求职合规",
      "投递套包PDF",
      "Web iOS跨端同步",
      "DeepSeek AI简历润色",
    ],
    homeCrumb: "首页",
    crumb: "特色功能",
    listName: "简历制作功能",
  },
  en: {
    title: "Resume Builder Features: ATS Check, Sync & DeepSeek AI",
    description:
      "Five core workflows: local ATS keyword checker, regional compliance & packet PDF, Web/iOS Apple sync, DeepSeek AI polish, and free no-sign-up export.",
    keywords: [
      "resume builder features",
      "ATS resume checker",
      "regional compliance packet PDF",
      "web and iOS resume sync",
      "DeepSeek AI resume polish",
    ],
    homeCrumb: "Home",
    crumb: "Features",
    listName: "Resume builder features",
  },
  ja: {
    title: "履歴書作成機能：ATS 診断・地域規格 PDF・iOS 同期 | EasyResume",
    description:
      "ローカル ATS チェック・JD キーワード照合、JIS/DIN/FR 応募書類一式 PDF、iPhone/Web 同期、DeepSeek AI 添削、登録不要の無料出力を詳しく解説。",
    keywords: [
      "履歴書 作成 機能",
      "ATS 診断 無料",
      "応募書類 一式 PDF 結合",
      "iPhone Web 履歴書 同期",
      "AI 職務経歴書 添削",
    ],
    homeCrumb: "ホーム",
    crumb: "機能一覧",
    listName: "EasyResume の主な機能",
  },
};

export const Route = createFileRoute("/$locale/features/")({
  loader: async ({ params }) => {
    if (!isSuffixPublishedInLocale("/features", params.locale)) {
      throw notFound();
    }
    await ensureSeoCatalog();
  },
  notFoundComponent: RootNotFound,
  head: ({ params }) => {
    const coreLocale = toSeoCoreLocale(resolveSeoLocale(params.locale));
    const meta = FEATURES_HUB_META[coreLocale];
    return buildSeoHead({
      locale: coreLocale,
      pathSuffix: "/features",
      title: meta.title,
      description: meta.description,
      keywords: meta.keywords,
      jsonLd: [
        buildBreadcrumbJsonLd([
          { name: meta.homeCrumb, path: `/${coreLocale}` },
          {
            name: meta.crumb,
            path: `/${coreLocale}/features`,
          },
        ]),
        buildItemListJsonLd(
          meta.listName,
          (getCachedSeoCatalog()?.FEATURE_SEO_CATALOG ?? []).map((feature) => ({
            name: feature.locales[coreLocale]?.title ?? feature.locales.en.title,
            path: `/${coreLocale}/features/${feature.slug}`,
          })),
        ),
      ],
    });
  },
  component: FeaturesIndexPage,
});

function FeaturesIndexPage() {
  const { locale } = Route.useParams();
  return <FeaturesHubView locale={toSeoCoreLocale(resolveSeoLocale(locale))} />;
}
