import test from "node:test";
import assert from "node:assert/strict";
import zlib from "node:zlib";
import { initialResumeStateEn } from "../src/config/initialResumeData";
import { crc32, decodeUtf8, readZipEntries } from "../src/utils/zip";
import {
  buildAllResumesZipBlob,
  restoreResumesFromZipBuffer,
} from "../src/utils/zipBackup";
import {
  extractLinesFromDocxXml,
  parseRawResumeTextToResume,
} from "../src/utils/docxImport";
import { parseAndNormalizeResumeJson } from "../src/utils/resumeJsonImport";
import {
  buildUnemploymentLogCsv,
  useApplicationTrackerStore,
} from "../src/store/useApplicationTrackerStore";
import { wipeAllLocalUserData } from "../src/utils/wipeLocalData";
import { reconstructLinesFromTokens } from "../src/utils/pdfTextExtract";
import type { ResumeData } from "../src/types/resume";

/** Builds a valid ZIP buffer supporting both STORE (0) and DEFLATE (8). */
function buildTestZip(
  entries: Array<{
    name: string;
    data: Uint8Array;
    deflate?: boolean;
    overrideUncompressedSize?: number;
  }>
): Uint8Array {
  const enc = new TextEncoder();
  const localChunks: Uint8Array[] = [];
  const centralChunks: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = enc.encode(entry.name);
    const method = entry.deflate ? 8 : 0;
    const payload = entry.deflate
      ? new Uint8Array(zlib.deflateRawSync(entry.data))
      : entry.data;
    const checksum = crc32(entry.data);
    const compressedSize = payload.length;
    const uncompressedSize =
      entry.overrideUncompressedSize ?? entry.data.length;

    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, method, true);
    lv.setUint32(14, checksum, true);
    lv.setUint32(18, compressedSize, true);
    lv.setUint32(22, uncompressedSize, true);
    lv.setUint16(26, nameBytes.length, true);
    local.set(nameBytes, 30);
    localChunks.push(local, payload);

    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, method, true);
    cv.setUint32(16, checksum, true);
    cv.setUint32(20, compressedSize, true);
    cv.setUint32(24, uncompressedSize, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, offset, true);
    central.set(nameBytes, 46);
    centralChunks.push(central);

    offset += local.length + payload.length;
  }

  const centralSize = centralChunks.reduce((s, c) => s + c.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);

  const out = new Uint8Array(offset + centralSize + 22);
  let cursor = 0;
  for (const c of localChunks) {
    out.set(c, cursor);
    cursor += c.length;
  }
  for (const c of centralChunks) {
    out.set(c, cursor);
    cursor += c.length;
  }
  out.set(eocd, cursor);
  return out;
}

test("zip readZipEntries decompresses >128KB DEFLATE entry without backpressure deadlock", async () => {
  // 256KB payload exceeds typical 64KB Web Streams internal buffer
  const bigText = "EasyResume-DOCX-Line-0123456789\n".repeat(8192);
  const bigBytes = new TextEncoder().encode(bigText);
  assert.ok(bigBytes.length > 128 * 1024);

  const zipBytes = buildTestZip([
    { name: "word/document.xml", data: bigBytes, deflate: true },
  ]);
  const entries = await readZipEntries(zipBytes);
  const extracted = entries.get("word/document.xml");
  assert.ok(extracted);
  assert.equal(extracted.length, bigBytes.length);
  assert.equal(decodeUtf8(extracted), bigText);
});

