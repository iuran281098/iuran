/* ui.js — pembangun elemen dan komponen. Teks selalu menjadi text node, tidak pernah innerHTML. */
function h(tag, attr) {
  var b = tag.split('.'), el = document.createElement(b[0] || 'div'), i = 2; if (b.length > 1) el.className = b.slice(1).join(' ');
  if (attr && (typeof attr !== 'object' || attr.nodeType || Array.isArray(attr))) i = 1;
  else if (attr) Object.keys(attr).forEach(function (k) { var v = attr[k]; if (v === undefined || v === null || v === false) return; if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v); else if (k === 'class') el.className += ' ' + v; else if (k === 'value') el.value = v; else el.setAttribute(k, v === true ? '' : v); });
  for (; i < arguments.length; i++) isi(el, arguments[i]); return el;
}
function isi(el, x) { if (x === null || x === undefined || x === false) return el; if (Array.isArray(x)) x.forEach(function (y) { isi(el, y); }); else el.appendChild(x.nodeType ? x : document.createTextNode(String(x))); return el; }
function ganti(el) { el.textContent = ''; for (var i = 1; i < arguments.length; i++) isi(el, arguments[i]); return el; }
function svg(isiSvg, attr) { var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); Object.keys(attr).forEach(function (k) { s.setAttribute(k, attr[k]); }); s.innerHTML = isiSvg; return s; }   // hanya dipakai untuk ikon & QR buatan sendiri
function ikon(n, kecil) { return svg(IKON[n] || '', { viewBox: '0 0 24 24', class: 'ikon' + (kecil ? ' k' : ''), 'aria-hidden': 'true' }); }
var rp = Aturan.rupiah;
function uang(n, kls) { return h('span.uang' + (kls ? '.' + kls : ''), rp(n)); }
function jam(w) { return String(w).slice(11, 16).replace(':', '.'); }
function ava(nama, kls) { var t = 0, s = String(nama); for (var i = 0; i < s.length; i++) t += s.charCodeAt(i); return h('span.ava.w' + (t % 4) + (kls ? '.' + kls : ''), { 'aria-hidden': 'true' }, Aturan.inisial(nama)); }
var WARNA = { Lunas: 'ok', Sah: 'ok', SAH: 'ok', Sebagian: 'awas', Menunggak: 'merah', 'Belum jatuh tempo': '', Dibebaskan: '', Batal: '', Aktif: 'ok', Nonaktif: '' };
function badge(t, w) { return h('span.badge' + ((w === undefined ? WARNA[t] : w) ? '.' + (w === undefined ? WARNA[t] : w) : ''), t); }
function kosong(ik, judul, teks, aksi) { return h('div.kosong', h('span.bulat', ikon(ik)), h('h3', judul), teks && h('p.kecil', teks), aksi); }
function rangka(n, t) { var a = []; for (var i = 0; i < n; i++) a.push(h('div.rangka', { style: 'height:' + (t || 60) + 'px;margin-bottom:12px' })); return h('div', { 'aria-busy': 'true', 'aria-label': 'Memuat' }, a); }
function acakId() { var a = new Uint8Array(16); crypto.getRandomValues(a); return Array.from(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('') + '-' + Date.now().toString(36); }

var UI = {
  /* ---------- pesan singkat */
  pesan: function (teks, jenis) {
    var p = document.querySelector('.pesan'); if (!p) { p = h('div.pesan', { role: 'status', 'aria-live': 'polite' }); if (p.showPopover) p.setAttribute('popover', 'manual'); document.body.appendChild(p); }
    p.className = 'pesan ' + (jenis || 'ok'); ganti(p, ikon(jenis === 'salah' ? 'awas' : jenis === 'info' ? 'info' : 'cek', true), h('span', teks)); void p.offsetWidth; try { if (p.hidePopover && p.matches(':popover-open')) p.hidePopover(); if (p.showPopover) p.showPopover(); } catch (e) { } p.classList.add('buka');
    clearTimeout(this._tp); this._tp = setTimeout(function () { p.classList.remove('buka'); try { p.hidePopover(); } catch (e) { } }, jenis === 'salah' ? 5200 : 2800);
  },
  galat: function (e) { if (e && e.code === 'AUTH_REQUIRED') return; if (!(e instanceof Galat)) console.error(e); UI.pesan(e instanceof Galat ? e.message : 'Terjadi kesalahan pada aplikasi.', 'salah'); },
  /* Menjalankan kerja sambil mengunci tombol: tidak bisa ditekan dua kali */
  kerja: function (btn, fn) { if (btn && btn.classList.contains('sibuk')) return Promise.resolve(); if (btn) { btn.classList.add('sibuk'); btn.setAttribute('aria-busy', 'true'); } return Promise.resolve().then(fn).catch(function (e) { UI.galat(e); }).finally(function () { if (btn) { btn.classList.remove('sibuk'); btn.removeAttribute('aria-busy'); } }); },

  /* ---------- dialog: tombol Kembali di HP menutup dialog, bukan keluar halaman */
  tumpuk: [],
  dialog: function (o) {
    var d = h('dialog', { 'aria-label': o.judul, 'data-lenis-prevent': '' }), selesai, janji = new Promise(function (ok) { selesai = ok; }), id = acakId();
    var api = { el: d, id: id, tutup: function (hasil) { if (api.mati) return janji; api.mati = true; api.hasil = hasil; if (history.state && history.state.dlg === id) history.back(); else UI._lepas(api); return janji; }, _selesai: function () { selesai(api.hasil); }, tertutup: janji };
    isi(d, [h('header', h('h2', o.judul), h('button.tikon', { type: 'button', 'aria-label': 'Tutup', onclick: function () { api.tutup(); } }, ikon('tutup'))), h('div.badan', o.isi), o.kaki && h('footer', o.kaki)]);
    d.addEventListener('cancel', function (e) { e.preventDefault(); if (!o.terkunci || !o.terkunci()) api.tutup(); });
    d.addEventListener('mousedown', function (e) { if (e.target === d && (!o.terkunci || !o.terkunci()) && !o.jaga) { var r = d.getBoundingClientRect(); if (e.clientY < r.top || e.clientX < r.left || e.clientX > r.right || e.clientY > r.bottom) api.tutup(); } });
    document.body.appendChild(d); history.pushState({ dlg: id, d: (history.state && history.state.d) || 0 }, ''); this.tumpuk.push(api); d.showModal(); Gerak.kunciGulir(true); return api;
  },
  _lepas: function (api) { var i = this.tumpuk.indexOf(api); if (i > -1) this.tumpuk.splice(i, 1); api.mati = true; try { api.el.close(); } catch (e) { } api.el.remove(); if (!this.tumpuk.length) Gerak.kunciGulir(false); api._selesai(); },
  kembali: function (state) { var a = this.tumpuk[this.tumpuk.length - 1]; if (!a) return false; if (state && state.dlg === a.id) return true; this._lepas(a); return true; },
  tutupSemua: function () { while (this.tumpuk.length) this._lepas(this.tumpuk[this.tumpuk.length - 1]); if (this.ttd) this.ttd(); },

  tanya: function (o) { return new Promise(function (ok) { var d = UI.dialog({ judul: o.judul, isi: h('p', o.teks), kaki: [h('button.tombol.lebar' + (o.bahaya ? '.bahaya' : '.utama'), { type: 'button', onclick: function () { d.tutup(true); } }, o.ya || 'Ya'), h('button.tombol.polos.lebar', { type: 'button', onclick: function () { d.tutup(false); } }, o.tidak || 'Batal')] }); d.tertutup.then(function (x) { ok(!!x); }); }); },

  /* ---------- bidang isian */
  bidang: function (b) {
    var id = 'b_' + b.nama + '_' + Math.random().toString(36).slice(2, 7), m, nilai, aks = { id: id, name: b.nama, class: 'masuk', 'aria-describedby': id + '_s', autocomplete: b.auto || 'off' };
    if (b.tipe === 'pilih') { m = h('select', aks, b.opsi.map(function (o) { return h('option', { value: Array.isArray(o) ? o[0] : o }, Array.isArray(o) ? o[1] : o); })); m.value = b.nilai; nilai = function () { return m.value; }; }
    else if (b.tipe === 'teks') { m = h('textarea', Object.assign(aks, { placeholder: b.contoh, maxlength: b.maks, rows: b.baris || 3 })); m.value = b.nilai || ''; nilai = function () { return m.value; }; }
    else if (b.tipe === 'saklar') { m = UI.saklar(!!b.nilai, b.label, b.ubah); nilai = function () { return m.getAttribute('aria-checked') === 'true'; }; return { el: h('div.baris.antara', h('span.isi', b.label, b.petunjuk && h('span.redup.mini', { style: 'display:block' }, b.petunjuk)), m), nilai: nilai, nama: b.nama, salah: function () { }, input: m }; }
    else if (b.tipe === 'uang') { m = h('input', Object.assign(aks, { inputmode: 'numeric', placeholder: b.contoh || 'Rp0' })); var f = function () { var d = m.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 9); m.value = d ? rp(+d) : ''; }; m.value = b.nilai || b.nilai === 0 ? rp(b.nilai) : ''; m.addEventListener('input', f); nilai = function () { var d = m.value.replace(/\D/g, ''); return d ? +d : null; }; }
    else { m = h('input', Object.assign(aks, { type: b.tipe || 'text', placeholder: b.contoh, inputmode: b.mode, maxlength: b.maks, max: b.max, min: b.min })); m.value = b.nilai === undefined || b.nilai === null ? '' : b.nilai; nilai = function () { return m.value.trim ? (b.tipe === 'password' ? m.value : m.value.trim()) : m.value; }; }
    if (b.ubah && b.tipe !== 'saklar') m.addEventListener(b.tipe === 'pilih' || b.tipe === 'date' ? 'change' : 'input', function () { b.ubah(nilai()); });
    var kotak = m; if (b.ikon || b.tipe === 'password') { var mata = b.tipe === 'password' && h('button.tikon', { type: 'button', 'aria-label': 'Tampilkan password', onclick: function () { var t = m.type === 'password'; m.type = t ? 'text' : 'password'; mata.setAttribute('aria-label', t ? 'Sembunyikan password' : 'Tampilkan password'); ganti(mata, ikon(t ? 'mataTutup' : 'mata')); } }, ikon('mata')); kotak = h('div.berikon', b.ikon ? ikon(b.ikon) : ikon('kunci'), m, mata); }
    var s = h('div.salah', { id: id + '_s', role: 'alert' }); s.hidden = true; var el = h('div.bidang', h('label', { for: id }, b.label), kotak, b.petunjuk && h('div.pet', b.petunjuk), s);
    m.addEventListener('input', function () { r.salah(''); }); var r = { el: el, nilai: nilai, nama: b.nama, input: m, salah: function (t) { s.textContent = t || ''; s.hidden = !t; el.classList.toggle('galat', !!t); m.setAttribute('aria-invalid', t ? 'true' : 'false'); } }; return r;
  },
  tampilSalah: function (bid, e) { if (!e.fields) return false; var ada = null; bid.forEach(function (b) { if (e.fields[b.nama]) { b.salah(e.fields[b.nama]); ada = ada || b; } }); if (ada) ada.input.focus(); return !!ada; },
  /* Dialog berisi formulir; galat server tampil tepat di bawah isian yang salah */
  formulir: function (o) {
    var bid = o.bidang.filter(Boolean).map(function (b) { return b.el && b.nilai ? b : b.nodeType ? { el: b, nama: '' } : UI.bidang(b); }), form = h('form', { novalidate: true, class: 'tumpuk', id: 'f_' + acakId().slice(0, 8) }, o.pembuka, bid.map(function (b) { return b.el; }), o.penutup), sibuk = false;
    var btn = h('button.tombol.lebar' + (o.bahaya ? '.bahaya' : '.utama'), { type: 'submit', form: form.id }, o.simpanTeks || 'Simpan');
    form.addEventListener('submit', function (e) {
      e.preventDefault(); if (sibuk) return; var v = {}; bid.forEach(function (b) { if (b.nama) { v[b.nama] = b.nilai(); b.salah(''); } }); sibuk = true;
      UI.kerja(btn, function () { return Promise.resolve().then(function () { return o.simpan(v); }).then(function (r) { if (r !== false) { sibuk = false; return d.tutup(r === undefined ? true : r); } }, function (er) { if (!(er instanceof Galat) || !UI.tampilSalah(bid.filter(function (b) { return b.nama; }), er)) throw er; }); }).finally(function () { sibuk = false; });
    });
    var d = UI.dialog({ judul: o.judul, isi: form, kaki: [btn, o.kaki], jaga: true, terkunci: function () { return sibuk; } }); var f = bid.filter(function (b) { return b.nama; })[0]; if (f && o.fokus !== false && matchMedia('(pointer:fine)').matches) f.input.focus(); d.bid = bid; return d;
  },
  alasan: function (o) { return UI.formulir({ judul: o.judul, pembuka: h('p.redup', o.teks), bahaya: true, simpanTeks: o.ya, bidang: [{ nama: 'alasan', label: 'Alasan', tipe: 'teks', contoh: o.contoh, maks: 200, petunjuk: 'Minimal 10 karakter. Tercatat di log.' }], simpan: function (v) { if (v.alasan.trim().length < 10) throw new Galat('VALIDATION', '', { alasan: 'Minimal 10 karakter.' }); return o.simpan(v.alasan.trim()); } }); },

  saklar: function (nyala, label, ubah) { var b = h('button.saklar', { type: 'button', role: 'switch', 'aria-checked': String(nyala), 'aria-label': label, onclick: function (e) { e.stopPropagation(); var n = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', String(n)); if (ubah) ubah(n, function () { b.setAttribute('aria-checked', String(!n)); }); } }, h('i')); return b; },
  segmen: function (opsi, pilih, ubah, kls) {
    var j = h('span.jempol', { 'aria-hidden': 'true' }), el = h('div.segmen' + (kls ? '.' + kls : ''), { role: 'tablist' }, j), n = opsi.length; j.style.width = 'calc((100% - 8px) / ' + n + ')';
    var set = function (v) { opsi.forEach(function (o, i) { var a = o[0] === v; t[i].setAttribute('aria-selected', String(a)); t[i].tabIndex = a ? 0 : -1; if (a) j.style.transform = 'translateX(' + i * 100 + '%)'; }); };
    var t = opsi.map(function (o, i) { return h('button', { type: 'button', role: 'tab', onclick: function () { set(o[0]); ubah(o[0]); }, onkeydown: function (e) { var k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (k) { var x = t[(i + k + n) % n]; x.focus(); x.click(); } } }, o[1]); }); isi(el, t); set(pilih); return el;
  },
  chips: function (opsi, pilih, ubah, geser) { var t = opsi.map(function (o) { return h('button.chip', { type: 'button', 'aria-pressed': String(o[0] === pilih), onclick: function () { t.forEach(function (x, i) { x.setAttribute('aria-pressed', String(opsi[i][0] === o[0])); }); ubah(o[0]); } }, o[1]); }); return h('div.chips' + (geser ? '.geser' : ''), t); },
  pilihan: function (nyala, kiri, kanan, ubah) { var b = h('button.pilih', { type: 'button', role: 'checkbox', 'aria-checked': String(nyala), onclick: function () { var n = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', String(n)); ubah(n); } }, h('span.kotak', ikon('cek', true)), h('span.isi', kiri), kanan); return b; },

  /* ---------- geser untuk simpan (Enter/Spasi pada gagang = simpan, untuk keyboard & pembaca layar) */
  geser: function (o) {
    var kata = h('span.kata', o.teks || 'Geser untuk Simpan'), isian = h('span.isian-g'), g = h('button.gagang', { type: 'button', 'aria-label': 'Simpan' }, ikon('kanan')), el = h('div.geser-s', isian, kata, g), mati = '', jalan = false, x0 = null, x = 0, maks = 0;
    var taruh = function (v, halus) { x = v; g.style.transition = isian.style.transition = halus ? 'transform .28s cubic-bezier(.2,.9,.3,1), width .28s cubic-bezier(.2,.9,.3,1)' : 'none'; g.style.transform = 'translateX(' + v + 'px)'; isian.style.width = v + 60 + 'px'; kata.style.opacity = jalan ? 1 : Math.max(0, 1 - v / (maks * .6 || 1)); };
    var ukur = function () { maks = el.clientWidth - 60; }, api = { el: el, atur: function (alasan) { mati = alasan || ''; if (jalan) return; el.classList.toggle('mati', !!mati); kata.textContent = mati || o.teks || 'Geser untuk Simpan'; g.setAttribute('aria-disabled', String(!!mati)); g.setAttribute('aria-label', mati ? 'Simpan. ' + mati : 'Simpan'); } };
    var kirim = function () { if (jalan) return; if (mati) { UI.pesan(mati, 'info'); return; } jalan = true; ukur(); kata.textContent = 'Menyimpan…'; taruh(maks, true); ganti(g, h('span.putar')); if (navigator.vibrate) try { navigator.vibrate(18); } catch (e) { } Promise.resolve().then(o.simpan).then(function () { jalan = false; }, function (e) { jalan = false; ganti(g, ikon('kanan')); taruh(0, true); api.atur(mati); UI.galat(e); }); };
    g.addEventListener('pointerdown', function (e) { if (jalan || mati) return; ukur(); x0 = e.clientX - x; g.setPointerCapture(e.pointerId); }); g.addEventListener('pointermove', function (e) { if (x0 === null) return; taruh(Math.max(0, Math.min(maks, e.clientX - x0))); });
    var lepas = function () { if (x0 === null) return; x0 = null; seret = x > 8; if (x > maks * .82) kirim(); else taruh(0, true); }, seret = false; g.addEventListener('pointerup', lepas); g.addEventListener('pointercancel', function () { x0 = null; taruh(0, true); });
    g.addEventListener('click', function (e) { if (seret) { seret = false; return; } if (e.detail === 0) return kirim(); if (jalan) return; if (mati) return UI.pesan(mati, 'info'); ukur(); taruh(Math.min(46, maks), true); setTimeout(function () { if (!jalan && x0 === null) taruh(0, true); }, 320); });
    api.atur(''); return api;
  },
  papan: function (ambil, ubah) { var t = function (d) { var v = String(ambil() || ''); v = d === '<' ? v.slice(0, -1) : v + d; v = v.replace(/^0+/, '').slice(0, 9); ubah(v ? +v : 0); }; var el = h('div.papan', ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', '<'].map(function (d) { return h('button', { type: 'button', 'aria-label': d === '<' ? 'Hapus' : d, onclick: function () { t(d); } }, d === '<' ? ikon('hapusAngka') : d); })); el.ketik = function (e) { if (/^\d$/.test(e.key)) t(e.key); else if (e.key === 'Backspace') t('<'); else return; e.preventDefault(); }; return el; },
  pilihFoto: function (kamera) { return new Promise(function (ok, no) { var i = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,image/*', capture: kamera ? 'environment' : undefined }); i.addEventListener('change', function () { if (i.files[0]) kecilkan(i.files[0], 1280, 200000).then(ok, no); }); i.click(); }); }
};
/* Foto dikecilkan di HP: sisi terpanjang 1280 px, target 200 KB */
function kecilkan(file, sisi, target, png) {
  var url = URL.createObjectURL(file);
  return new Promise(function (ok, no) { var g = new Image(); g.onload = function () { ok(g); }; g.onerror = function () { no(new Galat('FOTO', 'Berkas ini bukan gambar yang bisa dibaca. Pilih foto JPG atau PNG.')); }; g.src = url; }).then(function (g) {
    var s = Math.min(1, sisi / Math.max(g.naturalWidth, g.naturalHeight)), q = .82, hasil;
    for (var i = 0; i < 9; i++) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(g.naturalWidth * s)); c.height = Math.max(1, Math.round(g.naturalHeight * s)); var x = c.getContext('2d'); if (!png) { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); } x.drawImage(g, 0, 0, c.width, c.height); hasil = png ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', q); if (hasil.length * .75 <= target) break; if (!png && q > .5) q -= .12; else s *= .78; }
    return hasil;
  }).finally(function () { URL.revokeObjectURL(url); });
}
/* ---------- layar tanda tangan penuh */
function layarTTD(o) {
  return new Promise(function (ok) {
    var c = h('canvas', { 'aria-label': 'Area tanda tangan' }), gores = [], kini = null, x = c.getContext('2d'), kx = 1, id = acakId(), btn = h('button.tombol.utama', { type: 'button', disabled: true, onclick: function () { tutup(ekspor()); } }, ikon('cek', true), 'Selesai');
    var el = h('div.ttd', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Tanda tangan anggota' }, h('div.palang', h('div', h('div.kiri', h('button.tikon', { type: 'button', 'aria-label': 'Kembali', onclick: function () { tutup(null); } }, ikon('kembali'))), h('h1', 'Tanda Tangan'), h('span'))),
      h('div', { style: 'padding:14px var(--sisi)' }, h('div.kartu', { style: 'padding:14px 18px' }, h('div.baris.antara', h('div.isi', h('div.tebal.potong', o.nama), h('div.redup.kecil', o.periode)), h('div.uang.tebal', { style: 'font-size:22px;color:var(--primer-gelap)' }, rp(o.jumlah))))),
      h('div.kanvas', c, h('div.garis', 'Tanda tangan di atas garis ini')), h('p.redup.mini.tengah', { style: 'padding:10px var(--sisi) 0' }, 'Dengan menandatangani, saya menyatakan telah membayar jumlah di atas.'),
      h('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:12px var(--sisi) calc(16px + var(--aman-bawah))' }, h('button.tombol', { type: 'button', onclick: function () { gores = []; gambar(); } }, ikon('ulang', true), 'Ulangi'), btn));
    function panjang() { return gores.reduce(function (n, g) { for (var i = 1; i < g.length; i++) n += Math.hypot(g[i][0] - g[i - 1][0], g[i][1] - g[i - 1][1]); return n; }, 0); }
    function lukis(k, dx, dy, s) { k.lineWidth = 2.8 * s; k.lineCap = k.lineJoin = 'round'; k.strokeStyle = '#1b1c1c'; gores.concat(kini ? [kini] : []).forEach(function (g) { k.beginPath(); g.forEach(function (p, i) { var a = (p[0] - dx) * s, b = (p[1] - dy) * s; if (!i) k.moveTo(a, b); else { var q = g[i - 1]; k.quadraticCurveTo((q[0] - dx) * s, (q[1] - dy) * s, (a + (q[0] - dx) * s) / 2, (b + (q[1] - dy) * s) / 2); if (i === g.length - 1) k.lineTo(a, b); } }); k.stroke(); }); }
    function gambar() { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); lukis(x, 0, 0, kx); btn.disabled = panjang() < 60; }
    function ukur() { var r = c.getBoundingClientRect(); kx = Math.min(2, devicePixelRatio || 1); c.width = r.width * kx; c.height = r.height * kx; gambar(); }
    function ekspor() { var a = [1e9, 1e9, -1e9, -1e9]; gores.forEach(function (g) { g.forEach(function (p) { a[0] = Math.min(a[0], p[0]); a[1] = Math.min(a[1], p[1]); a[2] = Math.max(a[2], p[0]); a[3] = Math.max(a[3], p[1]); }); }); var w = a[2] - a[0] + 16, t = a[3] - a[1] + 16, s = Math.min(1.5, 480 / w, 240 / t), k = document.createElement('canvas'); k.width = Math.ceil(w * s); k.height = Math.ceil(t * s); lukis(k.getContext('2d'), a[0] - 8, a[1] - 8, s); return k.toDataURL('image/png'); }
    var pos = function (e) { var r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    c.addEventListener('pointerdown', function (e) { if (kini) return; e.preventDefault(); c.setPointerCapture(e.pointerId); kini = [pos(e)]; kini.id = e.pointerId; });
    c.addEventListener('pointermove', function (e) { if (!kini || kini.id !== e.pointerId) return; (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(function (v) { kini.push(pos(v)); }); gambar(); });
    ['pointerup', 'pointercancel'].forEach(function (n) { c.addEventListener(n, function (e) { if (!kini || kini.id !== e.pointerId) return; if (kini.length > 1) gores.push(kini); kini = null; gambar(); }); });
    var hasil = null, usai = false, esc = function (e) { if (e.key === 'Escape') tutup(null); };
    function lepas() { if (usai) return; usai = true; UI.ttd = null; removeEventListener('resize', ukur); removeEventListener('keydown', esc); el.remove(); Gerak.kunciGulir(false); ok(hasil); }
    function tutup(v) { hasil = v; if (history.state && history.state.dlg === id) history.back(); else lepas(); }
    UI.ttd = lepas; history.pushState({ dlg: id, d: (history.state && history.state.d) || 0 }, ''); document.body.appendChild(el); Gerak.kunciGulir(true); ukur(); addEventListener('resize', ukur); addEventListener('keydown', esc); el.querySelector('button').focus({ preventScroll: true });
  });
}
function qrSvg(teks, kls) { var q = qrcode(0, 'M'); q.addData(teks); q.make(); var n = q.getModuleCount(), d = ''; for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + c + ' ' + r + 'h1v1h-1z'; return svg('<path d="' + d + '" fill="#1b1c1c"/>', { viewBox: '-1 -1 ' + (n + 2) + ' ' + (n + 2), class: kls || 'qr', role: 'img', 'aria-label': 'QR verifikasi', 'shape-rendering': 'crispEdges' }); }
