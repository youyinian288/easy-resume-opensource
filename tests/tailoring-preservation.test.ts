import assert from "node:assert/strict";
import test from "node:test";
import { initialResumeStateEn } from "../src/config/initialResumeData";
import { filterEntriesByTag, hideBulletAt, restoreHiddenBulletAt } from "../src/utils/masterResume";
import { buildAllResumesZipBlob, restoreResumesFromZipBuffer } from "../src/utils/zipBackup";
import { parseAndNormalizeResumeJson } from "../src/utils/resumeJsonImport";

const html = '<ol class="custom-list-ordered"><li><p><strong>One</strong></p></li><li><a href="https://example.org">Two</a></li><li>Three</li></ol>';

test("hiding adjacent items and restoring in any order preserves exact markup", () => {
  for (const original of [html, "<p>One</p><ul><li>Two</li></ul><p>Three</p>", "<p>First</p><p><em>Second</em></p><p>Third</p>", "One\nTwo\nThree"]) {
    for (const index of [0, 1, 2]) {
      const a = hideBulletAt(original, [], index);
      const b = hideBulletAt(a.html, a.hiddenBullets, 0);
      const c = hideBulletAt(b.html, b.hiddenBullets, 0);
      const d = restoreHiddenBulletAt(c.html, c.hiddenBullets, index);
      const e = restoreHiddenBulletAt(d.html, d.hiddenBullets, 1);
      assert.equal(restoreHiddenBulletAt(e.html, e.hiddenBullets, 0).html, original);
    }
  }
});

test("switching and clearing tags preserves manual visibility", () => {
  const items = [{ visible: false, tags: ["A"] }, { visible: true, tags: ["B"] }, { visible: false }];
  const a = filterEntriesByTag(items, "A");
  assert.deepEqual(a.map(x => x.visible), [false, false, false]);
  assert.deepEqual(filterEntriesByTag(a, "B"), items);
  assert.deepEqual(filterEntriesByTag(a, null), items);
});

test("ZIP recovery retains tags, manual visibility, hidden rich text and legacy strings", async () => {
  const hidden = hideBulletAt(html, [], 0);
  const fields = { tags: ["JS"], hiddenBullets: [...hidden.hiddenBullets, "Legacy"], visible: false };
  const resume = {
    ...structuredClone(initialResumeStateEn), id: "sample", title: "Backup", templateId: "classic",
    basic: { ...initialResumeStateEn.basic, addressFurigana: "とうきょう", altContactSameAsCurrent: false },
    experience: [{ ...fields, entryType: "career-break", id: "1", company: "A", details: hidden.html, hiddenByTag: true }],
    projects: [{ ...fields, id: "2", name: "B", description: hidden.html }],
  };
  const blob = buildAllResumesZipBlob({ sample: resume });
  const [restored] = await restoreResumesFromZipBuffer(await blob.arrayBuffer());
  assert.equal(restored.basic.addressFurigana, "とうきょう");
  assert.equal(restored.basic.altContactSameAsCurrent, false);
  assert.equal(restored.experience[0].entryType, "career-break");
  for (const item of [restored.experience[0], restored.projects[0]]) {
    assert.deepEqual(item.tags, fields.tags);
    assert.deepEqual(item.hiddenBullets, fields.hiddenBullets);
    assert.equal(item.visible, false);
  }
  assert.equal(filterEntriesByTag(restored.experience, null)[0].visible, true);
  assert.equal(filterEntriesByTag(restored.projects, null)[0].visible, false);
  const exp = restored.experience[0];
  assert.match(restoreHiddenBulletAt(exp.details, exp.hiddenBullets, 0).html, /<strong>One<\/strong>.*Two.*Three/);
  const invalid = { ...resume, experience: [{ ...resume.experience[0], tags: [3, "OK"],
    hiddenBullets: [null, { html: "<li><script>bad()</script>OK</li>", offset: 0 }] }] };
  const clean = parseAndNormalizeResumeJson(JSON.stringify(invalid), { locale: "en" });
  assert.deepEqual(clean.experience[0].tags, ["OK"]);
  assert.deepEqual(clean.experience[0].hiddenBullets, [{ html: "<li>OK</li>", offset: 0 }]);
});