test("zip readZipEntries rejects malformed bounds and oversized decompression bombs", async () => {
  // Truncated / tiny file
  await assert.rejects(() => readZipEntries(new Uint8Array(10)), /too small/i);

  // Corrupted central directory offset pointing out of bounds
  const validZip = buildTestZip([
    { name: "a.txt", data: new TextEncoder().encode("hello") },
  ]);
  const badCd = validZip.slice();
  const badView = new DataView(badCd.buffer);
  badView.setUint32(badCd.length - 22 + 16, 0x00ffffff, true);
  await assert.rejects(
    () => readZipEntries(badCd),
    /central directory out of bounds/i
  );

  // Corrupted entry data length extending beyond file length
  const badData = validZip.slice();
  const dataView = new DataView(badData.buffer);
  const cdOff = dataView.getUint32(badData.length - 22 + 16, true);
  dataView.setUint32(cdOff + 20, 999999, true);
  await assert.rejects(
    () => readZipEntries(badData),
    /entry data out of bounds/i
  );

  // Streaming decompression bomb (21MB of zeros compressed to ~21KB, lying uncompressedSize = 0)
  const bombData = new Uint8Array(21 * 1024 * 1024);
  const bombZip = buildTestZip([
    {
      name: "bomb.xml",
      data: bombData,
      deflate: true,
      overrideUncompressedSize: 0,
    },
  ]);
  await assert.rejects(
    () => readZipEntries(bombZip),
    /exceeds maximum decompressed size/i
  );
});

test("docxImport preserves w:tab/w:br/w:cr separators and decodes XML entities safely", () => {
  const xml = `
    <w:document>
      <w:body>
        <w:p>
          <w:r><w:t>Google</w:t><w:tab/><w:t>2022-2025</w:t></w:r>
        </w:p>
        <w:p>
          <w:r><w:t>First Line</w:t><w:br/><w:t>Second Line</w:t><w:cr/><w:t>Third Line</w:t></w:r>
        </w:p>
        <w:p>
          <w:r><w:t>R&amp;D &amp;lt;script&amp;gt; &#x1F680; &#99999999; &#55296;</w:t></w:r>
        </w:p>
      </w:body>
    </w:document>
  `;
  const lines = extractLinesFromDocxXml(xml);
  assert.deepEqual(lines, [
    "Google 2022-2025",
    "First Line",
    "Second Line",
    "Third Line",
    "R&D &lt;script&gt; 🚀 &#99999999; &#55296;",
  ]);
});

