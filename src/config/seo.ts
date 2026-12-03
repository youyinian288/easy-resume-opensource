import { BRAND, GITHUB_REPO_URL, SITE_CONTACT_EMAIL, brandName } from "@/config/brand";
import { defaultLocale, locales, type Locale } from "@/i18n/localeConfig";
import type { SeoFaqItem } from "./seo-catalog";

export const SEO_BASE_URL = BRAND.siteUrl.replace(/\/+$/, "");

export function getDefaultOgImagePath(locale: Locale): string {
  return locale === "en" ? "/og-image-en.png" : "/og-image-zh.png";
}

export function getDefaultOgImageUrl(locale: Locale): string {
  return buildAbsoluteUrl(getDefaultOgImagePath(locale));
}

export function resolveSeoLocale(rawLocale: string): Locale {
  if (locales.includes(rawLocale as Locale)) {
    return rawLocale as Locale;
  }
  return defaultLocale;
}

export function buildAbsoluteUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${SEO_BASE_URL}${normalized}`;
}

export interface PageSeoInput {
  locale: Locale;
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
   * Defaults to every locale; pass ["en"] for English-only keyword pages so we
   * never advertise a translation that does not exist.
   */
  alternateLocales?: Locale[];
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

  const cleanSuffix = pathSuffix ? (pathSuffix.startsWith("/") ? pathSuffix : `/${pathSuffix}`) : "";
  const publishedLocales =
    alternateLocales && alternateLocales.length > 0 ? alternateLocales : locales;
  const canonical = buildAbsoluteUrl(`/${locale}${cleanSuffix}`);
  const xDefaultLocale = publishedLocales.includes("en") ? "en" : publishedLocales[0];
  const imageUrl = imagePath
    ? buildAbsoluteUrl(imagePath)
    : getDefaultOgImageUrl(locale);
  const localeTag = locale === "en" ? "en_US" : "zh_CN";
  const alternateLocaleTags = publishedLocales
    .filter((item) => item !== locale)
    .map((item) => (item === "en" ? "en_US" : "zh_CN"));
  const siteName = brandName(locale);

  const meta: Array<Record<string, string>> = [
    { title },
    { name: "description", content: description },
    { name: "robots", content: "index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1" },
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
      hrefLang: item,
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
  return GITHUB_REPO_URL ? [GITHUB_REPO_URL] : [];
}

export function getOrganizationId(locale: Locale): string {
  return buildAbsoluteUrl(`/${locale}#organization`);
}

export function buildOrganizationJsonLd(locale: Locale) {
  const sameAs = getOrganizationSameAs();
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": getOrganizationId(locale),
    name: brandName(locale),
    alternateName:
      locale === "en"
        ? ["EasyResume", brandName("zh")]
        : ["EasyResume", brandName("en")],
    url: buildAbsoluteUrl(`/${locale}`),
    logo: {
      "@type": "ImageObject",
      url: buildAbsoluteUrl("/icon-192.png"),
    },
    ...(sameAs.length > 0 ? { sameAs } : {}),
    ...(SITE_CONTACT_EMAIL ? { email: SITE_CONTACT_EMAIL } : {}),
  };
}

export function buildWebSiteJsonLd(locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: brandName(locale),
    alternateName: "EasyResume",
    url: buildAbsoluteUrl(`/${locale}`),
    inLanguage: locale === "en" ? "en" : "zh-CN",
    publisher: {
      "@id": getOrganizationId(locale),
    },
  };
}

export function buildSoftwareAppJsonLd(locale: Locale, description: string) {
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
    inLanguage: ["zh-CN", "en"],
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
      priceCurrency: locale === "en" ? "USD" : "CNY",
    },
    featureList:
      locale === "en"
        ? [
            "Free online resume builder with no sign-up required",
            "9 professional resume templates with live A4 preview",
            "Watermark-free local PDF, PNG, Markdown, and JSON export",
            "AI resume polish, grammar checker, and PDF/Markdown import",
            "Privacy-first local browser storage with optional folder sync",
          ]
        : [
            "完全免费、免登录在线简历制作工具",
            "9 套专业简历模板实时 A4 预览与一键切换",
            "无水印本地矢量 PDF、PNG 长图、Markdown 与 JSON 导出",
            "AI 简历润色、全文语法检查与 PDF / Markdown 智能导入",
            "本地优先隐私存储，支持绑定本机文件夹备份",
          ],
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
  locale: Locale;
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
    inLanguage: input.locale === "en" ? "en" : "zh-CN",
    datePublished: input.updatedAt,
    dateModified: input.updatedAt,
    mainEntityOfPage: buildAbsoluteUrl(input.path),
    image: getDefaultOgImageUrl(input.locale),
    author: {
      "@type": "Organization",
      "@id": orgId,
      name: brandName(input.locale),
      url: buildAbsoluteUrl(`/${input.locale}/about`),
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
