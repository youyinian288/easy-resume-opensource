import { notFound } from "@tanstack/react-router";
import type { AlternativePageConfig, GrowthLandingPageConfig } from "./seo-growth-pages";
import {
  buildFaqJsonLd,
  buildSeoHead,
} from "@/config/seo";
import { getPublishedLocalesForSuffix } from "@/config/seo-route-map";

// SSR serializes only the matched page. Client navigation loads the catalog on demand.
export async function loadGrowthPage(locale: string, slug: string) {
  const { findGrowthPage } = await import("./seo-growth-pages");
  const page = findGrowthPage(locale, slug);
  if (!page || page.routePath !== `/${locale}/${slug}`) throw notFound();
  return page;
}

export function buildGrowthHead(page: GrowthLandingPageConfig) {
  const pathSuffix = page.routePath.replace(new RegExp(`^/${page.locale}`), "");
  return buildSeoHead({
    locale: page.locale,
    pathSuffix,
    alternateLocales: getPublishedLocalesForSuffix(pathSuffix),
    title: page.seoTitle,
    description: page.seoDescription,
    keywords: page.keywords,
    ogType: pathSuffix.startsWith("/guides/") ? "article" : "website",
    jsonLd: [buildFaqJsonLd(page.faqs)],
  });
}

export function buildAlternativeHead(page: AlternativePageConfig) {
  const pathSuffix = `/alternatives/${page.slug}`;
  return buildSeoHead({
    locale: page.locale,
    pathSuffix,
    alternateLocales: getPublishedLocalesForSuffix(pathSuffix),
    title: page.seoTitle,
    description: page.seoDescription,
    keywords: [
      `${page.competitorName.toLowerCase()} alternative`,
      `free ${page.competitorName.toLowerCase()} alternative`,
    ],
    ogType: "article",
    jsonLd: [buildFaqJsonLd(page.faqs)],
  });
}
