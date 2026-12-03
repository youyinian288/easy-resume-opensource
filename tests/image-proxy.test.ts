import assert from "node:assert/strict";
import test from "node:test";
import { createImageProxyHandler } from "../src/lib/server/image-proxy";
import { photoImageSource } from "../src/utils/imageUtils";
import { TEMPLATE_SNAPSHOT_MANIFEST } from "../src/generated/templateSnapshotManifest";
import {
  getTemplatePlaceholderSrc,
  getTemplateSnapshotSrc,
  getTemplateSnapshotSrcSet,
  getTemplateThumbnailSrc,
} from "../src/lib/templatePreview";

const SAMPLE_PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);

function createMockEdgeCache() {
  const store = new Map<string, Response>();
  return {
    store,
    cache: {
      async match(req: RequestInfo | URL) {
        const key = typeof req === "string" ? req : req instanceof URL ? req.href : req.url;
        const found = store.get(key);
        return found ? found.clone() : undefined;
      },
      async put(req: RequestInfo | URL, res: Response) {
        const key = typeof req === "string" ? req : req instanceof URL ? req.href : req.url;
        store.set(key, res.clone());
      },
      async delete() {
        return false;
      },
    } as unknown as Cache,
  };
}

test("image proxy caches upstream images in Cloudflare edge Cache API and supports HEAD / 304", async () => {
  let upstreamCalls = 0;
  const { cache, store } = createMockEdgeCache();
  let cfPassed: Record<string, unknown> | undefined;

  const handler = createImageProxyHandler({
    isWorkersRuntime: true,
    edgeCache: cache,
    fetcher: async (_url, init) => {
      upstreamCalls += 1;
      cfPassed = (init as RequestInit & { cf?: Record<string, unknown> }).cf;
      return new Response(SAMPLE_PNG, {
        status: 200,
        headers: { "Content-Type": "image/png" },
      });
    },
  });

  const target = encodeURIComponent("https://universitylogos.top/uni_logo/pku.png");
  const first = await handler(
    new Request(`https://resume.example.com/api/proxy/image?url=${target}&w=120`)
  );
  assert.equal(first.status, 200);
  assert.match(first.headers.get("content-security-policy") ?? "", /sandbox/);
  assert.equal(first.headers.get("x-proxy-cache"), "MISS");
  assert.match(first.headers.get("cache-control") ?? "", /immutable/);
  assert.equal((await first.arrayBuffer()).byteLength, SAMPLE_PNG.byteLength);
  assert.equal(upstreamCalls, 1);
  assert.equal(store.size, 1);
  assert.deepEqual((cfPassed as any)?.image?.width, 120);

  const etag = first.headers.get("etag");
  assert.ok(etag);

  // HEAD request hits in-memory cache without re-fetching upstream or returning body
  const headRes = await handler(
    new Request(`https://resume.example.com/api/proxy/image?url=${target}&w=120`, {
      method: "HEAD",
    })
  );
  assert.equal(headRes.status, 200);
  assert.equal(headRes.headers.get("x-proxy-cache"), "HIT");
  assert.equal(headRes.headers.get("content-length"), String(SAMPLE_PNG.byteLength));
  assert.equal((await headRes.arrayBuffer()).byteLength, 0);
  assert.equal(upstreamCalls, 1);

  // Conditional request with matching ETag returns 304
  const notModified = await handler(
    new Request(`https://resume.example.com/api/proxy/image?url=${target}&w=120`, {
      headers: { "If-None-Match": etag! },
    })
  );
  assert.equal(notModified.status, 304);
  assert.equal(upstreamCalls, 1);

  // Simulate a fresh Worker isolate with cold memory cache but warm edge Cache API
  const coldIsolateHandler = createImageProxyHandler({
    isWorkersRuntime: true,
    edgeCache: cache,
    fetcher: async () => {
      upstreamCalls += 1;
      throw new Error("should not call upstream when edge cache hits");
    },
  });
  const edgeHit = await coldIsolateHandler(
    new Request(`https://resume.example.com/api/proxy/image?url=${target}&w=120`)
  );
  assert.equal(edgeHit.status, 200);
  assert.equal(edgeHit.headers.get("x-proxy-cache"), "EDGE-HIT");
  assert.equal(upstreamCalls, 1);
});

test("image proxy does not automatically follow upstream redirects", async () => {
  const handler = createImageProxyHandler({
    edgeCache: null,
    fetcher: async (_url, init) => {
      assert.equal(init.redirect, "manual");
      return new Response(null, { status: 302, headers: { Location: "http://127.0.0.1/" } });
    },
  });
  const response = await handler(new Request(
    "https://resume.example.com/api/proxy/image?url=https%3A%2F%2Fexample.com%2Fimage.png"
  ));
  assert.notEqual(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
});

test("image proxy rejects loopback on Workers, non-image MIME types, and oversized payloads", async () => {
  const handler = createImageProxyHandler({
    isWorkersRuntime: true,
    edgeCache: null,
    fetcher: async (url) => {
      if (url.includes("html-page")) {
        return new Response("<html>error</html>", {
          status: 200,
          headers: { "Content-Type": "text/html" },
        });
      }
      if (url.includes("huge")) {
        return new Response(new Uint8Array(8), {
          status: 200,
          headers: {
            "Content-Type": "image/png",
            "Content-Length": String(10 * 1024 * 1024),
          },
        });
      }
      return new Response(SAMPLE_PNG, {
        status: 200,
        headers: { "Content-Type": "application/octet-stream" },
      });
    },
  });

  const loopback = await handler(
    new Request("https://resume.example.com/api/proxy/image?url=http%3A%2F%2F127.0.0.1%3A8080%2Fa.png")
  );
  assert.equal(loopback.status, 400);

  const nonImage = await handler(
    new Request("https://resume.example.com/api/proxy/image?url=https%3A%2F%2Fcdn.example.com%2Fhtml-page")
  );
  assert.equal(nonImage.status, 502);
  assert.equal(nonImage.headers.get("cache-control"), "no-store");

  const huge = await handler(
    new Request("https://resume.example.com/api/proxy/image?url=https%3A%2F%2Fcdn.example.com%2Fhuge.png")
  );
  assert.equal(huge.status, 413);

  // Octet-stream with .png extension infers image/png cleanly
  const inferred = await handler(
    new Request("https://resume.example.com/api/proxy/image?url=https%3A%2F%2Fcdn.example.com%2Flogo.png")
  );
  assert.equal(inferred.status, 200);
  assert.equal(inferred.headers.get("content-type"), "image/png");
});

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
