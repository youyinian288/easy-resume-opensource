import {
  BRAND,
  GITHUB_REPO_URL,
  HAS_IOS_APP_STORE,
  IOS_APP_STORE_URL,
  SITE_CONTACT_EMAIL,
  brandName,
} from "@/config/brand";
import {
  getPublishedLocalesForSuffix,
  resolvePublicLink,
} from "@/config/seo-route-map";
import {
  defaultLocale,
  publicLocales,
  type PublicLocale,
} from "@/i18n/config";
import type { SeoFaqItem } from "./seo-catalog";

export const SEO_BASE_URL = BRAND.siteUrl.replace(/\/+$/, "");

const OG_LOCALE_TAG: Record<PublicLocale, string> = {
  zh: "zh_CN",
  "zh-hant": "zh_TW",
  en: "en_US",
  ja: "ja_JP",
  de: "de_DE",
  fr: "fr_FR",
};

const SCHEMA_LANGUAGE_TAG: Record<PublicLocale, string> = {
  zh: "zh-CN",
  "zh-hant": "zh-Hant",
  en: "en",
  ja: "ja",
  de: "de",
  fr: "fr",
};

const HREFLANG_TAG: Record<PublicLocale, string> = {
  zh: "zh-Hans",
  "zh-hant": "zh-Hant",
  en: "en",
  ja: "ja",
  de: "de",
  fr: "fr",
};

export function toHrefLang(locale: PublicLocale): string {
  return HREFLANG_TAG[locale];
}

export function getDefaultOgImagePath(locale: PublicLocale): string {
  return `/og-image-${locale}.png`;
}

export function getDefaultOgImageUrl(locale: PublicLocale): string {
  return buildAbsoluteUrl(getDefaultOgImagePath(locale));
}

export function resolveSeoLocale(rawLocale: string): PublicLocale {
  if (publicLocales.includes(rawLocale as PublicLocale)) {
    return rawLocale as PublicLocale;
  }
  return defaultLocale;
}

export function buildAbsoluteUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${SEO_BASE_URL}${normalized}`;
}

export interface PageSeoInput {
  locale: PublicLocale;
  /** Locale-less suffix, e.g. "" for homepage, "/templates", "/templates/classic" */
  pathSuffix: string;
  title: string;
  description: string;
  keywords?: string[];
  ogType?: "website" | "article";
  imagePath?: string;
  jsonLd?: Record<string, unknown>[];
  /**
   * Locales where this page is actually published, used for hreflang.
   * Defaults to the locales listed in `seo-routes.json` for `pathSuffix`.
   */
  alternateLocales?: PublicLocale[];
}

export function buildSeoHead(input: PageSeoInput) {
  const {
    locale,
    pathSuffix,
    title,
    description,
    keywords = [],
    ogType = "website",
    imagePath,
    jsonLd = [],
    alternateLocales,
  } = input;

  const cleanSuffix = pathSuffix
    ? pathSuffix.startsWith("/")
      ? pathSuffix
      : `/${pathSuffix}`
    : "";
  const publishedLocales =
    alternateLocales && alternateLocales.length > 0
      ? alternateLocales
      : getPublishedLocalesForSuffix(cleanSuffix);
  const canonical = buildAbsoluteUrl(`/${locale}${cleanSuffix}`);
  const xDefaultLocale = publishedLocales.includes("en")
    ? "en"
    : publishedLocales[0];
  const imageUrl = imagePath
    ? buildAbsoluteUrl(imagePath)
    : getDefaultOgImageUrl(locale);
  const localeTag = OG_LOCALE_TAG[locale];
  const alternateLocaleTags = publishedLocales
    .filter((item) => item !== locale)
    .map((item) => OG_LOCALE_TAG[item]);
  const siteName = brandName(locale);

  const meta: Array<Record<string, string>> = [
    { title },
    { name: "description", content: description },
    {
      name: "robots",
      content:
        "index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1",
    },
    { property: "og:type", content: ogType },
    { property: "og:site_name", content: siteName },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:locale", content: localeTag },
    ...alternateLocaleTags.map((tag) => ({
      property: "og:locale:alternate",
      content: tag,
    })),
    { property: "og:url", content: canonical },
    { property: "og:image", content: imageUrl },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: imageUrl },
  ];

  if (keywords.length > 0) {
    meta.push({ name: "keywords", content: keywords.join(", ") });
  }

  const links = [
    { rel: "canonical", href: canonical },
    ...publishedLocales.map((item) => ({
      rel: "alternate",
      hrefLang: toHrefLang(item),
      href: buildAbsoluteUrl(`/${item}${cleanSuffix}`),
    })),
    {
      rel: "alternate",
      hrefLang: "x-default",
      href: buildAbsoluteUrl(`/${xDefaultLocale}${cleanSuffix}`),
    },
  ];

  const scripts = jsonLd.map((schema) => ({
    type: "application/ld+json",
    children: JSON.stringify(schema).replace(/</g, "\\u003c"),
  }));

  return { meta, links, scripts };
}

export function getOrganizationSameAs(): string[] {
  return [GITHUB_REPO_URL, IOS_APP_STORE_URL].filter(Boolean);
}

export function getOrganizationId(locale: PublicLocale): string {
  return buildAbsoluteUrl(`/${locale}#organization`);
}

