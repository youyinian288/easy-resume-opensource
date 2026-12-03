import { createFileRoute } from "@tanstack/react-router";
import AboutPage from "@/features/landing/AboutPage";
import {
  buildBreadcrumbJsonLd,
  buildOrganizationJsonLd,
  buildSeoHead,
  resolveSeoLocale,
} from "@/config/seo";
import type { Locale } from "@/i18n/localeConfig";

const ABOUT_SEO: Record<
  Locale,
  { title: string; description: string; keywords: string[]; crumb: string }
> = {
  en: {
    title: "About EasyResume - Free Open-Source Resume Builder",
    description:
      "Learn how EasyResume works: free, no-signup, privacy-first online resume builder with 9 ATS-friendly templates, local PDF export, and open-source code.",
    keywords: [
      "About EasyResume",
      "EasyResume GitHub",
      "open source resume builder",
      "privacy first CV builder",
    ],
    crumb: "About",
  },
  zh: {
    title: "关于 EasyResume 简历制作专家 - 免费开源在线简历工具",
    description:
      "了解 EasyResume 简历制作专家的产品理念、本地优先隐私架构、开源仓库地址与求职指南维护原则。免登录、无水印、9 套 ATS 友好模板免费使用。",
    keywords: [
      "关于 EasyResume",
      "EasyResume 开源仓库",
      "免费开源简历工具",
      "本地优先隐私简历制作",
    ],
    crumb: "关于我们",
  },
};

export const Route = createFileRoute("/$locale/about")({
  head: ({ params }) => {
    const locale = resolveSeoLocale(params.locale);
    const meta = ABOUT_SEO[locale];
    const isEn = locale === "en";

    return buildSeoHead({
      locale,
      pathSuffix: "/about",
      title: meta.title,
      description: meta.description,
      keywords: meta.keywords,
      jsonLd: [
        buildBreadcrumbJsonLd([
          { name: isEn ? "Home" : "首页", path: `/${locale}` },
          { name: meta.crumb, path: `/${locale}/about` },
        ]),
        buildOrganizationJsonLd(locale),
      ],
    });
  },
  component: AboutRoute,
});

function AboutRoute() {
  const { locale } = Route.useParams();
  return <AboutPage locale={resolveSeoLocale(locale)} />;
}
