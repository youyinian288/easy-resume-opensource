import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_FIELD_ORDER, DEFAULT_FIELD_ORDER_EN } from "../src/config/constants";
import {
  blankResumeStateEn,
  initialResumeState,
  initialResumeStateEn,
} from "../src/config/initialResumeData";
import { AI_PROVIDERS, createModelProfile, type AIProtocol } from "../src/config/ai-models";
import { createTemplatePreviewData, getTemplateById } from "../src/lib/templatePreview";
import {
  buildUsAtsPatch,
  createTranslatedEnglishResume,
  isUsAtsMode,
} from "../src/lib/usAts";
import { handleResumeImport, validateImportInput } from "../src/lib/server/resume-import";
import {
  getPageContentHeight,
  getPaperDimensions,
  normalizePageSize,
} from "../src/utils/resumeLayout";
import type { ResumeData } from "../src/types/resume";

function providerPayload(protocol: AIProtocol, text: string) {
  if (protocol === "gemini") {
    return { candidates: [{ finishReason: "STOP", content: { parts: [{ text }] } }] };
  }
  if (protocol === "anthropic") {
    return { stop_reason: "end_turn", content: [{ type: "text", text }] };
  }
  if (protocol === "responses") {
    return {
      status: "completed",
      output: [{ type: "message", content: [{ type: "output_text", text }] }],
    };
  }
  return { choices: [{ finish_reason: "stop", message: { content: text } }] };
}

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

test("AI translate-en endpoint validates input and translates across providers", async () => {
  assert.throws(
    () =>
      validateImportInput({
        provider: "openai",
        protocol: "chat-completions",
        apiKey: "sk-test",
        model: "gpt-4o-mini",
        baseUrl: "https://api.openai.com/v1",
        format: "translate-en",
        markdown: "   ",
      }),
    /emptyMarkdown/
  );

  const sampleTranslatedJson = JSON.stringify({
    title: "Zhiyuan Lin - Senior Backend Engineer",
    basic: {
      name: "Zhiyuan Lin",
      title: "Senior Backend Engineer",
      email: "lin.zhiyuan@example.com",
      phone: "+86 139 0000 1234",
      location: "Shanghai, China",
      employementStatus: "",
      birthDate: "",
      customFields: [{ label: "Blog", value: "https://blog.example.com" }],
    },
    education: [
      {
        school: "Shanghai Jiao Tong University",
        major: "Computer Science and Technology",
        degree: "B.S.",
        startDate: "2015-09",
        endDate: "2019-06",
        gpa: "3.8/4.0",
        description: ["Coursework: Distributed Systems and Databases"],
      },
    ],
    experience: [
      {
        company: "Spruce Tech",
        position: "Backend Engineer",
        date: "2022.07 - Present",
        details: [
          "Optimized MySQL composite indexes on order queries, reducing average latency by 35%",
        ],
      },
    ],
    projects: [
      {
        name: "Commerce Order Engine",
        role: "Backend Lead",
        date: "2023.01 - Present",
        description: ["Designed idempotent payment & fulfillment state machines"],
        link: "https://github.com/example/order",
        linkLabel: "GitHub",
      },
    ],
    publications: [],
    skills: ["Java, Spring Boot, MySQL, Redis, Kafka, Docker"],
    selfEvaluation: [],
    customSections: [
      {
        title: "Awards",
        items: [
          {
            title: "ACM-ICPC Regional Gold Medal",
            subtitle: "Asia East",
            dateRange: "2018",
            description: ["Top 5% among 300+ university teams"],
          },
        ],
      },
    ],
  });

  for (const provider of AI_PROVIDERS) {
    const profile = {
      ...createModelProfile(provider, "test"),
      apiKey: "test-key",
      model: "test-model",
    };
    const response = await handleResumeImport(
      new Request("http://localhost/api/resume-import", {
        method: "POST",
        body: JSON.stringify({
          provider: profile.provider,
          protocol: profile.protocol,
          apiKey: profile.apiKey,
          model: profile.model,
          baseUrl: profile.baseUrl,
          format: "translate-en",
          markdown: "# 林知远\n后端开发工程师",
          customInstructions: "Target US big tech backend roles",
        }),
      }),
      (async (_url, init) => {
        const bodyStr = String(init?.body ?? "");
        assert.ok(bodyStr.includes("Target US big tech backend roles"));
        assert.ok(bodyStr.includes("林知远"));
        return Response.json(providerPayload(profile.protocol, sampleTranslatedJson));
      }) as typeof fetch
    );

    assert.equal(response.status, 200);
    const data = await response.json();
    assert.equal(data.resume.basic.name, "Zhiyuan Lin");

    const sourceResume: ResumeData = {
      ...(structuredClone(initialResumeState) as unknown as ResumeData),
      id: "zh-source-id",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
      templateId: "modern",
    };
    sourceResume.education[0].logo = "https://example.com/sjtu.png";
    sourceResume.globalSettings.themeColor = "#0047AB";

    const enResume = createTranslatedEnglishResume(sourceResume, data.resume, {
      usAtsMode: true,
    });

    assert.notEqual(enResume.id, sourceResume.id);
    assert.equal(sourceResume.basic.name, "林知远", "source resume is never mutated");
    assert.equal(enResume.templateId, "modern", "template preserved");
    assert.equal(enResume.globalSettings.themeColor, "#0047AB", "theme color preserved");
    assert.equal(enResume.globalSettings.pageSize, "LETTER");
    assert.equal(enResume.globalSettings.dateFormat, "short-month");
    assert.equal(isUsAtsMode(enResume), true);
    assert.equal(enResume.education[0].logo, "https://example.com/sjtu.png", "school logo preserved");
    assert.equal(enResume.menuSections[0].title, "Profile");
    assert.ok(enResume.menuSections.some((s) => s.title === "Awards"));
  }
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
