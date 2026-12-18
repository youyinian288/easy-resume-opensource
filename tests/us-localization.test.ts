import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_FIELD_ORDER, DEFAULT_FIELD_ORDER_EN } from "../src/config/constants";
import {
  blankResumeStateEn,
  initialResumeState,
  initialResumeStateEn,
} from "../src/config/initialResumeData";
import { createTemplatePreviewData, getTemplateById } from "../src/lib/templatePreview";
import {
  buildUsAtsPatch,
  createTranslatedEnglishResume,
  isUsAtsMode,
} from "../src/lib/usAts";
import {
  getPageContentHeight,
  getPaperDimensions,
  normalizePageSize,
} from "../src/utils/resumeLayout";
import type { ResumeData } from "../src/types/resume";

test("English defaults comply with US/CA/UK anti-discrimination norms out of the box", () => {
  const hiddenKeys = DEFAULT_FIELD_ORDER_EN.filter((f) => !f.visible).map((f) => f.key);
  assert.deepEqual(hiddenKeys.sort(), ["birthDate", "employementStatus"]);

  for (const sample of [initialResumeStateEn, blankResumeStateEn]) {
    assert.equal(sample.basic.photo, "");
    assert.equal(sample.basic.photoConfig.visible, false);
    assert.equal(sample.globalSettings.pageSize, "LETTER");
    assert.equal(sample.globalSettings.dateFormat, "short-month");
    assert.equal(isUsAtsMode(sample), true);
  }

  // Chinese sample starts with avatar and DOB visible, so US ATS mode is off.
  assert.equal(isUsAtsMode(initialResumeState), false);

  // Template preview snapshots remain A4 across both locales for consistent aspect ratio.
  const enPreview = createTemplatePreviewData(getTemplateById("classic"), "en");
  assert.equal(enPreview.globalSettings.pageSize, "A4");
});

test("US ATS mode toggle hides and restores photo & sensitive fields non-destructively", () => {
  const zhResume = structuredClone(initialResumeState);
  assert.equal(zhResume.basic.photo, "/avatar.png");
  assert.equal(zhResume.basic.birthDate, "1996-08");
  assert.equal(isUsAtsMode(zhResume), false);

  const enablePatch = buildUsAtsPatch(zhResume, true, DEFAULT_FIELD_ORDER);
  const enabledResume = {
    basic: { ...zhResume.basic, ...enablePatch.basic },
    globalSettings: { ...zhResume.globalSettings, ...enablePatch.globalSettings },
  };
  assert.equal(isUsAtsMode(enabledResume), true);
  assert.equal(enabledResume.basic.photo, "/avatar.png", "photo URL preserved");
  assert.equal(enabledResume.basic.birthDate, "1996-08", "birthDate value preserved");
  assert.equal(enabledResume.basic.photoConfig.visible, false);
  assert.equal(enabledResume.globalSettings.pageSize, "LETTER");
  assert.equal(enabledResume.globalSettings.dateFormat, "short-month");

  const disablePatch = buildUsAtsPatch(enabledResume, false, DEFAULT_FIELD_ORDER);
  const restoredResume = {
    basic: { ...enabledResume.basic, ...disablePatch.basic },
    globalSettings: { ...enabledResume.globalSettings, ...disablePatch.globalSettings },
  };
  assert.equal(isUsAtsMode(restoredResume), false);
  assert.equal(restoredResume.basic.photoConfig.visible, true);
  assert.equal(
    restoredResume.basic.fieldOrder?.find((f) => f.key === "birthDate")?.visible,
    true
  );
  assert.equal(
    restoredResume.basic.fieldOrder?.find((f) => f.key === "employementStatus")?.visible,
    true
  );
});

test("Paper dimensions and content height support both A4 and US Letter accurately", () => {
  assert.equal(normalizePageSize(undefined), "A4");
  assert.equal(normalizePageSize("A4"), "A4");
  assert.equal(normalizePageSize("LETTER"), "LETTER");
  assert.equal(normalizePageSize("unknown"), "A4");

  const a4 = getPaperDimensions("A4");
  const letter = getPaperDimensions("LETTER");

  assert.equal(a4.widthMm, 210);
  assert.equal(a4.heightMm, 297);
  assert.equal(a4.widthPt, 595.28);
  assert.equal(a4.heightPt, 841.89);
  assert.equal(a4.cssPrintSize, "A4");

  // 8.5 x 11 inches = 215.9 x 279.4 mm = 816 x 1056 CSS px = 612 x 792 pt
  assert.equal(letter.widthMm, 215.9);
  assert.equal(letter.heightMm, 279.4);
  assert.ok(Math.abs(letter.widthPx - 816) < 1e-6);
  assert.ok(Math.abs(letter.heightPx - 1056) < 1e-6);
  assert.equal(letter.widthPt, 612);
  assert.equal(letter.heightPt, 792);
  assert.equal(letter.cssPrintSize, "letter");

  // US Letter is shorter than A4, so usable content height per page is smaller.
  const a4Height = getPageContentHeight(32, "A4");
  const letterHeight = getPageContentHeight(32, "LETTER");
  assert.equal(a4Height, getPageContentHeight(32));
  assert.equal(letterHeight, 1056 - 64);
  assert.ok(letterHeight < a4Height);
});

test("createTranslatedEnglishResume preserves visibility and logos when source has hidden items", () => {
  const sourceResume: ResumeData = {
    ...(structuredClone(initialResumeState) as unknown as ResumeData),
    id: "zh-source-hidden-test",
    experience: [
      {
        id: "exp-hidden-1",
        company: "Hidden Old Company",
        position: "Intern",
        date: "2018 - 2019",
        details: "hidden",
        visible: false,
        logo: "https://example.com/hidden-logo.png",
      },
      {
        id: "exp-visible-2",
        company: "Visible Great Company",
        position: "Senior Engineer",
        date: "2020 - Present",
        details: "visible",
        visible: true,
        logo: "https://example.com/visible-logo.png",
      },
    ],
  };

  const translatedContent = {
    title: "Translated Resume",
    basic: {
      name: "Test User",
      title: "Senior Engineer",
      email: "test@example.com",
      phone: "1234567890",
      location: "US",
      employementStatus: "",
      birthDate: "",
      customFields: [],
    },
    education: [],
    // Since only visible items are exported to AI, AI returns only the 1 visible experience
    experience: [
      {
        company: "Visible Great Company (EN)",
        position: "Senior Engineer",
        date: "2020 - Present",
        details: ["Shipped features"],
      },
    ],
    projects: [],
    publications: [],
    skills: [],
    selfEvaluation: [],
    customSections: [],
  };

  const enResume = createTranslatedEnglishResume(sourceResume, translatedContent as any, {
    usAtsMode: true,
  });

  assert.equal(enResume.experience.length, 1);
  assert.equal(enResume.experience[0].company, "Visible Great Company (EN)");
  assert.equal(enResume.experience[0].visible, true, "visible experience must not be hidden");
  assert.equal(enResume.experience[0].logo, "https://example.com/visible-logo.png", "logo must match visible item, not shifted hidden item");
});
