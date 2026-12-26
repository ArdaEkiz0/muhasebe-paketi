/* Canlı sahneler (canli.css ile). Dış istek yok, kütüphane yok.
   1) [data-oyna]: görünürken bir kez oynar; üstüne gelince ya da dokununca yeniden.
   2) .es: fatura yığını kaydırma ilerledikçe muavin satırlarına oturur.
   3) Ana sayfa penceresi: imleç KDV'yi açar, kontrol çalışır.
   prefers-reduced-motion: hiçbiri kurulmaz, işaretlemedeki son kare durur. */
(function () {
  'use strict';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  var dizi = function (s, k) { return Array.prototype.slice.call((k || document).querySelectorAll(s)); };
  var en = (document.documentElement.lang || '').indexOf('en') === 0;

  /* sesler canli-ses.js'te; burada yalnız ne olduğu duyurulur */
  var ses = function (ad, i) { document.dispatchEvent(new CustomEvent('sahne-ses', { detail: { ad: ad, i: i || 0 } })); };
  var bastan = function (el) {
    document.dispatchEvent(new CustomEvent('sahne-sustur'));
    el.classList.remove('hazir', 'oyna');
    void el.offsetWidth;
    el.classList.add('hazir', 'oyna');
  };
  var gorunur = function (el) {
    var r = el.getBoundingClientRect(), h = window.innerHeight;
    return Math.min(r.bottom, h) - Math.max(r.top, 0) > Math.min(r.height, h) * 0.5;
  };

  /* ---------- 1 · bir kez oynayan sahneler ---------- */
  var sahneler = dizi('[data-oyna]');
  var dar = window.innerWidth < 768;
  var io = new IntersectionObserver(function (g) {
    g.forEach(function (e) {
      var el = e.target;
      if (e.intersectionRatio >= 0.35) { el.classList.add('oyna'); if (!dar) io.unobserve(el); return; }
      /* telefonda ekrandan çıkan sahne başa sarılır, geri gelince yeniden oynar */
      if (e.isIntersecting || !el.classList.contains('oyna')) return;
      el.classList.remove('hazir', 'oyna');
      void el.offsetWidth;
      el.classList.add('hazir');
    });
  }, { threshold: [0, 0.35] });
  sahneler.forEach(function (el) {
    el.classList.add('hazir');
    io.observe(el);
    if (el.getAttribute('data-oyna') !== 'tekrar') return;
    var bitince = 0;
    var tekrar = function () {
      if (!el.classList.contains('oyna') || Date.now() < bitince) return;
      var suren = el.getAnimations ? el.getAnimations({ subtree: true }).some(function (a) {
        return a.playState === 'running' && a.effect && a.effect.getComputedTiming().iterations !== Infinity && a.animationName;
      }) : false;
      if (suren) return;
      bitince = Date.now() + 800;
      bastan(el);
    };
    el.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') tekrar(); });
    if (el.tagName !== 'A') el.addEventListener('click', tekrar);
  });

  /* ses açılınca ekrandaki sahne baştan oynar */
  document.addEventListener('sahne-tekrar', function () {
    sahneler.forEach(function (el) { if (el.classList.contains('oyna') && gorunur(el)) bastan(el); });
  });

  /* ---------- kaydırdıkça bölümler yerine oturur ----------
     Yalnız konum/açı oynar, içerik hiçbir an görünmez olmaz (telefonda boş ekran kalmasın). */
  var girenler = dizi('main > section:not(:first-of-type)').reduce(function (l, b) {
    return l.concat(dizi('h2, h3, figure, article, details, .h-tile, .h-fact, .plan, .run, li, tr, blockquote, aside, .button', b));
  }, []).filter(function (el) {
    if (el.closest('.es, .sahne, .scene, .kabuk, .showcase__pane, [data-oyna] [data-oyna]')) return false;
    var ust = el.parentElement.closest('figure, article, details, .h-tile, .h-fact, .plan, li, tr, blockquote, aside');
    return !ust && el.getBoundingClientRect().top > window.innerHeight;
  });
  var gio = new IntersectionObserver(function (g) {
    var n = 0;
    g.forEach(function (e) {
      if (!e.isIntersecting) return;
      if (!dar) gio.unobserve(e.target);
      else if (e.boundingClientRect.top < window.innerHeight * 0.5) return; /* yukarı kaydırırken oynamasın */
      if (!e.target.animate || e.target.offsetHeight === 0) return;
      var yon = n % 2 ? 1 : -1, buyuk = e.target.offsetHeight > 90;
      e.target.animate([
        { transform: 'translateY(' + (buyuk ? 70 : 34) + 'px) rotate(' + (buyuk ? yon * 2.2 : 0) + 'deg)' },
        { transform: 'translateY(-7px) rotate(' + (buyuk ? yon * -0.5 : 0) + 'deg)', offset: 0.65 },
        { transform: 'none' }
      ], { duration: 640, delay: Math.min(n, 7) * 70, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' });
      if (buyuk && n < 4) setTimeout(function () { ses('kagit'); }, 60 + n * 70);
      n++;
    });
  }, { rootMargin: '0px 0px -4% 0px' });
  girenler.forEach(function (el) { gio.observe(el); });

  /* ---------- 2 · eşleşme ---------- */
  var es = document.querySelector('.es');
  if (es) {
    var adimlar = dizi('.es__adim li', es);
    var satlar = dizi('.es__sat', es);
    var sayi = es.querySelector('[data-es-sayi]');
    var yok = es.querySelector('[data-es-yok]');
    /* eksik fatura en son denenir: diğerleri yerini bulduktan sonra açıkta kalır */
    var sira = satlar.filter(function (s) { return !s.classList.contains('es__sat--yok'); })
      .concat(satlar.filter(function (s) { return s.classList.contains('es__sat--yok'); }));
    /* yığındaki yer: x (kart genişliği oranı), y sapması (px), açı */
    var DAGINIK = [[0.12, 14, -9], [-0.07, -8, 6], [0.2, 10, 13], [-0.02, -16, -4], [0.24, 6, -14], [0.04, 18, 9], [-0.05, -4, -11], [0.13, -12, 4]];
    var kartlar = sira.map(function (s, i) { return { sat: s, fis: s.querySelector('.es__fis'), d: DAGINIK[i % DAGINIK.length], dy: 0, w: 0 }; });
    var ic = es.querySelector('.es__in');
    var bekliyor = false, sonAdim = -1, sonSayi = -1;
    var olc = function () {
      var orta = 0;
      satlar.forEach(function (s) { orta += s.offsetTop; });
      orta /= satlar.length;
      kartlar.forEach(function (k) { k.dy = (orta - k.sat.offsetTop) * 0.62; k.w = k.fis.offsetWidth; });
    };
    var ciz = function () {
      bekliyor = false;
      var r = es.getBoundingClientRect();
      var yol = r.height - ic.offsetHeight;
      var p = Math.max(0, Math.min(1, (72 - r.top) / (yol || 1)));
      var tamam = 0;
      kartlar.forEach(function (k, i) {
        var son = i === kartlar.length - 1;
        var bas = son ? 0.68 : 0.08 + i * 0.075;
        var t = Math.max(0, Math.min(1, (p - bas) / 0.14));
        var e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        var u = 1 - e;
        var kavis = Math.sin(Math.PI * t) * -18;
        k.fis.style.transform = u === 0 ? 'none' :
          'translate3d(' + (k.d[0] * k.w * u).toFixed(1) + 'px,' + ((k.dy + k.d[1]) * u + kavis).toFixed(1) + 'px,0) rotate(' + (k.d[2] * u).toFixed(2) + 'deg)';
        k.fis.style.zIndex = t > 0 && t < 1 ? 5 : t === 1 ? 2 : 3;
        var oldu = t >= 0.98;
        if (t > 0 && t < 1 && !k.ucus) ses('kagit');
        k.ucus = t > 0 && t < 1;
        if (oldu && k.oldu === false) ses(son ? 'uyari' : 'esles', i);
        k.oldu = oldu;
        k.sat.classList.toggle('is-es', oldu);
        if (oldu && !son) tamam++;
        if (son && yok) yok.style.visibility = oldu ? 'visible' : 'hidden';
      });
      if (sayi && tamam !== sonSayi) { sayi.textContent = tamam; sonSayi = tamam; }
      var a = p < 0.1 ? 0 : p < 0.78 ? 1 : 2;
      if (a !== sonAdim) { adimlar.forEach(function (li, i) { li.classList.toggle('is-on', i === a); }); sonAdim = a; }
    };
    var iste = function () { if (!bekliyor) { bekliyor = true; requestAnimationFrame(ciz); } };
    olc(); ciz();
    window.addEventListener('scroll', iste, { passive: true });
    window.addEventListener('resize', function () { olc(); iste(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { olc(); iste(); });
  }

  /* ---------- 3 · ana sayfa penceresi ---------- */
  var gorsel = document.querySelector('.h-hero__visual');
  var kabuk = gorsel && gorsel.querySelector('.kabuk--vitrin');
  var kdv = kabuk && kabuk.querySelector('.kv-pano--kdv');
  var dugme = kdv && kdv.querySelector('.kv-pano__btn.kv-on');
  if (!dugme) return;
  var ana = kabuk.querySelector('.kv-main');
  var pencere = gorsel.querySelector('[data-senaryo]');
  var M = en
    ? { t: 'Example data', son: '6 invoices, 2 findings', r: 'Export to Excel', e: 'Matched', f: 'Amount diff', y: 'Not in ledger' }
    : { t: 'Örnek veri', son: '6 fatura, 2 bulgu', r: "Excel'e aktar", e: 'Eşleşti', f: 'Tutar farkı', y: 'Muavinde yok' };
  var S = [['0141', 200000, 'e'], ['0142', 48000, 'e'], ['0143', 125000, 'f'], ['0144', 36000, 'e'], ['0145', 425000, 'y'], ['0146', 72000, 'e']];
  var para = function (k) { return (k / 100).toLocaleString(en ? 'en-US' : 'tr-TR', { minimumFractionDigits: 2 }); };
  var demo = document.createElement('div');
  demo.className = 'kv-demo';
  demo.setAttribute('aria-hidden', 'true');
  demo.innerHTML = '<div class="kv-demo__ust"><img src="ikon/kdv.png" alt="" width="24" height="24">KDV Çapraz Kontrol<span>' + M.t + '</span></div>' +
    '<div class="kv-demo__cubuk"><i></i></div>' +
    S.map(function (s) {
      return '<div class="kv-demo__sat' + (s[2] === 'f' ? ' kv-demo__sat--fark' : s[2] === 'y' ? ' kv-demo__sat--yok' : '') + '"><span>GFE2026' + s[0] + '</span><span>' + para(s[1]) + '</span><em>' + M[s[2]] + '</em></div>';
    }).join('') +
    '<div class="kv-demo__son"><span>' + M.son + '</span><b>' + M.r + '</b></div>';
  ana.appendChild(demo);
  var imlec = document.createElement('span');
  imlec.className = 'kv-imlec';
  imlec.setAttribute('aria-hidden', 'true');
  imlec.innerHTML = '<svg viewBox="0 0 22 26" width="22" height="26"><path d="M2 2v19l5-4.6L10.3 24l3.7-1.6-3.2-7.3H18z" fill="#0f1b2d" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  kabuk.style.position = 'relative';
  kabuk.appendChild(imlec);
  var satirlar = dizi('.kv-demo__sat', demo);
  var cubuk = demo.querySelector('.kv-demo__cubuk i');
  var saatler = [], calisiyor = false;
  var sonra = function (ms, f) { saatler.push(setTimeout(f, ms)); };
  /* pencere 3B eğik: konum getBoundingClientRect'ten değil, yerleşimden okunur */
  var yer = function (el, kok) {
    var x = el.offsetWidth / 2, y = el.offsetHeight / 2;
    while (el && el !== kok) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
    return { x: x, y: y };
  };
  var bitir = function () {
    saatler.forEach(clearTimeout); saatler = [];
    calisiyor = false;
    demo.classList.remove('is-acik');
    imlec.classList.remove('is-var', 'is-tik');
    kdv.classList.remove('is-basili');
    gorsel.classList.remove('is-calisiyor');
  };
  var uygun = function () {
    return pencere.getAttribute('data-senaryo') === 'lisansli' && !kabuk.querySelector('[data-pane="ana"]').hidden;
  };
  var oynat = function (imlecli) {
    if (calisiyor || !uygun()) return;
    calisiyor = true;
    var d = yer(dugme, kabuk), m = yer(kdv, ana);
    demo.style.setProperty('--ox', m.x + 'px');
    demo.style.setProperty('--oy', m.y + 'px');
    demo.classList.remove('is-bitti');
    satirlar.forEach(function (s) { s.classList.remove('is-bak', 'is-tamam'); });
    cubuk.style.setProperty('--p', 0);
    gorsel.classList.add('is-calisiyor');
    var t = 0;
    if (imlecli) {
      imlec.style.transition = 'none';
      imlec.style.transform = 'translate(' + (kabuk.offsetWidth * 0.86) + 'px,' + (kabuk.offsetHeight * 0.88) + 'px)';
      void imlec.offsetWidth;
      imlec.style.transition = '';
      imlec.classList.add('is-var');
      imlec.style.transform = 'translate(' + d.x + 'px,' + d.y + 'px)';
      sonra(960, function () { imlec.classList.add('is-tik'); kdv.classList.add('is-basili'); ses('tikla'); });
      t = 1150;
    }
    sonra(t, function () { kdv.classList.remove('is-basili'); imlec.classList.remove('is-var'); demo.classList.add('is-acik'); ses('ac'); });
    t += 520;
    satirlar.forEach(function (s, i) {
      sonra(t + i * 260, function () { s.classList.add('is-bak'); cubuk.style.setProperty('--p', (i + 1) / satirlar.length); });
      sonra(t + i * 260 + 230, function () { s.classList.remove('is-bak'); s.classList.add('is-tamam'); if (S[i][2] === 'e') ses('esles', i); else ses('uyari'); });
    });
    t += satirlar.length * 260 + 200;
    sonra(t, function () { demo.classList.add('is-bitti'); gorsel.classList.remove('is-calisiyor'); ses('bitti'); });
    sonra(t + 2600, bitir);
  };
  dugme.addEventListener('click', function (e) { e.stopPropagation(); if (!calisiyor) oynat(false); });
  /* ziyaretçi pencereyi kullanmaya başlarsa gösteri çekilir */
  gorsel.addEventListener('pointerdown', function (e) { oynandi = true; if (calisiyor && !dugme.contains(e.target)) bitir(); });
  gorsel.addEventListener('focusin', function () { oynandi = true; if (calisiyor) bitir(); });
  document.addEventListener('sahne-tekrar', function () { if (gorunur(kabuk)) { oynandi = true; bitir(); oynat(true); } });
  var oynandi = false;
  var go = new IntersectionObserver(function (g) {
    if (!g[0].isIntersecting) return;
    go.disconnect();
    setTimeout(function () { if (!oynandi) oynat(true); }, 1100);
  }, { threshold: 0.55 });
  go.observe(kabuk);
})();