test("resumeJsonImport sanitizes all iOS native rich-text fields and localizes default labels for all 6 locales", () => {
  const xss = '<p>Safe</p><script>alert(1)</script><img src="x" onerror="alert(2)">';
  const iosPayload = {
    name: { id: "name", value: "" },
    wantJobTitle: { id: "wantJobTitle", value: "" },
    skillSum: { id: "skillSum", value: xss },
    introduceSelf: { id: "introduceSelf", value: xss },
    works: {
      id: "workExperice",
      value: [
        {
          id: "w1",
          company: "Acme",
          workTitle: "Engineer",
          timeRange: { from: "2022-01" },
          detail: xss,
        },
      ],
    },
    educations: {
      id: "educationExperice",
      value: [
        {
          id: "e1",
          school: "MIT",
          majorin: "CS",
          schoolLevel: "BS",
          timeRange: { from: "2018-09", to: "2022-06" },
          detail: xss,
        },
      ],
    },
    projects: {
      id: "projectExperice",
      value: [
        {
          id: "p1",
          projectName: "Core",
          projectPosition: "Lead",
          timeRange: { from: "2023-01" },
          detail: xss,
        },
      ],
    },
    interns: {
      id: "internExperice",
      value: [
        {
          id: "i1",
          company: "Lab",
          internTitle: "Intern",
          timeRange: { from: "2021-06" },
          detail: xss,
        },
      ],
    },
    campusExperices: {
      id: "campusExperice",
      value: [
        {
          id: "c1",
          campusExpriceName: "Club",
          campusExpricePosition: "VP",
          timeRange: { from: "2020-09" },
          detail: xss,
        },
      ],
    },
    academicExperices: {
      id: "academicExperice",
      value: [
        {
          id: "a1",
          academicName: "Paper",
          academicExpricePosition: "Author",
          timeRange: { from: "2021-01" },
          detail: xss,
        },
      ],
    },
  };

  const converted = parseAndNormalizeResumeJson(JSON.stringify(iosPayload), {
    locale: "ja",
  });
  const richFields = [
    converted.skillContent,
    converted.selfEvaluationContent,
    converted.experience[0].details,
    converted.education[0].description ?? "",
    converted.projects[0].description,
    converted.customData["custom-internships"][0].description,
    converted.customData["custom-campus"][0].description,
    converted.customData["custom-academic"][0].description,
  ];
  for (const html of richFields) {
    assert.ok(html.includes("Safe"), `Expected Safe text in ${html}`);
    assert.doesNotMatch(html, /<script/i);
    assert.doesNotMatch(html, /onerror/i);
  }
  assert.equal(converted.title, "iOS インポート履歴書");

  // Verify all 6 locales localize missing menuSections in Web JSON + prototype-key safety
  const expectedByLocale: Record<
    string,
    { basic: string; exp: string; iosTitle: string }
  > = {
    zh: { basic: "基本信息", exp: "工作经验", iosTitle: "iOS 导入简历" },
    "zh-hant": { basic: "基本資訊", exp: "工作經歷", iosTitle: "iOS 匯入履歷" },
    en: { basic: "Profile", exp: "Experience", iosTitle: "iOS Imported Resume" },
    ja: { basic: "基本情報", exp: "職務経歴", iosTitle: "iOS インポート履歴書" },
    de: { basic: "Profil", exp: "Berufserfahrung", iosTitle: "iOS-importierter Lebenslauf" },
    fr: { basic: "Profil", exp: "Expérience", iosTitle: "CV importé depuis iOS" },
  };

  const webMinimal = {
    basic: { name: "Alex" },
    experience: [],
    parentResumeId: "parent-123",
    targetCompany: "Stripe",
    targetRole: "Staff Engineer",
    jdSnapshot: "Build distributed payment ledgers",
  };

  for (const [loc, expected] of Object.entries(expectedByLocale)) {
    const webRes = parseAndNormalizeResumeJson(JSON.stringify(webMinimal), {
      locale: loc,
    });
    const basicSection = webRes.menuSections.find((s) => s.id === "basic");
    assert.equal(basicSection?.title, expected.basic, `Locale ${loc} basic title`);
    assert.equal(webRes.parentResumeId, "parent-123");
    assert.equal(webRes.targetCompany, "Stripe");
    assert.equal(webRes.targetRole, "Staff Engineer");
    assert.equal(webRes.jdSnapshot, "Build distributed payment ledgers");

    const iosRes = parseAndNormalizeResumeJson(JSON.stringify(iosPayload), {
      locale: loc,
    });
    const iosExpSection = iosRes.menuSections.find((s) => s.id === "experience");
    assert.equal(iosExpSection?.title, expected.exp, `Locale ${loc} iOS experience title`);
    assert.equal(iosRes.title, expected.iosTitle, `Locale ${loc} iOS default title`);
  }

  // Prototype-chain key should not crash or resolve to Object.prototype method
  const protoRes = parseAndNormalizeResumeJson(JSON.stringify(webMinimal), {
    locale: "toString",
  });
  assert.ok(protoRes.menuSections.length > 0);
});

