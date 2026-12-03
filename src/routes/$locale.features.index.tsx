import { createFileRoute } from "@tanstack/react-router";
import {
  buildBreadcrumbJsonLd,
  buildItemListJsonLd,
  buildSeoHead,
  resolveSeoLocale,
} from "@/config/seo";
import { FEATURE_SEO_CATALOG } from "@/config/seo-catalog";
import { FeaturesHubView } from "@/features/landing/SeoPages";

const FEATURES_KEYWORDS: Record<string, string[]> = {
  zh: [
    "简历制作功能",
    "Markdown 转简历",
    "PDF 简历导入",
    "AI 简历润色",
    "免登录简历工具",
  ],
  en: [
    "resume builder features",
    "markdown to resume",
    "pdf resume import",
    "ai resume polish",
    "no sign up resume tool",
  ],
};

export const Route = createFileRoute("/$locale/features/")({
  head: ({ params }) => {
    const locale = resolveSeoLocale(params.locale);
    const isEn = locale === "en";
    return buildSeoHead({
      locale,
      pathSuffix: "/features",
      title: isEn
        ? "Resume Builder Features: Import, AI Polish & Export"
        : "简历制作功能：Markdown / PDF 导入、AI 润色与免登录导出 | EasyResume 简历制作专家",
      description: isEn
        ? "Four resume builder features: Markdown and PDF import, AI polish with grammar checks, and no-sign-up export. Each page covers usage, limits and privacy."
        : "四个简历制作功能逐一说明：Markdown 与 PDF 简历导入、AI 润色与语法检查、免登录免费导出。每个功能页都写清了用法、限制与隐私说明。",
      keywords: FEATURES_KEYWORDS[locale],
      jsonLd: [
        buildBreadcrumbJsonLd([
          { name: isEn ? "Home" : "首页", path: `/${locale}` },
          { name: isEn ? "Features" : "特色功能", path: `/${locale}/features` },
        ]),
        buildItemListJsonLd(
          isEn ? "Resume builder features" : "简历制作功能",
          FEATURE_SEO_CATALOG.map((feature) => ({
            name: feature.locales[locale].title,
            path: `/${locale}/features/${feature.slug}`,
          })),
        ),
      ],
    });
  },
  component: FeaturesIndexPage,
});

function FeaturesIndexPage() {
  const { locale } = Route.useParams();
  return <FeaturesHubView locale={resolveSeoLocale(locale)} />;
}
