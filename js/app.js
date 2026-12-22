/* app.js — kerangka, navigasi, pemasangan PWA, dan pembaruan versi */
var Router = {
  kini: null, urut: 0, gulir: {}, maju: true,
  baca: function () { var a = (location.hash || '#/beranda').replace(/^#\/?/, '').split('/').map(decodeURIComponent); return { nama: a[0] || 'beranda', p: a.slice(1), hash: location.hash }; },
  gambar: function (o) {
    o = o || {}; var r = this.baca(), H = Object.prototype.hasOwnProperty.call(Halaman, r.nama) ? Halaman[r.nama] : null;
    if (!S && !(H && H.bebas)) { if (Toko.token) return this.tunggu(); return pergi('#/masuk', { ganti: true }); }
    if (S && H && H.bebas) return pergi('#/beranda', { ganti: true }); if (!H || (H.peran && S && S.profil.peran !== H.peran)) return pergi('#/beranda', { ganti: true });
    var lama = this.kini, y = o.diam ? window.scrollY : this.maju ? 0 : this.gulir[r.hash] || 0, fokus = o.diam && document.activeElement && document.activeElement.type === 'search' ? document.activeElement.selectionStart : null;
    if (lama && !o.diam) this.gulir[lama.hash] = window.scrollY;
    if (lama) { lama.ulang = !!o.diam; lama.mati = true; lama.pergi.forEach(function (f) { f(); }); } Gerak.bersih();
    var ctx = this.kini = { nama: r.nama, hash: r.hash, H: H, p: r.p, pergi: [], pertama: !o.diam, mati: false, data: function (a, p, ubah, galat) { var hidup = true; if (!Kueri.segar(a, p)) Kueri.ambil(a, p).then(function (d) { if (hidup && !ctx.mati) { var s = JSON.stringify(d); if (s !== awal) ubah(d); } }, function (e) { if (hidup && !ctx.mati && galat && !Kueri.intip(a, p)) galat(e); }); var c = Kueri.intip(a, p), awal = c === undefined ? '' : JSON.stringify(c); return function () { hidup = false; }; } };
    var el; try { el = H.render(ctx); } catch (e) { console.error(e); el = halaman({ kembali: '#/beranda', judul: 'Ada masalah', isi: kosong('awas', 'Halaman ini gagal dibuka', 'Kembali ke Beranda lalu coba lagi.', h('a.tombol.utama', { href: '#/beranda' }, 'Ke Beranda')) }); }
    var u = document.getElementById('utama'); u.textContent = ''; u.appendChild(el); document.title = H.judul + ' · Iuran'; var nav = !!H.nav && ['beranda', 'anggota', 'laporan', 'setelan', 'log'].indexOf(r.nama) > -1 && !(r.p.length); document.body.className = (nav ? 'dgn-nav ' : '') + (H.bebas ? 'masuk-h' : 'dgn-sisi'); if (!H.bebas) this.nav(H.nav);
    Gerak.keAtas(y); Gerak.halaman(el, o.diam); if (fokus !== null) { var s = u.querySelector('input[type=search]'); if (s) { s.focus({ preventScroll: true }); try { s.setSelectionRange(fokus, fokus); } catch (e) { } } } else if (!o.diam && lama) { var j = u.querySelector('h1'); if (j) { j.tabIndex = -1; j.style.outline = 'none'; j.focus({ preventScroll: true }); } } this.maju = false;
  },
  tunggu: function () { var u = document.getElementById('utama'); document.body.className = 'masuk-h'; ganti(u, h('div.halaman', h('header.kepala', h('div', h('span.logo-k', ikon('dompet')), h('h1', 'Iuran'), h('p', 'Menyiapkan data…'))), h('section.lembar', h('div', rangka(4, 66))))); Toko.segarkan(true).then(function () { if (S) Router.gambar(); else if (Toko.token) throw 0; }).catch(function (e) { if (!Toko.token) return; ganti(u.querySelector('.lembar > div'), kosong('putus', 'Belum dapat memuat data', e && e.message ? e.message : 'Periksa internet lalu coba lagi.', h('button.tombol.utama', { type: 'button', onclick: function () { Router.tunggu(); } }, 'Coba lagi')), h('button.tombol.polos.lebar', { type: 'button', onclick: function () { Toko.keluar(); pergi('#/masuk', { ganti: true }); } }, 'Masuk ulang')); }); },
  nav: function (aktif) {
    var B = Olah.bendahara(), m = [['beranda', 'Beranda'], ['anggota', 'Anggota'], ['laporan', 'Laporan'], B ? ['setelan', 'Setelan'] : ['log', 'Log']], el = document.querySelector('.bawah'), sisi = document.querySelector('.sisi'), kunci = S.profil.peran + S.pengaturan.namaOrganisasi + S.pengaturan.logo.length + S.pengaturan.modulPengeluaran; if (aktif === 'log' && B) aktif = 'setelan';
    if (el.kunci !== kunci) { el.kunci = kunci; var a = function (x) { return h('a', { href: '#/' + x[0], 'data-n': x[0] }, ikon(x[2] || x[0]), h('span', x[1])); }; ganti(el, h('div', m.map(a))); ganti(sisi, h('div.merek', h('span.logo-k', S.pengaturan.logo ? h('img', { src: S.pengaturan.logo, alt: '' }) : ikon('dompet')), h('div.isi', h('strong', 'Iuran'), h('div.mini.potong', S.pengaturan.namaOrganisasi))), m.map(a), h('div', { style: 'height:14px' }), B && [['bayar', 'Catat bayar', 'masuk'], S.pengaturan.modulPengeluaran && ['pengeluaran', 'Catat pengeluaran', 'keluar'], ['iuran', 'Iuran & tagihan', 'tagihan']].filter(Boolean).map(a), a(['transaksi', 'Semua transaksi', 'tukar'])); }
    var h1 = this.baca().nama, ada = sisi.querySelector('[data-n="' + h1 + '"]') ? h1 : aktif; document.querySelectorAll('.bawah a, .sisi a').forEach(function (x) { var n = x.getAttribute('data-n'); if (n === (x.closest('.sisi') ? ada : aktif)) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
  }
};
function dalam() { return (history.state && history.state.d) || 0; }
function pergi(ke, o) { o = o || {}; UI.tutupSemua(); Router.maju = true; if (location.hash !== ke) { if (o.ganti) history.replaceState({ d: dalam() }, '', ke); else history.pushState({ d: dalam() + 1 }, '', ke); } Router.gambar(); }
function mundur(induk) { if (dalam() > 0) history.back(); else pergi(induk, { ganti: true }); }

/* Klik tautan & data disiapkan saat jari/kursor menyentuh menu, sebelum klik selesai */
document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey) return; e.preventDefault(); pergi(a.getAttribute('href')); });
['pointerover', 'pointerdown', 'focusin'].forEach(function (n) { document.addEventListener(n, function (e) { var a = S && e.target.closest && e.target.closest('a[href^="#/"]'); if (!a) return; var r = a.getAttribute('href').slice(2).split('/'), H = Halaman[r[0]]; if (H && H.siapkan) Kueri.siapkan(H.siapkan(r.slice(1))); }, { passive: true }); });
addEventListener('popstate', function (e) { if (UI.ttd && !(e.state && e.state.dlg)) { UI.ttd(); return; } UI.kembali(e.state); });
addEventListener('hashchange', function () { UI.tutupSemua(); Router.gambar(); });

/* ---------- pemasangan di HP */
var Pasang = {
  acara: null, ios: /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), terpasang: function () { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; },
  bisa: function () { return !this.terpasang() && (!!this.acara || this.ios); },
  minta: function () { var p = Pasang.acara; if (!p) return Pasang.panduan(); p.prompt(); p.userChoice.then(function (r) { Pasang.acara = null; if (r.outcome === 'accepted') UI.pesan('Iuran dipasang di layar HP'); if (Router.kini && Router.kini.H.hidup) Router.gambar({ diam: true }); }); },
  panduan: function () {
    var L = this.ios ? [['safari', 'Buka halaman ini di Safari'], ['bagikanIos', 'Ketuk tombol Bagikan'], ['layar', 'Pilih Tambah ke Layar Utama']] : [['safari', 'Buka halaman ini di Chrome'], ['saring', 'Ketuk menu titik tiga di kanan atas'], ['layar', 'Pilih Instal aplikasi atau Tambahkan ke layar utama']];
    var d = UI.dialog({ judul: this.ios ? 'Pasang Iuran di iPhone' : 'Pasang Iuran di HP', isi: [this.terpasang() && h('div.pita.hijau', ikon('cek', true), h('span.isi', 'Aplikasi sudah terpasang di perangkat ini.')), L.map(function (x, i) { return h('div.kartu.abu.baris', h('span.ava', { style: 'width:32px;height:32px;background:var(--primer);color:#fff;font-size:15px' }, String(i + 1)), h('span.ava', { style: 'background:#fff;color:var(--primer)' }, ikon(x[0])), h('span.isi', x[1])); })], kaki: h('button.tombol.utama.lebar', { type: 'button', onclick: function () { d.tutup(); } }, 'Mengerti') });
  }
};
addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); Pasang.acara = e; if (Router.kini && Router.kini.nama === 'beranda' && !UI.tumpuk.length) Router.gambar({ diam: true }); });
addEventListener('appinstalled', function () { Pasang.acara = null; });

