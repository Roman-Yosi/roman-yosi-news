const CACHE_NAME = "roman-yosi-news-v3";

const FILES_TO_CACHE = [
  "/roman-yosi-news/",
  "/roman-yosi-news/index.html",
  "/roman-yosi-news/manifest.json",
  "/roman-yosi-news/icon-192.png",
  "/roman-yosi-news/icon-512.png"
];

// Instalasi dan penyimpanan file utama
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(FILES_TO_CACHE))
      .then(() => self.skipWaiting())
  );
});

// Aktifkan versi cache terbaru
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

// Pengelolaan permintaan jaringan
self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  // Jangan cache halaman admin dan login
  if (
    url.pathname.includes("/login.html") ||
    url.pathname.includes("/dashboard.html") ||
    url.pathname.includes("/admin.html")
  ) {
    return;
  }

  event.respondWith(
    fetch(request)
      .then(response => {
        if (response.ok && response.type === "basic") {
          const copy = response.clone();

          caches.open(CACHE_NAME).then(cache => {
            cache.put(request, copy);
          });
        }

        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request);

        if (cached) return cached;

        if (request.mode === "navigate") {
          return caches.match("/roman-yosi-news/");
        }

        return new Response("Anda sedang offline.", {
          status: 503,
          headers: {
            "Content-Type": "text/plain; charset=utf-8"
          }
        });
      })
  );
});
