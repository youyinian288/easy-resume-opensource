import test from "node:test";
import assert from "node:assert/strict";
import {
  analyzeResumeFontSlices,
  getPdfFontSliceSources,
} from "../src/utils/fonts";

const SERIF = '"Source Han Serif SC", "Noto Serif SC", serif';
const SANS = '"Noto Sans SC", "Noto Sans CJK SC", sans-serif';

test("analyzeResumeFontSlices uses only core slice for standard Chinese/English/DE/FR resumes", () => {
  const sample =
    "张三\n\t高级前端工程师 • React / TypeScript 🚀💼\r\n" +
    "Müller Straße Größe · Éléonore façade œuvre €100,000";

  const sansPlan = analyzeResumeFontSlices(sample, SANS);
  assert.deepEqual(sansPlan, {
    primarySlices: ["core"],
    fallbackSansSlices: [],
    needsLatinExt: false,
  });

  const serifPlan = analyzeResumeFontSlices(sample, SERIF);
  assert.deepEqual(serifPlan, {
    primarySlices: ["core"],
    fallbackSansSlices: [],
    needsLatinExt: false,
  });
});

test("analyzeResumeFontSlices adds only required l2, CJK ext, Hangul, and LatinExt slices", () => {
  // GB2312 L2 character: 窦 (U+7AA6)
  const l2Plan = analyzeResumeFontSlices("窦先生", SERIF);
  assert.deepEqual(l2Plan, {
    primarySlices: ["core", "l2"],
    fallbackSansSlices: [],
    needsLatinExt: false,
  });

  // Hangul (U+D55C, U+AD6D, U+C5B4) -> Serif has no Hangul, so only Noto ext4 is added
  const hangulPlan = analyzeResumeFontSlices("张三 한국어", SERIF);
  assert.deepEqual(hangulPlan, {
    primarySlices: ["core"],
    fallbackSansSlices: ["ext4"],
    needsLatinExt: false,
  });

  // Japanese Kana + Kanji (履歴書 テスト)
  const jpPlan = analyzeResumeFontSlices("履歴書 テスト", SANS);
  assert.deepEqual(jpPlan.primarySlices, ["core", "ext1", "ext2"]);
  assert.deepEqual(jpPlan.fallbackSansSlices, []);
  assert.equal(jpPlan.needsLatinExt, false);

  // Polish diacritic Ł (U+0141) triggers LatinExt fallback
  const plPlan = analyzeResumeFontSlices("Łukasz", SANS);
  assert.deepEqual(plPlan.primarySlices, ["core"]);
  assert.equal(plPlan.needsLatinExt, true);
});

test("getPdfFontSliceSources resolves hashed WOFF2 URLs for all weights", () => {
  const coreSources = getPdfFontSliceSources(SANS, "core");
  assert.equal(coreSources.length, 3);
  assert.deepEqual(
    coreSources.map((s) => s.weight).sort((a, b) => a - b),
    [400, 500, 700]
  );
  for (const src of coreSources) {
    assert.match(src.url, /^\/fonts\/resume\/NotoSansSC-.*\.core\.[a-f0-9]{12}\.woff2$/);
  }
});
