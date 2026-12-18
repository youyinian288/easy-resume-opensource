import assert from "node:assert/strict";
import test from "node:test";
import { photoImageSource } from "../src/utils/imageUtils";
import { TEMPLATE_SNAPSHOT_MANIFEST } from "../src/generated/templateSnapshotManifest";
import {
  getTemplatePlaceholderSrc,
  getTemplateSnapshotSrc,
  getTemplateSnapshotSrcSet,
  getTemplateThumbnailSrc,
} from "../src/lib/templatePreview";

test("photoImageSource and template snapshot manifest resolve WebP variants and LQIP placeholders", () => {
  assert.equal(photoImageSource("/avatar.png"), "/avatar.webp");
  assert.equal(photoImageSource("data:image/webp;base64,abc"), "data:image/webp;base64,abc");
  assert.equal(
    photoImageSource("https://cdn.example.com/avatar.jpg"),
    "/api/proxy/image?url=https%3A%2F%2Fcdn.example.com%2Favatar.jpg"
  );

  for (const locale of ["zh", "en"] as const) {
    const full = getTemplateSnapshotSrc(TEMPLATE_SNAPSHOT_MANIFEST, locale, "classic");
    const thumb = getTemplateThumbnailSrc(TEMPLATE_SNAPSHOT_MANIFEST, locale, "classic");
    const srcSet = getTemplateSnapshotSrcSet(TEMPLATE_SNAPSHOT_MANIFEST, locale, "classic");
    const lqip = getTemplatePlaceholderSrc(TEMPLATE_SNAPSHOT_MANIFEST, locale, "classic");

    assert.match(full ?? "", /^\/template-snapshots\/(zh|en)\/classic\.webp\?v=/);
    assert.match(thumb ?? "", /^\/template-snapshots\/(zh|en)\/classic-400w\.webp\?v=/);
    assert.ok(srcSet?.includes("400w") && srcSet?.includes("800w"));
    assert.match(lqip ?? "", /^data:image\/webp;base64,/);
  }
});
