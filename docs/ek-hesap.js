/* Kıdem ve ihbar tazminatı, gecikme zammı, damga vergisi ve amortisman
   hesap motoru. Sunucu yok, veri gönderilmez. Tutarlar kuruş (tam sayı),
   tarihler "YYYY-AA-GG" metni (UTC). Tarayıcıda window.EkHesap, Node'da
   module.exports. Satır içi betik yok (CSP). */
(function (kok, kur) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = kur();
  else kok.EkHesap = kur();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---- Parametreler (kaynaklarıyla) ---- */

  /* Kıdem tazminatı tavanı (TL): işten ayrılış tarihindeki tavan uygulanır.
     Kaynak: Hazine ve Maliye Bakanlığı memur maaş katsayısı genelgeleri. */
  var KIDEM_TAVANI = [
    { bas: '2025-01-01', tl: 46655.43 },
    { bas: '2025-07-01', tl: 53919.68 },
    { bas: '2026-01-01', tl: 64948.77 },
    { bas: '2026-07-01', tl: 73729.87 }
  ];
  var KIDEM_TAVAN_SON = '2026-12-31'; /* bu tarihten sonrası için tavan henüz açıklanmadı */

  /* 6183 s. Kanun md. 51 aylık gecikme zammı oranları (%). VUK md. 112
     gecikme faizi de aynı orandır. bas = yürürlük günü. */
  var GECIKME_ORANLARI = [
    { bas: '2010-10-19', oran: 1.4, dayanak: '2010/965 sayılı BKK' },
    { bas: '2018-09-05', oran: 2, dayanak: '62 sayılı CK' },
    { bas: '2019-07-01', oran: 2.5, dayanak: '1266 sayılı CK' },
    { bas: '2019-10-02', oran: 2, dayanak: '1592 sayılı CK' },
    { bas: '2019-12-30', oran: 1.6, dayanak: '1947 sayılı CK' },
    { bas: '2022-07-21', oran: 2.5, dayanak: '5801 sayılı CK' },
    { bas: '2023-11-14', oran: 3.5, dayanak: '7782 sayılı CK' },
    { bas: '2024-05-21', oran: 4.5, dayanak: '8484 sayılı CK' },
    { bas: '2025-11-13', oran: 3.7, dayanak: '10556 sayılı CK' },
    { bas: '2026-11-27', oran: 3.2, dayanak: '12028 sayılı CK (RG 27.11.2026)' }
  ];

  /* Damga vergisi 2026: DVK Genel Tebliği Seri No: 71 (RG 31.12.2025). */
  var DAMGA = {
    yil: 2026,
    kaynak: 'Damga Vergisi Kanunu Genel Tebliği (Seri No: 71), RG 31.12.2025',
    ustSinirK: 2911596110, /* her bir kâğıt için 29.115.961,10 TL */
    nispi: [
      { kod: 'sozlesme', ad: 'Belli parayı içeren sözleşme, taahhütname', binde: 9.48 },
      { kod: 'kira', ad: 'Kira sözleşmesi', binde: 1.89 },
      { kod: 'kefalet', ad: 'Kefalet, teminat ve rehin senedi', binde: 9.48 },
      { kod: 'ucret', ad: 'Maaş, ücret, tazminat makbuzu', binde: 7.59 },
      { kod: 'resmi', ad: 'Resmî dairelere ödeme makbuzu', binde: 9.48 },
      { kod: 'odunc', ad: 'Ödünç para makbuzu', binde: 7.59 },
      { kod: 'ihale', ad: 'Kamu ihale kararı', binde: 5.69 }
    ],
    maktu: [
      { ad: 'Yıllık gelir vergisi beyannamesi', k: 118950 },
      { ad: 'Kurumlar vergisi beyannamesi', k: 160580 },
      { ad: 'KDV beyannamesi', k: 79100 },
      { ad: 'Muhtasar beyanname', k: 79100 },
      { ad: 'Muhtasar ve prim hizmet beyannamesi', k: 93970 },
      { ad: 'Diğer vergi beyannameleri', k: 79100 },
      { ad: 'Gümrük beyannamesi', k: 160580 },
      { ad: 'Belediye ve il özel idaresi beyannamesi', k: 58880 },
      { ad: 'SGK sigorta prim bildirgesi', k: 58880 },
      { ad: 'Bilanço', k: 61630 },
      { ad: 'Gelir tablosu', k: 29420 },
      { ad: 'İşletme hesabı özeti', k: 29420 }
    ]
  };

  /* ---- Yardımcılar ---- */
  function yuvarla(x) { return Math.sign(x) * Math.round(Math.abs(x) + 1e-7); }
  function tarih(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
    if (!m) return null;
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    if (d.getUTCMonth() !== +m[2] - 1) return null;
    return d;
  }
  function iso(d) { return d.toISOString().slice(0, 10); }
  function gunEkle(d, n) { return new Date(d.getTime() + n * 864e5); }
  function gunFarki(a, b) { return Math.round((b.getTime() - a.getTime()) / 864e5); }
  function ayGun(y, a) { return new Date(Date.UTC(y, a + 1, 0)).getUTCDate(); }
  /* Ayın aynı gününe n ay ekler; o gün yoksa ayın son günü. */
  function ayEkle(d, n, gun) {
    var y = d.getUTCFullYear(), a = d.getUTCMonth() + n;
    y += Math.floor(a / 12); a = ((a % 12) + 12) % 12;
    var g = Math.min(gun || d.getUTCDate(), ayGun(y, a));
    return new Date(Date.UTC(y, a, g));
  }
  /* İki tarih arası yıl/ay/gün (bitiş günü dahil). */
  function sure(basS, sonS) {
    var b = tarih(basS), s = tarih(sonS);
    if (!b || !s || s < b) return null;
    var son = gunEkle(s, 1);
    var yil = son.getUTCFullYear() - b.getUTCFullYear();
    var ay = son.getUTCMonth() - b.getUTCMonth();
    var gun = son.getUTCDate() - b.getUTCDate();
    if (gun < 0) { ay -= 1; gun += ayGun(son.getUTCFullYear(), son.getUTCMonth() - 1 < 0 ? 11 : son.getUTCMonth() - 1); }
    if (ay < 0) { yil -= 1; ay += 12; }
    return { yil: yil, ay: ay, gun: gun, toplamGun: gunFarki(b, son) };
  }

  /* ---- Kıdem ve ihbar ---- */
  function kidemTavani(cikisS) {
    var t = null;
    for (var i = 0; i < KIDEM_TAVANI.length; i++) if (KIDEM_TAVANI[i].bas <= cikisS) t = KIDEM_TAVANI[i];
    return t;
  }
  /* İhbar süresi (hafta): İş Kanunu md. 17. */
  function ihbarHafta(s) {
    var ay = s.yil * 12 + s.ay + s.gun / 30;
    if (ay < 6) return 2;
    if (ay < 18) return 4;
    if (ay < 36) return 6;
    return 8;
  }

  /* g = { giris, cikis, brutK (giydirilmiş aylık brüt, kuruş), ihbar: bool,
          oncekiMatrahK (yıl içi kümülatif GV matrahı), vergiFn(matrahK, yil) } */
  function kidem(g) {
    var s = sure(g.giris, g.cikis);
    if (!s) return { hata: 'tarih' };
    var damgaBinde = 7.59;
    var tavan = kidemTavani(g.cikis);
    var tavanK = tavan ? yuvarla(tavan.tl * 100) : null;
    var esasK = tavanK !== null ? Math.min(g.brutK, tavanK) : g.brutK;
    var hakVar = s.yil >= 1;
    var kidemBrut = hakVar ? yuvarla(esasK * s.yil + esasK / 12 * s.ay + esasK / 365 * s.gun) : 0;
    var kidemDamga = yuvarla(kidemBrut * damgaBinde / 1000);
    var r = {
      sure: s, hakVar: hakVar, tavanK: tavanK, tavanUygulandi: tavanK !== null && g.brutK > tavanK,
      tavanTahmini: g.cikis > KIDEM_TAVAN_SON, esasK: esasK,
      kidemBrut: kidemBrut, kidemDamga: kidemDamga, kidemNet: kidemBrut - kidemDamga,
      ihbarHafta: 0, ihbarBrut: 0, ihbarGv: 0, ihbarDamga: 0, ihbarNet: 0
    };
    if (g.ihbar) {
      var hafta = ihbarHafta(s);
      var brut = yuvarla(g.brutK / 30 * hafta * 7);
      var yil = +g.cikis.slice(0, 4);
      var once = g.oncekiMatrahK || 0;
      var gv = g.vergiFn ? g.vergiFn(once + brut, yil) - g.vergiFn(once, yil) : 0;
      var dmg = yuvarla(brut * damgaBinde / 1000);
      r.ihbarHafta = hafta; r.ihbarBrut = brut; r.ihbarGv = gv; r.ihbarDamga = dmg; r.ihbarNet = brut - gv - dmg;
    }
    r.toplamBrut = r.kidemBrut + r.ihbarBrut;
    r.toplamNet = r.kidemNet + r.ihbarNet;
    return r;
  }

  /* ---- Gecikme zammı ---- */
  function gecikmeOrani(gunS) {
    var o = null;
    for (var i = 0; i < GECIKME_ORANLARI.length; i++) if (GECIKME_ORANLARI[i].bas <= gunS) o = GECIKME_ORANLARI[i];
    return o;
  }
  /* [a, b) aralığı tek orandaysa o oran, değilse null */
  function tekOran(a, b) {
    var o1 = gecikmeOrani(iso(a)), o2 = gecikmeOrani(iso(gunEkle(b, -1)));
    return o1 && o2 && o1.bas === o2.bas ? o1 : null;
  }
  /* Vadeden ödemeye her ay için ayrı oran; ay kesirleri ve oran değişen
     aylar için gün hesabı (aylık oran / 30). Zam, zamma uygulanmaz.
     Dönüş: { toplamK, oranToplam, dilimler: [{bas, son, ay, gun, oran, tutarK}],
              seri: [{t, kumK}] (grafik için) } */
  function gecikme(anaK, vadeS, odemeS) {
    var v = tarih(vadeS), o = tarih(odemeS);
    if (!v || !o) return { hata: 'tarih' };
    if (o <= v) return { toplamK: 0, oranToplam: 0, dilimler: [], seri: [], gun: 0, ay: 0 };
    if (vadeS < GECIKME_ORANLARI[0].bas) return { hata: 'eski' };
    var ham = 0, oranTop = 0, dilimler = [], seri = [{ t: vadeS, kumK: 0 }];
    var gunNo = v.getUTCDate();
    var d = v, aySay = 0;
    function dilimEkle(bas, son, ay, gun, oran, tutar) {
      var son1 = dilimler[dilimler.length - 1];
      if (son1 && son1.oran === oran && son1.son === bas) {
        son1.son = son; son1.ay += ay; son1.gun += gun; son1.tutarHam += tutar;
      } else dilimler.push({ bas: bas, son: son, ay: ay, gun: gun, oran: oran, tutarHam: tutar });
    }
    while (true) {
      var n = ayEkle(v, aySay + 1, gunNo);
      if (n > o) break;
      var tek = tekOran(d, n);
      if (tek) {
        var t = anaK * tek.oran / 100;
        ham += t; oranTop += tek.oran;
        dilimEkle(iso(d), iso(n), 1, 0, tek.oran, t);
      } else {
        for (var x = d; x < n; x = gunEkle(x, 1)) {
          var ox = gecikmeOrani(iso(x)).oran;
          var tx = anaK * ox / 100 / 30;
          ham += tx; oranTop += ox / 30;
          dilimEkle(iso(x), iso(gunEkle(x, 1)), 0, 1, ox, tx);
        }
      }
      d = n; aySay += 1;
      seri.push({ t: iso(d), kumK: yuvarla(ham) });
    }
    var kalanGun = 0;
    for (var y = d; y < o; y = gunEkle(y, 1)) {
      var oy = gecikmeOrani(iso(y)).oran;
      var ty = anaK * oy / 100 / 30;
      ham += ty; oranTop += oy / 30; kalanGun += 1;
      dilimEkle(iso(y), iso(gunEkle(y, 1)), 0, 1, oy, ty);
    }
    if (kalanGun) seri.push({ t: odemeS, kumK: yuvarla(ham) });
    dilimler.forEach(function (x) { x.tutarK = yuvarla(x.tutarHam); delete x.tutarHam; });
    return { toplamK: yuvarla(ham), oranToplam: oranTop, dilimler: dilimler, seri: seri, ay: aySay, gun: kalanGun };
  }

  /* ---- Damga vergisi ---- */
  function damga(tutarK, kod, nusha) {
    var k = null;
    for (var i = 0; i < DAMGA.nispi.length; i++) if (DAMGA.nispi[i].kod === kod) k = DAMGA.nispi[i];
    if (!k) return { hata: 'tur' };
    nusha = Math.max(1, Math.floor(nusha || 1));
    var ham = yuvarla(tutarK * k.binde / 1000);
    var tek = Math.min(ham, DAMGA.ustSinirK);
    return { tur: k, nushaBasi: tek, nusha: nusha, toplam: tek * nusha, sinirlandi: ham > DAMGA.ustSinirK };
  }

  /* ---- Amortisman ---- */
  /* g = { maliyetK, omur (yıl), yontem: 'normal'|'azalan', yil (ilk yıl),
          binek: bool, ay (1-12, alış ayı; yalnız binek için) } */
  function amortisman(g) {
    var n = Math.floor(g.omur);
    if (!(n >= 1 && n <= 100) || !(g.maliyetK > 0)) return { hata: 'girdi' };
    var normalOran = 1 / n;
    var oran = g.yontem === 'azalan' ? Math.min(2 * normalOran, 0.5) : normalOran;
    var kalan = g.maliyetK, satirlar = [], ertelenen = 0;
    for (var i = 0; i < n; i++) {
      var pay;
      if (i === n - 1) pay = kalan;
      else pay = g.yontem === 'azalan' ? yuvarla(kalan * oran) : yuvarla(g.maliyetK * oran);
      if (i === 0 && g.binek) {
        var tamPay = pay;
        pay = yuvarla(tamPay * (13 - g.ay) / 12);
        ertelenen = tamPay - pay;
      }
      pay = Math.min(pay, kalan);
      kalan -= pay;
      satirlar.push({ yil: (g.yil || 0) + i, pay: pay, birikmis: g.maliyetK - kalan, kalan: kalan });
    }
    return { oran: oran, satirlar: satirlar, ertelenen: ertelenen };
  }

  return {
    KIDEM_TAVANI: KIDEM_TAVANI, KIDEM_TAVAN_SON: KIDEM_TAVAN_SON, GECIKME_ORANLARI: GECIKME_ORANLARI, DAMGA: DAMGA,
    sure: sure, kidem: kidem, kidemTavani: kidemTavani, ihbarHafta: ihbarHafta,
    gecikme: gecikme, gecikmeOrani: gecikmeOrani, damga: damga, amortisman: amortisman
  };
});
