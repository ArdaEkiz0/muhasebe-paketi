/* Açılış cisimleri: sayfa açılınca konuya uygun nesneler (fiş, para, tuş, anahtar...)
   yukarıdan düşer, başlığa ve kartlara çarpar, alta yığılır; her çarpma ses çıkarır.
   Fizik: vendor/matter.min.js (MIT), yalnız gerektiğinde yüklenir. Çizim: tuval, dış istek yok.
   Fareyle itilir ve taşınır, dokununca zıplar. prefers-reduced-motion: hiç kurulmaz. */
(function () {
  'use strict';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var alan = document.querySelector('main > section');
  if (!alan || !window.HTMLCanvasElement) return;
  var betik = document.currentScript || document.querySelector('script[src*="canli-cisim"]');
  var KOK = betik.getAttribute('src').replace(/canli-cisim\.js.*$/, '');
  var en = (document.documentElement.lang || '').indexOf('en') === 0;
  var dar = window.innerWidth < 768;

  /* ---------- çizimler: her biri kendi w x h kutusuna çizer ---------- */
  var MAVI = '#2563eb', KOYU = '#0d1530', ALTIN = '#f0b429', KAGIT = '#ffffff';
  function kutu(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
  function yaz(c, s, x, y, b, renk) { c.fillStyle = renk; c.font = '600 ' + b + 'px "Clash Grotesk", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  function cizgi(c, x, y, w, renk, k) { c.fillStyle = renk; c.fillRect(x, y, w, k || 3); }
  var CISIM = {
    fis: function (s) { return { w: 50, h: 64, ses: 'kagit', yog: 0.0007, ciz: function (c, w, h) {
      c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w, h - 5);
      for (var i = 5; i >= 0; i--) { c.lineTo(w * (i + 0.5) / 6, h); c.lineTo(w * i / 6, h - 5); }
      c.closePath(); c.fillStyle = KAGIT; c.fill(); c.strokeStyle = '#9db4e8'; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = MAVI; c.fillRect(0, 0, w, 16); yaz(c, s, w / 2, 9, 11, '#fff');
      cizgi(c, 7, 24, 24, '#c3cee6'); cizgi(c, 7, 31, 34, '#c3cee6'); cizgi(c, 7, 38, 20, '#c3cee6'); cizgi(c, 24, 48, 19, KOYU, 4);
    } }; },
    para: function () { return { w: 46, h: 46, daire: true, ses: 'para', yog: 0.002, ciz: function (c, w) {
      var r = w / 2; c.beginPath(); c.arc(r, r, r - 1, 0, 7); c.fillStyle = ALTIN; c.fill(); c.strokeStyle = '#a86d06'; c.lineWidth = 2; c.stroke();
      c.beginPath(); c.arc(r, r, r - 6, 0, 7); c.strokeStyle = '#fbe08e'; c.stroke(); yaz(c, '₺', r, r + 1, 25, '#7a4d02');
    } }; },
    tus: function (s) { return { w: 46, h: 46, ses: 'tikla', yog: 0.001, ciz: function (c, w, h) {
      var v = s === '=' || s === '%';
      kutu(c, 0.5, 0.5, w - 1, h - 1, 9); c.fillStyle = v ? '#15803d' : '#18233f'; c.fill();
      kutu(c, 4, 2, w - 8, h - 10, 7); c.fillStyle = v ? '#34d399' : '#31415f'; c.fill(); yaz(c, s, w / 2, h / 2 - 2, 22, v ? '#052e1c' : '#fff');
    } }; },
    agirlik: function (s) { return { w: 60, h: 52, ses: 'agirlik', yog: 0.004, ciz: function (c, w, h) {
      c.beginPath(); c.arc(w / 2, 10, 8, 0, 7); c.strokeStyle = '#1b4f9c'; c.lineWidth = 5; c.stroke();
      c.beginPath(); c.moveTo(11, 15); c.lineTo(w - 11, 15); c.lineTo(w, h); c.lineTo(0, h); c.closePath(); c.fillStyle = '#1b4f9c'; c.fill(); yaz(c, s, w / 2, 36, 18, '#fff');
    } }; },
    anahtar: function () { return { w: 74, h: 30, ses: 'metal', yog: 0.002, ciz: function (c, w, h) {
      c.strokeStyle = '#d6a648'; c.lineWidth = 7; c.beginPath(); c.arc(15, h / 2, 11, 0, 7); c.stroke();
      c.fillStyle = '#d6a648'; c.fillRect(26, h / 2 - 3.5, w - 27, 7); c.fillRect(w - 10, h / 2, 6, 12); c.fillRect(w - 22, h / 2, 6, 9);
    } }; },
    kilit: function () { return { w: 46, h: 58, ses: 'metal', yog: 0.003, ciz: function (c, w, h) {
      c.strokeStyle = '#6b7280'; c.lineWidth = 6; c.beginPath(); c.moveTo(11, 28); c.lineTo(11, 16); c.arc(w / 2, 16, 12, Math.PI, 0); c.lineTo(w - 11, 28); c.stroke();
      kutu(c, 0, 24, w, h - 24, 6); c.fillStyle = '#1a1a1a'; c.fill(); c.fillStyle = '#d6a648'; c.beginPath(); c.arc(w / 2, 38, 5, 0, 7); c.fill(); c.fillRect(w / 2 - 2, 40, 4, 10);
    } }; },
    takvim: function (s) { return { w: 50, h: 54, ses: 'kagit', yog: 0.0009, ciz: function (c, w, h) {
      kutu(c, 1, 1, w - 2, h - 2, 6); c.fillStyle = KAGIT; c.fill(); c.strokeStyle = '#9db4e8'; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = '#dc2626'; c.fillRect(1, 5, w - 2, 11); c.fillStyle = KOYU; c.fillRect(12, 0, 4, 9); c.fillRect(w - 16, 0, 4, 9); yaz(c, s, w / 2, 36, 25, KOYU);
    } }; },
    gazete: function (s) { return { w: 68, h: 50, ses: 'kagit', yog: 0.0008, ciz: function (c, w, h) {
      c.fillStyle = '#fbfaf6'; c.fillRect(0, 0, w, h); c.strokeStyle = '#8b96ad'; c.lineWidth = 1.5; c.strokeRect(0.75, 0.75, w - 1.5, h - 1.5);
      yaz(c, s, w / 2, 11, 10, KOYU); cizgi(c, 5, 18, w - 10, KOYU, 1.5); c.fillStyle = '#9db4e8'; c.fillRect(6, 24, 24, 19);
      for (var i = 0; i < 4; i++) cizgi(c, 35, 24 + i * 5.4, i === 3 ? 16 : 27, '#b9c0cf', 2.5);
    } }; },
    kart: function (s) { return { w: 72, h: 46, ses: 'tikla', yog: 0.001, ciz: function (c, w, h) {
      kutu(c, 1, 1, w - 2, h - 2, 6); c.fillStyle = '#d9f3e5'; c.fill(); c.strokeStyle = '#14473b'; c.lineWidth = 2; c.stroke();
      c.fillStyle = '#14473b'; c.beginPath(); c.arc(17, 18, 6, 0, 7); c.fill(); kutu(c, 8, 26, 18, 11, 5); c.fill(); yaz(c, s, 49, 14, 11, '#14473b');
      cizgi(c, 34, 24, 29, '#7dbf9f'); cizgi(c, 34, 31, 22, '#7dbf9f');
    } }; },
    damga: function () { return { w: 46, h: 62, ses: 'agirlik', yog: 0.002, ciz: function (c, w, h) {
      c.fillStyle = '#7c3f1d'; c.beginPath(); c.arc(w / 2, 13, 12, 0, 7); c.fill(); c.fillRect(w / 2 - 5, 20, 10, 24);
      kutu(c, 2, 40, w - 4, 14, 4); c.fillStyle = '#5b2c12'; c.fill(); c.fillStyle = MAVI; c.fillRect(4, h - 9, w - 8, 8);
    } }; },
    kalem: function () { return { w: 88, h: 13, ses: 'tikla', yog: 0.001, ciz: function (c, w, h) {
      kutu(c, 0, 0, w - 16, h, 4); c.fillStyle = MAVI; c.fill(); c.fillStyle = '#1e3a8a'; c.fillRect(0, 0, 18, h); c.fillRect(8, 0, 26, 3);
      c.beginPath(); c.moveTo(w - 16, 0); c.lineTo(w, h / 2); c.lineTo(w - 16, h); c.closePath(); c.fillStyle = '#94a3b8'; c.fill();
    } }; },
    ikon: function (ad) { return { w: 58, h: 58, ses: 'esles', yog: 0.0015, resim: KOK + 'ikon/' + ad + '.png', ciz: function (c, w, h, r) {
      c.save(); kutu(c, 0, 0, w, h, 14); c.clip(); c.fillStyle = '#1e293b'; c.fillRect(0, 0, w, h); if (r) c.drawImage(r, 0, 0, w, h); c.restore();
      kutu(c, 0.75, 0.75, w - 1.5, h - 1.5, 13); c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1.5; c.stroke();
    } }; }
  };
  var V = en ? 'VAT' : 'KDV';
  /* sayfa konusu → düşecekler ("ad:yazı"); telefonda ilk 11'i */
  var TAKIM = {
    ana: 'ikon:kdv ikon:luca ikon:ekesinti ikon:kasa ikon:radar ikon:fh para fis:' + V + ' damga para fis:' + V + ' kalem para fis:' + V,
    kdv: 'fis:' + V + ' fis:' + V + ' para damga fis:' + V + ' tus:% fis:' + V + ' kalem para fis:' + V + ' para fis:' + V + ' tus:%',
    mizan: 'agirlik:100 agirlik:320 para agirlik:120 agirlik:600 fis:' + (en ? 'TB' : 'Mizan') + ' agirlik:153 para agirlik:770 kalem para agirlik:102',
    sgk: 'kart:TC fis:Excel para kart:TC fis:Excel kart:TC para kalem fis:Excel kart:TC para fis:Excel',
    kasa: 'anahtar kilit tus:• anahtar kilit para tus:• anahtar kilit tus:• anahtar kilit',
    radar: 'gazete:' + (en ? 'NEWS' : 'HABER') + ' tus:§ takvim:26 gazete:SGK gazete:RG tus:§ takvim:28 gazete:' + (en ? 'NEWS' : 'HABER') + ' kalem gazete:SGK tus:§ gazete:RG',
    hesap: 'tus:7 tus:8 para tus:9 tus:% tus:+ fis:' + V + ' tus:= para tus:4 tus:5 para tus:6 tus:−',
    takvim: 'takvim:26 takvim:28 kalem takvim:17 para takvim:31 fis:' + V + ' takvim:14 takvim:7 damga para takvim:25',
    satis: 'para ikon:kdv anahtar para ikon:luca para ikon:ekesinti anahtar para ikon:kasa para ikon:radar ikon:fh',
    genel: 'fis:' + V + ' para kalem takvim:28 damga fis:Excel tus:% para gazete:SGK kalem fis:' + V + ' para'
  };
  var yolAdi = window.location.pathname.split('/').pop().replace(/\.html$/, '').replace(/-en$/, '');
  var konu = document.body.classList.contains('home') ? 'ana'
    : /takvim/.test(yolAdi) ? 'takvim'
    : /hesap/.test(yolAdi) ? 'hesap'
    : /radar|gundem/.test(yolAdi) ? 'radar'
    : /mizan|luca/.test(yolAdi) ? 'mizan'
    : /sgk|tarim/.test(yolAdi) ? 'sgk'
    : /kasa|sifre|guvenlik/.test(yolAdi) ? 'kasa'
    : /kdv/.test(yolAdi) ? 'kdv'
    : /satin|bayilik/.test(yolAdi) || alan.classList.contains('hero--indir') ? 'satis' : 'genel';

  var ses = function (ad, i, guc) { document.dispatchEvent(new CustomEvent('sahne-ses', { detail: { ad: ad, i: i || 0, guc: guc } })); };

  /* bir bölüme cisim yığını kurar: her sayfada ilk bölüm, ana sayfada ayrıca kapanış */
  function kur(alan, takim, kayma) {
    var M = window.Matter;
    if (!M) return;
    var B = M.Bodies, motor = M.Engine.create({ enableSleeping: true });
    motor.gravity.y = 1.15;
    var tuval = document.createElement('canvas');
    tuval.className = 'cisimler';
    tuval.setAttribute('aria-hidden', 'true');
    alan.classList.add('cisim-alani');
    alan.appendChild(tuval);
    var k = tuval.getContext('2d');
    var W = 0, H = 0, zemin = 0, oran = Math.min(window.devicePixelRatio || 1, 2);
    var sabit = [], basamak = [];
    var kenar = alan.classList.contains('h-final') ? 22 : 0; /* yuvarlak köşe kesmesin */
    var kayanYazi = alan.querySelector('.h-marquee');

    /* başlık satırları ve kartlar geçici/kalıcı basamak olur: cisimler sayfaya çarpar */
    function yerlestir() {
      var a = alan.getBoundingClientRect();
      W = alan.clientWidth; H = alan.offsetHeight;
      zemin = kayanYazi ? kayanYazi.offsetTop : H;
      tuval.width = Math.round(W * oran); tuval.height = Math.round(H * oran);
      M.Composite.remove(motor.world, sabit);
      sabit = [
        B.rectangle(W / 2, zemin + 60, W + 800, 120, { isStatic: true, friction: 0.7 }),
        B.rectangle(kenar - 60, H / 2 - 1000, 120, H + 3000, { isStatic: true }),
        B.rectangle(W - kenar + 60, H / 2 - 1000, 120, H + 3000, { isStatic: true })
      ];
      Array.prototype.forEach.call(alan.querySelectorAll('.h-window, .sahne, .hero__stage, .hero--indir .hero__aside'), function (el) {
        var r = el.getBoundingClientRect();
        if (dar || r.width < 40) return; /* telefonda kart üstünde birikmesin, alta insin */
        /* hafif eğim: üstünde birkaçı kalır, gerisi kayar */
        sabit.push(B.rectangle(r.left - a.left + r.width / 2, r.top - a.top + 14, r.width - 16, 20, { isStatic: true, angle: 0.02, friction: 0.25, chamfer: { radius: 8 } }));
      });
      M.Composite.add(motor.world, sabit);
      return a;
    }
    function basliklar(a) {
      var h = alan.querySelector('h1, h2');
      if (!h) return;
      var ar = document.createRange(); ar.selectNodeContents(h);
      var satir = {};
      Array.prototype.forEach.call(ar.getClientRects(), function (r) {
        if (r.height < 26 || r.width < 40) return;
        var y = Math.round(r.top / 14);
        if (!satir[y]) satir[y] = { x1: r.left, x2: r.right, y: r.top + r.height * 0.24 };
        satir[y].x1 = Math.min(satir[y].x1, r.left); satir[y].x2 = Math.max(satir[y].x2, r.right);
      });
      Object.keys(satir).forEach(function (y, i) {
        var s = satir[y], w = s.x2 - s.x1;
        basamak.push(B.rectangle(s.x1 - a.left + w / 2, s.y - a.top + 8, w, 14, { isStatic: true, angle: (i % 2 ? -1 : 1) * 0.045, friction: 0.02, restitution: 0.5 }));
      });
      M.Composite.add(motor.world, basamak);
    }
    basliklar(yerlestir());

    /* ---------- cisimler ---------- */
    var liste = TAKIM[takim].split(' ');
    if (kayma) liste = liste.slice(kayma % liste.length).concat(liste.slice(0, kayma % liste.length));
    if (dar) liste = liste.slice(0, kayma ? 7 : 11);
    var boy = dar ? 0.8 : W > 1500 ? 1.2 : 1.05;
    var cisimler = [];
    function hazirCiz(o) {
      var t = document.createElement('canvas'), p = 6, z = boy * oran;
      t.width = Math.ceil((o.t.w + p * 2) * z); t.height = Math.ceil((o.t.h + p * 2) * z);
      var c = t.getContext('2d');
      c.scale(z, z); c.translate(p, p);
      c.shadowColor = 'rgba(7, 15, 40, 0.28)'; c.shadowBlur = 5 * z; c.shadowOffsetY = 2 * z;
      c.fillStyle = '#fff';
      if (o.t.daire) { c.beginPath(); c.arc(o.t.w / 2, o.t.h / 2, o.t.w / 2 - 2, 0, 7); c.fill(); }
      c.shadowColor = 'transparent';
      o.t.ciz(c, o.t.w, o.t.h, o.resim);
      o.kare = t; o.p = p;
    }
    liste.forEach(function (ad, i) {
      var b = ad.split(':'), t = CISIM[b[0]](b[1]);
      var w = t.w * boy, h = t.h * boy;
      var x = W * (0.06 + 0.88 * ((i * 0.381966 + 0.13 + Math.random() * 0.06) % 1));
      var ay = { restitution: t.ses === 'kagit' ? 0.22 : t.ses === 'agirlik' ? 0.2 : 0.48, friction: 0.35, frictionAir: t.ses === 'kagit' ? 0.022 : 0.006, density: t.yog, angle: (Math.random() - 0.5) * 1.6, sleepThreshold: 50 };
      var g = t.daire ? B.circle(x, 0, w / 2, ay) : B.rectangle(x, 0, w, h, ay);
      M.Body.setPosition(g, { x: x, y: -60 - i * (dar ? 95 : 80) });
      M.Body.setAngularVelocity(g, (Math.random() - 0.5) * 0.16);
      var o = { g: g, t: t, i: i, resim: null };
      g.cisim = o;
      if (t.resim) {
        var im = new Image();
        im.onload = function () { o.resim = im; hazirCiz(o); uyan(); };
        im.src = t.resim;
      }
      hazirCiz(o);
      cisimler.push(o);
    });
    M.Composite.add(motor.world, cisimler.map(function (o) { return o.g; }));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { cisimler.forEach(hazirCiz); });

    M.Events.on(motor, 'collisionStart', function (e) {
      e.pairs.forEach(function (p) {
        var a = p.bodyA, b = p.bodyB;
        var hiz = Math.hypot(a.velocity.x - b.velocity.x, a.velocity.y - b.velocity.y);
        if (hiz < 1.8) return;
        var o = a.cisim && (!b.cisim || a.speed >= b.speed) ? a.cisim : b.cisim;
        if (o && o.g.position.y > -20) ses(o.t.ses, o.i, Math.min(1, 0.15 + hiz / 16));
      });
    });

    /* ---------- döngü: yalnız ekrandayken ve bir şey kımıldarken ---------- */
    var gorunur = true, calisiyor = false, son = 0, birikim = 0, COK = dar ? 60 : 9, kalan = COK, sonZip = performance.now();
    function kare(t) {
      if (!gorunur || document.hidden) { calisiyor = false; return; }
      birikim += Math.min(50, t - son); son = t;
      while (birikim >= 16.6) { M.Engine.update(motor, 16.6); birikim -= 16.6; }
      k.setTransform(oran, 0, 0, oran, 0, 0);
      k.clearRect(0, 0, W, H);
      var uyanik = false;
      cisimler.forEach(function (o) {
        var g = o.g, p = g.position;
        if (!g.isSleeping) uyanik = true;
        if (p.y > zemin + 90 || p.x < -90 || p.x > W + 90) { M.Body.setPosition(g, { x: W * (0.2 + Math.random() * 0.6), y: -60 }); M.Body.setVelocity(g, { x: 0, y: 0 }); }
        k.save(); k.translate(p.x, p.y); k.rotate(g.angle);
        k.drawImage(o.kare, -(o.t.w / 2 + o.p) * boy, -(o.t.h / 2 + o.p) * boy, (o.t.w + o.p * 2) * boy, (o.t.h + o.p * 2) * boy);
        k.restore();
      });
      if (!uyanik && !tutulan) { calisiyor = false; return; }
      requestAnimationFrame(kare);
    }
    function uyan() { if (calisiyor || !gorunur) return; calisiyor = true; son = performance.now(); birikim = 0; requestAnimationFrame(kare); }
    function it(o, x, y) {
      M.Sleeping.set(o.g, false);
      M.Body.setVelocity(o.g, { x: x, y: y });
      M.Body.setAngularVelocity(o.g, (Math.random() - 0.5) * 0.24);
      uyan();
    }
    function hepsiZipla(guc) { cisimler.forEach(function (o) { if (o.g.position.y > 0) it(o, (Math.random() - 0.5) * 7, -guc * (0.6 + Math.random() * 0.6)); }); }

    /* başlık basamakları açılıştan sonra kalkar: yazının önünde bir şey kalmasın */
    setTimeout(function () {
      M.Composite.remove(motor.world, basamak);
      cisimler.forEach(function (o) { M.Sleeping.set(o.g, false); });
      uyan();
    }, 5200);
    /* kendi kendine küçük zıplamalar; ziyaretçi dokunmadıkça birkaç kez, sonra dinlenir */
    setInterval(function () {
      var n = performance.now();
      if (!gorunur || document.hidden || kalan <= 0 || n - sonZip < (dar ? 1200 : 2600)) return;
      sonZip = n; kalan--;
      var o = cisimler[Math.floor(Math.random() * cisimler.length)];
      var ust = -alan.getBoundingClientRect().top;
      if (o.g.position.y > ust + window.innerHeight - 60) { /* yığın ekranın altında kaldıysa yeniden yukarıdan düşsün */
        M.Body.setPosition(o.g, { x: W * (0.1 + Math.random() * 0.8), y: Math.max(0, ust) - 60 });
        it(o, (Math.random() - 0.5) * 4, 2);
        return;
      }
      it(o, (Math.random() - 0.5) * 6, -9 - Math.random() * 4);
    }, dar ? 400 : 700);

    /* ---------- fare ve dokunma ---------- */
    var tutulan = null, bag = null, fx = 0, fy = 0;
    function nokta(e) { var a = alan.getBoundingClientRect(); return { x: e.clientX - a.left, y: e.clientY - a.top }; }
    function bul(n) { var g = M.Query.point(cisimler.map(function (o) { return o.g; }), n)[0]; return g && g.cisim; }
    alan.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var n = nokta(e), dx = n.x - fx, dy = n.y - fy;
      fx = n.x; fy = n.y;
      if (tutulan) { bag.pointA = n; return; }
      if (e.target.closest('a, button, input, select, [data-senaryo]')) return;
      var o = bul(n);
      alan.style.cursor = o ? 'grab' : '';
      if (o && Math.hypot(dx, dy) > 6) { kalan = COK; it(o, Math.max(-14, Math.min(14, dx * 0.5)), Math.max(-14, Math.min(6, dy * 0.5 - 3))); }
    });
    alan.addEventListener('pointerdown', function (e) {
      if (e.target.closest('a, button, input, select')) return;
      var n = nokta(e), o = bul(n);
      if (!o) return;
      kalan = COK;
      if (e.pointerType !== 'mouse') { it(o, (Math.random() - 0.5) * 9, -15); return; }
      e.preventDefault(); /* taşırken yazı seçilmesin */
      M.Sleeping.set(o.g, false);
      tutulan = o;
      bag = M.Constraint.create({ pointA: n, bodyB: o.g, pointB: { x: 0, y: 0 }, length: 0, stiffness: 0.12, damping: 0.1 });
      M.Composite.add(motor.world, bag);
      alan.style.cursor = 'grabbing';
      uyan();
    });
    window.addEventListener('pointerup', function () {
      if (!tutulan) return;
      M.Composite.remove(motor.world, bag);
      tutulan = bag = null; alan.style.cursor = '';
    });
    /* hızlı kaydırma yığını sarsar */
    var sonY = window.scrollY, sonSars = 0;
    window.addEventListener('scroll', function () {
      var d = window.scrollY - sonY, n = performance.now(); sonY = window.scrollY;
      if (!gorunur || Math.abs(d) < 45 || n - sonSars < 700) return;
      sonSars = n; hepsiZipla(5);
    }, { passive: true });
    document.addEventListener('cisim-zipla', function () { if (gorunur) { kalan = COK; hepsiZipla(13); } });

    new IntersectionObserver(function (g) { gorunur = g[0].isIntersecting; if (gorunur) { kalan = COK; uyan(); } }).observe(alan);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) uyan(); });
    var zaman = 0;
    new ResizeObserver(function () {
      clearTimeout(zaman);
      zaman = setTimeout(function () {
        if (alan.clientWidth === W && alan.offsetHeight === H) return;
        yerlestir();
        cisimler.forEach(function (o) { M.Sleeping.set(o.g, false); if (o.g.position.x > W) M.Body.setPosition(o.g, { x: W * Math.random(), y: Math.min(o.g.position.y, zemin - 80) }); });
        uyan();
      }, 150);
    }).observe(alan);
    uyan();
  }

  /* telefon: sayfa uzun ve tek sütun; yaklaşık her iki ekranda bir, bölümler arasına yığın alanı */
  function seritler() {
    var yol = 0, sayi = 0, son = null, bolum = Array.prototype.slice.call(document.querySelectorAll('main > *'));
    var gor = new IntersectionObserver(function (g) {
      g.forEach(function (e) {
        if (!e.isIntersecting) return;
        gor.unobserve(e.target);
        kur(e.target, konu, +e.target.getAttribute('data-kayma'));
      });
    }, { threshold: 0.4 });
    bolum.forEach(function (b, i) {
      yol += b.offsetHeight;
      if (b === alan || b.classList.contains('h-final')) { yol = 0; return; }
      var sonraki = bolum[i + 1], bitti = !sonraki;
      if ((sonraki && sonraki.classList.contains('h-final')) || (!bitti && yol < window.innerHeight * 1.8) || sayi > 7) return;
      yol = 0; sayi++;
      son = document.createElement('div');
      son.className = 'cisim-serit';
      son.setAttribute('aria-hidden', 'true');
      son.setAttribute('data-kayma', sayi * 3);
      b.parentNode.insertBefore(son, b.nextSibling);
      gor.observe(son);
    });
  }

  var basla = function () {
    var s = document.createElement('script');
    s.src = KOK + 'vendor/matter.min.js?v=0.20.0';
    s.onload = function () {
      kur(alan, konu);
      var son = document.querySelector('.h-final');
      if (dar) seritler();
      if (!son) return;
      var g = new IntersectionObserver(function (e) {
        if (!e[0].isIntersecting) return;
        g.disconnect();
        kur(son, 'ana');
      }, { threshold: 0.3 });
      g.observe(son);
    };
    document.head.appendChild(s);
  };
  if (document.readyState === 'complete') basla(); else window.addEventListener('load', basla);
})();
