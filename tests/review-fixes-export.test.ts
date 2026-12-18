import assert from "node:assert/strict";
import test from "node:test";
import { initialResumeStateEn } from "../src/config/initialResumeData";
import { normalizeCheckoutUrl } from "../src/config/brand";
import { computeSpreadSlices } from "../src/pdf/spread";
import { anonymizeResumeData } from "../src/utils/anonymizeResume";
import { buildCleanResumeDocxBytes } from "../src/utils/docxExport";
import {
  getPageContentHeight,
  getPaperDimensions,
  measureResumeLayout,
  normalizePageSize,
} from "../src/utils/resumeLayout";
import { decodeUtf8, readZipEntries } from "../src/utils/zip";
import type { ResumeData } from "../src/types/resume";

test("JIS B5 dimensions use 182mm x 257mm CSS print size and accurate pt size", () => {
  assert.equal(normalizePageSize("B5"), "B5");
  const b5 = getPaperDimensions("B5");
  assert.equal(b5.widthMm, 182);
  assert.equal(b5.heightMm, 257);
  assert.equal(b5.widthPt, 515.91);
  assert.equal(b5.heightPt, 728.5);
  assert.equal(b5.cssPrintSize, "182mm 257mm");
});

test("measureResumeLayout calculates overflowLines against targetPages for 2-page auto-fit", () => {
  const pagePadding = 24;
  const availableHeight = getPageContentHeight(pagePadding, "A4");

  const createMockContent = (naturalHeight: number) => {
    const mockEl = {
      style: { zoom: "1" },
      getBoundingClientRect() {
        const z = Number(this.style.zoom) || 1;
        return { height: naturalHeight * z } as DOMRect;
      },
    };
    return mockEl as unknown as HTMLElement;
  };

  // 1.55 pages natural height fits comfortably within 2-page target -> 0 overflow lines
  const fittingTwoPages = measureResumeLayout(
    createMockContent(availableHeight * 1.55),
    pagePadding,
    2,
    "A4"
  );
  assert.equal(fittingTwoPages.cannotFit, false);
  assert.equal(fittingTwoPages.overflowLines, 0);
  assert.equal(fittingTwoPages.pageCount, 2);

  // Even at MIN_RESUME_SCALE (0.82), 2.55 * 0.82 = 2.091 pages -> small overflow relative to 2 pages (not 1 page)
  const slightlyOverTwoPages = measureResumeLayout(
    createMockContent(availableHeight * 2.55),
    pagePadding,
    2,
    "A4"
  );
  assert.equal(slightlyOverTwoPages.cannotFit, true);
  const expectedOverflowPx = availableHeight * 2.55 * 0.82 - availableHeight * 2;
  const expectedLines = Math.max(1, Math.ceil(expectedOverflowPx / 21));
  assert.equal(slightlyOverTwoPages.overflowLines, expectedLines);
  assert.ok(
    (slightlyOverTwoPages.overflowLines ?? 0) < Math.ceil(availableHeight / 21),
    "2-page overflowLines must subtract 2 * availableHeight, not 1 * availableHeight"
  );
});

test("computeSpreadSlices ignores sub-2px rounding remainder and avoids slicing line/row bands", () => {
  const pagePadding = 24;
  const capacity = 900;

  // Exactly 2 pages plus 1.4px subpixel rounding -> must stay 2 slices (not 3!)
  const twoPagesWithRounding = computeSpreadSlices(
    pagePadding + capacity * 2 + 1.4,
    pagePadding,
    capacity
  );
  assert.equal(twoPagesWithRounding.length, 2);

  // A text line / table row straddling pagePadding + capacity (924) from 910..936 must push cut to 910
  const slicesWithLineGuard = computeSpreadSlices(
    pagePadding + capacity + 300,
    pagePadding,
    capacity,
    [
      { top: 880, bottom: 904 },
      { top: 910, bottom: 936 },
      { top: 942, bottom: 966 },
    ]
  );
  assert.equal(slicesWithLineGuard.length, 2);
  assert.equal(slicesWithLineGuard[0].start, pagePadding);
  assert.equal(slicesWithLineGuard[0].start + slicesWithLineGuard[0].height, 910);
  assert.equal(slicesWithLineGuard[1].start, 910);
});

