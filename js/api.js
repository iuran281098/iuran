/* api.js — komunikasi ke server dan penyimpanan data di HP.
   Layar selalu digambar dari data di HP dulu, lalu disegarkan diam-diam. */
var VERSI = '1.0.0';
function Galat(code, message, fields) { this.name = 'Galat'; this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
Galat.prototype = Object.create(Error.prototype);
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function urlSiap() { var u = (window.CONFIG || {}).GAS_URL || ''; return /^https:\/\/script\.google\.com\/(?:a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec$/.test(u) || (/^\//.test(u) && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)); }

var API = {
  sibuk: 0, putus: false, saatPutus: null,
  _status: function (p) { if (this.putus === p) return; this.putus = p; if (this.saatPutus) this.saatPutus(); },          // HP bisa mengaku online padahal server tak terjangkau
  kirim: function (action, payload, o) {
    o = o || {}; var self = this, req = { action: action, token: Toko.token, payload: payload || {} };
    if (!o.diam) { self.sibuk++; self._bilah(); }
    return this._coba(req, o, 0).then(function (r) {
      if (!r.ok) { var e = r.error || {}; if (e.code === 'AUTH_REQUIRED' && action !== 'login' && req.token === Toko.token) Toko.berakhir(e.message); throw new Galat(e.code, e.message, e.fields); }
      return r;
    }).finally(function () { if (!o.diam) { self.sibuk--; self._bilah(); } });
  },
  _coba: function (req, o, n) {
    var self = this, c = new AbortController(), t = setTimeout(function () { c.abort(); }, o.batas || 60000), aman = o.baca || !!(req.payload && req.payload.requestId);   // tulis tanpa requestId tidak pernah diulang
    return fetch(window.CONFIG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow', credentials: 'omit', signal: c.signal })
      .then(function (r) { return r.text(); }).then(function (t2) { clearTimeout(t); self._status(false); try { return JSON.parse(t2); } catch (e) { throw new Galat('RESPONS', 'Server membalas tidak valid. Periksa URL di config.js dan akses "Siapa saja".'); } })
      .then(function (r) { if (!r.ok && r.error && r.error.code === 'SERVER_BUSY' && n < 2) return jeda(800 * (n + 1)).then(function () { return self._coba(req, o, n + 1); }); return r; },
        function (e) { clearTimeout(t); if (e.code === 'RESPONS' && n >= 1) throw e; if (aman && n < 1 && navigator.onLine) return jeda(900).then(function () { return self._coba(req, o, n + 1); }); if (e.code === 'RESPONS') throw e; self._status(true); throw new Galat('JARINGAN', navigator.onLine ? 'Server tidak dapat dihubungi. Coba lagi.' : 'Tidak ada internet.'); });
  },
  _bilah: function () { var b = document.querySelector('.pr'); if (b) b.classList.toggle('jalan', this.sibuk > 0); },
  hangatkan: function () { try { fetch(window.CONFIG.GAS_URL + '?w=1', { mode: 'no-cors', credentials: 'omit' }).catch(function () { }); } catch (e) { } }
};

/* ---------- Toko: potret data S + token, tersimpan di HP agar aplikasi terbuka seketika dan tetap terbaca tanpa internet */
var S = null;
var Toko = {
  token: '', epoch: 0, pendengar: [], _segar: 0, _janji: null,
  mulai: function () { try { this.token = localStorage.getItem('iuran_token') || ''; var d = JSON.parse(localStorage.getItem('iuran_data') || 'null'); if (this.token && d && d.versi === VERSI) S = d.S; } catch (e) { } },
  masuk: function (token, awal) { this.token = token; try { localStorage.setItem('iuran_token', token); } catch (e) { } Kueri.kosongkan(); S = null; this.terapkan(awal); },
  terapkan: function (awal) {
    if (!awal || !this.token) return false; if (S && awal.waktu < S.waktu) return false;
    var beda = !S || this._inti(S) !== this._inti(awal); S = awal; this._segar = Date.now(); this._simpan(); if (beda) this.pendengar.forEach(function (f) { f(); }); return beda;
  },
  _inti: function (s) { return JSON.stringify(s, function (k, v) { return k === 'waktu' ? undefined : v; }); },
  _simpan: function () { clearTimeout(this._t); this._t = setTimeout(function () { try { if (S && Toko.token) localStorage.setItem('iuran_data', JSON.stringify({ versi: VERSI, S: S })); } catch (e) { } }, 250); },
  segarkan: function (paksa) {
    var self = this; if (!this.token || !navigator.onLine) return Promise.resolve(); if (this._janji) return this._janji; if (!paksa && Date.now() - this._segar < 20000) return Promise.resolve();
    var ep = this.epoch; this._janji = API.kirim('muatAwal', paksa === 'server' ? { _segar: 1 } : {}, { diam: paksa !== 'server', baca: true }).then(function (r) { if (ep === self.epoch) { self._segar = Date.now(); if (self.terapkan(r.data)) Kueri.basikan(); } }).finally(function () { self._janji = null; }); return this._janji;
  },
  keluar: function () { this.token = ''; S = null; this.epoch++; clearTimeout(this._t); Kueri.kosongkan(); Gambar.isi = {}; try { localStorage.removeItem('iuran_token'); localStorage.removeItem('iuran_data'); sessionStorage.clear(); } catch (e) { } },
  berakhir: function (pesan) { if (!this.token) return; this.keluar(); UI.tutupSemua(); pergi('#/masuk', { ganti: true }); UI.pesan(pesan || 'Sesi berakhir. Silakan masuk kembali.', 'salah'); }
};
/* TULIS: satu panggilan; balasan server sudah berisi data terbaru untuk semua layar */
function tulis(action, payload, o) {
  if (!navigator.onLine) return Promise.reject(new Galat('JARINGAN', 'Tidak ada internet. Isian Anda tidak hilang.'));
  Toko.epoch++; return API.kirim(action, payload, o).then(function (r) { Toko.epoch++; Kueri.basikan(); Toko.terapkan(r.awal); return r.data; });
}

/* ---------- Kueri: data per layar (detail, laporan, transaksi, log) — tampil dulu, segarkan di latar, digabung per tik */
var Kueri = {
  c: {}, jalan: {}, antre: null,
  k: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  intip: function (a, p) { var e = this.c[this.k(a, p)]; return e ? e.d : undefined; },
  segar: function (a, p) { var e = this.c[this.k(a, p)]; return !!e && !e.basi && Date.now() - e.t < 60000; },
  ambil: function (a, p) {
    var self = this, k = this.k(a, p), ep = Toko.epoch, tk = Toko.token; if (this.jalan[k] && this.jalan[k].ep === ep) return this.jalan[k].j;
    var j = new Promise(function (ok, no) { if (!self.antre) { self.antre = []; setTimeout(function () { self._kirim(); }, 0); } self.antre.push({ a: a, p: p || {}, ok: ok, no: no }); })
      .then(function (d) { if (ep === Toko.epoch && tk === Toko.token) self.c[k] = { d: d, t: Date.now() }; return d; }).finally(function () { if (self.jalan[k] && self.jalan[k].ep === ep) delete self.jalan[k]; });
    this.jalan[k] = { j: j, ep: ep }; return j;
  },
  _kirim: function () {
    var q = this.antre; this.antre = null;
    while (q.length) (function (x) {
      if (x.length === 1) return API.kirim(x[0].a, x[0].p, { diam: true, baca: true }).then(function (r) { x[0].ok(r.data); }, x[0].no);
      API.kirim('batch', { calls: x.map(function (y) { return { action: y.a, payload: y.p }; }) }, { diam: true, baca: true }).then(function (r) { x.forEach(function (y, i) { var h = r.data[i]; if (h && h.ok) y.ok(h.data); else { var e = (h && h.error) || {}; if (e.code === 'AUTH_REQUIRED') Toko.berakhir(e.message); y.no(new Galat(e.code, e.message)); } }); }, function (e) { x.forEach(function (y) { y.no(e); }); });
    })(q.splice(0, 10));
  },
  siapkan: function (daftar) { var self = this; if (!navigator.onLine || !Toko.token) return; daftar.forEach(function (x) { if (!self.segar(x[0], x[1])) self.ambil(x[0], x[1]).catch(function () { }); }); },
  basikan: function () { var c = this.c; Object.keys(c).forEach(function (k) { c[k].basi = true; }); },
  kosongkan: function () { this.c = {}; this.jalan = {}; }
};
/* Gambar bukti: diambil sekali, disimpan di memori selama aplikasi terbuka */
var Gambar = { isi: {}, ambil: function (id) { var s = this; if (!id) return Promise.resolve(''); if (s.isi[id]) return Promise.resolve(s.isi[id]); return API.kirim('ambilBerkas', { id: id }, { diam: true, baca: true }).then(function (r) { return (s.isi[id] = r.data.url); }); } };

/* ---------- turunan data yang dipakai banyak layar */
var Olah = {
  peta: function (l, k) { var m = {}; l.forEach(function (x) { m[x[k]] = x; }); return m; },
  jenis: function (id) { return S.jenis.filter(function (j) { return j.idJenis === id; })[0] || { nama: 'Iuran' }; },
  anggota: function (id) { return S.anggota.filter(function (a) { return a.idAnggota === id; })[0]; },
  tagihan: function (id) { return S.tagihan.filter(function (t) { return t.idAnggota === id; }).sort(Aturan.urutTagihan); },
  hari: function () { return S.hariIni; },
  /* tunggakan per anggota: lewat = sudah jatuh tempo, nanti = belum */
  tunggakan: function () {
    var m = {}, out = []; S.tagihan.forEach(function (t) {
      var x = m[t.idAnggota]; if (!x) { var a = Olah.anggota(t.idAnggota); if (!a) return; x = m[t.idAnggota] = { a: a, lewat: 0, nanti: 0, sebagian: false, iLewat: [], iNanti: [] }; out.push(x); }
      var s = Aturan.sisa(t), i = { periode: t.periode, namaJenis: Olah.jenis(t.idJenis).nama }; if (t.status === 'Sebagian') x.sebagian = true; if (S.hariIni > t.jatuhTempo) { x.lewat += s; x.iLewat.push(i); } else { x.nanti += s; x.iNanti.push(i); }
    });
    return out.sort(function (a, b) { return b.lewat - a.lewat || (a.a.nama < b.a.nama ? -1 : 1); });
  },
  namaTagihan: function (t, pendek) { var j = Olah.jenis(t.idJenis), n = Aturan.namaPeriode(t.periode, j.nama, pendek || S.jenis.length > 1); return t.periode === 'SEKALI' || S.jenis.length < 2 ? n : j.nama + ' · ' + n; },
  /* periode berikutnya yang boleh dibayar di muka */
  diMuka: function (idAnggota, sudah) {
    if (!S.pengaturan.bayarDiMuka || (Olah.anggota(idAnggota) || {}).status !== 'Aktif') return []; var ada = {}; S.tagihan.forEach(function (t) { ada[t.idAnggota + '|' + t.idJenis + '|' + t.periode] = 1; }); S.lunasDepan.concat(sudah).forEach(function (k) { ada[k] = 1; });
    return S.jenis.filter(function (j) { return j.status === 'Aktif' && j.periode !== 'Sekali'; }).map(function (j) {
      var k = Aturan.periodeDari(j.periode, S.hariIni); for (var i = 0; i < Aturan.MAKS_DI_MUKA; i++) { k = Aturan.periodeBerikut(k); if (!ada[idAnggota + '|' + j.idJenis + '|' + k] && Aturan.rentangPeriode(k).akhir >= j.mulaiBerlaku) return { idAnggota: idAnggota, idJenis: j.idJenis, periode: k, nominal: Aturan.nominalUntuk(j, idAnggota, k, S.khusus, S.pengaturan.nominalKhusus), terbayar: 0, status: 'Belum', jatuhTempo: Aturan.jatuhTempo(j, k), depan: true }; } return null;
    }).filter(Boolean);
  },
  bendahara: function () { return !!S && S.profil.peran === 'Bendahara'; },
  dasarUrl: function () { return (S && S.pengaturan.urlAplikasi) || location.origin + location.pathname.replace(/[^/]*$/, ''); },
  urlQR: function (k) { return Olah.dasarUrl() + 'verifikasi.html?n=' + k.nomor + '&t=' + k.token; }
};
