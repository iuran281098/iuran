/* pdf-buat.js — kuitansi dan laporan PDF, dibuat di HP (tanpa membebani server) */
var PDF = {
  _p: null,
  siap: function () { if (window.PustakaPDF) return Promise.resolve(); if (!this._p) this._p = new Promise(function (ok, no) { var s = h('script', { src: './pustaka/pdf.js?v=' + VERSI }); s.onload = ok; s.onerror = function () { PDF._p = null; s.remove(); no(new Galat('PDF', 'Pembuat PDF belum termuat. Periksa internet.')); }; document.head.appendChild(s); }); return this._p; },
  rgb: function (x) { return [1, 3, 5].map(function (i) { return parseInt(x.slice(i, i + 2), 16); }); },
  teks: function (s) { return String(s == null ? '' : s).replace(/[\u2010-\u2012]/g, '-').replace(/[^\u0020-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026]/g, '?'); },   // huruf di luar font standar PDF
  gambar: function (d, url, x, y, mw, mh, kanan) { if (!url) return [0, 0]; try { var p = d.getImageProperties(url), s = Math.min(mw / p.width, mh / p.height), w = p.width * s, t = p.height * s; d.addImage(url, p.fileType, kanan ? x - w : x, y, w, t); return [w, t]; } catch (e) { return [0, 0]; } },
  aman: function (url) { if (!/^data:image\/webp/.test(url || '')) return Promise.resolve(url); return new Promise(function (ok) { var g = new Image(); g.onload = function () { var c = document.createElement('canvas'); c.width = g.width; c.height = g.height; c.getContext('2d').drawImage(g, 0, 0); ok(c.toDataURL('image/png')); }; g.onerror = function () { ok(''); }; g.src = url; }); },

  kuitansi: function (k, ttd) {
    var self = this, O = S.pengaturan, T = this.teks; return this.siap().then(function () { return self.aman(O.logo); }).then(function (logo) {
      var d = new PustakaPDF.jsPDF({ unit: 'mm', format: 'a5' }), W = 148, m = 13, y = 13, c = self.rgb('#C2532E'), batal = k.status !== 'Sah';
      d.setProperties({ title: 'Kuitansi ' + k.nomor, author: T(O.namaOrganisasi) }); d.setFillColor(c[0], c[1], c[2]); d.rect(0, 0, W, 4, 'F');
      var l = self.gambar(d, logo, m, y, 20, 16), x = m + (l[0] ? l[0] + 5 : 0), nm = d.setFont('helvetica', 'bold').setFontSize(14).splitTextToSize(T(O.namaOrganisasi), W - m - x - 34).slice(0, 2); d.setTextColor(37).text(nm, x, y + 6);
      d.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(107).text(d.splitTextToSize(T(O.alamat), W - m - x - 34).slice(0, 2), x, y + 6 + nm.length * 5.4);
      d.setFont('helvetica', 'bold').setFontSize(12).setTextColor(c[0], c[1], c[2]).text('KUITANSI', W - m, y + 5, { align: 'right' }).setFont('helvetica', 'normal').setFontSize(9).setTextColor(107).text(k.nomor, W - m, y + 10, { align: 'right' });
      y += 23; d.setDrawColor(222, 214, 211).setLineWidth(.3).line(m, y, W - m, y); y += 8;
      [['Diterima dari', k.nama], ['Tanggal bayar', Aturan.tglPanjang(k.tanggalBayar)], ['Metode', k.metode]].forEach(function (r) { d.setFontSize(9.5).setFont('helvetica', 'normal').setTextColor(107).text(r[0], m, y).setFont('helvetica', 'bold').setTextColor(37); var s = d.splitTextToSize(T(r[1]), W - m * 2 - 34); d.text(s, m + 34, y); y += 6.2 + (s.length - 1) * 4.4; });
      PustakaPDF.autoTable(d, { startY: y, margin: { left: m, right: m, bottom: 14 }, theme: 'plain', styles: { font: 'helvetica', fontSize: 9.5, cellPadding: 2, textColor: 37, lineColor: [236, 231, 229], lineWidth: { bottom: .2 } }, headStyles: { fillColor: c, textColor: 255, fontStyle: 'bold' }, columnStyles: { 1: { halign: 'right' } }, head: [['Pembayaran', { content: 'Jumlah', styles: { halign: 'right' } }]], body: k.rincian.map(function (r) { return [T(r.periode === 'SEKALI' ? r.namaJenis : r.namaJenis + ', ' + Aturan.namaPeriode(r.periode, r.namaJenis)), rp(r.jumlah)]; }) });
      y = d.lastAutoTable.finalY + 5; var tinggi = d.internal.pageSize.getHeight(); if (y + 70 > tinggi) { d.addPage(); y = 16; }
      var tb = d.setFont('helvetica', 'italic').setFontSize(9).splitTextToSize(Aturan.terbilang(k.total), W - m * 2 - 8), tk = 13 + tb.length * 4.2; d.setFillColor(251, 240, 238).roundedRect(m, y, W - m * 2, tk, 3, 3, 'F'); d.setFont('helvetica', 'normal').setFontSize(10).setTextColor(107).text('Total dibayar', m + 4, y + 7.5).setFont('helvetica', 'bold').setFontSize(15).setTextColor(c[0], c[1], c[2]).text(rp(k.total), W - m - 4, y + 8, { align: 'right' }).setFont('helvetica', 'italic').setFontSize(9).setTextColor(80).text(tb, m + 4, y + 13.5); y += tk + 7;
      self.qr(d, Olah.urlQR(k), W - m - 27, y, 27); d.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(107).text('Pindai untuk memeriksa', W - m - 13.5, y + 30.5, { align: 'center' }).text('keaslian kuitansi', W - m - 13.5, y + 34, { align: 'center' });
      d.setFontSize(9).setTextColor(107).text(k.metode === 'Tunai' ? 'Tanda tangan anggota' : 'Bukti', m, y + 2); if (k.metode === 'Tunai') { self.gambar(d, ttd, m, y + 4, 38, 18); d.setFont('helvetica', 'bold').setTextColor(37).text(d.splitTextToSize(T(k.nama), 42)[0], m, y + 27); } else d.setFont('helvetica', 'bold').setTextColor(37).text(['Foto bukti transfer', 'tersimpan di sistem'], m, y + 8);
      d.setFont('helvetica', 'normal').setTextColor(107).text('Dicatat oleh', m + 46, y + 2).setFont('helvetica', 'bold').setTextColor(37).text(d.splitTextToSize(T(k.pencatat), 38).slice(0, 2), m + 46, y + 8).setFont('helvetica', 'normal').setFontSize(8).setTextColor(107).text(Aturan.tglPendek(k.dibuatPada) + ', ' + jam(k.dibuatPada), m + 46, y + 17);
      if (batal) { d.setFont('helvetica', 'bold').setFontSize(44).setTextColor(163, 36, 27); d.setGState(new d.GState({ opacity: .22 })); d.text('DIBATALKAN', W / 2, 120, { align: 'center', angle: 28 }); d.setGState(new d.GState({ opacity: 1 })); }
      return new File([d.output('blob')], k.nomor + '.pdf', { type: 'application/pdf' });
    });
  },
  qr: function (d, teks, x, y, s) { var q = qrcode(0, 'M'); q.addData(teks); q.make(); var n = q.getModuleCount(), u = s / n; d.setFillColor(27, 28, 28); for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) { var e = c; while (e + 1 < n && q.isDark(r, e + 1)) e++; d.rect(x + c * u, y + r * u, (e - c + 1) * u + .01, u + .01, 'F'); c = e; } },

  /* Kolom dan bagian mengikuti template yang diatur bendahara */
  kolom: { masuk: [['tanggal', 'Tanggal'], ['nomor', 'No. kuitansi'], ['nama', 'Nama'], ['periode', 'Periode'], ['metode', 'Metode']], keluar: [['tanggal', 'Tanggal'], ['nomor', 'No. bukti'], ['kategori', 'Kategori'], ['penerima', 'Penerima'], ['keterangan', 'Keterangan']] },
  sel: function (x, k) { return k === 'tanggal' ? Aturan.tglPendek(x.tanggal) : k === 'periode' || k === 'keterangan' ? x.ket : k === 'penerima' ? x.nama : x[k] || ''; },
  bagian: function (L, t) {
    var out = [], self = this, tab = function (judul, arah, data, pakai, total, kosongT) { var kol = self.kolom[arah].filter(function (k) { return pakai[k[0]]; }); out.push({ judul: judul, kepala: kol.map(function (k) { return k[1]; }).concat('Jumlah'), isi: data.map(function (x) { return kol.map(function (k) { return self.sel(x, k[0]); }).concat(rp(x.jumlah)); }), total: ['Total', rp(total)], kosong: kosongT }); };
    if (t.bagian.pemasukan) tab('Pemasukan', 'masuk', L.masuk, t.kolomMasuk, L.totalMasuk, 'Tidak ada pemasukan pada periode ini.'); if (t.bagian.pengeluaran) tab('Pengeluaran', 'keluar', L.keluar, t.kolomKeluar, L.totalKeluar, 'Tidak ada pengeluaran pada periode ini.');
    if (t.bagian.tunggakan) out.push({ judul: 'Tunggakan per ' + Aturan.tglPanjang(L.perTanggal || L.akhir), kepala: ['Nama', 'Periode', 'Jumlah'], isi: L.tunggakan.map(function (x) { return [x.nama, x.periode, rp(x.jumlah)]; }), total: ['Total', rp(L.tunggakan.reduce(function (n, x) { return n + x.jumlah; }, 0))], kosong: 'Tidak ada tunggakan.' });
    if (t.bagian.batal) out.push({ judul: 'Transaksi dibatalkan (tidak dihitung)', kepala: ['Tanggal', 'Nomor', 'Nama', 'Alasan', 'Jumlah'], isi: L.batal.map(function (x) { return [Aturan.tglPendek(x.tanggal), x.nomor, x.nama, x.alasanBatal, rp(x.jumlah)]; }), kosong: 'Tidak ada transaksi dibatalkan.' });
    return out;
  },
  laporan: function (L, t, namaPeriode) {
    var self = this, O = S.pengaturan, T = this.teks; return this.siap().then(function () { return self.aman(O.logo); }).then(function (logo) {
      var d = new PustakaPDF.jsPDF({ unit: 'mm', format: t.kertas === 'F4' ? [215, 330] : 'a4', orientation: t.arah === 'Mendatar' ? 'landscape' : 'portrait' }), W = d.internal.pageSize.getWidth(), H = d.internal.pageSize.getHeight(), m = 15, y = 14, c = self.rgb(t.warna), ct = self.rgb(t.warnaTabel), terang = function (r) { return (r[0] * 299 + r[1] * 587 + r[2] * 114) / 1000 > 165 ? 37 : 255; };
      d.setProperties({ title: T(t.judul + ' ' + namaPeriode), author: T(O.namaOrganisasi) }); var l = self.gambar(d, logo, m, y, 26, 18), x = m + (l[0] ? l[0] + 5 : 0);
      d.setFont('helvetica', 'bold').setFontSize(15).setTextColor(37).text(d.splitTextToSize(T(O.namaOrganisasi), W - m - x)[0], x, y + 6).setFont('helvetica', 'normal').setFontSize(9.5).setTextColor(107).text(d.splitTextToSize(T(O.alamat), W - m - x).slice(0, 2), x, y + 11.5);
      y += 21; d.setDrawColor(c[0], c[1], c[2]).setLineWidth(.8).line(m, y, W - m, y); y += 9; d.setFont('helvetica', 'bold').setFontSize(13).setTextColor(c[0], c[1], c[2]).text(T(t.judul), m, y); d.setFont('helvetica', 'normal').setFontSize(10).setTextColor(37).text('Periode ' + T(namaPeriode), m, y + 5.5); y += 11;
      if (t.bagian.ringkasan) { var w = (W - m * 2 - 9) / 4; [['Saldo awal', L.saldoAwal], ['Pemasukan', L.totalMasuk], ['Pengeluaran', L.totalKeluar], ['Saldo akhir', L.saldoAkhir]].forEach(function (r, i) { var a = m + i * (w + 3); if (i === 3) d.setFillColor(c[0], c[1], c[2]); else d.setFillColor(246, 243, 242); d.roundedRect(a, y, w, 16, 2.5, 2.5, 'F'); d.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(i === 3 ? terang(c) : 107).text(r[0], a + 3.5, y + 5.8).setFont('helvetica', 'bold').setFontSize(w < 42 ? 10 : 12).setTextColor(i === 3 ? terang(c) : 37).text(rp(r[1]), a + 3.5, y + 12); }); y += 23; }
      self.bagian(L, t).forEach(function (b) {
        if (y + 24 > H - 16) { d.addPage(); y = 18; } d.setFont('helvetica', 'bold').setFontSize(11).setTextColor(37).text(T(b.judul), m, y + 1); y += 4; var n = b.kepala.length;
        if (!b.isi.length) { d.setFont('helvetica', 'normal').setFontSize(9.5).setTextColor(107).text(b.kosong, m, y + 3); y += 12; return; }
        var ks = {}; ks[n - 1] = { halign: 'right', cellWidth: 'wrap' };
        PustakaPDF.autoTable(d, { startY: y, margin: { left: m, right: m, top: 16, bottom: 18 }, theme: 'plain', rowPageBreak: 'avoid', showFoot: 'lastPage', styles: { font: 'helvetica', fontSize: 8.8, cellPadding: 1.8, textColor: 37, lineColor: [230, 224, 222], lineWidth: { bottom: .2 }, overflow: 'linebreak' }, headStyles: { fillColor: ct, textColor: terang(ct), fontStyle: 'bold' }, footStyles: { fontStyle: 'bold', fillColor: [246, 243, 242] }, columnStyles: ks,
          head: [b.kepala.map(function (k, i) { return i === n - 1 ? { content: k, styles: { halign: 'right' } } : k; })], body: b.isi.map(function (r) { return r.map(T); }), foot: b.total ? [n > 1 ? [{ content: b.total[0], colSpan: n - 1 }, { content: b.total[1], styles: { halign: 'right' } }] : [{ content: b.total[1], styles: { halign: 'right' } }]] : undefined });
        y = d.lastAutoTable.finalY + 10;
      });
      var ct2 = t.catatan ? d.setFont('helvetica', 'normal').setFontSize(9).splitTextToSize(T(t.catatan), W - m * 2) : [], p = t.penanda.filter(function (q) { return q.nama || q.jabatan; }); if (ct2.length) { if (y + ct2.length * 4.4 > H - 18) { d.addPage(); y = 18; } d.setTextColor(80).text(ct2, m, y); y += ct2.length * 4.4 + 6; }
      if (p.length) { if (y + 42 > H - 14) { d.addPage(); y = 20; } d.setFont('helvetica', 'normal').setFontSize(10).setTextColor(37).text((t.kota ? T(t.kota) + ', ' : '') + Aturan.tglPanjang(S.hariIni), W - m, y, { align: 'right' }); var lb = (W - m * 2) / p.length; p.forEach(function (q, i) { var tx = m + lb * i + lb / 2; d.setFont('helvetica', 'normal').text(T(q.jabatan), tx, y + 8, { align: 'center' }); d.setFont('helvetica', 'bold').text(T(q.nama || '(                              )'), tx, y + 32, { align: 'center' }); if (q.nama) d.setLineWidth(.2).setDrawColor(120).line(tx - 24, y + 33.2, tx + 24, y + 33.2); }); }
      var hl = d.getNumberOfPages(); for (var i = 1; i <= hl; i++) d.setPage(i).setFont('helvetica', 'normal').setFontSize(8).setTextColor(120).text('Dicetak ' + Aturan.tglPanjang(S.waktu) + ' ' + jam(S.waktu) + ' ' + S.zona, m, H - 8).text('Halaman ' + i + ' dari ' + hl, W - m, H - 8, { align: 'right' });
      return new File([d.output('blob')], 'Laporan ' + namaPeriode.replace(/[^\w –-]/g, '').replace(/–/g, '-') + '.pdf', { type: 'application/pdf' });
    });
  },
  /* Menu berbagi HP dengan PDF terlampir; bila tidak didukung, PDF diunduh */
  bagi: function (f, judul) {
    if (navigator.canShare && navigator.canShare({ files: [f] }) && matchMedia('(pointer: coarse)').matches) return navigator.share({ files: [f], title: judul }).catch(function (e) { if (e.name !== 'AbortError') PDF.unduh(f); });
    this.unduh(f); return Promise.resolve();
  },
  unduh: function (f) { var u = URL.createObjectURL(f), a = h('a', { href: u, download: f.name }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); UI.pesan('PDF diunduh: ' + f.name); }
};
