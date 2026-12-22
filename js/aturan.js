/* Aturan.gs — aturan murni yang dipakai SAMA PERSIS di server dan di HP (salinannya: frontend/js/aturan.js).
   Tidak menyentuh Sheets, Drive, atau layar. Semua tanggal berupa teks 'yyyy-MM-dd'. */
var Aturan = (function () {
  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  var MAKS_DI_MUKA = 12;

  /* ---------- angka */
  function rupiah(n) { n = Math.round(Number(n) || 0); return (n < 0 ? '-' : '') + 'Rp' + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function terbilang(n) {
    n = Math.floor(Math.abs(Number(n) || 0));
    var S = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
    function b(x) {
      if (x < 12) return S[x];
      if (x < 20) return S[x - 10] + ' belas';
      if (x < 100) return S[Math.floor(x / 10)] + ' puluh ' + b(x % 10);
      if (x < 200) return 'seratus ' + b(x - 100);
      if (x < 1000) return S[Math.floor(x / 100)] + ' ratus ' + b(x % 100);
      if (x < 2000) return 'seribu ' + b(x - 1000);
      if (x < 1e6) return b(Math.floor(x / 1000)) + ' ribu ' + b(x % 1000);
      if (x < 1e9) return b(Math.floor(x / 1e6)) + ' juta ' + b(x % 1e6);
      return b(Math.floor(x / 1e9)) + ' miliar ' + b(x % 1e9);
    }
    var t = n === 0 ? 'nol' : b(n).replace(/\s+/g, ' ').trim();
    return t.charAt(0).toUpperCase() + t.slice(1) + ' rupiah';
  }

  /* ---------- tanggal (dihitung di UTC agar tidak bergeser oleh zona waktu perangkat) */
  function tglSah(s) { if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s))) return false; return keTeks(dari(s)) === s; }
  function dari(s) { var p = String(s).split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])); }
  function dua(n) { return (n < 10 ? '0' : '') + n; }
  function keTeks(d) { return d.getUTCFullYear() + '-' + dua(d.getUTCMonth() + 1) + '-' + dua(d.getUTCDate()); }
  function tambahHari(s, n) { var d = dari(s); d.setUTCDate(d.getUTCDate() + n); return keTeks(d); }
  function akhirBulan(ym) { var p = ym.split('-'); return keTeks(new Date(Date.UTC(+p[0], +p[1], 0))); }
  function geserBulan(ym, n) { var p = ym.split('-'), d = new Date(Date.UTC(+p[0], +p[1] - 1 + n, 1)); return d.getUTCFullYear() + '-' + dua(d.getUTCMonth() + 1); }
  function tglPanjang(s) { if (!s) return ''; var p = String(s).slice(0, 10).split('-'); return +p[2] + ' ' + BULAN[+p[1] - 1] + ' ' + p[0]; }
  function tglPendek(s) { if (!s) return ''; var p = String(s).slice(0, 10).split('-'); return +p[2] + ' ' + BLN[+p[1] - 1] + ' ' + p[0]; }
  function namaHari(s) { return HARI[dari(s).getUTCDay()]; }
  function rentangPekan(tgl, hariAwal) { var a = HARI.indexOf(hariAwal || 'Senin'), d = dari(tgl).getUTCDay(), mulai = tambahHari(tgl, -((d - a + 7) % 7)); return { awal: mulai, akhir: tambahHari(mulai, 6) }; }
  function namaRentang(a, b) {
    if (a === b) return tglPanjang(a);
    var x = a.split('-'), y = b.split('-');
    if (x[0] === y[0] && x[1] === y[1]) return +x[2] + '–' + +y[2] + ' ' + BULAN[+y[1] - 1] + ' ' + y[0];
    if (x[0] === y[0]) return +x[2] + ' ' + BLN[+x[1] - 1] + ' – ' + +y[2] + ' ' + BLN[+y[1] - 1] + ' ' + y[0];
    return tglPendek(a) + ' – ' + tglPendek(b);
  }

  /* ---------- periode iuran: '2026-12' (Bulanan) · '2026-W52' (Mingguan, Senin–Minggu) · 'SEKALI' */
  function periodeDari(jenisPeriode, tgl) {
    if (jenisPeriode === 'Bulanan') return tgl.slice(0, 7);
    if (jenisPeriode === 'Mingguan') {
      var senin = rentangPekan(tgl, 'Senin').awal, kamis = tambahHari(senin, 3), th = +kamis.slice(0, 4);
      var senin1 = rentangPekan(th + '-01-04', 'Senin').awal;
      return th + '-W' + dua(Math.round((dari(senin) - dari(senin1)) / 6048e5) + 1);
    }
    return 'SEKALI';
  }
  function rentangPeriode(kode) {
    if (kode === 'SEKALI') return null;
    var m = /^(\d{4})-W(\d{2})$/.exec(kode);
    if (m) { var a = tambahHari(rentangPekan(m[1] + '-01-04', 'Senin').awal, (+m[2] - 1) * 7); return { awal: a, akhir: tambahHari(a, 6) }; }
    return { awal: kode + '-01', akhir: akhirBulan(kode) };
  }
  function periodeBerikut(kode) { var r = rentangPeriode(kode); return r ? periodeDari(/W/.test(kode) ? 'Mingguan' : 'Bulanan', tambahHari(r.akhir, 1)) : null; }
  function daftarPeriode(jenisPeriode, dariTgl, sampaiTgl) {
    if (jenisPeriode === 'Sekali') return ['SEKALI'];
    var out = [], p = periodeDari(jenisPeriode, dariTgl), akhir = periodeDari(jenisPeriode, sampaiTgl), n = 0;
    while (p <= akhir && n++ < 600) { out.push(p); p = periodeBerikut(p); }
    return out;
  }
  function namaPeriode(kode, namaJenis, pendek) {
    if (kode === 'SEKALI') return namaJenis || 'Sekali bayar';
    var m = /^(\d{4})-W(\d{2})$/.exec(kode);
    if (m) { var r = rentangPeriode(kode); return pendek ? 'Pekan ' + +m[2] + ' ' + m[1] : 'Pekan ' + +m[2] + ' (' + namaRentang(r.awal, r.akhir) + ')'; }
    var p = kode.split('-'); return (pendek ? BLN : BULAN)[+p[1] - 1] + ' ' + p[0];
  }
  /* 'Nov–Des 2026' untuk bulan berurutan; selain itu ringkas dengan koma */
  function gabungPeriode(daftar) {
    var bln = [], lain = [], ada = {};
    daftar.forEach(function (x) {
      var k = x.periode, n = namaPeriode(k, x.namaJenis, true);
      if (/^\d{4}-\d{2}$/.test(k)) { if (!ada[k]) { ada[k] = 1; bln.push(k); } } else if (!ada[n]) { ada[n] = 1; lain.push(n); }
    });
    bln.sort(); var out = [], i = 0;
    while (i < bln.length) {
      var j = i; while (j + 1 < bln.length && geserBulan(bln[j], 1) === bln[j + 1]) j++;
      var a = bln[i], b = bln[j];
      out.push(a === b ? namaPeriode(a, '', true) : BLN[+a.slice(5) - 1] + (a.slice(0, 4) === b.slice(0, 4) ? '' : ' ' + a.slice(0, 4)) + '–' + namaPeriode(b, '', true));
      i = j + 1;
    }
    out = out.concat(lain);
    return out.length > 3 ? out.slice(0, 2).join(', ') + ' +' + (out.length - 2) + ' lagi' : out.join(', ');
  }
  /* jatuhTempo jenis: Bulanan = tanggal 1–31 · Mingguan = hari ke-1 (Senin)–7 · Sekali = tanggal lengkap */
  function jatuhTempo(jenis, kode) {
    if (kode === 'SEKALI') return tglSah(jenis.jatuhTempo) ? jenis.jatuhTempo : jenis.mulaiBerlaku;
    var r = rentangPeriode(kode), n = parseInt(jenis.jatuhTempo, 10) || 1, t = tambahHari(r.awal, n - 1);
    return t > r.akhir ? r.akhir : t;
  }

  /* ---------- nominal & status tagihan */
  function nominalUntuk(jenis, idAnggota, kode, khusus, aktif) {
    var n = Number(jenis.nominalDefault), batas = kode === 'SEKALI' ? '9999-12-31' : rentangPeriode(kode).akhir, tgl = '';
    if (aktif) (khusus || []).forEach(function (k) {                          // baris terbaru yang sudah berlaku menang; nominal 0 = kembali ke bawaan
      if (k.idAnggota === idAnggota && k.idJenis === jenis.idJenis && k.berlakuMulai <= batas && k.berlakuMulai >= tgl) { tgl = k.berlakuMulai; n = Number(k.nominal) > 0 ? Number(k.nominal) : Number(jenis.nominalDefault); }
    });
    return n;
  }
  function sisa(t) { return t.status === 'Dibebaskan' || t.status === 'Ditarik' ? 0 : Math.max(0, Number(t.nominal) - Number(t.terbayar || 0)); }
  function statusBayar(nominal, terbayar) { return terbayar >= nominal ? 'Lunas' : terbayar > 0 ? 'Sebagian' : 'Belum'; }
  function labelTagihan(t, hariIni) {
    if (t.status === 'Lunas' || t.status === 'Dibebaskan') return t.status;
    if (hariIni > t.jatuhTempo) return 'Menunggak';
    return t.status === 'Sebagian' ? 'Sebagian' : 'Belum jatuh tempo';
  }
  function urutTagihan(a, b) { return a.jatuhTempo < b.jatuhTempo ? -1 : a.jatuhTempo > b.jatuhTempo ? 1 : a.periode < b.periode ? -1 : a.periode > b.periode ? 1 : String(a.idJenis) < String(b.idJenis) ? -1 : 1; }
  /* Uang masuk ke tagihan paling lama lebih dulu */
  function alokasi(tagihan, jumlah) {
    var s = jumlah, out = [];
    tagihan.slice().sort(urutTagihan).forEach(function (t) { var a = Math.min(s, sisa(t)); if (a > 0) { out.push({ tagihan: t, jumlah: a }); s -= a; } });
    return { rincian: out, lebih: s };
  }

  /* ---------- teks */
  function samarkan(nama) { return String(nama || '').trim().split(/\s+/).map(function (w) { var n = w.length <= 2 ? 1 : w.length <= 4 ? 2 : 3; return w.slice(0, n) + new Array(Math.max(1, w.length - n) + 1).join('*'); }).join(' '); }
  function normalWA(s) { var d = String(s == null ? '' : s).replace(/\D/g, ''); if (!d) return ''; if (d.indexOf('0') === 0) d = '62' + d.slice(1); else if (d.indexOf('8') === 0) d = '62' + d; return d; }
  function waSah(d) { return /^\d{10,15}$/.test(d); }
  function inisial(nama) { var w = String(nama || '?').trim().split(/\s+/); return ((w[0] || '?').charAt(0) + (w.length > 1 ? w[w.length - 1].charAt(0) : '')).toUpperCase(); }

  return { BULAN: BULAN, BLN: BLN, MAKS_DI_MUKA: MAKS_DI_MUKA, rupiah: rupiah, terbilang: terbilang, tglSah: tglSah, tambahHari: tambahHari, akhirBulan: akhirBulan, geserBulan: geserBulan,
    tglPanjang: tglPanjang, tglPendek: tglPendek, namaHari: namaHari, rentangPekan: rentangPekan, namaRentang: namaRentang, periodeDari: periodeDari, rentangPeriode: rentangPeriode,
    periodeBerikut: periodeBerikut, daftarPeriode: daftarPeriode, namaPeriode: namaPeriode, gabungPeriode: gabungPeriode, jatuhTempo: jatuhTempo, nominalUntuk: nominalUntuk, sisa: sisa,
    statusBayar: statusBayar, labelTagihan: labelTagihan, urutTagihan: urutTagihan, alokasi: alokasi, samarkan: samarkan, normalWA: normalWA, waSah: waSah, inisial: inisial };
})();
