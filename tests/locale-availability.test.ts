import assert from "node:assert/strict";
import test from "node:test";
import { getAvailableLocales, isLocaleAvailable } from "../src/i18n/locale-availability";

// Regression guard for the language switcher: English-only solution pages must
// not offer a Chinese twin, because their route loader calls notFound().
test("english-only solution pages expose en only", () => {
  for (const pathname of ["/en/resume-builder", "/en/cv-maker", "/en/resume-builder/"]) {
    assert.deepEqual(getAvailableLocales(pathname), ["en"], pathname);
    assert.equal(isLocaleAvailable(pathname, "zh"), false, pathname);
    assert.equal(isLocaleAvailable(pathname, "en"), true, pathname);
  }
});

test("bilingual pages keep both locales", () => {
  for (const pathname of [
    "/en",
    "/zh",
    "/",
    "/zh/about",
    "/en/about",
    "/en/templates/classic",
    "/zh/guides/ats-resume-guide",
    "/en/student-resume",
    "/en/examples",
    "/app/dashboard/resumes",
  ]) {
    assert.deepEqual(getAvailableLocales(pathname), ["zh", "en"], pathname);
    assert.equal(isLocaleAvailable(pathname, "zh"), true, pathname);
  }
});