export function buildOrganizationJsonLd(locale: PublicLocale) {
  const sameAs = getOrganizationSameAs();
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": getOrganizationId(locale),
    name: brandName(locale),
    alternateName: [
      "EasyResume",
      brandName("zh"),
      brandName("zh-hant"),
      brandName("en"),
      brandName("ja"),
      brandName("de"),
      brandName("fr"),
    ].filter((name, index, arr) => name !== brandName(locale) && arr.indexOf(name) === index),
    url: buildAbsoluteUrl(`/${locale}`),
    logo: {
      "@type": "ImageObject",
      url: buildAbsoluteUrl("/icon-192.png"),
    },
    ...(sameAs.length > 0 ? { sameAs } : {}),
    ...(SITE_CONTACT_EMAIL ? { email: SITE_CONTACT_EMAIL } : {}),
  };
}

export function buildWebSiteJsonLd(locale: PublicLocale) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: brandName(locale),
    alternateName: "EasyResume",
    url: buildAbsoluteUrl(`/${locale}`),
    inLanguage: SCHEMA_LANGUAGE_TAG[locale],
    publisher: {
      "@id": getOrganizationId(locale),
    },
  };
}

const SOFTWARE_FEATURE_LIST: Record<PublicLocale, string[]> = {
  zh: [
    "免费、免登录在线简历制作工具",
    "17 套通用 ATS 与日/德/法地区合规模板实时 A4 预览",
    "无水印本地矢量 PDF、投递套包、PNG 长图、Markdown 与 JSON 导出",
    "DeepSeek AI 逐段润色与翻译（Pro 会员享 20 次双端共享额度）",
    "本地优先隐私存储，支持本机文件夹备份、Web/iOS JSON 互通与可选 Apple 云同步",
    "原生支持 MCP Server（/mcp）、Agent Skill（SKILL.md）、A2A 与浏览器 WebMCP 接入",
  ],
  "zh-hant": [
    "免費、免登入線上履歷製作工具",
    "17 套通用 ATS 與日/德/法地區合規範本即時 A4 預覽",
    "無浮水印本機向量 PDF、投遞套包、PNG 長圖、Markdown 與 JSON 匯出",
    "DeepSeek AI 逐段潤飾與翻譯（Pro 會員享 20 次雙端共享額度）",
    "本機優先隱私儲存，支援本機資料夾備份、Web/iOS JSON 互通與可選 Apple 雲端同步",
    "原生支援 MCP Server（/mcp）、Agent Skill（SKILL.md）、A2A 與瀏覽器 WebMCP 整合",
  ],
  en: [
    "Free online resume builder with no sign-up required",
    "17 general ATS and Japan/Germany/France compliance templates with live A4 preview",
    "Watermark-free local PDF, application packet PDF, PNG, Markdown, and JSON export",
    "Built-in DeepSeek AI bullet polish and translation (20 shared Pro cloud credits)",
    "Privacy-first local storage with JSON interop and optional Sign in with Apple Web/iOS sync",
    "Stateless MCP Server (/mcp), Agent Skill (SKILL.md), A2A Agent Card, and browser WebMCP support",
  ],
  ja: [
    "登録不要・無料で使えるオンライン履歴書・職務経歴書メーカー",
    "日本JIS規格履歴書・職務経歴書を含む17種類のATS・地域準拠テンプレート",
    "透かしなしのローカルPDF・応募書類一式PDF・PNG・JSON書き出し",
    "DeepSeek AIによる職務経歴ブラッシュアップ（Pro共有クラウドクレジット20回付き）",
    "ブラウザ内ローカル保存を基本に、iOS版とのJSON連携およびAppleログイン同期に対応",
    "認証不要 MCP Server（/mcp）・Agent Skill（SKILL.md）・A2A・ブラウザ WebMCP 連携対応",
  ],
  de: [
    "Kostenloser Online-Lebenslauf-Editor ohne Anmeldung",
    "17 Vorlagen inkl. tabellarischem DACH-Lebenslauf & DIN 5008 Anschreiben",
    "Wasserzeichenfreier PDF-Export & komplette Bewerbungsmappe mit Zeugnissen",
    "DeepSeek KI-Formulierungshilfe (20 geteilte Pro-Cloud-Credits inklusive)",
    "Lokale Speicherung im Browser mit JSON-Export und optionalem Apple-Cloud-Sync",
    "Stateless MCP Server (/mcp), Agent Skill (SKILL.md), A2A Agent Card & WebMCP-Integration",
  ],
  fr: [
    "Créateur de CV en ligne gratuit sans inscription",
    "17 modèles dont CV français, lettre de motivation et formats internationaux",
    "Export PDF local sans filigrane et dossier de candidature complet",
    "Amélioration des réalisations par IA DeepSeek (20 crédits cloud Pro partagés)",
    "Stockage local prioritaire avec export JSON et synchronisation Apple Web/iOS optionnelle",
    "Serveur MCP sans authentification (/mcp), Agent Skill (SKILL.md), A2A et WebMCP navigateur",
  ],
};

