import { createFileRoute } from "@tanstack/react-router";
import LandingPage from "@/app/(public)/[locale]/page";
import { type PublicLocale } from "@/i18n/config";
import {
  ensureLocaleWithFallback,
  getCachedLocaleMessages,
} from "@/i18n/messages";
import {
  buildFaqJsonLd,
  buildMobileAppJsonLd,
  buildOrganizationJsonLd,
  buildSeoHead,
  buildSoftwareAppJsonLd,
  buildWebSiteJsonLd,
  resolveSeoLocale,
} from "@/config/seo";
import { getPublishedLocalesForSuffix } from "@/config/seo-route-map";

const HOME_KEYWORDS: Record<PublicLocale, string[]> = {
  zh: [
    "免登录无水印简历网站",
    "不收费的ATS简历制作",
    "日本JIS履历书模板PDF",
    "德国DIN5008求职信与Lebenslauf",
    "法国CV与动机信模板",
    "浏览器本地离线简历编辑器",
    "Web与iOS买断制简历同步",
    "DeepSeek AI简历润色",
  ],
  "zh-hant": [
    "免登入無浮水印履歷產生器",
    "台灣外商英文ATS履歷範本",
    "香港見工英文CV範本PDF",
    "日文JIS履歷表和曆範本",
    "本機離線免費履歷製作",
    "一次買斷無訂閱履歷同步",
    "DeepSeek AI履歷潤飾",
  ],
  en: [
    "free resume builder without paywall",
    "no sign up watermark free resume PDF",
    "offline local first resume builder",
    "ATS single column resume builder",
    "Japanese Rirekisho template PDF",
    "German Lebenslauf DIN 5008 builder",
    "French CV Alternance template PDF",
    "iOS and web synced resume JSON",
  ],
  ja: [
    "履歴書 作成 無料 登録不要 透かしなし",
    "JIS 履歴書 和暦 ふりがな PDF",
    "職務経歴書 テンプレート 登録不要 PDF",
    "履歴書 コンビニ印刷 対応 PDF",
    "履歴書 買い切り サブスクなし iPhone 同期",
  ],
  de: [
    "Lebenslauf kostenlos ohne Anmeldung ohne Abo",
    "Bewerbungsmappe mit Zeugnissen als ein PDF",
    "DIN 5008 Anschreiben Vorlage kostenlos PDF",
    "Ausbildung Werkstudent Lebenslauf Vorlage",
    "Tabellarischer Lebenslauf offline lokal PDF",
  ],
  fr: [
    "créer un CV gratuit sans inscription ni filigrane",
    "modèle CV Alternance gratuit PDF sans abonnement",
    "fusionner CV lettre de motivation diplômes PDF",
    "dossier de candidature PDF gratuit",
    "CV reconversion et stage sans compte",
  ],
};

export const Route = createFileRoute("/$locale/")({
  loader: async ({ params }) => {
    await ensureLocaleWithFallback(resolveSeoLocale(params.locale));
  },
  head: ({ params }) => {
    const locale = resolveSeoLocale(params.locale);
    const messages = (getCachedLocaleMessages(locale) ??
      getCachedLocaleMessages("en")) as any;
    const title = messages?.home?.seo?.title ?? "";
    const description = messages?.home?.seo?.description ?? "";
    const faqItems = (messages?.home?.faq?.items ?? []) as {
      question: string;
      answer: string;
    }[];

    return buildSeoHead({
      locale,
      pathSuffix: "",
      alternateLocales: getPublishedLocalesForSuffix(""),
      title,
      description,
      keywords: HOME_KEYWORDS[locale],
      jsonLd: [
        buildOrganizationJsonLd(locale),
        buildWebSiteJsonLd(locale),
        buildSoftwareAppJsonLd(locale, description),
        ...(buildMobileAppJsonLd(locale, description)
          ? [buildMobileAppJsonLd(locale, description)!]
          : []),
        buildFaqJsonLd(faqItems),
      ],
    });
  },
  component: LocaleLandingPage,
});

function LocaleLandingPage() {
  return <LandingPage />;
}
