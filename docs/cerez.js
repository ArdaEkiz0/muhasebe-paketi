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
  var kapat = function () {
    if (bant) bant.hidden = true;
    document.documentElement.classList.remove('cerez-bekliyor');
  };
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

  /* ---- Olay ölçümü (yalnız ziyaretçi "Kabul et" dediyse; gtag yoksa hiçbir
     şey gönderilmez). Hangi sayfa ve hangi düğme müşteri getiriyor görülsün diye
     tıklamalar adlandırılır; Analytics'te "Temel etkinlik" olarak işaretlenir.
     Kişisel veri yok: yalnız olay adı, sayfa yolu, düğmenin yeri ve türü. */
  var olay = function (ad, ek) {
    if (!gaYuklendi || window['ga-disable-' + GA_ID] || typeof window.gtag !== 'function') return;
    var p = { sayfa: location.pathname, transport_type: 'beacon' };
    for (var k in ek) if (Object.prototype.hasOwnProperty.call(ek, k)) p[k] = ek[k];
    window.gtag('event', ad, p);
  };
  var konum = function (el) {
    if (el.closest('.h-top')) return 'ust_menu';
    if (el.closest('.alt-bar')) return 'alt_cubuk';
    if (el.closest('footer')) return 'alt_bilgi';
    if (el.closest('.hero, .sy-hero, .h-hero')) return 'giris';
    var b = el.closest('section[id], [data-olcum-konum]');
    if (b) return b.getAttribute('data-olcum-konum') || b.id;
    return 'sayfa';
  };
  var siniflandir = function (a) {
    var h = a.getAttribute('href') || '';
    var metin = '';
    try { metin = decodeURIComponent(h).toLowerCase(); } catch (e) { metin = h.toLowerCase(); }
    if (/^https:\/\/wa\.me\//.test(h)) {
      if (/almak istiyorum|teklif almak|satın al/.test(metin)) return ['satin_al_tikla', { kanal: 'whatsapp' }];
      if (/demo/.test(metin)) return ['demo_tikla', { kanal: 'whatsapp' }];
      return ['whatsapp_tikla', {}];
    }
    if (/^tel:/.test(h)) return ['telefon_tikla', {}];
    if (/^mailto:/.test(h)) return ['eposta_tikla', {}];
    if (/indir\.muhasebepaketi\.com\.tr\/.+\.(exe|zip|msi)$/i.test(h)) return ['indir_tikla', { dosya: h.split('/').pop() }];
    if (/(^|\/)indir(-en)?\/(index\.html)?$/.test(h)) return ['indir_sayfasi_tikla', {}];
    if (/(^|\/)satin-al(-en)?\.html/.test(h)) return ['satin_al_tikla', { kanal: 'sayfa' }];
    if (/(^|\/)demo\.html/.test(h)) return ['demo_tikla', { kanal: 'sayfa' }];
    if (/(^|\/)gorusme(-en)?\.html/.test(h)) return ['gorusme_tikla', {}];
    if (/\.xml$/.test(h)) return ['rss_tikla', { akis: h.split('/').pop() }];
    if (/\.ics$/.test(h)) return ['takvim_indir', { dosya: h.split('/').pop() }];
    if (/lisans\.muhasebepaketi\.com\.tr/.test(h)) return ['lisans_portali_tikla', {}];
    if (/\/ornek\/.+\.(pdf|xlsx)$/i.test(h)) return ['ornek_rapor_tikla', { dosya: h.split('/').pop() }];
    return null;
  };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var s = siniflandir(a);
    if (!s) return;
    s[1].konum = konum(a);
    olay(s[0], s[1]);
  }, true);
  /* tarayıcı hesaplayıcıları ilk geçerli sonuçta "mp:hesap" gönderir */
  document.addEventListener('mp:hesap', function (e) {
    olay('hesaplama_yapildi', { hesap: (e.detail && e.detail.hesap) || 'bilinmiyor' });
  });
  /* ürün videoları: ilk oynatma */
  document.addEventListener('play', function (e) {
    var v = e.target;
    if (!v || v.tagName !== 'VIDEO' || v._olculdu) return;
    v._olculdu = true;
    var src = v.currentSrc || v.getAttribute('src') || '';
    olay('video_oynat', { video: src.split('/').pop().split('?')[0] });
  }, true);
  window.mpOlay = olay;

  var tercih = oku();
  if (tercih === 'kabul') gaYukle();
  else if (tercih !== 'red') goster(false);
})();
