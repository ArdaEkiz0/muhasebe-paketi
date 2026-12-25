/* Küçük SVG grafik bileşeni: çubuk (yığılı / çizgi bindirmeli), yatay çubuk,
   çizgi-alan ve halka. Dış kütüphane ve satır içi betik yok (CSP). Her grafik
   role="img" + aria-label taşır; değerler ayrıca ipucunda ve <title>'da.
   Kullanım: Grafik.cubuk(kap, secenek) ... — kap boyut değişince yeniden çizer. */
(function (kok) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var RENK = ['#2563eb', '#0f172a', '#0d9488', '#d97706', '#e11d48', '#7c3aed', '#94a3b8'];
  var azHareket = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function el(ad, ozellik, ebeveyn) {
    var e = document.createElementNS(NS, ad);
    for (var k in ozellik) if (ozellik[k] !== undefined && ozellik[k] !== null) e.setAttribute(k, ozellik[k]);
    if (ebeveyn) ebeveyn.appendChild(e);
    return e;
  }
  function yazi(ad, metin, ozellik, ebeveyn) { var e = el(ad, ozellik, ebeveyn); e.textContent = metin; return e; }
  function baslik(e, metin) { yazi('title', metin, {}, e); }
  function sayi(x) { return x.toLocaleString('tr-TR', { maximumFractionDigits: 0 }); }
  function kisa(x) {
    var a = Math.abs(x);
    if (a >= 1e9) return (x / 1e9).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + ' mr';
    if (a >= 1e6) return (x / 1e6).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + ' mn';
    if (a >= 1e4) return (x / 1e3).toLocaleString('tr-TR', { maximumFractionDigits: 0 }) + ' b';
    return sayi(x);
  }
  /* 0'dan başlayan "güzel" eksen üst sınırı ve adımları */
  function eksen(maks, adet) {
    if (!(maks > 0)) return { ust: 1, adimlar: [0, 1] };
    var ham = maks / (adet || 4);
    var us = Math.pow(10, Math.floor(Math.log10(ham)));
    var adim = [1, 2, 2.5, 5, 10].map(function (c) { return c * us; }).filter(function (c) { return c >= ham; })[0];
    var ust = Math.ceil(maks / adim) * adim, out = [];
    for (var v = 0; v <= ust + adim / 2; v += adim) out.push(v);
    return { ust: ust, adimlar: out };
  }

  /* Tek ipucu kutusu (sayfa başına bir tane) */
  var ipucu = null;
  function ipucuGoster(x, y, metin) {
    if (!ipucu) {
      ipucu = document.createElement('div');
      ipucu.className = 'grafik-ipucu';
      ipucu.setAttribute('aria-hidden', 'true');
      document.body.appendChild(ipucu);
    }
    ipucu.textContent = metin;
    ipucu.hidden = false;
    var w = ipucu.offsetWidth, h = ipucu.offsetHeight;
    var sx = Math.min(Math.max(8, x - w / 2), document.documentElement.clientWidth - w - 8);
    ipucu.style.left = (sx + window.scrollX) + 'px';
    ipucu.style.top = (y + window.scrollY - h - 12) + 'px';
  }
  function ipucuGizle() { if (ipucu) ipucu.hidden = true; }
  function ipucuBagla(e, metin) {
    e.setAttribute('tabindex', '0');
    e.classList.add('grafik-isaret');
    function goster(ev) {
      var r = e.getBoundingClientRect();
      ipucuGoster(ev && ev.clientX ? ev.clientX : r.left + r.width / 2, r.top, metin);
    }
    e.addEventListener('pointerenter', goster);
    e.addEventListener('pointermove', goster);
    e.addEventListener('pointerleave', ipucuGizle);
    e.addEventListener('focus', function () { goster(null); });
    e.addEventListener('blur', ipucuGizle);
  }

  function lejant(kap, ogeler) {
    var ul = document.createElement('ul');
    ul.className = 'grafik-lejant';
    ogeler.forEach(function (o) {
      var li = document.createElement('li');
      var i = document.createElement('i');
      i.style.background = o.renk;
      if (o.cizgi) i.className = 'is-cizgi';
      li.appendChild(i);
      li.appendChild(document.createTextNode(o.ad));
      ul.appendChild(li);
    });
    kap.appendChild(ul);
  }

  /* kap'ı hazırlar, genişliğe göre çizer, boyut değişince yeniden çizer */
  function kur(kap, etiket, ciz) {
    kap.classList.add('grafik');
    function calis() {
      kap.innerHTML = '';
      var w = Math.max(260, Math.round(kap.clientWidth || 600));
      ciz(w);
      var svg = kap.querySelector('svg');
      if (svg) {
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', etiket);
        if (!azHareket) {
          svg.classList.add('is-giris');
          requestAnimationFrame(function () { requestAnimationFrame(function () { svg.classList.remove('is-giris'); }); });
        }
      }
    }
    calis();
    if (kap._grafikRO) kap._grafikRO.disconnect();
    if (typeof ResizeObserver === 'function') {
      var son = kap.clientWidth;
      kap._grafikRO = new ResizeObserver(function () {
        if (Math.abs(kap.clientWidth - son) < 24) return;
        son = kap.clientWidth;
        calis();
      });
      kap._grafikRO.observe(kap);
    }
  }

  /* Dikey çubuk. s = { kategoriler, seriler: [{ad, renk, degerler}], yigin,
     cizgi: {ad, renk, degerler}, bicim, yukseklik, etiket } */
  function cubuk(kap, s) {
    var bicim = s.bicim || sayi;
    kur(kap, s.etiket || 'Çubuk grafik', function (W) {
      var H = s.yukseklik || 280, sol = 56, sag = 12, ust = 16, alt = 34;
      var n = s.kategoriler.length, gW = W - sol - sag, gH = H - ust - alt;
      var maks = 0;
      for (var i = 0; i < n; i++) {
        var top = 0;
        s.seriler.forEach(function (sr) { top = s.yigin ? top + (sr.degerler[i] || 0) : Math.max(top, sr.degerler[i] || 0); });
        if (s.cizgi) top = Math.max(top, s.cizgi.degerler[i] || 0);
        maks = Math.max(maks, top);
      }
      var ex = eksen(maks, 4), yk = function (v) { return ust + gH - v / ex.ust * gH; };
      var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', height: H, class: 'grafik-svg' }, kap);
      ex.adimlar.forEach(function (v) {
        el('line', { x1: sol, x2: W - sag, y1: yk(v), y2: yk(v), class: v ? 'grafik-kilavuz' : 'grafik-taban' }, svg);
        yazi('text', kisa(v), { x: sol - 8, y: yk(v) + 4, 'text-anchor': 'end', class: 'grafik-eksen' }, svg);
      });
      var bant = gW / n, grupW = Math.min(bant * 0.72, 64);
      var seriSay = s.yigin ? 1 : s.seriler.length, cW = grupW / seriSay;
      var atla = Math.ceil(n / Math.max(1, Math.floor(gW / 46)));
      for (var j = 0; j < n; j++) {
        var x0 = sol + bant * j + (bant - grupW) / 2, taban = 0;
        s.seriler.forEach(function (sr, k) {
          var v = sr.degerler[j] || 0;
          var x = s.yigin ? x0 : x0 + cW * k;
          var y1 = yk(taban + v), y0 = yk(taban);
          var r = el('rect', { x: x, y: y1, width: Math.max(1, cW - (s.yigin ? 0 : 2)), height: Math.max(0, y0 - y1), fill: sr.renk || RENK[k], class: 'grafik-cubuk' }, svg);
          r.style.transformOrigin = 'center ' + y0 + 'px';
          var m = s.kategoriler[j] + ' · ' + sr.ad + ': ' + bicim(v);
          baslik(r, m); ipucuBagla(r, m);
          if (s.yigin) taban += v;
        });
        if (j % atla === 0) yazi('text', s.kategoriler[j], { x: sol + bant * j + bant / 2, y: H - alt + 20, 'text-anchor': 'middle', class: 'grafik-eksen' }, svg);
      }
      if (s.cizgi) {
        var d = '', c = s.cizgi;
        c.degerler.forEach(function (v, j) { d += (j ? 'L' : 'M') + (sol + bant * j + bant / 2) + ' ' + yk(v); });
        el('path', { d: d, fill: 'none', stroke: c.renk || RENK[3], 'stroke-width': 2.5, class: 'grafik-cizgi' }, svg);
        c.degerler.forEach(function (v, j) {
          var p = el('circle', { cx: sol + bant * j + bant / 2, cy: yk(v), r: 4.5, fill: '#fff', stroke: c.renk || RENK[3], 'stroke-width': 2.5 }, svg);
          var m = s.kategoriler[j] + ' · ' + c.ad + ': ' + bicim(v);
          baslik(p, m); ipucuBagla(p, m);
        });
      }
      var lj = s.seriler.map(function (sr, k) { return { ad: sr.ad, renk: sr.renk || RENK[k] }; });
      if (s.cizgi) lj.push({ ad: s.cizgi.ad, renk: s.cizgi.renk || RENK[3], cizgi: true });
      if (lj.length > 1 || s.lejant) lejant(kap, lj);
    });
  }

  /* Yatay çubuk: s = { satirlar: [{ad, deger, renk, vurgu}], bicim, etiket } */
  function yatay(kap, s) {
    var bicim = s.bicim || sayi;
    kur(kap, s.etiket || 'Yatay çubuk grafik', function (W) {
      var satirH = 34, ust = 4, H = ust + s.satirlar.length * satirH;
      var adW = Math.min(W * 0.42, 260), degW = 110, gW = Math.max(40, W - adW - degW);
      var maks = Math.max.apply(null, s.satirlar.map(function (r) { return r.deger; }).concat([0]));
      var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', height: H, class: 'grafik-svg' }, kap);
      s.satirlar.forEach(function (r, i) {
        var y = ust + i * satirH;
        var g = el('g', { class: r.vurgu ? 'is-vurgu' : null }, svg);
        yazi('text', r.ad, { x: adW - 10, y: y + satirH / 2 + 4, 'text-anchor': 'end', class: 'grafik-ad' }, g);
        el('rect', { x: adW, y: y + 7, width: gW, height: satirH - 14, class: 'grafik-iz' }, g);
        var w = maks > 0 ? Math.max(2, r.deger / maks * gW) : 0;
        var b = el('rect', { x: adW, y: y + 7, width: w, height: satirH - 14, fill: r.renk || (r.vurgu ? RENK[0] : '#93b4f5'), class: 'grafik-cubuk grafik-cubuk--yatay' }, g);
        b.style.transformOrigin = adW + 'px center';
        yazi('text', bicim(r.deger), { x: adW + gW + 8, y: y + satirH / 2 + 4, class: 'grafik-deger' }, g);
        var m = r.ad + ': ' + bicim(r.deger);
        baslik(b, m); ipucuBagla(b, m);
      });
    });
  }

  /* Çizgi-alan: s = { noktalar: [{x (ms), y}], bicim, xBicim, isaretler: [{x, metin}], etiket } */
  function cizgi(kap, s) {
    var bicim = s.bicim || sayi;
    var xBicim = s.xBicim || function (t) { return new Date(t).toLocaleDateString('tr-TR', { month: 'short', year: '2-digit', timeZone: 'UTC' }); };
    kur(kap, s.etiket || 'Çizgi grafik', function (W) {
      var H = s.yukseklik || 260, sol = 56, sag = 16, ust = 18, alt = 34;
      var p = s.noktalar;
      if (!p.length) return;
      var x0 = p[0].x, x1 = p[p.length - 1].x === x0 ? x0 + 1 : p[p.length - 1].x;
      var ex = eksen(Math.max.apply(null, p.map(function (q) { return q.y; })), 4);
      var xk = function (x) { return sol + (x - x0) / (x1 - x0) * (W - sol - sag); };
      var yk = function (v) { return ust + (H - ust - alt) - v / ex.ust * (H - ust - alt); };
      var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', height: H, class: 'grafik-svg' }, kap);
      var id = 'g' + Math.random().toString(36).slice(2, 8);
      var tanim = el('defs', {}, svg), lg = el('linearGradient', { id: id, x1: 0, x2: 0, y1: 0, y2: 1 }, tanim);
      el('stop', { offset: '0%', 'stop-color': RENK[0], 'stop-opacity': 0.28 }, lg);
      el('stop', { offset: '100%', 'stop-color': RENK[0], 'stop-opacity': 0.02 }, lg);
      ex.adimlar.forEach(function (v) {
        el('line', { x1: sol, x2: W - sag, y1: yk(v), y2: yk(v), class: v ? 'grafik-kilavuz' : 'grafik-taban' }, svg);
        yazi('text', kisa(v), { x: sol - 8, y: yk(v) + 4, 'text-anchor': 'end', class: 'grafik-eksen' }, svg);
      });
      var etiketSay = Math.max(2, Math.min(6, Math.floor((W - sol - sag) / 90)));
      for (var e = 0; e < etiketSay; e++) {
        var tx = x0 + (x1 - x0) * e / (etiketSay - 1);
        yazi('text', xBicim(tx), { x: xk(tx), y: H - alt + 20, 'text-anchor': e === 0 ? 'start' : e === etiketSay - 1 ? 'end' : 'middle', class: 'grafik-eksen' }, svg);
      }
      (s.isaretler || []).forEach(function (m) {
        if (m.x <= x0 || m.x >= x1) return;
        el('line', { x1: xk(m.x), x2: xk(m.x), y1: ust, y2: H - alt, class: 'grafik-isaret-cizgi' }, svg);
        yazi('text', m.metin, { x: xk(m.x) + 5, y: ust + 10, class: 'grafik-isaret-yazi' }, svg);
      });
      var d = '';
      p.forEach(function (q, i) { d += (i ? 'L' : 'M') + xk(q.x).toFixed(1) + ' ' + yk(q.y).toFixed(1); });
      el('path', { d: d + 'L' + xk(p[p.length - 1].x) + ' ' + yk(0) + 'L' + xk(p[0].x) + ' ' + yk(0) + 'Z', fill: 'url(#' + id + ')', class: 'grafik-alan' }, svg);
      el('path', { d: d, fill: 'none', stroke: RENK[0], 'stroke-width': 2.5, 'stroke-linejoin': 'round', class: 'grafik-cizgi' }, svg);
      var adim = Math.max(1, Math.ceil(p.length / 40));
      p.forEach(function (q, i) {
        if (i % adim && i !== p.length - 1) return;
        var c = el('circle', { cx: xk(q.x), cy: yk(q.y), r: i === p.length - 1 ? 5.5 : 3.5, fill: i === p.length - 1 ? RENK[0] : '#fff', stroke: RENK[0], 'stroke-width': 2 }, svg);
        var m = xBicim(q.x) + ': ' + bicim(q.y);
        if (q.etiket) m = q.etiket + ': ' + bicim(q.y);
        baslik(c, m); ipucuBagla(c, m);
      });
    });
  }

  /* Halka: s = { dilimler: [{ad, deger, renk}], merkezUst, merkezAlt, bicim, etiket } */
  function halka(kap, s) {
    var bicim = s.bicim || sayi;
    kur(kap, s.etiket || 'Halka grafik', function (W) {
      var D = Math.min(W, 260), R = D / 2 - 6, r = R * 0.62, cx = D / 2, cy = D / 2;
      var svg = el('svg', { viewBox: '0 0 ' + D + ' ' + D, width: D, height: D, class: 'grafik-svg grafik-svg--halka' }, kap);
      var top = s.dilimler.reduce(function (a, d) { return a + Math.max(0, d.deger); }, 0);
      var aci = -Math.PI / 2;
      s.dilimler.forEach(function (d, i) {
        if (!(d.deger > 0) || !top) return;
        var pay = d.deger / top, a2 = aci + pay * Math.PI * 2;
        if (pay > 0.9999) a2 = aci + Math.PI * 2 - 0.0001;
        var buyuk = a2 - aci > Math.PI ? 1 : 0;
        var p = function (a, rr) { return (cx + rr * Math.cos(a)).toFixed(2) + ' ' + (cy + rr * Math.sin(a)).toFixed(2); };
        var yol = 'M' + p(aci, R) + 'A' + R + ' ' + R + ' 0 ' + buyuk + ' 1 ' + p(a2, R) + 'L' + p(a2, r) + 'A' + r + ' ' + r + ' 0 ' + buyuk + ' 0 ' + p(aci, r) + 'Z';
        var e = el('path', { d: yol, fill: d.renk || RENK[i], class: 'grafik-dilim' }, svg);
        var m = d.ad + ': ' + bicim(d.deger) + ' (%' + (pay * 100).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + ')';
        baslik(e, m); ipucuBagla(e, m);
        aci = a2;
      });
      if (s.merkezUst) yazi('text', s.merkezUst, { x: cx, y: cy - 2, 'text-anchor': 'middle', class: 'grafik-merkez' }, svg);
      if (s.merkezAlt) yazi('text', s.merkezAlt, { x: cx, y: cy + 18, 'text-anchor': 'middle', class: 'grafik-merkez-alt' }, svg);
      lejant(kap, s.dilimler.filter(function (d) { return d.deger > 0; }).map(function (d, i) { return { ad: d.ad + ' · ' + bicim(d.deger), renk: d.renk || RENK[i] }; }));
    });
  }

  kok.Grafik = { cubuk: cubuk, yatay: yatay, cizgi: cizgi, halka: halka, RENK: RENK, eksen: eksen };
})(typeof self !== 'undefined' ? self : this);
