/* Service worker pembungkus SIM Kontraktor
   KEAMANAN: hanya menyimpan file tampilan pembungkus di folder ini.
   Permintaan ke Google (aplikasi, login, data) TIDAK PERNAH disentuh atau disimpan. */
const VERSI = 'simk-shell-v3';   // naikkan (v2, v3, …) setiap kali file pembungkus diubah
const FILE_SHELL = [
  './', './index.html', './css/app.css', './js/app.js', './js/config.js', './manifest.webmanifest',
  './icons/icon-96.png', './icons/icon-192.png', './icons/icon-512.png', './icons/favicon.ico'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSI).then((c) => c.addAll(FILE_SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('simk-shell-') && k !== VERSI).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;   // Google & domain lain: lewati
  // Halaman & config: ambil versi terbaru dulu, pakai salinan hanya saat offline
  if (req.mode === 'navigate' || url.pathname.endsWith('/js/config.js')) {
    e.respondWith(fetch(req).then((res) => {
      const copy = res.clone(); caches.open(VERSI).then((c) => c.put(req, copy)); return res;
    }).catch(() => caches.match(req).then((r) => r || caches.match('./index.html'))));
    return;
  }
  // Ikon, CSS, JS pembungkus: dari simpanan, lalu jaringan
  e.respondWith(caches.match(req).then((r) => r || fetch(req)));
});
