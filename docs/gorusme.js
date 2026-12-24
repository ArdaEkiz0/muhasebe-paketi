/* Görüşme planlama ve "hangi uygulama" testi. Sunucu yok: seçilen gün, saat
   ve bilgiler yalnız WhatsApp / e-posta mesajına yazılır. takvim.js'ten sonra
   yüklenir (resmî tatilleri oradan alır). Satır içi betik yok (CSP). */
(function () {
  'use strict';
  var en = (document.documentElement.lang || '').indexOf('en') === 0;
  var WA = 'https://wa.me/905462083854?text=';
  var GUN_KISA = en ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
  var AY_KISA = en ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    : ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  var SAATLER = ['10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'];
  var KACGUN = 6;

  /* ---------- randevu ---------- */
  var form = document.querySelector('[data-randevu]');
  if (form) {
    var T = window.Takvim;
    var gunKutu = form.querySelector('[data-gunler]');
    var saatKutu = form.querySelector('[data-saatler]');
    var ozet = form.querySelector('[data-ozet]');
    var wa = form.querySelector('[data-gonder-wa]');
    var ep = form.querySelector('[data-gonder-eposta]');
    var secim = { gun: null, saat: null };

    var bugun = T ? T.bugun() : new Date().toISOString().slice(0, 10);
    var d = new Date(bugun + 'T00:00:00Z'), gunler = [];
    while (gunler.length < KACGUN) {
      d = new Date(d.getTime() + 864e5);
      var h = d.getUTCDay();
      if (h === 0 || h === 6) continue;
      if (T && T.tatilMi(d)) continue;
      gunler.push(new Date(d.getTime()));
    }
    var okunur = function (x) {
      return GUN_KISA[x.getUTCDay()] + ' ' + x.getUTCDate() + ' ' + AY_KISA[x.getUTCMonth()];
    };
    var dugme = function (etiket, deger, ad) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', 'false');
      b.setAttribute('data-' + ad, deger);
      b.textContent = etiket;
      return b;
    };
    var isaretle = function (kutu, b) {
      Array.prototype.forEach.call(kutu.querySelectorAll('button'), function (x) {
        x.setAttribute('aria-checked', String(x === b));
      });
    };
    gunler.forEach(function (g) {
      var b = dugme(okunur(g), g.toISOString().slice(0, 10), 'gun');
      b.addEventListener('click', function () {
        secim.gun = g; secim.saat = null;
        isaretle(gunKutu, b);
        saatleriKur();
        guncelle();
      });
      gunKutu.appendChild(b);
    });
    var saatleriKur = function () {
      saatKutu.innerHTML = '';
      SAATLER.forEach(function (s) {
        var b = dugme(s, s, 'saat');
        b.addEventListener('click', function () {
          secim.saat = s;
          isaretle(saatKutu, b);
          guncelle();
        });
        saatKutu.appendChild(b);
      });
    };
    var deger = function (ad) { var e = form.elements[ad]; return e ? String(e.value || '').trim() : ''; };
    var guncelle = function () {
      var hazir = secim.gun && secim.saat;
      if (!hazir) {
        ozet.textContent = secim.gun ? (en ? 'Now choose a time.' : 'Şimdi bir saat seçin.') : (en ? 'The summary appears here once you pick a day and time.' : 'Gün ve saat seçince özet burada belirir.');
        wa.setAttribute('aria-disabled', 'true');
        return;
      }
      var g = okunur(secim.gun) + ' ' + secim.gun.getUTCFullYear() + ', ' + secim.saat;
      var satirlar = en
        ? ['Hello, I would like to book a 30-minute call.', 'Time: ' + g + ' (Türkiye time)', 'Topic: ' + deger('konu')]
        : ['Merhaba, 30 dakikalık bir görüşme planlamak istiyorum.', 'Zaman: ' + g + ' (Türkiye saati)', 'Konu: ' + deger('konu')];
      if (deger('ad')) satirlar.push((en ? 'Name: ' : 'Ad soyad: ') + deger('ad'));
      if (deger('ofis')) satirlar.push((en ? 'Office: ' : 'Ofis: ') + deger('ofis'));
      if (deger('mukellef')) satirlar.push((en ? 'Clients: ' : 'Mükellef sayısı: ') + deger('mukellef'));
      var metin = satirlar.join('\n');
      ozet.textContent = (en ? 'Your request: ' : 'İsteğiniz: ') + g + ' · ' + deger('konu');
      wa.href = WA + encodeURIComponent(metin);
      wa.removeAttribute('aria-disabled');
      ep.href = 'mailto:info@muhasebepaketi.com.tr?subject=' + encodeURIComponent(en ? 'Call request: ' + g : 'Görüşme isteği: ' + g) + '&body=' + encodeURIComponent(metin);
    };
    form.addEventListener('input', guncelle);
    form.addEventListener('change', guncelle);
    wa.addEventListener('click', function (e) {
      if (wa.getAttribute('aria-disabled') === 'true') {
        e.preventDefault();
        ozet.textContent = en ? 'Please choose a day and a time first.' : 'Lütfen önce gün ve saat seçin.';
        var ilk = gunKutu.querySelector('button');
        if (ilk && !secim.gun) ilk.focus();
      }
    });
    /* ?konu=... ile gelen öneri */
    var q = /[?&]konu=([^&]+)/.exec(location.search);
    if (q) {
      var k = decodeURIComponent(q[1].replace(/\+/g, ' '));
      Array.prototype.forEach.call(form.elements.konu.options, function (o) { if (o.text === k) o.selected = true; });
    }
  }

  /* ---------- "hangi uygulama" testi ---------- */
  var test = document.querySelector('[data-test]');
  if (!test) return;
  var sonuc = test.querySelector('[data-test-sonuc]');
  var MOD = en ? {
    kdv: ['KDV Cross-Check', '12,900', 'kdv-en.html', 'Live demo: KDV Cross-Check'],
    mizan: ['Luca Trial Balance Check', '8,900', 'mizan-en.html', 'Live demo: Luca Trial Balance Check'],
    sgk: ['SGK Withholding', '6,900', 'sgk-en.html', 'Live demo: SGK Withholding'],
    kasa: ['Office Safe', '4,900', 'kasa-en.html', 'Live demo: Office Safe / Mevzuat Radar'],
    radar: ['Mevzuat Radar', '3,900', 'radar-en.html', 'Live demo: Office Safe / Mevzuat Radar']
  } : {
    kdv: ['KDV Çapraz Kontrol', '12.900', 'kdv.html', 'Canlı demo: KDV Çapraz Kontrol'],
    mizan: ['Luca Mizan Kontrol', '8.900', 'mizan.html', 'Canlı demo: Luca Mizan Kontrol'],
    sgk: ['SGK E-Kesinti', '6.900', 'sgk.html', 'Canlı demo: SGK E-Kesinti'],
    kasa: ['Ofis Kasası', '4.900', 'kasa.html', 'Canlı demo: Ofis Kasası / Mevzuat Radarı'],
    radar: ['Mevzuat Radarı', '3.900', 'radar.html', 'Canlı demo: Ofis Kasası / Mevzuat Radarı']
  };
  var sec = function (ad) { var e = test.querySelector('input[name="' + ad + '"]:checked'); return e ? e.value : ''; };

  /* Öneri kuralı, sitedeki fiyatlarla: 2-3 bilgisayar → Ofis · 3 Cihaz;
     20'den fazla mükellef → altı uygulama paketi (iş yükü birden çok rutine
     yayılır); küçük ofis → seçilen işin modülü, paket farkıyla birlikte. */
  var oner = function (m, is, pc) {
    var mod = MOD[is];
    if (pc === '3' || pc === '4') {
      return {
        ad: en ? 'Office · 3 Devices' : 'Ofis · 3 Cihaz',
        fiyat: en ? '59,900 TL + VAT / year (about 4,992 TL a month)' : '59.900 TL + KDV / yıl (ayda yaklaşık 4.992 TL)',
        neden: pc === '4'
          ? (en ? 'All six applications on 3 computers; for more computers we price extra devices together on the call.' : 'Altı uygulama, 3 bilgisayarda. Daha fazla bilgisayar için ek cihazı görüşmede birlikte fiyatlarız.')
          : (en ? 'All six applications on up to 3 computers, cheaper per device.' : 'Altı uygulama 3 bilgisayara kadar, cihaz başına daha ucuz.'),
        link: en ? 'index-en.html#fiyatlar' : '/#fiyatlar', konu: en ? 'Six-app bundle and pricing' : 'Altı uygulama paketi ve fiyat'
      };
    }
    if (m !== 'az') {
      return {
        ad: en ? 'All Six Applications' : 'Altı Uygulama Birlikte',
        fiyat: en ? '23,900 TL + VAT / year (about 1,992 TL a month)' : '23.900 TL + KDV / yıl (ayda yaklaşık 1.992 TL)',
        neden: en ? 'With this many clients the work spreads over several routines; ' + mod[0] + ' and the other five come with one key.'
          : 'Bu mükellef sayısında iş birden çok rutine yayılır; ' + mod[0] + ' ve diğer beşi tek anahtarla gelir.',
        link: en ? 'index-en.html#fiyatlar' : '/#fiyatlar', konu: en ? 'Six-app bundle and pricing' : 'Altı uygulama paketi ve fiyat'
      };
    }
    return {
      ad: mod[0],
      fiyat: (en ? mod[1] + ' TL + VAT / year' : mod[1] + ' TL + KDV / yıl'),
      neden: en ? 'One routine, one program. If you later need a second one, the six-app bundle (23,900 TL) is usually cheaper.'
        : 'Tek rutin, tek program. İkinci bir uygulama gerekirse altı uygulama paketi (23.900 TL) çoğu zaman daha ucuza gelir.',
      link: mod[2], konu: mod[3]
    };
  };
  var goster = function () {
    var m = sec('m'), is = sec('is'), pc = sec('pc');
    if (!m || !is || !pc) { sonuc.hidden = true; return; }
    var o = oner(m, is, pc);
    sonuc.innerHTML = '';
    var p1 = document.createElement('p'); p1.className = 'test__oneri';
    p1.textContent = (en ? 'Our suggestion: ' : 'Önerimiz: ') + o.ad;
    var p2 = document.createElement('p'); p2.className = 'test__fiyat nums'; p2.textContent = o.fiyat;
    var p3 = document.createElement('p'); p3.textContent = o.neden;
    var dv = document.createElement('div'); dv.className = 'hero__actions';
    var a1 = document.createElement('a'); a1.className = 'button';
    a1.href = (en ? 'gorusme-en.html' : 'gorusme.html') + '?konu=' + encodeURIComponent(o.konu) + '#randevu';
    a1.textContent = en ? 'Book a call with this' : 'Bu öneriyle görüşme planlayın';
    var a2 = document.createElement('a'); a2.className = 'link'; a2.href = o.link; a2.textContent = en ? 'Details →' : 'Ayrıntılar →';
    dv.appendChild(a1); dv.appendChild(a2);
    [p1, p2, p3, dv].forEach(function (x) { sonuc.appendChild(x); });
    sonuc.hidden = false;
  };
  test.addEventListener('change', goster);
})();
