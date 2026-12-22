/* sw.js — naikkan VERSI_CACHE setiap kali berkas frontend berubah. API Google tidak pernah disimpan di sini. */
const VERSI_CACHE = 'iuran-1.0.0';
const ASET = ['./', './index.html', './verifikasi.html', './manifest.json', './css/style.css', './js/config.js', './js/aturan.js', './js/ikon.js', './js/api.js', './js/gerak.js', './js/ui.js', './js/pdf-buat.js', './js/verifikasi.js', './js/halaman/utama.js', './js/halaman/transaksi.js', './js/halaman/anggota.js', './js/halaman/laporan.js', './js/app.js', './pustaka/gerak.js', './pustaka/qr.js', './pustaka/pdf.js', './font/figtree.woff2', './font/figtree-ext.woff2', './ikon/ikon-192.png', './ikon/apple-180.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSI_CACHE).then((c) => c.addAll(ASET.map((u) => new Request(u, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('iuran-') && x !== VERSI_CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('message', (e) => { if (e.data === 'PAKAI_SEKARANG') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  /* config.js: jaringan dulu, agar perubahan alamat server langsung terpakai */
  if (u.pathname.endsWith('/js/config.js')) { e.respondWith(Promise.race([fetch(e.request, { cache: 'no-store' }).then((r) => { if (!r.ok) throw 0; const s = r.clone(); caches.open(VERSI_CACHE).then((c) => c.put('./js/config.js', s)); return r; }), new Promise((_, no) => setTimeout(no, 2500))]).catch(() => caches.match('./js/config.js', { ignoreSearch: true }).then((r) => r || fetch(e.request)))); return; }
  const kunci = e.request.mode === 'navigate' ? (u.pathname.endsWith('verifikasi.html') ? './verifikasi.html' : './index.html') : e.request;
  e.respondWith(caches.open(VERSI_CACHE).then((c) => c.match(kunci, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
