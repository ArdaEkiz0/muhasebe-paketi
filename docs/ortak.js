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
