import { createFileRoute } from "@tanstack/react-router";
import LandingPage from "@/features/landing/LandingScreen";
import { type Locale } from "@/i18n/localeConfig";
import zhMessages from "@/i18n/locales/zh.json";
import enMessages from "@/i18n/locales/en.json";
import {
  buildFaqJsonLd,
  buildOrganizationJsonLd,
  buildSeoHead,
  buildSoftwareAppJsonLd,
  buildWebSiteJsonLd,
  resolveSeoLocale,
} from "@/config/seo";

const HOME_KEYWORDS: Record<Locale, string[]> = {
  zh: [
    "EasyResume 简历制作专家",
    "免费在线简历制作",
    "免费简历模板下载",
    "无水印PDF简历",
    "免登录简历网站",
    "AI简历润色",
    "Markdown转简历",
    "PDF简历导入",
  ],
  en: [
    "EasyResume - CV Builder",
    "free online resume builder",
    "no sign up resume maker",
    "ATS friendly resume templates",
    "watermark free PDF resume",
    "AI resume polish",
    "markdown to resume PDF",
  ],
};

export const Route = createFileRoute("/$locale/")({
  head: ({ params }) => {
    const locale = resolveSeoLocale(params.locale);
    const messages = locale === "en" ? enMessages : zhMessages;
    const title = messages.home.seo.title;
    const description = messages.home.seo.description;
    const faqItems = messages.home.faq.items as {
      question: string;
      answer: string;
    }[];

    return buildSeoHead({
      locale,
      pathSuffix: "",
      title,
      description,
      keywords: HOME_KEYWORDS[locale],
      jsonLd: [
        buildOrganizationJsonLd(locale),
        buildWebSiteJsonLd(locale),
        buildSoftwareAppJsonLd(locale, description),
        buildFaqJsonLd(faqItems),
      ],
    });
  },
  component: LocaleLandingPage,
});

function LocaleLandingPage() {
  return <LandingPage />;
}
