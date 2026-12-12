/* Çerez onayı: Google Analytics yalnız ziyaretçi "Kabul et" derse yüklenir.
   Seçim tarayıcıda (localStorage) saklanır; alt bilgideki "Çerez tercihleri"
   bağlantısı bandı yeniden açar. Satır içi betik yok (CSP). */
(function () {
  'use strict';
  var GA_ID = 'G-YXSJMD8PM2';
  var ANAHTAR = 'mp-cerez-tercihi';
  var en = (document.documentElement.lang || '').indexOf('en') === 0;
  var metin = en ? {
    bolge: 'Cookie consent',
    yazi: 'We would like to use a Google Analytics cookie to count visits. It is processed on Google’s servers in the USA. If you decline, the site works the same.',
    ayrinti: 'Details',
    sayfa: '/kvkk-en.html#cookies',
    red: 'Decline',
    kabul: 'Accept'
  } : {
    bolge: 'Çerez onayı',
    yazi: 'Ziyaret sayısını ölçmek için Google Analytics çerezi kullanmak istiyoruz. Bu çerez Google’ın ABD’deki sunucularında işlenir. Kabul etmezseniz site aynı şekilde çalışır.',
    ayrinti: 'Ayrıntılar',
    sayfa: '/kvkk.html#cerez',
    red: 'Reddet',
    kabul: 'Kabul et'
  };

  var oku = function () { try { return localStorage.getItem(ANAHTAR); } catch (e) { return null; } };
  var yaz = function (v) { try { localStorage.setItem(ANAHTAR, v); } catch (e) {} };

  var gaYuklendi = false;
  var gaYukle = function () {
    window['ga-disable-' + GA_ID] = false;
    if (gaYuklendi) return;
    gaYuklendi = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
  };

  var gaKapat = function () {
    window['ga-disable-' + GA_ID] = true;
    var host = location.hostname;
    var alanlar = ['', host, '.' + host, '.' + host.split('.').slice(-3).join('.')];
    document.cookie.split(';').forEach(function (c) {
      var ad = c.split('=')[0].trim();
      if (ad.indexOf('_ga') !== 0) return;
      alanlar.forEach(function (a) {
        document.cookie = ad + '=; Max-Age=0; path=/' + (a ? '; domain=' + a : '');
      });
    });
  };

  var bant = null;
  var kapat = function () { if (bant) bant.hidden = true; };
  var goster = function (odakla) {
    if (!bant) {
      bant = document.createElement('div');
      bant.className = 'cerez';
      bant.setAttribute('role', 'region');
      bant.setAttribute('aria-label', metin.bolge);
      var p = document.createElement('p');
      p.className = 'cerez__yazi';
      p.appendChild(document.createTextNode(metin.yazi + ' '));
      var a = document.createElement('a');
      a.className = 'link';
      a.href = metin.sayfa;
      a.textContent = metin.ayrinti;
      p.appendChild(a);
      var dugmeler = document.createElement('div');
      dugmeler.className = 'cerez__dugmeler';
      var red = document.createElement('button');
      red.type = 'button';
      red.className = 'cerez__dugme';
      red.textContent = metin.red;
      red.addEventListener('click', function () { yaz('red'); gaKapat(); kapat(); });
      var kabul = document.createElement('button');
      kabul.type = 'button';
      kabul.className = 'cerez__dugme';
      kabul.textContent = metin.kabul;
      kabul.addEventListener('click', function () { yaz('kabul'); gaYukle(); kapat(); });
      dugmeler.appendChild(red);
      dugmeler.appendChild(kabul);
      bant.appendChild(p);
      bant.appendChild(dugmeler);
      document.body.appendChild(bant);
    }
    bant.hidden = false;
    if (odakla) bant.querySelector('button').focus();
  };

  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-cerez-tercih]');
    if (!t) return;
    e.preventDefault();
    goster(true);
  });

  var tercih = oku();
  if (tercih === 'kabul') gaYukle();
  else if (tercih !== 'red') goster(false);
})();
