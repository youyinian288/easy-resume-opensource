import { createFileRoute, notFound } from "@tanstack/react-router";
import { RootNotFound } from "./__root";
import AboutPage from "@/components/home/AboutPage";
import {
  buildBreadcrumbJsonLd,
  buildOrganizationJsonLd,
  buildSeoHead,
  resolveSeoLocale,
} from "@/config/seo";
import { isSuffixPublishedInLocale } from "@/config/seo-route-map";
import { toSeoCoreLocale, type SeoCoreLocale } from "@/i18n/config";

const ABOUT_SEO: Record<
  SeoCoreLocale,
  { title: string; description: string; keywords: string[]; crumb: string; homeCrumb: string }
> = {
  en: {
    title: "About EasyResume - Free Privacy-First Resume Builder",
    description:
      "Learn how EasyResume works: free, no-signup resume builder with 17 ATS & regional templates, local PDF export, DeepSeek AI polish, and optional Apple sync.",
    keywords: [
      "About EasyResume",
      "EasyResume GitHub",
      "privacy first CV builder",
      "free resume builder Web iOS",
    ],
    crumb: "About",
    homeCrumb: "Home",
  },
  zh: {
    title: "关于 EasyResume 简历制作专家 - 免费在线多国简历工具",
    description:
      "了解 EasyResume 的产品理念、本地优先与可选 Apple 云同步架构、17 套 ATS 与日德法合规模板，以及求职指南维护原则。免登录导出无水印 PDF。",
    keywords: [
      "关于 EasyResume",
      "EasyResume GitHub",
      "本地优先隐私简历制作",
      "多国合规简历工具",
    ],
    crumb: "关于我们",
    homeCrumb: "首页",
  },
  ja: {
    title: "EasyResume について - 登録不要の無料履歴書・職務経歴書作成",
    description:
      "EasyResume の特徴、ローカル優先のプライバシー設計、日本 JIS 規格・ATS 対応の 17 テンプレート、Web/iOS 同期、透かしなし PDF 出力の仕組みを解説します。",
    keywords: [
      "EasyResume について",
      "EasyResume GitHub",
      "無料 履歴書 作成 ローカル保存",
      "JIS 履歴書 職務経歴書 Web iOS",
    ],
    crumb: "サービスについて",
    homeCrumb: "ホーム",
  },
};

export const Route = createFileRoute("/$locale/about")({
  loader: ({ params }) => {
    if (!isSuffixPublishedInLocale("/about", params.locale)) {
      throw notFound();
    }
  },
  notFoundComponent: RootNotFound,
  head: ({ params }) => {
    const coreLocale: SeoCoreLocale = toSeoCoreLocale(resolveSeoLocale(params.locale));
    const meta = ABOUT_SEO[coreLocale];

    return buildSeoHead({
      locale: coreLocale,
      pathSuffix: "/about",
      title: meta.title,
      description: meta.description,
      keywords: meta.keywords,
      jsonLd: [
        buildBreadcrumbJsonLd([
          { name: meta.homeCrumb, path: `/${coreLocale}` },
          { name: meta.crumb, path: `/${coreLocale}/about` },
        ]),
        buildOrganizationJsonLd(coreLocale),
      ],
    });
  },
  component: AboutRoute,
});

function AboutRoute() {
  const { locale } = Route.useParams();
  return <AboutPage locale={toSeoCoreLocale(resolveSeoLocale(locale))} />;
}
