/* Kayıt akışı: bölümün altında ince defter çizgileri akar; iki yandan gelen iki kayıt
   aynı noktada buluşunca eşleşir, işaret alır ve yumuşak bir ses verir (programın yaptığı iş).
   Her sayfada ilk bölümde, ana sayfada ayrıca kapanışta, telefonda bölümler arasında da var.
   Tuval metnin arkasında durur. Kütüphane ve dış istek yok. prefers-reduced-motion: hiç kurulmaz. */
(function () {
  'use strict';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var ilkBolum = document.querySelector('main > section');
  if (!ilkBolum || !window.HTMLCanvasElement || !('IntersectionObserver' in window)) return;
  var en = (document.documentElement.lang || '').indexOf('en') === 0;
  var dar = window.innerWidth < 768;
  /* telefonda tuval daha küçük ve akış saniyede 30 kare: eski telefonda kaydırma takılmasın, pil gitmesin */
  var oran = Math.min(window.devicePixelRatio || 1, dar ? 1.5 : 2), aralik = dar ? 30 : 12;

  /* sayfa konusu → çizgilerde taşınan kayıtlar */
  var tutar = en ? '1,250.00 480.00 2,000.00 360.00 4,250.00 720.00 95.00 850.00' : '1.250,00 480,00 2.000,00 360,00 4.250,00 720,00 95,00 850,00';
  var KAYIT = {
    tutar: tutar,
    mizan: '100 120 153 320 391 600 621 770',
    sgk: en ? 'Row|1 Row|2 Row|3 Row|4 Row|5' : 'Satır|1 Satır|2 Satır|3 Satır|4 Satır|5',
    kasa: '•••••• •••• ••••••••',
    radar: en ? 'Gazette SGK GİB Circular' : 'Resmî|Gazete SGK GİB Tebliğ Genelge',
    hesap: '%1 %10 %20 7/10 %15 %27',
    takvim: en ? '17|Dec 26|Dec 28|Dec 31|Dec' : '17|Ara 26|Ara 28|Ara 31|Ara'
  };
  var ad = window.location.pathname.split('/').pop().replace(/\.html$/, '').replace(/-en$/, '');
  var konu = /takvim/.test(ad) ? 'takvim' : /hesap/.test(ad) ? 'hesap' : /radar|gundem/.test(ad) ? 'radar'
    : /mizan|luca/.test(ad) ? 'mizan' : /sgk|tarim/.test(ad) ? 'sgk' : /kasa|sifre|guvenlik/.test(ad) ? 'kasa' : 'tutar';
  var kayitlar = KAYIT[konu].split(' ').map(function (s) { return s.replace(/\|/g, ' '); });
  /* telefonda akış sessizdir (Arda'nın kararı, 26 Ara 2026); çizgiler görünmeye devam eder.
     Oynanabilir demoda oyun sürerken de susar; yoksa eşleşme sesiyle karışır. */
  var sessiz = window.matchMedia('(max-width: 47.99em)').matches;
  var ses = function (s, i, guc) { if (sessiz || ilkBolum.classList.contains('is-oyunda')) return; document.dispatchEvent(new CustomEvent('sahne-ses', { detail: { ad: s, i: i, guc: guc } })); };
  var yumusa = function (p) { return p < 0 ? 0 : p > 1 ? 1 : 1 - Math.pow(1 - p, 3); };

  /* tur: 'serit' = telefonda bölüm arası; 'arka' = başlığın arkasında, yazısız ve soluk */
  function kur(alan, tur) {
    var serit = tur === 'serit', arka = tur === 'arka';
    var tuval = document.createElement('canvas');
    tuval.className = 'akis';
    tuval.setAttribute('aria-hidden', 'true');
    alan.classList.add('akis-alani');
    alan.appendChild(tuval);
    var k = tuval.getContext('2d');
    var renk = window.getComputedStyle(alan.querySelector('h1, h2') || alan).color.match(/\d+/g);
    var koyu = +renk[0] + +renk[1] + +renk[2] > 380; /* yazı açıksa zemin koyudur */
    var C = koyu ? { cizgi: '147,197,253', isik: '224,242,254', yazi: '219,234,254', tik: '52,211,153', kagit: '6,40,32' }
      : { cizgi: '37,99,235', isik: '37,99,235', yazi: '30,58,138', tik: '21,128,61', kagit: '255,255,255' };
    var kayan = alan.querySelector('.h-marquee');
    var N = serit ? 5 : dar ? 7 : 11;
    var W = 0, H = 0, taban = 0, boya = null;
    var fare = { x: -999, y: -999, g: 0, hedef: 0 };

    function olc() {
      W = alan.clientWidth;
      /* yalnız alt şerit çizilir: uzun bölümlerde tuval büyümesin */
      H = Math.min(alan.offsetHeight, serit ? 150 : arka ? 300 : dar ? 260 : 380);
      tuval.style.height = H + 'px';
      if (arka) {
        var b = alan.querySelector('h1').getBoundingClientRect();
        tuval.style.bottom = 'auto';
        tuval.style.top = Math.max(0, b.top + b.height / 2 - alan.getBoundingClientRect().top - H * 0.62) + 'px';
      } else tuval.style.bottom = kayan ? alan.offsetHeight - kayan.offsetTop + 'px' : '0';
      tuval.width = Math.round(W * oran); tuval.height = Math.round(H * oran);
      taban = H - (serit ? 75 : arka ? 110 : dar ? 62 : 78);
      boya = k.createLinearGradient(0, 0, W, 0);
      [[0, 0], [0.12, 0.5], [0.5, 0.75], [0.85, 1], [1, 0.15]].forEach(function (d) { boya.addColorStop(d[0], 'rgba(' + C.cizgi + ',' + d[1] * (koyu ? 0.55 : 0.42) * (arka ? 0.6 : 1) + ')'); });
    }
    function y(i, x, t) {
      var u = x / W, o = i - (N - 1) / 2;
      var acil = serit ? 1 : 0.55 + 1.5 * u * u; /* sağa doğru yelpaze gibi açılır */
      var yy = taban + o * (dar ? 9 : 11) * acil - (serit ? 0 : u * u * (dar ? 26 : 62))
        + Math.sin(u * 5.2 + t * 0.55 + i * 0.16) * (dar ? 9 : 15) + Math.sin(u * 11 - t * 0.35 + i * 0.3) * 4;
      if (fare.g > 0.01) {
        var dx = x - fare.x, dy = yy - fare.y;
        yy += (dy < 0 ? -1 : 1) * 26 * fare.g * Math.exp(-(dx * dx) / 14000 - (dy * dy) / 5000);
      }
      return yy;
    }

    /* ---------- buluşan kayıt çiftleri ---------- */
    var ciftler = [], sira = Math.floor(Math.random() * kayitlar.length), sesli = 0;
    function yeniCift(t) {
      var a = 1 + Math.floor(Math.random() * (N - 4)), son = ciftler.length ? ciftler[ciftler.length - 1].x : 0;
      var x = 0;
      do { x = (dar ? 0.18 : 0.14) + Math.random() * (dar ? 0.64 : 0.7); } while (Math.abs(x - son) < (dar ? 0.3 : 0.22));
      ciftler.push({ a: a, b: a + 2 + Math.floor(Math.random() * 2), x: x, t: t, ad: kayitlar[sira++ % kayitlar.length], s: sira, caldi: false });
    }
    function kuyruk(i, x, yon, t, g) {
      var boyu = dar ? 70 : 130, j;
      for (j = 0; j < 12; j++) {
        var x1 = x - yon * boyu * j / 12, x2 = x - yon * boyu * (j + 1) / 12;
        k.strokeStyle = 'rgba(' + C.isik + ',' + g * (1 - j / 12) * 0.9 + ')';
        k.beginPath(); k.moveTo(x1, y(i, x1, t)); k.lineTo(x2, y(i, x2, t)); k.stroke();
      }
      k.fillStyle = 'rgba(' + C.isik + ',' + g + ')';
      k.beginPath(); k.arc(x, y(i, x, t), 2.6, 0, 7); k.fill();
    }
    function etiket(s, x, yy, g, ust) {
      k.fillStyle = 'rgba(' + C.yazi + ',' + g * 0.9 + ')';
      k.fillText(s, x, yy + (ust ? -11 : 17));
    }
    function cizCift(c, t) {
      var s = t - c.t, xm = c.x * W, p = yumusa(s / 2.1), son = s > 3.6 ? 1 - (s - 3.6) / 0.6 : 1;
      var xa = xm * p - 20 * (1 - p), xb = W - (W - xm) * p + 20 * (1 - p);
      var yaz = Math.max(0, Math.min(1, (s - 0.7) / 0.5)) * son; /* yazı ancak yaklaşınca belirir */
      k.lineWidth = 2;
      if (s < 2.6) { var g = s < 2.1 ? 1 : 1 - (s - 2.1) / 0.5; if (arka) g *= 0.7; kuyruk(c.a, xa, 1, t, g); kuyruk(c.b, xb, -1, t, g); }
      var ya = y(c.a, xa, t), yb = y(c.b, xb, t);
      if (!arka) etiket(c.ad, Math.max(34, xa), ya, yaz, true);
      if (!arka) etiket(c.ad, Math.min(W - 34, xb), yb, yaz, false);
      if (s < 1.85) return;
      if (!c.caldi) { c.caldi = true; if (sesli++ < 14) ses('uyum', c.s, arka ? 0.35 : 0.5); }
      if (arka) return;
      var q = yumusa((s - 1.85) / 0.45), orta = (ya + yb) / 2, r = 9 * q;
      k.strokeStyle = 'rgba(' + C.tik + ',' + son * 0.9 + ')'; k.lineWidth = 1.5;
      k.beginPath(); k.moveTo(xm, orta - (orta - ya) * q); k.lineTo(xm, orta + (yb - orta) * q); k.stroke();
      if (s < 2.9) { /* tek halka yayılır */
        k.strokeStyle = 'rgba(' + C.tik + ',' + (1 - (s - 1.85) / 1.05) * 0.6 + ')';
        k.beginPath(); k.arc(xm, orta, 9 + (s - 1.85) * 30, 0, 7); k.stroke();
      }
      k.fillStyle = 'rgba(' + C.tik + ',' + son + ')';
      k.beginPath(); k.arc(xm, orta, r, 0, 7); k.fill();
      k.strokeStyle = 'rgba(' + C.kagit + ',' + son * q + ')'; k.lineWidth = 2;
      k.beginPath(); k.moveTo(xm - 4, orta); k.lineTo(xm - 1, orta + 3); k.lineTo(xm + 4.2, orta - 3.4); k.stroke();
    }

    /* ---------- döngü: yalnız ekrandayken ---------- */
    var gorunur = false, calisiyor = false, once = 0, zaman = 0, sonraki = 0.5;
    function kare(simdi) {
      if (!gorunur || document.hidden) { calisiyor = false; return; }
      if (simdi - once < aralik) { requestAnimationFrame(kare); return; }
      zaman += Math.min(0.05, (simdi - once) / 1000); once = simdi;
      fare.g += (fare.hedef - fare.g) * 0.08;
      k.setTransform(oran, 0, 0, oran, 0, 0);
      k.clearRect(0, 0, W, H);
      k.lineCap = 'round'; k.lineJoin = 'round'; k.lineWidth = 1.1; k.strokeStyle = boya;
      var adim = dar ? 12 : 18;
      for (var i = 0; i < N; i++) {
        var uc = W * yumusa((zaman - i * 0.07) / 1.7); /* açılışta soldan sağa çizilir */
        if (uc <= 0) continue;
        k.beginPath(); k.moveTo(0, y(i, 0, zaman));
        for (var x = adim; x < uc; x += adim) k.lineTo(x, y(i, x, zaman));
        k.lineTo(uc, y(i, uc, zaman)); k.stroke();
      }
      if (zaman > sonraki) { yeniCift(zaman); sonraki = zaman + (serit || dar ? 2.9 : 2); }
      ciftler = ciftler.filter(function (c) { return zaman - c.t < 4.2; });
      k.font = '500 ' + (dar ? 11 : 12.5) + 'px "Clash Grotesk", system-ui, sans-serif'; k.textAlign = 'center';
      ciftler.forEach(function (c) { cizCift(c, zaman); });
      requestAnimationFrame(kare);
    }
    function uyan() { if (calisiyor || !gorunur || document.hidden) return; calisiyor = true; once = performance.now(); requestAnimationFrame(kare); }

    olc();
    new IntersectionObserver(function (g) {
      var e = g[g.length - 1];
      if (e.isIntersecting && !gorunur) { sesli = 0; ses('acilis', 0, serit ? 0.35 : 0.8); }
      gorunur = e.isIntersecting; uyan();
    }).observe(tuval);
    document.addEventListener('visibilitychange', uyan);
    /* ses ilk tıklamada açıldıysa ziyaretçi hemen bir şey duysun */
    document.addEventListener('ses-basladi', function () { if (gorunur) { sesli = 0; ses('acilis', 0, 0.8); } });
    alan.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = tuval.getBoundingClientRect();
      fare.x = e.clientX - r.left; fare.y = e.clientY - r.top; fare.hedef = 1;
    });
    alan.addEventListener('pointerleave', function () { fare.hedef = 0; });
    new ResizeObserver(function () { if (alan.clientWidth !== W || kayan) olc(); }).observe(alan);
  }

  /* telefon: sayfa uzun ve tek sütun; yaklaşık her iki ekranda bir, bölümler arasına ince bir akış */
  function seritler() {
    var yol = 0, sayi = 0, bolum = Array.prototype.slice.call(document.querySelectorAll('main > *'));
    bolum.forEach(function (b, i) {
      yol += b.offsetHeight;
      if (b === ilkBolum || b.classList.contains('h-final')) { yol = 0; return; }
      var sonraki = bolum[i + 1];
      if ((sonraki && sonraki.classList.contains('h-final')) || (sonraki && yol < window.innerHeight * 1.8) || sayi > 7) return;
      yol = 0; sayi++;
      var s = document.createElement('div');
      s.className = 'akis-serit';
      s.setAttribute('aria-hidden', 'true');
      b.parentNode.insertBefore(s, b.nextSibling);
      kur(s, 'serit');
    });
  }

  kur(ilkBolum);
  /* akış ilk ekranın altında kalıyorsa açılışta da görünsün: başlığın arkasında soluk bir eşi */
  if (ilkBolum.querySelector('h1') && ilkBolum.querySelector('.akis').getBoundingClientRect().bottom + window.scrollY > window.innerHeight + 60) kur(ilkBolum, 'arka');
  var kapanis = document.querySelector('.h-final');
  if (kapanis) kur(kapanis);
  if (dar) { if (document.readyState === 'complete') seritler(); else window.addEventListener('load', seritler); }
})();
