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
import { toSeoCoreLocale, type PublicLocale, type SeoCoreLocale } from "@/i18n/config";
import { TemplatesHubView } from "@/components/home/SeoPages";

const TEMPLATES_HUB_META: Record<
  SeoCoreLocale | "zh-hant" | "fr" | "de",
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
    title: "17 free resume templates (ATS, JIS, DIN, FR) | EasyResume",
    description:
      "Browse 17 free resume templates: 11 general ATS layouts plus Japan JIS Rirekisho, German DIN Lebenslauf & French CV. Export watermark-free PDFs locally.",
    keywords: [
      "free resume templates",
      "ATS resume templates PDF",
      "japanese rirekisho template",
      "german lebenslauf template",
      "french cv template",
    ],
    homeCrumb: "Home",
    crumb: "Resume Templates",
    listName: "Free Resume Templates",
  },
  zh: {
    title: "免费简历模板库：17 套 ATS 与日/德/法合规模板无水印 PDF | EasyResume",
    description:
      "精选 17 套免费在线简历模板，覆盖通用 ATS 单双栏、日本 JIS 履历书、德国 DIN 履历求职信与法国 CV。免登录无水印导出高清 PDF 与投递套包。",
    keywords: [
      "免费简历模板",
      "日本履历书模板",
      "德国简历Lebenslauf模板",
      "法国CV模板",
      "无水印PDF简历模板",
    ],
    homeCrumb: "首页",
    crumb: "简历模板",
    listName: "免费在线简历模板列表",
  },
  "zh-hant": {
    title: "免費履歷範本庫：17 套 ATS 與日/德/法合規無浮水印 PDF | EasyResume",
    description:
      "精選 17 套免費線上履歷範本，涵蓋通用 ATS 單雙欄、日本 JIS 履歷書、德國 DIN 履歷求職信與法國 CV。免登入無浮水印匯出高解析 PDF 與投遞套包。",
    keywords: [
      "免費履歷範本",
      "日本履歷書範本",
      "德國履歷Lebenslauf範本",
      "法國CV範本",
      "無浮水印PDF履歷範本",
    ],
    homeCrumb: "首頁",
    crumb: "履歷範本",
    listName: "免費線上履歷範本列表",
  },
  ja: {
    title: "無料履歴書・職務経歴書テンプレート 17 選 (JIS・ATS) | EasyResume",
    description:
      "日本 JIS 規格履歴書・職務経歴書から欧米 ATS・ドイツ DIN・フランス CV まで 17 種類の無料テンプレートを比較。登録不要で透かしなし PDF を書き出せます。",
    keywords: [
      "履歴書 テンプレート 無料",
      "JIS 履歴書 PDF",
      "職務経歴書 テンプレート 無料",
      "英文履歴書 ATS テンプレート",
      "登録不要 履歴書 作成",
    ],
    homeCrumb: "ホーム",
    crumb: "テンプレート一覧",
    listName: "無料履歴書・職務経歴書テンプレート一覧",
  },
  fr: {
    title: "17 modèles de CV gratuits (ATS, FR, DIN) | EasyResume",
    description:
      "Parcourez 17 modèles de CV gratuits : 11 mises en page ATS, CV français, lettre de motivation, Lebenslauf DIN et JIS. Export PDF sans filigrane.",
    keywords: [
      "modèle CV gratuit PDF",
      "modèle CV français moderne",
      "lettre de motivation modèle",
      "CV compatible ATS",
    ],
    homeCrumb: "Accueil",
    crumb: "Modèles de CV",
    listName: "Modèles de CV gratuits",
  },
  de: {
    title: "17 Lebenslauf-Vorlagen kostenlos (DIN, ATS) | EasyResume",
    description:
      "17 kostenlose Vorlagen: 11 ATS-Designs, Lebenslauf (DACH), DIN-5008-Anschreiben, CV français und JIS Rirekisho. Lokaler PDF-Export ohne Wasserzeichen.",
    keywords: [
      "Lebenslauf Vorlage kostenlos PDF",
      "tabellarischer Lebenslauf DACH",
      "DIN 5008 Anschreiben Vorlage",
      "ATS Lebenslauf Vorlage",
    ],
    homeCrumb: "Startseite",
    crumb: "Vorlagen",
    listName: "Kostenlose Lebenslauf-Vorlagen",
  },
};

function resolveHubMetaKey(
  locale: PublicLocale,
): SeoCoreLocale | "zh-hant" | "fr" | "de" {
  if (locale === "zh-hant" || locale === "fr" || locale === "de") return locale;
  return toSeoCoreLocale(locale);
}

export const Route = createFileRoute("/$locale/templates/")({
  loader: async ({ params }) => {
    if (!isSuffixPublishedInLocale("/templates", params.locale)) {
      throw notFound();
    }
    await ensureSeoCatalog();
  },
  notFoundComponent: RootNotFound,
  head: ({ params }) => {
    const publicLocale = resolveSeoLocale(params.locale);
    const metaKey = resolveHubMetaKey(publicLocale);
    const coreLocale = toSeoCoreLocale(publicLocale);
    const meta = TEMPLATES_HUB_META[metaKey];
    const imageLocale = coreLocale === "zh" ? "zh" : "en";
    const resolveItemPath = (id: string) =>
      isSuffixPublishedInLocale(`/templates/${id}`, publicLocale)
        ? `/${publicLocale}/templates/${id}`
        : `/${coreLocale}/templates/${id}`;

    return buildSeoHead({
      locale: publicLocale,
      pathSuffix: "/templates",
      title: meta.title,
      description: meta.description,
      keywords: meta.keywords,
      jsonLd: [
        buildBreadcrumbJsonLd([
          { name: meta.homeCrumb, path: `/${publicLocale}` },
          {
            name: meta.crumb,
            path: `/${publicLocale}/templates`,
          },
        ]),
        buildItemListJsonLd(
          meta.listName,
          (getCachedSeoCatalog()?.TEMPLATE_SEO_CATALOG ?? []).map((item) => ({
            name:
              item.locales[publicLocale]?.name ??
              item.locales[coreLocale]?.name ??
              item.locales.en.name,
            path: resolveItemPath(item.id),
            imagePath: `/landing/${imageLocale}-${item.id}.webp`,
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
