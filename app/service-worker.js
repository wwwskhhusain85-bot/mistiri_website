const CACHE_NAME = "mistiri-app-v1";
const APP_SHELL = [
  "/app/",
  "/app/index.html",
  "/app/manifest.json",
  "/app/flutter.js",
  "/app/flutter_bootstrap.js",
  "/app/main.dart.js",
  "/app/flutter_service_worker.js",
  "/app/favicon.png",
  "/app/icons/Icon-192.png",
  "/app/icons/Icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(APP_SHELL.map((url) => cache.add(url).catch(() => undefined)))
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith("/app/")) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => {
          if (event.request.mode === "navigate") {
            return caches.match("/app/index.html");
          }
          return new Response("", { status: 503, statusText: "Offline" });
        });
    })
  );
});
