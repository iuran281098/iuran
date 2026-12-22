/* gerak.js — gerak antarmuka. GSAP: angka, kata, dan gulir. Motion: kemunculan komponen. Lenis: gulir halus di laptop.
   Aturan: gerak tidak pernah menahan klik, tidak pernah menyembunyikan isi bila pustaka gagal dimuat, dan mati bila pengguna memilih "kurangi gerakan". */
var Gerak = {
  ctx: null, lenis: null, saldoLama: null, lepas: [],
  ada: function () { return !!window.Pustaka && !matchMedia('(prefers-reduced-motion: reduce)').matches; },
  mulai: function () {
    if (this.ada() && window.ResizeObserver) { var t; new ResizeObserver(function () { clearTimeout(t); t = setTimeout(function () { window.Pustaka.ScrollTrigger.refresh(); }, 160); }).observe(document.getElementById('utama')); }   // isi datang belakangan → posisi gulir dihitung ulang
    if (!this.ada() || !matchMedia('(pointer: fine)').matches) return;                        // layar sentuh memakai gulir bawaan HP yang sudah halus
    var P = window.Pustaka, l = this.lenis = new P.Lenis({ autoRaf: false, duration: .9, wheelMultiplier: 1 }); l.on('scroll', P.ScrollTrigger.update); P.gsap.ticker.add(function (t) { l.raf(t * 1000); }); P.gsap.ticker.lagSmoothing(0);
  },
  kunciGulir: function (ya) { document.documentElement.style.overflow = ya ? 'hidden' : ''; if (this.lenis) ya ? this.lenis.stop() : this.lenis.start(); },
  keAtas: function (y) { if (this.lenis) { this.lenis.resize(); this.lenis.scrollTo(y || 0, { immediate: true, force: true }); } else window.scrollTo(0, y || 0); },
  bersih: function () { this.lepas.forEach(function (f) { f(); }); this.lepas = []; if (this.ctx) { this.ctx.revert(); this.ctx = null; } },
  /* Dipanggil setelah halaman tergambar. diam = penyegaran data, tanpa animasi masuk */
  halaman: function (el, diam) {
    if (!this.ada()) return; var P = window.Pustaka, self = this;
    var saat = function (x) { return x.getBoundingClientRect().top < innerHeight ? null : { trigger: x, start: 'top 98%' }; };      // sudah terlihat = langsung bergerak; belum = menunggu tergulir
    this.ctx = P.gsap.context(function () {
      el.querySelectorAll('[data-saldo]').forEach(function (x) { self.angka(x, +x.getAttribute('data-saldo')); });
      if (!diam) el.querySelectorAll('[data-kata]').forEach(function (x) { P.SplitText.create(x, { type: 'words', mask: 'words', onSplit: function (s) { return P.gsap.from(s.words, { yPercent: 110, duration: .5, stagger: .045, ease: 'power3.out', scrollTrigger: saat(x) }); } }); });
      el.querySelectorAll('[data-cerita]').forEach(function (x) { var utuh = x.getBoundingClientRect().bottom < innerHeight; if (utuh && diam) return; var s = P.SplitText.create(x, { type: 'words' }); P.gsap.fromTo(s.words, { opacity: .22 }, utuh ? { opacity: 1, stagger: .04, duration: .4, ease: 'power1.out' } : { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: x, start: 'clamp(top 92%)', end: 'clamp(bottom 72%)', scrub: .4 } }); });
      if (!diam) { el.querySelectorAll('.bagan').forEach(function (b) { P.gsap.from(b.querySelectorAll('i'), { scaleY: 0, duration: .55, stagger: .035, ease: 'back.out(1.4)', scrollTrigger: saat(b) }); }); el.querySelectorAll('.maju i').forEach(function (b) { P.gsap.from(b, { scaleX: 0, duration: .7, ease: 'power3.out', scrollTrigger: saat(b) }); }); }
    }, el);
    if (!diam) this.muncul(el);
  },
  /* Kemunculan bertahap: yang terlihat langsung bergerak, sisanya menunggu tergulir */
  muncul: function (el) {
    if (!this.ada()) return; var P = window.Pustaka, tinggi = innerHeight, langsung = [], self = this, semua = Array.prototype.slice.call(el.querySelectorAll('[data-m]')).slice(0, 60);
    semua.map(function (x) { return [x, x.getBoundingClientRect().top]; }).forEach(function (p) {
      if (p[1] < tinggi) { langsung.push(p[0]); return; } p[0].style.opacity = 0; self.lepas.push(P.inView(p[0], function () { P.animate(p[0], { opacity: [0, 1], y: [18, 0] }, { duration: .38, ease: [.2, .8, .2, 1] }); }, { margin: '0px 0px -4% 0px' }));
    });
    if (langsung.length) P.animate(langsung, { opacity: [0, 1], y: [14, 0] }, { duration: .3, delay: P.stagger(Math.min(.03, .25 / langsung.length)), ease: [.2, .8, .2, 1] });
  },
  daftar: function (el) { if (!this.ada()) return; var a = Array.prototype.slice.call(el.children, 0, 10); if (a.length) window.Pustaka.animate(a, { opacity: [0, 1], y: [8, 0] }, { duration: .22, delay: window.Pustaka.stagger(.02) }); },
  angka: function (x, n) {
    var dari = this.saldoLama; this.saldoLama = n; if (dari === n || !this.ada()) return; if (dari === null) dari = Math.round(n * .9);
    var o = { v: dari }; x.textContent = rp(dari); window.Pustaka.gsap.to(o, { v: n, duration: .8, ease: 'power3.out', onUpdate: function () { x.textContent = rp(o.v); }, onComplete: function () { x.textContent = rp(n); } });
  },
  denyut: function (el) { if (this.ada() && el) window.Pustaka.animate(el, { scale: [.6, 1.12, 1], opacity: [0, 1, 1] }, { duration: .5 }); }
};
