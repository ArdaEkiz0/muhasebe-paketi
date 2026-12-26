/* Ortak davranış: üst menü (hamburger) ve dokununca büyüyen ekran görüntüleri.
   Tüm sayfalarda defer ile yüklenir; sunucu yok, dış istek yok. */
(function () {
  'use strict';
  var en = (document.documentElement.lang || '').indexOf('en') === 0;

  /* ---------- hamburger menü ---------- */
  var top = document.querySelector('.h-top');
  var btn = top && top.querySelector('.h-top__menu');
  if (btn) {
    var ac = function (acik) {
      top.classList.toggle('is-open', acik);
      btn.setAttribute('aria-expanded', String(acik));
      btn.setAttribute('aria-label', acik ? (en ? 'Close menu' : 'Menüyü kapat') : (en ? 'Open menu' : 'Menüyü aç'));
      btn.firstElementChild.textContent = acik ? '✕' : '☰';
    };
    btn.addEventListener('click', function () { ac(!top.classList.contains('is-open')); });
    top.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('.nav__links a')) ac(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && top.classList.contains('is-open')) { ac(false); btn.focus(); }
    });
  }

  /* ---------- video kapakları: ekrana yaklaşınca iner ---------- */
  var kapaklar = Array.prototype.slice.call(document.querySelectorAll('video[data-poster]'));
  var kapak = function (v) { v.poster = v.getAttribute('data-poster'); };
  if (!('IntersectionObserver' in window)) kapaklar.forEach(kapak);
  else {
    var kio = new IntersectionObserver(function (g) {
      g.forEach(function (e) { if (e.isIntersecting) { kio.unobserve(e.target); kapak(e.target); } });
    }, { rootMargin: '800px 0px' });
    kapaklar.forEach(function (v) { kio.observe(v); });
  }

  /* ---------- masaüstü: köşedeki yardım düğmesi ----------
     Telefonda alt çubuk (WhatsApp + Ara) var; masaüstünde aynı bağlantılar
     köşedeki "Yardım" düğmesinin panelinde. WhatsApp metni sayfanın alt
     çubuğundan alınır (sayfaya özel). Çalışma saati SAAT boşsa yazılmaz; değeri
     araclar/site-ayarlari.json'dan ayarlari-uygula.js yazar. */
  var SAAT = en ? 'Weekdays 09:00-18:00 (Turkey time)' : 'Hafta içi 09:00-18:00'; /* ayar:saat */
  var altBar = document.querySelector('.alt-bar');
  if (altBar && !document.querySelector('.yardim')) {
    var waA = altBar.querySelector('.alt-bar__wa');
    var telA = altBar.querySelector('.alt-bar__ara');
    var y = document.createElement('div');
    y.className = 'yardim';
    var yb = document.createElement('button');
    yb.type = 'button';
    yb.className = 'yardim__dugme';
    yb.setAttribute('aria-expanded', 'false');
    yb.setAttribute('aria-controls', 'yardim-panel');
    yb.innerHTML = '<span aria-hidden="true">?</span>';
    yb.appendChild(document.createTextNode(en ? 'Help' : 'Yardım'));
    var yp = document.createElement('div');
    yp.className = 'yardim__panel';
    yp.id = 'yardim-panel';
    yp.hidden = true;
    var ph = document.createElement('p');
    ph.className = 'yardim__baslik';
    ph.textContent = en ? 'How can we help?' : 'Nasıl yardımcı olalım?';
    yp.appendChild(ph);
    if (SAAT) {
      var ps = document.createElement('p');
      ps.className = 'yardim__saat';
      ps.textContent = SAAT;
      yp.appendChild(ps);
    }
    var bag = function (href, metin, sinif) {
      var a = document.createElement('a');
      a.href = href; a.textContent = metin; a.className = 'yardim__bag' + (sinif ? ' ' + sinif : '');
      if (/^https:/.test(href)) a.rel = 'noopener';
      yp.appendChild(a);
    };
    if (waA) bag(waA.href, en ? 'Write on WhatsApp' : "WhatsApp'tan yazın", 'yardim__bag--wa');
    if (telA) bag(telA.href, en ? 'Call 0546 208 38 54' : 'Arayın: 0546 208 38 54');
    bag(en ? '/gorusme-en.html' : '/gorusme.html', en ? 'Book a call' : 'Görüşme planlayın');
    bag(en ? '/destek-en.html' : '/destek.html', en ? 'Help centre' : 'Destek merkezi');
    y.appendChild(yp);
    y.appendChild(yb);
    var yAc = function (acik) {
      yp.hidden = !acik;
      yb.setAttribute('aria-expanded', String(acik));
      if (acik) { var ilk = yp.querySelector('a'); if (ilk) ilk.focus(); }
    };
    yb.addEventListener('click', function () { yAc(yp.hidden); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !yp.hidden) { yAc(false); yb.focus(); }
    });
    document.addEventListener('click', function (e) { if (!yp.hidden && !y.contains(e.target)) yAc(false); });
    document.body.appendChild(y);
  }

  /* ---------- dokununca büyüyen görsel ---------- */
  var resimler = document.querySelectorAll('.shot img, .showcase__pane img, img[data-buyut]');
  if (!resimler.length) return;
  var lb = null, lbImg = null, sonOdak = null;
  var kapat = function () {
    if (!lb) return;
    lb.classList.remove('is-on', 'is-zoom');
    document.documentElement.classList.remove('lb-acik');
    if (sonOdak) sonOdak.focus();
  };
  var kur = function () {
    lb = document.createElement('div');
    lb.className = 'lb';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.innerHTML = '<p class="lb__not"></p><button type="button" class="lb__kapat">×</button><img class="lb__img" alt="">';
    lb.querySelector('.lb__not').textContent = en ? 'Tap the image to zoom' : 'Yakınlaştırmak için görsele dokunun';
    var kb = lb.querySelector('.lb__kapat');
    kb.setAttribute('aria-label', en ? 'Close' : 'Kapat');
    kb.addEventListener('click', kapat);
    lbImg = lb.querySelector('.lb__img');
    lbImg.addEventListener('click', function (e) { e.stopPropagation(); lb.classList.toggle('is-zoom'); });
    lb.addEventListener('click', function (e) { if (e.target === lb) kapat(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') kapat(); });
    document.body.appendChild(lb);
  };
  var ac2 = function (img) {
    if (!lb) kur();
    sonOdak = document.activeElement;
    lbImg.src = img.getAttribute('data-tam') || img.getAttribute('src');
    lbImg.alt = img.alt || '';
    lb.classList.remove('is-zoom');
    lb.classList.add('is-on');
    lb.scrollTop = 0;
    document.documentElement.classList.add('lb-acik');
    lb.querySelector('.lb__kapat').focus();
  };
  Array.prototype.forEach.call(resimler, function (img) {
    if (img.closest('a')) return; /* bağlantılı kartta tıklama sayfaya gider */
    img.classList.add('buyut');
    img.setAttribute('tabindex', '0');
    img.setAttribute('role', 'button');
    img.addEventListener('click', function () { ac2(img); });
    var kap = img.closest('picture') || img;
    if (!kap.nextElementSibling || !kap.nextElementSibling.classList.contains('buyut-ipucu')) {
      var ip = document.createElement('span');
      ip.className = 'buyut-ipucu';
      ip.setAttribute('aria-hidden', 'true');
      ip.textContent = en ? 'Tap to enlarge' : 'Büyütmek için dokunun';
      kap.insertAdjacentElement('afterend', ip);
    }
    img.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ac2(img); }
    });
  });
})();