test("anonymizeResumeData preserves HTML tags, word boundaries, dates, and redacts projects & language notes", () => {
  const resume: ResumeData = structuredClone(initialResumeStateEn);
  resume.basic.name = "Li";
  resume.basic.location = "CA";
  resume.experience = [
    {
      id: "exp-1",
      company: "Strong",
      position: "Staff Engineer",
      date: "2020-2024",
      visible: true,
      details:
        "<p>Built <strong>Strong</strong> client pipeline on Linux (CA) with 1 000 000 000 requests/day during 2022-01 - 2025-01 and 2022.01 - 2025.01. Call +1 (415) 555-0199 about Project Hyperion.</p>" +
        "<ul><li><span>Span</span> and <code>Code</code> scale reliably across locations for Li.</li></ul>",
    },
    {
      id: "exp-2",
      company: "Span",
      position: "Engineer",
      date: "2018-2020",
      visible: true,
      details: "<p>Worked at Span and Code on Project Hyperion.</p>",
    },
    {
      id: "exp-3",
      company: "Code",
      position: "Engineer",
      date: "2016-2018",
      visible: true,
      details: "<p>Built Unicode tooling at Code.</p>",
    },
  ];
  resume.projects = [
    {
      id: "proj-1",
      name: "Project Hyperion",
      role: "Lead",
      date: "2022-01 - 2024-06",
      visible: true,
      description: "<p>Led Project Hyperion from 2020-2024 with phone 090-1234-5678.</p>",
    },
  ];
  resume.customData = {
    awards: [
      {
        id: "c1",
        title: "Award from Strong",
        subtitle: "CA Chapter",
        dateRange: "2022-01 - 2025-01",
        description: "<p>Recognized for Project Hyperion.</p>",
        visible: true,
      },
    ],
  };
  resume.languages = [
    {
      id: "lang-1",
      name: "English",
      level: "C2",
      note: "Worked with Li at Strong (alice@private.test, +1 (415) 555-0199) on Project Hyperion",
      visible: true,
    },
  ];

  const safe = anonymizeResumeData(resume);

  const exp1Details = safe.experience[0].details;
  // HTML tags intact
  assert.match(exp1Details, /<strong>Company A<\/strong>/);
  assert.match(exp1Details, /<ul><li><span>Company B<\/span> and <code>Company C<\/code>/);
  // Word boundaries prevent mid-word corruption
  assert.ok(exp1Details.includes("Built"), "must not corrupt Built with Li");
  assert.ok(exp1Details.includes("client"), "must not corrupt client with Li");
  assert.ok(exp1Details.includes("Linux"), "must not corrupt Linux with Li");
  assert.ok(exp1Details.includes("scale"), "must not corrupt scale with CA");
  assert.ok(exp1Details.includes("locations"), "must not corrupt locations with CA");
  assert.ok(exp1Details.includes("([Redacted])"), "whole-word CA must be redacted");
  assert.ok(exp1Details.includes("for Candidate Name."), "whole-word Li must be redacted");
  assert.ok(safe.experience[2].details.includes("Unicode"), "must not corrupt Unicode with Code");

  // Date ranges and spaced large numbers preserved; real phone numbers redacted
  assert.ok(exp1Details.includes("1 000 000 000"), "spaced large numbers must be preserved");
  assert.ok(exp1Details.includes("2022-01 - 2025-01"), "ISO month range must be preserved");
  assert.ok(exp1Details.includes("2022.01 - 2025.01"), "dot month range must be preserved");
  assert.ok(!exp1Details.includes("415"), "real US phone must be redacted");
  assert.equal(safe.customData.awards[0].dateRange, "2022-01 - 2025-01");

  // Project name redacted across descriptions & experience
  assert.equal(safe.projects[0].name, "Project A");
  assert.ok(!exp1Details.includes("Project Hyperion"));
  assert.ok(exp1Details.includes("Project A"));
  assert.ok(safe.projects[0].description.includes("Project A"));
  assert.ok(safe.projects[0].description.includes("2020-2024"));
  assert.ok(!safe.projects[0].description.includes("090-1234-5678"));
  assert.ok(safe.customData.awards[0].description.includes("Project A"));

  // languages[].note redacted
  const langNote = safe.languages?.[0].note ?? "";
  assert.ok(!langNote.includes("alice@private.test"));
  assert.ok(!langNote.includes("415"));
  assert.ok(!langNote.includes("Project Hyperion"));
  assert.ok(!langNote.includes("Strong"));
  assert.ok(langNote.includes("Company A"));
  assert.ok(langNote.includes("Project A"));
});

