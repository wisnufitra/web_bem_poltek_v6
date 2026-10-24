// public/sw.js
// Tahap 2 (2026-10-17): service worker lama memakai cache-first untuk SEMUA permintaan same-origin dengan
// nama cache tetap "bem-poltek-v1" dan pre-cache "/" + "/index.html". Akibatnya setelah deploy pengunjung lama
// terus dilayani index.html lama (yang menunjuk ke file JS ber-hash yang sudah tidak ada -> layar kosong) dan
// TIDAK PERNAH menerima versi/header keamanan baru. Strategi sekarang:
//   - Navigasi (HTML)         : jaringan dulu, cache hanya sebagai cadangan offline.
//   - /assets/* (ber-hash)    : cache dulu (isinya tidak pernah berubah untuk URL yang sama). Dulu /static/* (CRA);
//                               sejak migrasi ke Vite (Tahap 6) aset ber-hash ada di /assets/.
//   - Lainnya (gambar, dll.)  : jaringan dulu, cadangan cache.
// Mengganti nama cache + skipWaiting/clients.claim membuat versi ini langsung menggantikan yang lama.
const CACHE_NAME = "bem-poltek-v3";
const PRECACHE = ["/manifest.json", "/logo-bempoltek2.png"];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE)).catch(() => {})
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

const putInCache = (req, res) => {
  if (res && res.ok && res.type === "basic") {
    const copy = res.clone();
    caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
  }
  return res;
};

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Hanya GET same-origin. POST (upload), lintas-origin (Google Apps Script, Firebase, dsb.) dibiarkan native.
  if (req.method !== "GET" || url.origin !== self.location.origin) return;

  // Navigasi / HTML: jaringan dulu
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => putInCache(new Request("/index.html"), res))
        .catch(() => caches.match("/index.html").then((r) => r || Response.error()))
    );
    return;
  }

  // Aset ber-hash: cache dulu
  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(
      caches.match(req).then((cached) => cached || fetch(req).then((res) => putInCache(req, res)))
    );
    return;
  }

  // Lainnya: jaringan dulu, cadangan cache
  event.respondWith(
    fetch(req).then((res) => putInCache(req, res)).catch(() => caches.match(req).then((r) => r || Response.error()))
  );
});
