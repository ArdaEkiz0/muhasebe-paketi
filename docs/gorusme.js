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
  var IKON = { kdv: 'kdv', mizan: 'luca', sgk: 'ekesinti', kasa: 'kasa', radar: 'radar' };
  var HEPSI = ['kdv', 'luca', 'ekesinti', 'kasa', 'radar', 'fh'];
  var el = function (ad, sinif, metin) {
    var e = document.createElement(ad);
    if (sinif) e.className = sinif;
    if (metin != null) e.textContent = metin;
    return e;
  };
  var ikon = function (ad, boy) {
    var i = el('img'); i.src = 'ikon/' + ad + '.png'; i.alt = ''; i.width = boy; i.height = boy;
    return i;
  };

  /* Adım adım akış: her soru tek başına; seçim yapılınca sıradakine geçilir,
     son sorudan sonra öneri kartı. Betik çalışmazsa sorular alt alta görünür. */
  var sorular = Array.prototype.slice.call(test.querySelectorAll('[data-soru]'));
  var sayac = test.querySelector('[data-test-adim]');
  var cubuk = test.querySelector('[data-test-cubuk]');
  var geri = test.querySelector('[data-test-geri]');
  var adim = 0;
  var zamanlayici = null;
  test.classList.add('test--adim');

  var sonucYaz = function () {
    var m = sec('m'), is = sec('is'), pc = sec('pc');
    if (!m || !is || !pc) { sonuc.hidden = true; return false; }
    var o = oner(m, is, pc);
    var paket = o.link.indexOf('fiyatlar') >= 0;
    sonuc.innerHTML = '';
    var ust = el('div', 'test__sonuc-ust');
    var ik = el('div', paket ? 'test__ikonlar' : 'test__ikonlar test__ikonlar--tek');
    (paket ? HEPSI : [IKON[is]]).forEach(function (a) { ik.appendChild(ikon(a, paket ? 40 : 64)); });
    ust.appendChild(ik);
    var bas = el('div');
    bas.appendChild(el('p', 'test__etiket', en ? 'Our suggestion' : 'Önerimiz'));
    bas.appendChild(el('p', 'test__oneri', o.ad));
    bas.appendChild(el('p', 'test__fiyat nums', o.fiyat));
    ust.appendChild(bas);
    sonuc.appendChild(ust);
    sonuc.appendChild(el('p', 'test__neden', o.neden));
    var dv = el('div', 'test__eylem');
    var a1 = el('a', 'button', en ? 'Book a call with this' : 'Bu öneriyle görüşme planlayın');
    a1.href = (en ? 'gorusme-en.html' : 'gorusme.html') + '?konu=' + encodeURIComponent(o.konu) + '#randevu';
    var a2 = el('a', 'link', en ? 'Details →' : 'Ayrıntılar →'); a2.href = o.link;
    var b = el('button', 'test__bastan', en ? 'Start over' : 'Baştan başla'); b.type = 'button';
    b.addEventListener('click', function () {
      Array.prototype.forEach.call(test.querySelectorAll('input:checked'), function (x) { x.checked = false; });
      git(0, true);
    });
    dv.appendChild(a1); dv.appendChild(a2); dv.appendChild(b);
    sonuc.appendChild(dv);
    return true;
  };

  var git = function (n, odakla) {
    adim = n;
    var bitti = n >= sorular.length;
    sorular.forEach(function (f, i) { f.hidden = i !== n; });
    if (bitti) sonucYaz();
    sonuc.hidden = !bitti;
    geri.hidden = n === 0;
    sayac.textContent = bitti ? (en ? 'Your result' : 'Sonuç')
      : (en ? 'Question ' : 'Soru ') + (n + 1) + ' / ' + sorular.length;
    cubuk.style.width = (Math.min(n, sorular.length) / sorular.length * 100) + '%';
    if (odakla) {
      var hedef = bitti ? sonuc.querySelector('.test__oneri') : sorular[n].querySelector('input:checked, input');
      if (hedef) { if (bitti) hedef.setAttribute('tabindex', '-1'); hedef.focus({ preventScroll: true }); }
    }
  };

  /* Kart tıklanınca (seçili olana yeniden tıklamak dahil) ya da klavyede
     Boşluk/Enter ile seçilince sıradaki soruya geçilir. Ok tuşları yalnız
     seçimi değiştirir, ilerletmez. */
  var ilerle = function (hedef) {
    var f = hedef.closest('[data-soru]');
    if (!f || f.hidden) return;
    var girdi = f.querySelector('input:checked');
    if (!girdi) return;
    var i = sorular.indexOf(f);
    clearTimeout(zamanlayici);
    // Seçimin görülmesi için kısa bir an bekle, sonra sıradaki soru.
    zamanlayici = setTimeout(function () { git(i + 1, true); }, 260);
  };
  test.addEventListener('click', function (e) {
    if (e.detail > 0 && e.target.closest('.test__kart')) ilerle(e.target);
  });
  test.addEventListener('keyup', function (e) {
    if ((e.key === ' ' || e.key === 'Enter') && e.target.matches('.test__kart input')) ilerle(e.target);
  });
  test.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.matches('.test__kart input')) { e.preventDefault(); e.target.checked = true; }
  });
  geri.addEventListener('click', function () { clearTimeout(zamanlayici); git(Math.max(0, adim - 1), true); });
  git(0, false);
})();
