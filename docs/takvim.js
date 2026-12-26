/* Beyanname takvimi: son günler, VUK md. 18 kaydırması ve geri sayım şeridi.
   Kurallar ve tatiller Mevzuat Radarı'nın gömülü takviminden (src/takvim.rs)
   alınmıştır; iki yer aynı kalmalı. İdari uzatmalar (GİB/SGK duyurusu) kuraldan
   türetilmez, UZATMALAR listesine elle yazılır. Tarayıcıda window.Takvim,
   Node'da module.exports. Satır içi betik yok (CSP). */
(function (kok, kur) {
  'use strict';
  var T = kur();
  if (typeof module === 'object' && module.exports) module.exports = T;
  else { kok.Takvim = T; T.serit(); T.sayfa(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Tam gün resmî tatiller. Arifeler yarım gün olduğu için yok.
     Millî bayramlar 2491 sayılı Kanun; dinî bayramlar Diyanet takvimi. */
  var MILLI = [[1, 1], [4, 23], [5, 1], [5, 19], [7, 15], [8, 30], [10, 29]];
  var DINI = [
    '2026-03-20', '2026-03-21', '2026-03-22',
    '2026-05-27', '2026-05-28', '2026-05-29', '2026-05-30',
    '2027-03-09', '2027-03-10', '2027-03-11',
    '2027-05-16', '2027-05-17', '2027-05-18', '2027-05-19'
  ];
  /* Bilinen idari uzatmalar: { ad: 'kdv-aylik', donem: '2027-01', gun: 'YYYY-MM-DD', dayanak: '...' } */
  var UZATMALAR = [];

  var AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  var AY_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var GUN = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  var GUN_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  /* Yükümlülükler. tur: 'aylik' (her ay, dönem bir önceki ay), 'ucaylik'
     (verilen aylarda, dönem önceki çeyrek), 'yillik'. */
  var KALEMLER = [
    { id: 'kdv-aylik', ad: 'Aylık KDV beyannamesi ve ödemesi', en: 'Monthly VAT return and payment', kat: 'vergi', tur: 'aylik', gun: 28 },
    { id: 'muhtasar-aylik', ad: 'Muhtasar ve prim hizmet beyannamesi (aylık)', en: 'Withholding and social security return (monthly)', kat: 'vergi', tur: 'aylik', gun: 26 },
    { id: 'damga-aylik', ad: 'Damga vergisi beyannamesi (sürekli mükellef)', en: 'Stamp duty return', kat: 'vergi', tur: 'aylik', gun: 26 },
    { id: 'kdv-ucaylik', ad: '3 aylık KDV beyannamesi', en: 'Quarterly VAT return', kat: 'vergi', tur: 'ucaylik', aylar: [1, 4, 7, 10], gun: 28 },
    { id: 'muhtasar-ucaylik', ad: '3 aylık muhtasar ve prim hizmet beyannamesi', en: 'Quarterly withholding return', kat: 'vergi', tur: 'ucaylik', aylar: [1, 4, 7, 10], gun: 26 },
    { id: 'gecici', ad: 'Geçici vergi beyannamesi', en: 'Provisional tax return', kat: 'vergi', tur: 'ucaylik', aylar: [2, 5, 8, 11], gun: 17, gecikme: 2 },
    { id: 'gelir', ad: 'Yıllık gelir vergisi beyannamesi ve 1. taksit', en: 'Annual income tax return', kat: 'vergi', tur: 'yillik', ay: 3, gun: 31 },
    { id: 'gelir-2', ad: 'Yıllık gelir vergisi 2. taksit', en: 'Income tax 2nd instalment', kat: 'vergi', tur: 'yillik', ay: 7, gun: 31 },
    { id: 'kurumlar', ad: 'Kurumlar vergisi beyannamesi', en: 'Corporate tax return', kat: 'vergi', tur: 'yillik', ay: 4, gun: 30 },
    { id: 'edefter-gv', ad: 'e-Defter beratı (gelir vergisi mükellefi)', en: 'e-Ledger receipt (income tax payer)', kat: 'e-defter', tur: 'edefter', gun: 10 },
    { id: 'edefter-diger', ad: 'e-Defter beratı (diğer mükellefler)', en: 'e-Ledger receipt (others)', kat: 'e-defter', tur: 'edefter', gun: 14 }
  ];

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
  function tarih(y, a, g) {
    var son = new Date(Date.UTC(y, a, 0)).getUTCDate();
    return new Date(Date.UTC(y, a - 1, Math.min(g, son)));
  }
  function tatilMi(d) {
    var a = d.getUTCMonth() + 1, g = d.getUTCDate();
    for (var i = 0; i < MILLI.length; i++) if (MILLI[i][0] === a && MILLI[i][1] === g) return true;
    return DINI.indexOf(iso(d)) !== -1;
  }
  /* VUK md. 18: son gün hafta sonuna ya da tam gün tatile düşerse ilk iş günü. */
  function kaydir(d) {
    var x = new Date(d.getTime());
    for (var i = 0; i < 40; i++) {
      var h = x.getUTCDay();
      if (h !== 0 && h !== 6 && !tatilMi(x)) break;
      x = new Date(x.getTime() + 864e5);
    }
    return x;
  }
  function onceki(y, a, n) { var t = y * 12 + (a - 1) - n; return [Math.floor(t / 12), t % 12 + 1]; }

  /* Bir yılın tüm son günleri, tarihe göre sıralı. */
  function vadeler(yil) {
    var liste = [];
    KALEMLER.forEach(function (k) {
      var aylar = k.tur === 'aylik' || k.tur === 'edefter' ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
        : k.tur === 'ucaylik' ? k.aylar : [k.ay];
      aylar.forEach(function (a) {
        var donem, donemEn, ayrinti = '';
        if (k.tur === 'aylik') {
          var p = onceki(yil, a, 1); donem = AY[p[1] - 1] + ' ' + p[0]; donemEn = AY_EN[p[1] - 1] + ' ' + p[0];
        } else if (k.tur === 'ucaylik') {
          var geri = k.gecikme || 1;
          var bitis = onceki(yil, a, geri), bas = onceki(bitis[0], bitis[1], 2);
          donem = AY[bas[1] - 1] + '–' + AY[bitis[1] - 1] + ' ' + bitis[0];
          donemEn = AY_EN[bas[1] - 1] + '–' + AY_EN[bitis[1] - 1] + ' ' + bitis[0];
        } else if (k.tur === 'edefter') {
          var e = onceki(yil, a, 4);
          /* Hesap döneminin son ayına (Aralık) ait beratın süresi farklıdır
             (EDGT 4.3.4); takvim yılı mükellefi için bu satır atlanır. */
          if (e[1] === 12) return;
          donem = AY[e[1] - 1] + ' ' + e[0]; donemEn = AY_EN[e[1] - 1] + ' ' + e[0];
        } else {
          donem = String(yil - 1); donemEn = donem;
        }
        var ham = tarih(yil, a, k.gun), son = kaydir(ham), uzatma = null;
        UZATMALAR.forEach(function (u) {
          if (u.ad === k.id && u.yil === yil && u.ay === a) { son = new Date(u.gun + 'T00:00:00Z'); uzatma = u.dayanak; }
        });
        liste.push({
          id: k.id, ad: k.ad, en: k.en, kat: k.kat, donem: donem, donemEn: donemEn,
          ham: iso(ham), son: iso(son), kaydi: iso(ham) !== iso(son), uzatma: uzatma, ayrinti: ayrinti
        });
      });
    });
    liste.sort(function (x, y) { return x.son < y.son ? -1 : x.son > y.son ? 1 : 0; });
    return liste;
  }

  /* Türkiye saatine göre bugün (YYYY-MM-DD). */
  function bugun(simdi) {
    var d = simdi || new Date();
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
    } catch (e) {
      return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    }
  }
  function gunFarki(a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5); }

  /* Bugünden itibaren bu kalemin ilk son günü. */
  function sonraki(id, bugunIso) {
    var y = +bugunIso.slice(0, 4);
    var aday = vadeler(y).concat(vadeler(y + 1)).filter(function (v) { return v.id === id && v.son >= bugunIso; });
    return aday.length ? aday[0] : null;
  }

  function okunur(isoT, en) {
    var d = new Date(isoT + 'T00:00:00Z');
    return en ? GUN_EN[d.getUTCDay()] + ', ' + d.getUTCDate() + ' ' + AY_EN[d.getUTCMonth()]
      : d.getUTCDate() + ' ' + AY[d.getUTCMonth()] + ' ' + GUN[d.getUTCDay()];
  }

  /* Geri sayım metni: KDV beyannamesine kalan gün. */
  function seritMetni(bugunIso, en) {
    var v = sonraki('kdv-aylik', bugunIso);
    if (!v) return null;
    var kalan = gunFarki(bugunIso, v.son);
    var ne = en ? v.donemEn + ' VAT return' : v.donem + ' dönemi KDV beyannamesine';
    var sure = en ? (kalan === 0 ? 'is due today' : kalan === 1 ? 'is due tomorrow' : 'is due in ' + kalan + ' days')
      : (kalan === 0 ? 'son gün bugün' : kalan === 1 ? 'yarın son gün' : kalan + ' gün kaldı');
    return { kalan: kalan, son: v.son, metin: en ? ne + ' ' + sure : ne + ' ' + sure, tarih: okunur(v.son, en) };
  }

  /* [data-geri-sayim] öğesini doldurur. */
  function serit() {
    if (typeof document === 'undefined') return;
    var el = document.querySelector('[data-geri-sayim]');
    if (!el) return;
    var en = (document.documentElement.lang || '').indexOf('en') === 0;
    var s = seritMetni(bugun(), en);
    if (!s) { el.remove(); return; } /* ortak.css yerini ayırır; yazı yoksa yer de kalkar */
    var b = el.querySelector('[data-gs-metin]'), t = el.querySelector('[data-gs-tarih]');
    if (b) b.textContent = s.metin;
    if (t) t.textContent = (en ? 'Deadline: ' : 'Son gün: ') + s.tarih;
    el.classList.toggle('is-yakin', s.kalan <= 5);
    el.hidden = false;
  }

  /* Vergi takvimi sayfası: geçmiş satırları soluklaştırır, sıradakini işaretler. */
  function sayfa() {
    if (typeof document === 'undefined') return;
    var satirlar = document.querySelectorAll('[data-son]');
    if (!satirlar.length) return;
    var b = bugun(), ilk = null;
    Array.prototype.forEach.call(satirlar, function (tr) {
      var s = tr.getAttribute('data-son');
      if (s < b) tr.classList.add('is-gecti');
      else if (!ilk) ilk = tr;
    });
    if (ilk) {
      ilk.classList.add('is-siradaki');
      var etiket = document.querySelector('[data-siradaki]');
      if (etiket) {
        var kalan = gunFarki(b, ilk.getAttribute('data-son'));
        etiket.textContent = 'Sıradaki: ' + ilk.getAttribute('data-ad') + ', ' + (kalan === 0 ? 'son gün bugün' : kalan + ' gün kaldı') + '.';
        etiket.hidden = false;
      }
    }
  }

  return {
    KALEMLER: KALEMLER, UZATMALAR: UZATMALAR, AY: AY, GUN: GUN,
    tatilMi: tatilMi, kaydir: kaydir, vadeler: vadeler, sonraki: sonraki,
    bugun: bugun, gunFarki: gunFarki, okunur: okunur, seritMetni: seritMetni,
    serit: serit, sayfa: sayfa, iso: iso, tarih: tarih
  };
});
