import { createFileRoute } from "@tanstack/react-router";
import {
  buildBreadcrumbJsonLd,
  buildItemListJsonLd,
  buildSeoHead,
  resolveSeoLocale,
} from "@/config/seo";
import { GUIDE_SEO_CATALOG } from "@/config/seo-catalog";
import { GuidesHubView } from "@/features/landing/SeoPages";

export const Route = createFileRoute("/$locale/guides/")({
  head: ({ params }) => {
    const locale = resolveSeoLocale(params.locale);
    const isEn = locale === "en";
    const title = isEn
      ? "Resume Writing & ATS Guides | EasyResume - CV Builder"
      : "简历写作与求职攻略：ATS 避坑、STAR 法则、校招与程序员指南 | EasyResume 简历制作专家";
    const description = isEn
      ? "Practical guides on passing ATS resume scanners, writing STAR method bullets, structuring new grad and developer resumes, and exporting sharp PDFs."
      : "汇总求职实战简历写作指南：ATS 简历筛选避坑、STAR 法则项目经历范例、应届生校招一页排版、程序员技术栈写法与 PDF 导出检查清单。";

    return buildSeoHead({
      locale,
      pathSuffix: "/guides",
      title,
      description,
      keywords: isEn
        ? [
            "resume writing guide",
            "ATS resume tips",
            "STAR method resume",
            "software engineer resume guide",
          ]
        : [
            "简历怎么写",
            "简历写作指南",
            "ATS简历攻略",
            "STAR法则范例",
            "校招简历指南",
          ],
      jsonLd: [
        buildBreadcrumbJsonLd([
          { name: isEn ? "Home" : "首页", path: `/${locale}` },
          {
            name: isEn ? "Resume Guides" : "求职指南",
            path: `/${locale}/guides`,
          },
        ]),
        buildItemListJsonLd(
          isEn ? "Resume Guides" : "简历写作与求职指南",
          GUIDE_SEO_CATALOG.map((guide) => ({
            name: guide.locales[locale].title,
            path: `/${locale}/guides/${guide.slug}`,
          })),
        ),
      ],
    });
  },
  component: GuidesHubRoute,
});

function GuidesHubRoute() {
  const { locale } = Route.useParams();
  return <GuidesHubView locale={resolveSeoLocale(locale)} />;
}
