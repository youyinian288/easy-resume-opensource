import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { BRAND } from "../src/config/brand";
import { publicLocales } from "../src/i18n/config";
import {
  FEATURE_SEO_CATALOG,
  GUIDE_SEO_CATALOG,
  TEMPLATE_SEO_CATALOG,
} from "../src/config/seo-catalog";
import { SOLUTION_SEO_CATALOG } from "../src/config/seo-solutions";
import {
  FOOTER_FEATURES,
  FOOTER_GUIDES,
  FOOTER_SOLUTIONS,
  FOOTER_TEMPLATES,
} from "../src/config/seo-nav";

test("FOOTER_TEMPLATES stays in sync with TEMPLATE_SEO_CATALOG", () => {
  const expected = TEMPLATE_SEO_CATALOG.map((item) => ({
    id: item.id,
    region: item.region,
    locales: Object.fromEntries(
      Object.entries(item.locales).map(([loc, val]) => [loc, { name: val.name }]),
    ),
  }));
  assert.deepEqual(FOOTER_TEMPLATES, expected);
});

test("FOOTER_FEATURES stays in sync with FEATURE_SEO_CATALOG", () => {
  const expected = FEATURE_SEO_CATALOG.map((item) => ({
    slug: item.slug,
    locales: Object.fromEntries(
      Object.entries(item.locales).map(([loc, val]) => [loc, { title: val.title }]),
    ),
  }));
  assert.deepEqual(FOOTER_FEATURES, expected);
});

test("FOOTER_GUIDES stays in sync with GUIDE_SEO_CATALOG", () => {
  const expected = GUIDE_SEO_CATALOG.map((item) => ({
    slug: item.slug,
    locales: Object.fromEntries(
      Object.entries(item.locales).map(([loc, val]) => [loc, { title: val.title }]),
    ),
  }));
  assert.deepEqual(FOOTER_GUIDES, expected);
});

test("FOOTER_SOLUTIONS stays in sync with SOLUTION_SEO_CATALOG", () => {
  const expected = SOLUTION_SEO_CATALOG.map((item) => ({
    slug: item.slug,
    locales: item.locales,
    navLabels: Object.fromEntries(
      Object.entries(item.content).map(([loc, val]) => [loc, val.navLabel]),
    ),
  }));
  assert.deepEqual(FOOTER_SOLUTIONS, expected);
});

test("BRAND.name stays in sync with common.title in all locale bundles", () => {
  for (const locale of publicLocales) {
    const raw = readFileSync(
      resolve(process.cwd(), `src/i18n/locales/${locale}.json`),
      "utf8",
    );
    const messages = JSON.parse(raw) as { common: { title: string } };
    assert.equal(BRAND.name[locale], messages.common.title);
  }
});