export function buildSoftwareAppJsonLd(locale: PublicLocale, description: string) {
  const sameAs = getOrganizationSameAs();
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: brandName(locale),
    alternateName: "EasyResume",
    url: buildAbsoluteUrl(`/${locale}`),
    applicationCategory: "BusinessApplication",
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript. Modern desktop or mobile browser.",
    inLanguage: ["zh-CN", "zh-Hant", "en", "ja", "de", "fr"],
    description,
    screenshot: getDefaultOgImageUrl(locale),
    isAccessibleForFree: true,
    publisher: {
      "@id": getOrganizationId(locale),
    },
    ...(sameAs.length > 0 ? { sameAs } : {}),
    ...(GITHUB_REPO_URL ? { codeRepository: GITHUB_REPO_URL } : {}),
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: locale === "zh" ? "CNY" : locale === "zh-hant" ? "TWD" : locale === "ja" ? "JPY" : locale === "de" || locale === "fr" ? "EUR" : "USD",
    },
    potentialAction: [
      {
        "@type": "CreateAction",
        name: locale.startsWith("zh")
          ? "免费在线制作简历"
          : locale === "ja"
            ? "無料で履歴書を作成"
            : locale === "de"
              ? "Kostenlosen Lebenslauf erstellen"
              : locale === "fr"
                ? "Créer un CV gratuit"
                : "Create a Free ATS Resume",
        target: {
          "@type": "EntryPoint",
          urlTemplate: buildAbsoluteUrl(`/${locale}/templates`),
          actionPlatform: [
            "http://schema.org/DesktopWebPlatform",
            "http://schema.org/MobileWebPlatform",
          ],
        },
      },
    ],
    featureList: SOFTWARE_FEATURE_LIST[locale],
  };
}

export function buildMobileAppJsonLd(locale: PublicLocale, description: string) {
  if (!HAS_IOS_APP_STORE) return null;
  return {
    "@context": "https://schema.org",
    "@type": "MobileApplication",
    name: brandName(locale),
    alternateName: "EasyResume",
    operatingSystem: "iOS",
    applicationCategory: "BusinessApplication",
    url: IOS_APP_STORE_URL,
    installUrl: IOS_APP_STORE_URL,
    downloadUrl: IOS_APP_STORE_URL,
    inLanguage: ["zh-Hans", "zh-Hant", "en", "ja", "de", "fr"],
    description,
    screenshot: getDefaultOgImageUrl(locale),
    isAccessibleForFree: true,
    publisher: {
      "@id": getOrganizationId(locale),
    },
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency:
        locale === "zh"
          ? "CNY"
          : locale === "zh-hant"
            ? "TWD"
            : locale === "ja"
              ? "JPY"
              : locale === "de" || locale === "fr"
                ? "EUR"
                : "USD",
    },
  };
}

export function buildFaqJsonLd(items: SeoFaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>,
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: buildAbsoluteUrl(item.path),
    })),
  };
}

export function buildItemListJsonLd(
  name: string,
  items: Array<{ name: string; path: string; imagePath?: string }>,
) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      url: buildAbsoluteUrl(item.path),
      ...(item.imagePath ? { image: buildAbsoluteUrl(item.imagePath) } : {}),
    })),
  };
}

export function buildArticleJsonLd(input: {
  locale: PublicLocale;
  title: string;
  description: string;
  path: string;
  updatedAt: string;
}) {
  const sameAs = getOrganizationSameAs();
  const orgId = getOrganizationId(input.locale);
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: input.title,
    description: input.description,
    inLanguage: SCHEMA_LANGUAGE_TAG[input.locale],
    datePublished: input.updatedAt,
    dateModified: input.updatedAt,
    mainEntityOfPage: buildAbsoluteUrl(input.path),
    image: getDefaultOgImageUrl(input.locale),
    author: {
      "@type": "Organization",
      "@id": orgId,
      name: brandName(input.locale),
      url: buildAbsoluteUrl(resolvePublicLink(input.locale, "/about")),
      ...(sameAs.length > 0 ? { sameAs } : {}),
    },
    publisher: {
      "@type": "Organization",
      "@id": orgId,
      name: brandName(input.locale),
      url: buildAbsoluteUrl(`/${input.locale}`),
      logo: {
        "@type": "ImageObject",
        url: buildAbsoluteUrl("/icon-192.png"),
      },
      ...(sameAs.length > 0 ? { sameAs } : {}),
    },
  };
}
