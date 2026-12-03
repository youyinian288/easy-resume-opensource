const CACHE_PREFIX = "lucky-resume-offline-";
const PRECACHE = `${CACHE_PREFIX}${PRECACHE_VERSION}`;
const RUNTIME_CACHE = `${PRECACHE}-fonts`;
const precachePaths = new Set(PRECACHE_URLS);

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(PRECACHE);
    try {
      for (let index = 0; index < PRECACHE_URLS.length; index += 12) {
        const requests = PRECACHE_URLS.slice(index, index + 12)
          .map((path) => new Request(new URL(path, self.location.origin), { cache: "reload" }));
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
      key.startsWith(CACHE_PREFIX) && key !== PRECACHE && key !== RUNTIME_CACHE
    )).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || request.headers.has("range")) return;

  if (request.mode === "navigate") {
    if (/^\/(?:app|en|zh)(?:\/|$)|^\/$/.test(url.pathname)) {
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

  // Extra glyph subsets and the large vector PDF fonts are cached when used.
  if (/^\/fonts\/(?:resume\/[^/]+\.woff2|[^/]+\.otf)$/.test(url.pathname)) {
    const font = (async () => {
      const cached = await caches.match(request, { cacheName: RUNTIME_CACHE });
      if (cached) return { response: cached };
      const response = await fetch(request);
      const copy = response.status === 200 && !response.redirected ? response.clone() : null;
      return { response, copy };
    })();
    event.respondWith(font.then(({ response }) => response));
    event.waitUntil(font.then(async ({ copy }) => {
      if (!copy) return;
      const cache = await caches.open(RUNTIME_CACHE);
      await cache.put(request, copy);
    }).catch(() => {
      // A font download can still succeed if the browser denies cache writes.
    }));
  }
});
