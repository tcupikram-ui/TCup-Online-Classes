/* Tea Cup Online Classes — service worker
   Makes the site installable as an app and keeps it working offline
   after the first visit. Bump CACHE_VERSION whenever index.html,
   the icons or this file change, so visitors get the new version. */
const CACHE_VERSION = "tea-cup-v5";
const CORE = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./offline.html",
  "./apple-touch-icon.png",
  "./favicon.ico",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./og-image.jpg",
  "./English.m4a",
  "./French.m4a",
  "./Arabic.m4a",
  "./milk_bar_shadow_reading.html"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(CORE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // fonts, forms, CDNs: network only

  if (request.mode === "navigate") {
    // Network first for the page itself, so updates show immediately;
    // fall back to the cached page, then to offline.html.
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put("./index.html", copy));
          return response;
        })
        .catch(() =>
          caches
            .match("./index.html", { ignoreSearch: true })
            .then((hit) => hit || caches.match("./offline.html"))
        )
    );
    return;
  }

  // Same-origin assets (icons, manifest, images): cache first, refresh in background.
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((hit) => {
      const network = fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => hit);
      return hit || network;
    })
  );
});
