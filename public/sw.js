// Onyx Events POS - service worker
// Caches the app shell so the POS screen (tiles, cart, checkout) loads and
// works with no connection. Actual data lives in IndexedDB (see lib/db.ts)
// and sales queue/sync independently of this cache.

const CACHE = "onyx-events-shell-v1";
const SHELL_URLS = ["/", "/pos", "/events", "/login", "/manifest.webmanifest"];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL_URLS).catch(() => {}))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return; // POST (sales, API calls) always goes to network/queue

  // Never cache API calls - those need fresh/live data or should fail
  // fast so the app's own offline queue (IndexedDB) takes over.
  if (request.url.includes("/api/")) return;

  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
