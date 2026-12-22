/* verifikasi.js — halaman publik yang dibuka dari QR kuitansi. Tanpa login, data terbatas. */
(function () {
  var q = new URLSearchParams(location.search), no = q.get('n') || '', tk = q.get('t') || '', w = h('div.tumpuk', { 'aria-live': 'polite' }), org = h('div.kecil', 'Verifikasi kuitansi');
  document.getElementById('utama').appendChild(h('div.halaman.sempit', h('header.kepala', { style: 'padding-top:calc(24px + var(--aman-atas))' }, h('div.baris', h('span.logo-k', { style: 'margin:0;width:48px;height:48px;border-radius:15px' }, ikon('tagihan')), h('div.isi', h('h1', 'Iuran'), org))), h('section.lembar', h('div', w))));
  function periksa() {
    ganti(w, rangka(1, 210), rangka(1, 240));
    if (!urlSiap()) return gagal('Alamat server belum diisi di js/config.js.');
    API.kirim('verifikasiKuitansi', { nomor: no, token: tk }, { baca: true }).then(function (r) {
      var d = r.data, sah = d.status === 'SAH', batal = d.status === 'DIBATALKAN'; org.textContent = 'Verifikasi kuitansi ' + d.organisasi; document.title = d.status + ' · ' + no;
      ganti(w, h('div.status-b' + (sah ? '' : batal ? '.abu' : '.merah'), { 'data-m': '' }, h('span.bulat', ikon(sah ? 'tameng' : batal ? 'tamengBatal' : 'tamengX')), h('strong', d.status), h('p', d.pesan)),
        d.total !== undefined && h('div.kartu.abu', { 'data-m': '', style: 'padding:22px' }, h('dl.data', [['Nomor kuitansi', d.nomor], ['Organisasi', d.organisasi], ['Nama anggota', d.nama], ['Periode', d.periode], ['Tanggal bayar', Aturan.tglPanjang(d.tanggal)]].map(function (x) { return h('div', h('dt', x[0]), h('dd', x[1])); })), h('div.baris.antara', { style: 'background:var(--angka);border-radius:14px;padding:14px 16px;margin-top:18px' }, h('span', 'Total dibayar'), h('span.uang.tebal', { style: 'font-size:22px' }, rp(d.total)))),
        d.total !== undefined && h('p.kecil.redup', { 'data-m': '' }, 'Cocokkan jumlah, tanggal, dan nomor di atas dengan kuitansi yang Anda pegang.'), h('p.mini.redup.tengah', { 'data-m': '' }, 'Diperiksa ' + Aturan.tglPanjang(d.diperiksa) + ', ' + jam(d.diperiksa)));
      Gerak.halaman(w); Gerak.denyut(w.querySelector('.bulat'));
    }, function (e) { gagal(e.message); });
  }
  function gagal(p) { ganti(w, kosong('putus', 'Belum dapat diperiksa', p, h('button.tombol.utama', { type: 'button', onclick: periksa }, 'Coba lagi'))); }
  periksa();
})();
