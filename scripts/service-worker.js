const CACHE_PREFIX = "lucky-resume-offline-";
const PRECACHE = `${CACHE_PREFIX}${PRECACHE_VERSION}`;
// Keep content-hashed font slices across app deploys so updates do not force re-downloading fonts.
const RUNTIME_FONT_CACHE = `${CACHE_PREFIX}fonts-v1`;
const RUNTIME_ASSET_CACHE = `${PRECACHE}-assets`;
const RUNTIME_MEDIA_CACHE = `${PRECACHE}-media`;
const precachePaths = new Set(PRECACHE_URLS);
const IMMUTABLE_PRECACHE_RE = /^\/(?:assets\/|fonts\/(?:resume|ui)\/[^/]+\.[a-f0-9]{12}\.woff2$)/;

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(PRECACHE);
    try {
      for (let index = 0; index < PRECACHE_URLS.length; index += 2) {
        const requests = PRECACHE_URLS.slice(index, index + 2)
          .map((path) => new Request(
            new URL(path, self.location.origin),
            { cache: IMMUTABLE_PRECACHE_RE.test(path) ? "default" : "reload" }
          ));
        await cache.addAll(requests);
      }
    } catch (error) {
      await caches.delete(PRECACHE);
      throw error;
    }
  })());
});

self.addEventListener("activate", (event) => {
  // Let an update wait for old tabs to close before deleting their asset cache.
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => (
      key.startsWith(CACHE_PREFIX) &&
      key !== PRECACHE &&
      key !== RUNTIME_FONT_CACHE &&
      key !== RUNTIME_ASSET_CACHE &&
      key !== RUNTIME_MEDIA_CACHE
    )).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

const respondCacheFirst = (event, request, cacheName) => {
  const result = (async () => {
    const cached = await caches.match(request, { cacheName });
    if (cached) return { response: cached };
    const response = await fetch(request);
    const copy = response.status === 200 && !response.redirected ? response.clone() : null;
    return { response, copy };
  })();
  event.respondWith(result.then(({ response }) => response));
  event.waitUntil(result.then(async ({ copy }) => {
    if (!copy) return;
    const cache = await caches.open(cacheName);
    await cache.put(request, copy);
  }).catch(() => {
    // Asset download can still succeed if the browser denies cache writes.
  }));
};

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || request.headers.has("range")) return;

  if (request.mode === "navigate") {
    if (/^\/(?:app|en|zh(?:-hant)?|ja|de|fr)(?:\/|$)|^\/$/.test(url.pathname)) {
      event.respondWith(fetch(request).catch(async (error) => {
        const shell = await caches.match("/_shell.html", { cacheName: PRECACHE });
        if (shell) return shell;
        throw error;
      }));
    }
    return;
  }

  if (precachePaths.has(url.pathname)) {
    event.respondWith((async () => {
      const cached = await caches.match(url.pathname, { cacheName: PRECACHE });
      return cached || fetch(request);
    })());
    return;
  }

  // Cache lazy-loaded JS/CSS chunks on first use so export, AI, and secondary
  // locales work offline after first visit without bloating initial install.
  if (/^\/assets\/.+\.(?:css|m?js|woff2?|png|svg|webp|avif)$/.test(url.pathname)) {
    respondCacheFirst(event, request, RUNTIME_ASSET_CACHE);
    return;
  }

  // Extra glyph subsets, UI font subsets, serif slices, and fallback OTF fonts persist across deploys.
  if (/^\/fonts\/(?:(?:resume|ui)\/[^/]+\.woff2|[^/]+\.otf)$/.test(url.pathname)) {
    respondCacheFirst(event, request, RUNTIME_FONT_CACHE);
    return;
  }

  // Cache viewed marketing/template imagery on demand instead of blocking install bandwidth.
  if (/^\/(?:landing|template-snapshots)\/.+\.(?:webp|avif|png|jpe?g|svg)$/.test(url.pathname)) {
    respondCacheFirst(event, request, RUNTIME_MEDIA_CACHE);
  }
});
