import test from "node:test";
import assert from "node:assert/strict";
import {
  parseAndNormalizeResumeJson,
  parseIOSDate,
  ResumeJsonImportError,
} from "../src/utils/resumeJsonImport";

test("Web JSON without fieldOrder gets default fieldOrder and avoids leaking sample values", () => {
  const raw = JSON.stringify({
    id: "ios-export-1",
    title: "Alice - iOS Engineer",
    basic: {
      name: "Alice Wang",
      title: "iOS Engineer",
      email: "alice@example.com",
      phone: "13800138000",
      location: "Shanghai",
      birthDate: "1997-05-12",
      employementStatus: "",
    },
    education: [],
    experience: [
      {
        id: "exp-1",
        company: "Acme Mobile",
        position: "Senior iOS Engineer",
        date: "2022-04 - Present",
        details: "<ul><li>Built PDF engine</li></ul>",
        visible: true,
      },
    ],
    projects: [],
    menuSections: [
      { id: "basic", title: "Basic Info", icon: "👤", enabled: true, order: 0 },
      { id: "experience", title: "Experience", icon: "💼", enabled: true, order: 1 },
    ],
    extensions: {
      ios: {
        wantJobSalary: "30k-40k",
        wantJobLocation: "Shanghai",
      },
    },
  });

  const normalized = parseAndNormalizeResumeJson(raw, { locale: "zh", preserveId: true });
  assert.equal(normalized.id, "ios-export-1");
  assert.equal(normalized.basic.name, "Alice Wang");
  assert.equal(normalized.basic.phone, "13800138000");
  assert.equal(normalized.basic.location, "Shanghai");
  assert.equal(normalized.basic.photo, "");
  assert.ok(Array.isArray(normalized.basic.fieldOrder));
  assert.ok(normalized.basic.fieldOrder!.length >= 7);
  assert.ok(normalized.basic.fieldOrder!.some((f) => f.key === "phone" && f.visible));
  assert.ok(normalized.basic.fieldOrder!.some((f) => f.key === "location" && f.visible));
  assert.deepEqual(normalized.extensions, {
    ios: {
      wantJobSalary: "30k-40k",
      wantJobLocation: "Shanghai",
    },
  });
});

test("iOS native Resume JSON with InforDetail wrappers and Apple reference dates converts cleanly", () => {
  // 2000-01-01T00:00:00Z in Swift Reference Date is -31622400 seconds;
  // 2023-06-15T00:00:00Z is (1686787200 - 978307200) = 708480000 seconds.
  const birthSwiftSeconds = (Date.UTC(1996, 7, 20) / 1000) - 978307200;
  assert.equal(parseIOSDate(birthSwiftSeconds, "full"), "1996-08-20");

  const iosRaw = JSON.stringify({
    moduleOrder: ["baseInfor", "workExperice", "educationExperice", "skillSum", "rewardCert"],
    name: { id: "name", value: "张伟" },
    wantJobTitle: { id: "wantedJobTitle", value: "Go 后端工程师" },
    email: { id: "email", value: "zhangwei@example.com" },
    phoneNumber: { id: "phoneNumber", value: "13912345678" },
    location: { id: "location", value: "北京" },
    birthDay: { id: "birthDay", value: birthSwiftSeconds },
    homePage: { id: "homePage", value: "https://github.com/zhangwei" },
    wantJobSalary: { id: "wantedJobSalary", value: "35k" },
    wantJobLocation: { id: "wantedJobLocation", value: "北京" },
    gender: { id: "gender", value: "male" },
    skillSum: { id: "skillSum", value: "<ul><li>Go, Kubernetes, MySQL</li></ul>" },
    works: {
      id: "workExperice",
      value: [
        {
          id: "w1",
          company: "星云科技",
          workTitle: "资深后端工程师",
          timeRange: { from: "2021-03" },
          detail: "<p>主导微服务拆分</p>",
        },
      ],
    },
    educations: {
      id: "educationExperice",
      value: [
        {
          id: "e1",
          school: "浙江大学",
          majorin: "软件工程",
          schoolLevel: "硕士",
          timeRange: { from: "2017-09", to: "2020-06" },
          detail: "",
        },
      ],
    },
    rewards: {
      id: "rewardCert",
      value: [{ name: "ACM 区域赛银奖", date: "2019-11" }],
    },
  });

  const converted = parseAndNormalizeResumeJson(iosRaw, { locale: "zh" });
  assert.equal(converted.basic.name, "张伟");
  assert.equal(converted.basic.title, "Go 后端工程师");
  assert.equal(converted.basic.email, "zhangwei@example.com");
  assert.equal(converted.basic.phone, "13912345678");
  assert.equal(converted.basic.location, "北京");
  assert.equal(converted.basic.birthDate, "1996-08-20");
  assert.equal(converted.basic.customFields[0]?.value, "https://github.com/zhangwei");
  assert.ok(converted.basic.fieldOrder?.some((f) => f.key === "phone"));
  assert.equal(converted.experience[0]?.company, "星云科技");
  assert.equal(converted.experience[0]?.date, "2021-03 - Present");
  assert.equal(converted.education[0]?.school, "浙江大学");
  assert.equal(converted.education[0]?.startDate, "2017-09");
  assert.equal(converted.education[0]?.endDate, "2020-06");
  assert.equal(converted.customData["custom-awards"]?.[0]?.title, "ACM 区域赛银奖");
  assert.deepEqual(converted.extensions, {
    ios: {
      gender: "male",
      wantJobSalary: "35k",
      wantJobLocation: "北京",
    },
  });
});

test("Malformed, unrecognized, and empty JSON inputs throw expected ResumeJsonImportError codes", () => {
  assert.throws(
    () => parseAndNormalizeResumeJson("{"),
    (err: unknown) => err instanceof ResumeJsonImportError && err.code === "invalidJson"
  );

  assert.throws(
    () => parseAndNormalizeResumeJson('{"hello":"world"}'),
    (err: unknown) => err instanceof ResumeJsonImportError && err.code === "unrecognizedResume"
  );

  assert.throws(
    () =>
      parseAndNormalizeResumeJson(
        JSON.stringify({
          basic: { name: "", email: "" },
          education: [],
          experience: [],
          projects: [],
          customData: {},
          skillContent: "",
          selfEvaluationContent: "",
        })
      ),
    (err: unknown) => err instanceof ResumeJsonImportError && err.code === "emptyResume"
  );
});
