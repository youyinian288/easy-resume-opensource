import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { submitIndexNow } from "../scripts/submit-indexnow.mjs";

test("IndexNow submits sitemap changes and keeps the last accepted state on failure", async (t) => {
  const assets = await mkdtemp(join(tmpdir(), "indexnow-test-"));
  t.after(() => rm(assets, { recursive: true, force: true }));
  const state = join(assets, "state", "pages.json");
  const host = "resume.test";
  const origin = `https://${host}`;
  const key = "indexnow-test-key";
  await writeFile(join(assets, `${key}.txt`), key);
  await mkdir(join(assets, "en"));

  const render = async (pages, build) => {
    const sitemap = Object.keys(pages).map(
      (path) => `<url><loc>${origin}/${path}</loc><lastmod>${build}</lastmod></url>`,
    );
    await writeFile(join(assets, "sitemap.xml"), `<urlset>${sitemap.join("")}</urlset>`);
    for (const [path, title] of Object.entries(pages)) {
      await writeFile(
        join(assets, `${path}.html`),
        `<title>${title}</title><link rel="modulepreload" href="/assets/${build}.js">` +
        `<script src="/assets/${build}.js"></script><script type="application/ld+json">{"name":"${title}"}</script>`,
      );
    }
  };

  let status = 200;
  const requests = [];
  const fetcher = async (url, options) => {
    assert.equal(url, "https://api.indexnow.org/indexnow");
    assert.equal(options.method, "POST");
    requests.push(JSON.parse(options.body));
    return { status };
  };

  const initialPages = { en: "Home", "en/guide": "Guide", "en/old": "Old" };
  await render(initialPages, "first");
  await submitIndexNow(assets, state, key, fetcher);
  assert.deepEqual(requests.shift(), {
    host,
    key,
    keyLocation: `${origin}/${key}.txt`,
    urlList: [`${origin}/en`, `${origin}/en/guide`, `${origin}/en/old`],
  });

  await render(initialPages, "second");
  await submitIndexNow(assets, state, key, fetcher);
  assert.deepEqual(requests, []);
  const acceptedState = await readFile(state, "utf8");

  await render({ en: "Home", "en/guide": "Updated guide", "en/new": "New" }, "third");
  status = 503;
  await assert.rejects(submitIndexNow(assets, state, key, fetcher), /HTTP 503/);
  assert.equal(await readFile(state, "utf8"), acceptedState);
  const rejectedPayload = requests.shift();
  assert.deepEqual(rejectedPayload.urlList, [
    `${origin}/en/guide`,
    `${origin}/en/new`,
    `${origin}/en/old`,
  ]);

  status = 202;
  await submitIndexNow(assets, state, key, fetcher);
  assert.deepEqual(requests.shift(), rejectedPayload);
  await submitIndexNow(assets, state, key, fetcher);
  assert.deepEqual(requests, []);

  // Domain migration: changing origin resets saved state and submits all new URLs.
  const newHost = "cv.example.org";
  const newOrigin = `https://${newHost}`;
  const migratedSitemap = ["en", "en/guide"].map(
    (path) => `<url><loc>${newOrigin}/${path}</loc><lastmod>fourth</lastmod></url>`,
  );
  await writeFile(join(assets, "sitemap.xml"), `<urlset>${migratedSitemap.join("")}</urlset>`);
  await submitIndexNow(assets, state, key, fetcher);
  assert.deepEqual(requests.shift(), {
    host: newHost,
    key,
    keyLocation: `${newOrigin}/${key}.txt`,
    urlList: [`${newOrigin}/en`, `${newOrigin}/en/guide`],
  });
});