/* ---------- versi baru: hanya dipakai bila pengguna setuju dan formulir tidak sedang diisi */
var Pembaruan = {
  siap: null, diminta: false,
  pakai: function () { var s = this; if (Form.kotor()) return UI.pesan('Selesaikan dulu isian yang sedang dibuka.', 'info'); s.diminta = true; s.siap.postMessage('PAKAI_SEKARANG'); },
  mulai: function () {
    if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return; var s = this, ada = function (w) { if (!w || !navigator.serviceWorker.controller) return; s.siap = w; UI.pesan('Versi baru tersedia. Buka lonceng untuk memperbarui.', 'info'); if (Router.kini && Router.kini.nama === 'beranda' && !UI.tumpuk.length) Router.gambar({ diam: true }); };
    navigator.serviceWorker.register('./sw.js').then(function (r) { if (r.waiting) ada(r.waiting); r.addEventListener('updatefound', function () { var w = r.installing; if (w) w.addEventListener('statechange', function () { if (w.state === 'installed') ada(w); }); }); document.addEventListener('visibilitychange', function () { if (!document.hidden) r.update().catch(function () { }); }); }).catch(function () { });
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (s.diminta) location.reload(); });
  }
};

/* ---------- data berubah → layar yang aman digambar ulang tanpa kedip; formulir hanya diberi tahu */
Toko.pendengar.push(function () {
  clearTimeout(Router._t); Router._t = setTimeout(function () {
    var k = Router.kini; if (!k || k.mati || !S) return; if (k.saatData) return k.saatData(); if (!k.H.hidup) return;
    var a = document.activeElement; if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.type !== 'search' && !a.closest('dialog')) return; Router.gambar({ diam: true });
  }, 0);
});
function jaringan() { var k = Router.kini; if (!k || !S) return; if (navigator.onLine) Toko.segarkan(true).catch(function () { }); if (k.saatJaringan) k.saatJaringan(); else if (k.H.hidup) Router.gambar({ diam: true }); }
API.saatPutus = function () { var k = Router.kini; if (k && S && !k.mati && k.H.hidup && !UI.tumpuk.length) Router.gambar({ diam: true }); };
addEventListener('online', jaringan); addEventListener('offline', jaringan);
document.addEventListener('visibilitychange', function () { if (!document.hidden && S) Toko.segarkan().catch(function () { }); });
setInterval(function () { if (!document.hidden && S) { if (Date.now() - Toko._segar > (API.putus ? 15000 : 115000)) Toko.segarkan().catch(function () { }); } }, 20000);

(function mulai() {
  try { history.scrollRestoration = 'manual'; } catch (e) { }
  Toko.mulai(); Gerak.mulai(); Router.gambar(); Pembaruan.mulai();
  if (S) { Toko.segarkan(true).catch(function () { }); }
  var siapkan = function () { if (S) ['beranda', 'laporan'].concat(Olah.bendahara() ? [] : ['log']).forEach(function (n) { Kueri.siapkan(Halaman[n].siapkan([])); }); }; Toko.pendengar.push(function () { clearTimeout(siapkan.t); siapkan.t = setTimeout(siapkan, 900); }); setTimeout(siapkan, 1200);
})();
