const CACHE_NAME = "fieldly-pwa-v1";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("fieldly-pwa-") && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Never intercept non-GET requests (POST/PUT/PATCH/DELETE, uploads, auth mutations)
  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);

  // Never intercept cross-origin requests (Supabase, map tiles, OAuth, external APIs)
  if (url.origin !== self.location.origin) {
    return;
  }

  // Never intercept API routes, auth callbacks, service worker, or manifest
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/auth/") ||
    url.pathname === "/sw.js" ||
    url.pathname === "/manifest.webmanifest"
  ) {
    return;
  }

  // Cache-first for immutable Next.js static chunks and PWA icons
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/")
  ) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(request).then((cached) => {
          if (cached) {
            return cached;
          }
          return fetch(request).then((response) => {
            if (response && response.ok && response.type === "basic") {
              cache.put(request, response.clone()).catch(() => {});
            }
            return response;
          });
        })
      )
    );
    return;
  }

  // Lightweight network-first navigation fallback for offline resilience
  if (request.mode === "navigate") {
    // Skip caching navigations containing auth/recovery parameters
    if (
      url.searchParams.has("code") ||
      url.searchParams.has("token_hash") ||
      url.searchParams.has("access_token") ||
      url.searchParams.has("refresh_token")
    ) {
      return;
    }

    event.respondWith(
      fetch(request)
        .then((response) => {
          if (
            response &&
            response.ok &&
            response.type === "basic" &&
            !response.redirected
          ) {
            const copy = response.clone();
            caches
              .open(CACHE_NAME)
              .then((cache) => cache.put(request, copy))
              .catch(() => {});
          }
          return response;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_NAME);
          const cached = await cache.match(request);
          if (cached) {
            return cached;
          }
          const rootFallback = await cache.match("/");
          if (rootFallback) {
            return rootFallback;
          }
          return new Response("Fieldly is offline. Reconnect to load this page.", {
            status: 503,
            statusText: "Service Unavailable",
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          });
        })
    );
  }
});
