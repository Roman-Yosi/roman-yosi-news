const CACHE_NAME = "roman-yosi-news-v4";
const BASE_PATH = "/roman-yosi-news/";

const FILES_TO_CACHE = [
  BASE_PATH,
  BASE_PATH + "index.html",
  BASE_PATH + "manifest.json",
  BASE_PATH + "icon-192.png",
  BASE_PATH + "icon-512.png",
  BASE_PATH + "icon-maskable-512.png"
];

// Instalasi Service Worker
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(FILES_TO_CACHE))
      .then(() => self.skipWaiting())
  );
});

// Aktifkan cache versi terbaru
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys =>
        Promise.all(
          keys
            .filter(key =>
              key.startsWith("roman-yosi-news-") &&
              key !== CACHE_NAME
            )
            .map(key => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// Periksa halaman yang tidak boleh disimpan
function isExcludedPage(pathname) {
  return [
    "login.html",
    "dashboard.html",
    "admin.html"
  ].some(page => pathname.endsWith("/" + page));
}

// Pengelolaan permintaan
self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Hanya mengelola permintaan dari website sendiri
  if (url.origin !== self.location.origin) return;

  // Jangan menyimpan halaman admin, login, dan dashboard
  if (isExcludedPage(url.pathname)) return;

  // Abaikan permintaan Firebase dan API
  if (
    url.pathname.includes("/api/") ||
    url.pathname.includes("/__/")
  ) return;

  // Halaman website: jaringan dahulu, cache jika offline
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();

            caches.open(CACHE_NAME)
              .then(cache => cache.put(request, copy));
          }

          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);

          if (cached) return cached;

          const homepage = await caches.match(BASE_PATH);

          if (homepage) return homepage;

          return new Response(
            "Anda sedang offline. Silakan periksa koneksi internet.",
            {
              status: 503,
              headers: {
                "Content-Type": "text/plain; charset=utf-8"
              }
            }
          );
        })
    );

    return;
  }

  // File gambar, CSS, JavaScript, dan aset lainnya
  event.respondWith(
    caches.match(request).then(cached => {
      const networkRequest = fetch(request)
        .then(response => {
          if (
            response.ok &&
            response.type === "basic"
          ) {
            const copy = response.clone();

            caches.open(CACHE_NAME)
              .then(cache => cache.put(request, copy));
          }

          return response;
        });

      return cached || networkRequest.catch(() =>
        new Response("", { status: 503 })
      );
    })
  );
});
