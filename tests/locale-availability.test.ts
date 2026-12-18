import assert from "node:assert/strict";
import test from "node:test";
import { getAvailableLocales, isLocaleAvailable } from "../src/i18n/locale-availability";

// Regression guard for the language switcher: English-only solution pages must
// not offer other locales, because their route loader calls notFound().
test("english-only solution pages expose en only", () => {
  for (const pathname of ["/en/resume-builder", "/en/cv-maker", "/en/resume-builder/"]) {
    assert.deepEqual(getAvailableLocales(pathname), ["en"], pathname);
    assert.equal(isLocaleAvailable(pathname, "zh"), false, pathname);
    assert.equal(isLocaleAvailable(pathname, "en"), true, pathname);
  }
});

test("6-locale home and regional pages match seo-routes.json", () => {
  for (const pathname of ["/en", "/zh", "/zh-hant", "/ja", "/de", "/fr", "/", "/app/dashboard/resumes"]) {
    assert.deepEqual(getAvailableLocales(pathname), ["zh", "zh-hant", "en", "ja", "de", "fr"], pathname);
    assert.equal(isLocaleAvailable(pathname, "zh"), true, pathname);
    assert.equal(isLocaleAvailable(pathname, "zh-hant"), true, pathname);
    assert.equal(isLocaleAvailable(pathname, "ja"), true, pathname);
  }

  assert.deepEqual(getAvailableLocales("/en/templates/jp-rirekisho"), ["zh", "zh-hant", "en", "ja"]);
  assert.deepEqual(getAvailableLocales("/de/templates/de-lebenslauf"), ["zh", "en", "ja", "de"]);
  assert.deepEqual(getAvailableLocales("/fr/templates/fr-cv"), ["zh", "en", "ja", "fr"]);
  assert.deepEqual(
    getAvailableLocales("/en/features/regional-application-packet"),
    ["zh", "en", "ja", "de", "fr"],
  );
  assert.deepEqual(
    getAvailableLocales("/en/features/free-no-login-resume"),
    ["zh", "zh-hant", "en", "ja", "de", "fr"],
  );
  assert.deepEqual(getAvailableLocales("/en/features/ios-web-sync"), ["zh", "en", "ja"]);
  assert.deepEqual(getAvailableLocales("/en/templates/classic"), ["zh", "zh-hant", "en", "ja"]);
  assert.deepEqual(getAvailableLocales("/zh/guides/ats-resume-guide"), ["zh", "zh-hant", "en", "ja"]);
});

test("core SEO pages expose zh, en, and ja locales", () => {
  for (const pathname of [
    "/zh/about",
    "/en/about",
    "/ja/about",
    "/en/student-resume",
    "/ja/student-resume",
    "/en/examples",
    "/ja/examples",
  ]) {
    assert.deepEqual(getAvailableLocales(pathname), ["zh", "en", "ja"], pathname);
    assert.equal(isLocaleAvailable(pathname, "zh"), true, pathname);
    assert.equal(isLocaleAvailable(pathname, "en"), true, pathname);
    assert.equal(isLocaleAvailable(pathname, "ja"), true, pathname);
    assert.equal(isLocaleAvailable(pathname, "de"), false, pathname);
  }
});