test("buildCleanResumeDocxBytes strips XML control chars, preserves OOXML order, custom hrefs, and mixed p/li blocks", async () => {
  const resume: ResumeData = structuredClone(initialResumeStateEn);
  resume.basic.name = "Alice\x00\x07\x0B\x1F\uFFFE\uFFFF Smith";
  resume.basic.customFields = [
    {
      id: "cf-github",
      label: "GitHub",
      value: "https://github.com/alicesmith",
      displayText: "github.com/alicesmith",
      visible: true,
    },
  ];
  resume.experience = [
    {
      id: "e1",
      company: "Acme\x08 Corp",
      position: "Senior Engineer",
      date: "2022-01 - Present",
      visible: true,
      details:
        "<p>Led core infrastructure team.</p><ul><li><p>Cut P99 latency by 40%</p></li><li><p>Automated deployments</p></li></ul><p>Closing summary.</p>",
    },
  ];
  resume.languages = [
    { id: "l1", name: "English", level: "Native", note: "", visible: true },
  ];

  const bytes = buildCleanResumeDocxBytes(resume, {
    locale: "en",
    translateLabel: (key) => (key === "languagesLabel" ? "Spoken Languages" : key),
  });
  const entries = await readZipEntries(bytes);
  const documentXml = decodeUtf8(entries.get("word/document.xml")!);
  const relsXml = decodeUtf8(entries.get("word/_rels/document.xml.rels")!);

  // 1. No XML 1.0 illegal control chars remain
  assert.equal(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/.test(documentXml), false);
  assert.ok(documentXml.includes("Alice Smith"));
  assert.ok(documentXml.includes("Acme Corp"));

  // 2. OOXML schema element ordering
  // Section heading w:pPr: keepNext -> pBdr -> spacing
  const headingPpr = documentXml.match(/<w:pPr><w:keepNext\/><w:pBdr>[\s\S]*?<\/w:pPr>/);
  assert.ok(headingPpr, "section heading w:pPr must put <w:pBdr> immediately after <w:keepNext/>");
  assert.ok(
    headingPpr[0].indexOf("<w:pBdr>") < headingPpr[0].indexOf("<w:spacing"),
    "<w:pBdr> must appear before <w:spacing>"
  );

  // Bullet w:pPr: spacing -> ind
  const bulletPpr = documentXml.match(/<w:pPr><w:spacing[^>]*\/><w:ind[^>]*\/><\/w:pPr>/);
  assert.ok(bulletPpr, "bullet w:pPr must put <w:spacing/> before <w:ind/>");
  assert.equal(
    /<w:pPr><w:ind[^>]*\/><w:spacing/.test(documentXml),
    false,
    "<w:ind/> must never appear before <w:spacing/>"
  );

  // Hyperlink w:rPr: color -> sz -> szCs -> u
  const linkRpr = documentXml.match(
    /<w:hyperlink[^>]*><w:r><w:rPr>([\s\S]*?)<\/w:rPr>/
  );
  assert.ok(linkRpr, "hyperlink run should have w:rPr");
  const rprContent = linkRpr[1];
  assert.ok(
    rprContent.indexOf("<w:color") < rprContent.indexOf("<w:sz ") &&
      rprContent.indexOf("<w:sz ") < rprContent.indexOf("<w:szCs") &&
      rprContent.indexOf("<w:szCs") < rprContent.indexOf("<w:u "),
    "w:rPr order must be color -> sz -> szCs -> u"
  );

  // 3. Custom field href creates a real OOXML hyperlink relationship even when displayText lacks https://
  assert.ok(
    relsXml.includes('Target="https://github.com/alicesmith"'),
    "rels must include custom field href target"
  );
  assert.ok(
    documentXml.includes("github.com/alicesmith"),
    "document must render custom field display text"
  );

  // 4. Mixed <p> + <ul><li> keeps <p> non-bulleted and only <li> bulleted
  const pMatches = documentXml.match(/<w:p>[\s\S]*?<\/w:p>/g) ?? [];
  const introP = pMatches.find((p) => p.includes("Led core infrastructure team."));
  const bullet1P = pMatches.find((p) => p.includes("Cut P99 latency by 40%"));
  const bullet2P = pMatches.find((p) => p.includes("Automated deployments"));
  const closingP = pMatches.find((p) => p.includes("Closing summary."));
  assert.ok(introP && !introP.includes("<w:ind") && !introP.includes("•  "));
  assert.ok(bullet1P && bullet1P.includes("<w:ind") && bullet1P.includes("•  "));
  assert.ok(bullet2P && bullet2P.includes("<w:ind") && bullet2P.includes("•  "));
  assert.ok(closingP && !closingP.includes("<w:ind") && !closingP.includes("•  "));

  // 5. translateLabel applied to languagesLabel
  assert.ok(documentXml.includes("Spoken Languages: English"));
});

test("normalizeCheckoutUrl only allows http/https checkout URLs", () => {
  assert.equal(
    normalizeCheckoutUrl("  https://checkout.example.com/pro  "),
    "https://checkout.example.com/pro"
  );
  assert.equal(
    normalizeCheckoutUrl("HTTP://localhost:3000/pay"),
    "HTTP://localhost:3000/pay"
  );
  assert.equal(normalizeCheckoutUrl("javascript:alert(1)"), "");
  assert.equal(normalizeCheckoutUrl("data:text/html,<h1>x</h1>"), "");
  assert.equal(normalizeCheckoutUrl("/relative/path"), "");
  assert.equal(normalizeCheckoutUrl(""), "");
  assert.equal(normalizeCheckoutUrl(undefined), "");
});