test("zipBackup deduplicates identical titles and remaps parentResumeId across restored resumes", async () => {
  const base = (): ResumeData => ({
    ...structuredClone(initialResumeStateEn),
    id: "id-placeholder",
    title: "Same Title",
    createdAt: "2026-12-14T00:00:00.000Z",
    updatedAt: "2026-12-14T00:00:00.000Z",
    templateId: "classic",
  });

  const parent: ResumeData = { ...base(), id: "parent-orig-1" };
  const child1: ResumeData = {
    ...base(),
    id: "child-orig-2",
    parentResumeId: "parent-orig-1",
    targetCompany: "Acme",
    targetRole: "Staff Backend",
    jdSnapshot: "Go + Postgres",
  };
  const child2: ResumeData = {
    ...base(),
    id: "child-orig-3",
    parentResumeId: "parent-orig-1",
    targetCompany: "Beta",
  };

  // Put children before parent to verify order-independent remapping
  const blob = buildAllResumesZipBlob({
    [child1.id]: child1,
    [child2.id]: child2,
    [parent.id]: parent,
  });

  const rawEntries = await readZipEntries(await blob.arrayBuffer());
  const jsonNames = Array.from(rawEntries.keys())
    .filter((k) => k.startsWith("json/"))
    .sort();
  assert.deepEqual(jsonNames, [
    "json/Same Title-2.json",
    "json/Same Title-3.json",
    "json/Same Title.json",
  ]);

  const restored = await restoreResumesFromZipBuffer(await blob.arrayBuffer());
  assert.equal(restored.length, 3);

  const restoredParent = restored.find((r) => !r.parentResumeId);
  assert.ok(restoredParent);
  assert.notEqual(restoredParent.id, "parent-orig-1");

  const restoredAcme = restored.find((r) => r.targetCompany === "Acme");
  const restoredBeta = restored.find((r) => r.targetCompany === "Beta");
  assert.ok(restoredAcme && restoredBeta);
  assert.equal(restoredAcme.parentResumeId, restoredParent.id);
  assert.equal(restoredBeta.parentResumeId, restoredParent.id);
  assert.equal(restoredAcme.targetRole, "Staff Backend");
  assert.equal(restoredAcme.jdSnapshot, "Go + Postgres");
});

test("applicationTracker escapes CSV formula injection (CWE-1236) and wipes on wipeAllLocalUserData", async () => {
  const csv = buildUnemploymentLogCsv([
    {
      id: "1",
      company: '=CMD|" /C calc"!A0',
      role: "+SUM(1,2)",
      appliedAt: "2026-12-14",
      status: "applied",
      resumeId: "r1",
      resumeTitle: "-2+3",
      jobUrl: "@HYPERLINK(evil)",
      notes: "\t=1+1",
      createdAt: "2026-12-14T00:00:00.000Z",
      updatedAt: "2026-12-14T00:00:00.000Z",
    },
  ]);

  const [, row] = csv.split("\n");
  assert.ok(row.includes(`"'=CMD|"" /C calc""!A0"`));
  assert.ok(row.includes(`"'+SUM(1,2)"`));
  assert.ok(row.includes("'-2+3"));
  assert.ok(row.includes("'@HYPERLINK(evil)"));
  assert.ok(row.includes("'\t=1+1"));

  useApplicationTrackerStore.getState().addRecord({
    company: "TestCo",
    role: "Engineer",
    appliedAt: "2026-12-14",
    status: "applied",
    resumeId: "r1",
    resumeTitle: "Base",
  });
  assert.equal(useApplicationTrackerStore.getState().records.length, 1);

  await wipeAllLocalUserData();
  assert.equal(useApplicationTrackerStore.getState().records.length, 0);
});

test("pdfTextExtract reconstructLinesFromTokens sorts strictly by Y then clusters left-to-right", () => {
  const tokens = [
    { str: "World", x: 100, y: 700, width: 30, height: 10 },
    { str: "Hello", x: 20, y: 702, width: 30, height: 10 },
    { str: "Footnote", x: 20, y: 680, width: 40, height: 10 },
    { str: "2", x: 52, y: 703, width: 5, height: 6 },
  ];
  const { lines } = reconstructLinesFromTokens(tokens);
  assert.equal(lines.length, 2);
  assert.ok(lines[0].startsWith("Hello"));
  assert.ok(lines[0].includes("World"));
  assert.equal(lines[1], "Footnote");
});

test("parseRawResumeTextToResume extracts H1 name cleanly when filename is assigned after parsing", () => {
  const parsed = parseRawResumeTextToResume(
    "Jane Doe\nStaff Software Engineer\njane@example.com\n\nExperience\nAcme | 2022-2025\n- Built systems",
    { locale: "en", templateId: "classic" }
  );
  parsed.title = "Jane_Resume_Final";
  assert.equal(parsed.basic.name, "Jane Doe");
  assert.equal(parsed.basic.title, "Staff Software Engineer");
  assert.equal(parsed.basic.email, "jane@example.com");
  assert.equal(parsed.title, "Jane_Resume_Final");
});
