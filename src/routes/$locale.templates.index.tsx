import { createFileRoute } from "@tanstack/react-router";
import {
  buildBreadcrumbJsonLd,
  buildItemListJsonLd,
  buildSeoHead,
  resolveSeoLocale,
} from "@/config/seo";
import { TEMPLATE_SEO_CATALOG } from "@/config/seo-catalog";
import { TemplatesHubView } from "@/features/landing/SeoPages";

export const Route = createFileRoute("/$locale/templates/")({
  head: ({ params }) => {
    const locale = resolveSeoLocale(params.locale);
    const isEn = locale === "en";
    const title = isEn
      ? "9 Free ATS Resume Templates | EasyResume - CV Builder"
      : "免费简历模板库：9 套在线个人简历模板免费下载（无水印 PDF）| EasyResume 简历制作专家";
    const description = isEn
      ? "Browse 9 free ATS-friendly resume templates, including classic, minimalist, two-column and Swiss layouts. Edit online and export clean PDFs."
      : "精选 9 套免费在线简历模板，涵盖经典单栏、极简留白、现代双栏、时间线、优雅精致、画报风与瑞士网格。无需注册登录，支持实时预览与无水印高清 PDF 导出。";

    return buildSeoHead({
      locale,
      pathSuffix: "/templates",
      title,
      description,
      keywords: isEn
        ? [
            "free resume templates",
            "ATS resume templates PDF",
            "online resume templates no sign up",
            "minimalist resume template",
          ]
        : [
            "免费简历模板",
            "简历模板下载",
            "个人简历模板免费",
            "在线简历模板",
            "无水印PDF简历模板",
          ],
      jsonLd: [
        buildBreadcrumbJsonLd([
          { name: isEn ? "Home" : "首页", path: `/${locale}` },
          {
            name: isEn ? "Resume Templates" : "简历模板",
            path: `/${locale}/templates`,
          },
        ]),
        buildItemListJsonLd(
          isEn ? "Free Resume Templates" : "免费在线简历模板列表",
          TEMPLATE_SEO_CATALOG.map((item) => ({
            name: item.locales[locale].name,
            path: `/${locale}/templates/${item.id}`,
            imagePath: `/landing/${locale}-${item.id}.webp`,
          })),
        ),
      ],
    });
  },
  component: TemplatesHubRoute,
});

function TemplatesHubRoute() {
  const { locale } = Route.useParams();
  return <TemplatesHubView locale={resolveSeoLocale(locale)} />;
}
