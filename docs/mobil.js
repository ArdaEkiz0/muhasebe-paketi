/* Telefon davranışı: alt gezinme, uygulama menüsü, kart destesinin sekmeleri, açılır alt bilgi,
   uzun metni kısaltma. Masaüstünde hiçbir şey yapmaz. Kütüphane ve dış istek yok. */
(function () {
  'use strict';
  if (!window.matchMedia('(max-width: 47.99em)').matches) return;
  var en = (document.documentElement.lang || '').indexOf('en') === 0;
  var hepsi = function (s, k) { return Array.prototype.slice.call((k || document).querySelectorAll(s)); };
  var sakin = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ana = !!document.querySelector('.h-bento');
  var kok = en ? '/index-en.html' : '/';
  var SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  var CIZIM = {
    uyg: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/>',
    fiyat: '<path d="M4 5v6.2l8.6 8.6a1.6 1.6 0 0 0 2.3 0l4.9-4.9a1.6 1.6 0 0 0 0-2.3L11.2 4H5a1 1 0 0 0-1 1Z"/><path d="M8.2 8.2h.01" stroke-width="2.6"/>',
    demo: '<circle cx="12" cy="12" r="8.5"/><path d="m10.2 8.8 5 3.2-5 3.2Z"/>',
    gorus: '<rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
    ara: '<path d="M6 3h3l2 5-2.5 1.6a12 12 0 0 0 5.9 5.9L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3Z"/>',
    wa: '<path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.8L4 20Z"/>'
  };

  /* ---------- alt gezinme ---------- */
  var bar = document.querySelector('.alt-bar');
  if (bar) {
    var wa = bar.querySelector('.alt-bar__wa'), ara = bar.querySelector('.alt-bar__ara');
    bar.setAttribute('aria-label', en ? 'Quick navigation' : 'Hızlı gezinme');
    var yolu = window.location.pathname;
    [[ana ? '#moduller' : kok + '#moduller', en ? 'Apps' : 'Uygulama', 'uyg'],
      [ana ? '#fiyatlar' : kok + '#fiyatlar', en ? 'Prices' : 'Fiyatlar', 'fiyat'],
      en ? ['/gorusme-en.html', 'Book', 'gorus'] : ['/demo.html', 'Demo', 'demo']].forEach(function (h) {
      var a = document.createElement('a');
      a.href = h[0];
      a.innerHTML = SVG + CIZIM[h[2]] + '</svg>';
      a.appendChild(document.createTextNode(h[1]));
      if (h[0] === yolu) a.setAttribute('aria-current', 'page');
      bar.insertBefore(a, wa);
    });
    if (ara) ara.insertAdjacentHTML('afterbegin', SVG + CIZIM.ara + '</svg>');
    if (wa) {
      wa.setAttribute('aria-label', wa.textContent);
      wa.innerHTML = SVG + CIZIM.wa + '</svg>WhatsApp';
    }
  }

  /* ---------- menü: uygulamalar simgeli ızgara ---------- */
  var SIMGE = { kdv: 'kdv', mizan: 'luca', sgk: 'ekesinti', kasa: 'kasa', radar: 'radar', 'finansal-hesaplayici': 'fh' };
  hepsi('.h-top .nav__links a').forEach(function (a, i) {
    a.style.setProperty('--s', i);
    var ad = (a.getAttribute('href') || '').split('/').pop().replace(/(-en)?\.html.*$/, '');
    if (!SIMGE[ad]) return;
    a.classList.add('m-uyg');
    var r = document.createElement('img');
    r.src = '/ikon/' + SIMGE[ad] + '.png'; r.alt = ''; r.width = r.height = 42; r.loading = 'lazy';
    a.insertBefore(r, a.firstChild);
  });

  /* ---------- çerez sorusu açıkken ana düğme simgelerin üstünde görünür (mobil.css); klavye sırası da öyle olsun ---------- */
  var ilkDugme = document.querySelector('.cerez-bekliyor .h-hero__copy .h-actions'), ilkSahne = document.querySelector('.h-hero__copy .m-sahne');
  if (ilkDugme && ilkSahne) ilkSahne.parentNode.insertBefore(ilkDugme, ilkSahne);

  /* ---------- ilk ekran: altı uygulama sırayla; simgeye dokununca ya da kaydırınca kişi seçer, sıra durur ---------- */
  var SIRA = ['kdv', 'luca', 'ekesinti', 'kasa', 'radar', 'fh'];
  var sahne = document.querySelector('.m-sahne');
  if (sahne) {
    var slayt = hepsi('.m-slayt', sahne), secici = document.createElement('div');
    var simdi = 0, saat = 0, oto = !sakin, gorunur = true;
    secici.className = 'm-sekme m-sahne__sec';
    secici.setAttribute('role', 'group');
    secici.setAttribute('aria-label', en ? 'Six apps' : 'Altı uygulama');
    slayt.forEach(function (s, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', s.querySelector('.m-slayt__soz b').textContent);
      b.innerHTML = '<img src="/ikon/' + SIRA[i] + '.png" alt="" width="42" height="42">';
      b.addEventListener('click', function () { elle(i); });
      secici.appendChild(b);
    });
    sahne.insertBefore(secici, slayt[0]);
    var kur = function () {
      clearTimeout(saat);
      var calis = oto && gorunur && !document.hidden;
      var sure = simdi ? 4000 : 5600; /* ilk sahnede büyütecin gezmesi daha uzun */
      secici.classList.toggle('is-oto', calis);
      secici.style.setProperty('--sure', sure + 'ms');
      if (calis) saat = setTimeout(function () { goster(simdi + 1); }, sure);
    };
    /* yalnız ilk uygulamanın görseli hemen iner; ötekiler sayfa açıldıktan sonra sırayla */
    var indir = function (i, sonra) {
      var k = slayt[i] && slayt[i].querySelector('source[data-srcset]');
      if (!k) { if (sonra) sonra(); return; }
      var r = k.parentNode.querySelector('img');
      if (sonra) { r.addEventListener('load', sonra, { once: true }); r.addEventListener('error', sonra, { once: true }); }
      k.srcset = k.getAttribute('data-srcset');
      k.removeAttribute('data-srcset');
    };
    var sirayla = function (i) { if (i < slayt.length) indir(i, function () { sirayla(i + 1); }); };
    if (document.readyState === 'complete') sirayla(1);
    else window.addEventListener('load', function () { sirayla(1); });
    var goster = function (n) {
      simdi = (n + slayt.length) % slayt.length;
      indir(simdi);
      slayt.forEach(function (s, i) { s.classList.toggle('is-acik', i === simdi); });
      hepsi('button', secici).forEach(function (b, i) { b.setAttribute('aria-current', String(i === simdi)); });
      kur();
    };
    var elle = function (n) { oto = false; goster(n); };
    var x0 = 0, y0 = 0;
    sahne.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    sahne.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) > 40 && Math.abs(dx) > 1.5 * Math.abs(dy)) elle(simdi + (dx < 0 ? 1 : -1));
    }, { passive: true });
    document.addEventListener('visibilitychange', kur);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (k) {
        var g = k[k.length - 1].intersectionRatio >= 0.2;
        sahne.classList.toggle('is-uzak', !k[k.length - 1].intersectionRatio);
        if (g !== gorunur) { gorunur = g; kur(); }
      }, { threshold: [0, 0.2] }).observe(sahne);
    }
    goster(0);
  }

  /* ---------- kart destesi: simge sekmeleri ---------- */
  var deste = document.querySelector('.h-bento');
  if (deste) {
    var kartlar = hepsi('.h-tile', deste), sekme = document.createElement('div');
    sekme.className = 'm-sekme';
    sekme.setAttribute('role', 'group');
    sekme.setAttribute('aria-label', en ? 'Choose an app' : 'Uygulama seçin');
    var sec = function (n) {
      hepsi('button', sekme).forEach(function (b, i) { b.setAttribute('aria-current', String(i === n)); });
    };
    kartlar.forEach(function (k, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', k.querySelector('h3').textContent);
      b.innerHTML = '<img src="/ikon/' + SIRA[i] + '.png" alt="" width="42" height="42">';
      b.addEventListener('click', function () {
        deste.scrollTo({ left: k.offsetLeft - kartlar[0].offsetLeft, behavior: sakin ? 'auto' : 'smooth' });
      });
      sekme.appendChild(b);
    });
    deste.parentNode.insertBefore(sekme, deste);
    var bekle = false;
    var olc = function () {
      bekle = false;
      var adim = kartlar[1].offsetLeft - kartlar[0].offsetLeft;
      var son = deste.scrollLeft >= deste.scrollWidth - deste.clientWidth - 4;
      sec(son ? kartlar.length - 1 : Math.round(deste.scrollLeft / adim));
    };
    deste.addEventListener('scroll', function () { if (!bekle) { bekle = true; requestAnimationFrame(olc); } }, { passive: true });
    sec(0);
  }

  /* ---------- alt bilgi: sütunlar açılır başlık ---------- */
  hepsi('.foot__sutun').forEach(function (s, i) {
    var h = s.querySelector('h2'), ul = s.querySelector('ul');
    if (!h || !ul) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'foot__ac'; b.textContent = h.textContent;
    ul.id = ul.id || 'alt-menu-' + i;
    b.setAttribute('aria-controls', ul.id);
    b.setAttribute('aria-expanded', 'false');
    h.textContent = ''; h.appendChild(b);
    s.classList.add('is-kapali');
    b.addEventListener('click', function () {
      b.setAttribute('aria-expanded', String(!s.classList.toggle('is-kapali')));
    });
  });

  /* ---------- uzun açıklama: üç satır, dokununca tamamı ---------- */
  hepsi('.runin p.run, .hero__copy .lead').forEach(function (p, i) {
    if (p.querySelector('a')) return; /* bağlantı gizlenmesin */
    var bas = p.firstElementChild && p.firstElementChild.tagName === 'B' && !p.firstChild.textContent.trim().indexOf(p.firstElementChild.textContent) ? p.firstElementChild : null;
    var ic = document.createElement('span');
    ic.className = 'm-kisa'; ic.id = 'devam-' + i;
    while (bas ? bas.nextSibling : p.firstChild) ic.appendChild(bas ? bas.nextSibling : p.firstChild);
    p.appendChild(ic);
    if (ic.scrollHeight <= ic.clientHeight + 4) { ic.classList.remove('m-kisa'); return; }
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'm-devam';
    b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', ic.id);
    b.textContent = en ? 'Read more' : 'Devamını oku';
    b.addEventListener('click', function () {
      var acik = !ic.classList.toggle('m-kisa');
      b.setAttribute('aria-expanded', String(acik));
      b.textContent = acik ? (en ? 'Show less' : 'Kısalt') : (en ? 'Read more' : 'Devamını oku');
    });
    p.appendChild(b);
  });
})();
