/* Bordro ve gelir vergisi hesap motoru: maaş (brütten nete, netten brüte),
   işveren maliyeti, yıllık gelir vergisi. Sunucu yok, veri gönderilmez.
   Tüm tutarlar kuruş (tam sayı) üzerinden yürür; her satır kuruşa yuvarlanır,
   yarım kuruş yukarı gider. Tarayıcıda window.Bordro, Node'da module.exports.

   Parametre kaynakları (yıl eklenirken aynı biçimde yazılır):
   - Gelir vergisi tarifesi 2026: GVK 332 Seri No.lu Genel Tebliğ (RG 31.12.2025).
   - Gelir vergisi tarifesi 2025: GVK 329 Seri No.lu Genel Tebliğ.
   - Gelir vergisi tarifesi 2027: TAHMİNÎ (tahmini: true). Tebliğ Resmî
     Gazete'de yayımlanınca tutarlar, kaynak ve tahmini: false yazılır.
   - Asgari ücret 2026: brüt 33.030,00 TL (Asgari Ücret Tespit Komisyonu).
   - Asgari ücret 2027: brüt 42.966,00 TL, net 36.521,10 TL (Komisyon kararı
     22.12.2026).
   - SGK tavanı: aylık asgari ücretin 9 katı (2026: 297.270,00; 2027: 386.694,00).
   - Prim oranları (5510 sayılı Kanun): işçi SGK %14, işsizlik işçi %1;
     işveren SGK %21,75, işsizlik işveren %2. MYÖ işveren indirimi 2026'da
     imalatta 5 puan, diğer sektörlerde 2 puan (7566 sayılı Kanun md. 23);
     imalattaki 5 puan 31.12.2027'ye uzatıldı.
   - Damga vergisi ücret oranı binde 7,59; asgari ücrete isabet eden kısım
     istisna (DVK 2 sayılı tablo, GVK md. 23/18). */
(function (kok, kur) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = kur();
  else kok.Bordro = kur();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Tarife: dilim üst sınırları (TL) ve oranlar (%). Son oran sınırsızdır. */
  var TARIFE = {
    2025: {
      kaynak: 'GVK 329 Seri No.lu Genel Tebliğ',
      ucret: [158000, 330000, 1200000, 4300000],
      ucretDisi: [158000, 330000, 800000, 4300000],
      oranlar: [15, 20, 27, 35, 40]
    },
    2026: {
      kaynak: 'GVK 332 Seri No.lu Genel Tebliğ (RG 31.12.2025)',
      ucret: [190000, 400000, 1500000, 5300000],
      ucretDisi: [190000, 400000, 1000000, 5300000],
      oranlar: [15, 20, 27, 35, 40]
    },
    2027: {
      /* Tahmin: 2026 sınırları × %27,83 yeniden değerleme, aşağı yuvarlanmış. */
      tahmini: true,
      kaynak: 'tahminî tarife, 2027 Genel Tebliği henüz yayımlanmadı',
      ucret: [240000, 500000, 1900000, 6700000],
      ucretDisi: [240000, 500000, 1270000, 6700000],
      oranlar: [15, 20, 27, 35, 40]
    }
  };

  /* Bordro yılları: tutarlar kuruş. */
  var BORDRO = {
    2026: {
      asgariBrut: 3303000,
      sgkTavan: 29727000,
      sgkIsci: 14, issizIsci: 1,
      sgkIsveren: 21.75, issizIsveren: 2,
      indirimler: { yok: 0, genel: 2, imalat: 5 },
      damgaBinde: 7.59
    },
    2027: {
      asgariBrut: 4296600,
      sgkTavan: 38669400,
      sgkIsci: 14, issizIsci: 1,
      sgkIsveren: 21.75, issizIsveren: 2,
      indirimler: { yok: 0, genel: 2, imalat: 5 },
      damgaBinde: 7.59
    }
  };

  var AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz',
    'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

  function yuvarla(x) { return Math.sign(x) * Math.round(Math.abs(x) + 1e-7); }
  /* kuruş × yüzde → kuruş */
  function yuzde(k, oran) { return yuvarla(k * oran / 100); }

  /* Matrahın (kuruş) tarifeye göre vergisi (kuruş). */
  function vergi(matrahK, yil, tur) { return yuvarla(vergiHam(matrahK, yil, tur)); }

  /* Yuvarlanmamış vergi: aylık fark kümülatif ham değerlerden alınır, yoksa
     yarım kuruşlar aylar arasında bir yukarı bir aşağı oynar. */
  function vergiHam(matrahK, yil, tur) {
    var t = TARIFE[yil];
    if (!t) throw new Error('Tarife yok: ' + yil);
    var sinirlar = tur === 'ucretDisi' ? t.ucretDisi : t.ucret;
    var kalan = Math.max(0, matrahK), alt = 0, toplam = 0;
    for (var i = 0; i < t.oranlar.length && kalan > 0; i++) {
      var ust = i < sinirlar.length ? sinirlar[i] * 100 : Infinity;
      var dilim = Math.min(kalan, ust - alt);
      toplam += dilim * t.oranlar[i] / 100;
      kalan -= dilim;
      alt = ust;
    }
    return toplam;
  }

  /* Dilim dilim döküm: [{alt, ust, oran, matrah, vergi}] (kuruş). */
  function vergiDokum(matrahK, yil, tur) {
    var t = TARIFE[yil];
    var sinirlar = tur === 'ucretDisi' ? t.ucretDisi : t.ucret;
    var kalan = Math.max(0, matrahK), alt = 0, satirlar = [];
    for (var i = 0; i < t.oranlar.length; i++) {
      var ust = i < sinirlar.length ? sinirlar[i] * 100 : Infinity;
      var dilim = Math.max(0, Math.min(kalan, ust - alt));
      satirlar.push({ alt: alt, ust: ust, oran: t.oranlar[i], matrah: dilim, vergi: yuvarla(dilim * t.oranlar[i] / 100) });
      kalan -= dilim;
      alt = ust;
    }
    return satirlar;
  }

  /* Bir ayın bordrosu. onceki = { matrah, asgariMatrah } (yıl başından
     önceki aylara kadar kümülatif, kuruş). */
  function ay(brutK, ayNo, onceki, yil, indirim) {
    var p = BORDRO[yil];
    if (!p) throw new Error('Bordro parametresi yok: ' + yil);
    var sgkMatrah = Math.min(brutK, p.sgkTavan);
    var sgk = yuzde(sgkMatrah, p.sgkIsci);
    var issiz = yuzde(sgkMatrah, p.issizIsci);
    var matrah = brutK - sgk - issiz;
    var kum = onceki.matrah + matrah;
    var hesaplananGv = yuvarla(vergiHam(kum, yil, 'ucret') - vergiHam(onceki.matrah, yil, 'ucret'));

    /* Asgari ücret istisnası: asgari ücretin aynı aydaki kümülatif matrahına
       düşen vergi farkı; hesaplanan vergiyi aşamaz. */
    var auSgk = yuzde(p.asgariBrut, p.sgkIsci) + yuzde(p.asgariBrut, p.issizIsci);
    var auMatrah = p.asgariBrut - auSgk;
    var auKum = onceki.asgariMatrah + auMatrah;
    var auGv = yuvarla(vergiHam(auKum, yil, 'ucret') - vergiHam(onceki.asgariMatrah, yil, 'ucret'));
    var gvIstisna = Math.min(auGv, hesaplananGv);
    var gv = hesaplananGv - gvIstisna;

    var hesaplananDv = yuvarla(brutK * p.damgaBinde / 1000);
    var dvIstisna = Math.min(hesaplananDv, yuvarla(p.asgariBrut * p.damgaBinde / 1000));
    var dv = hesaplananDv - dvIstisna;

    var net = brutK - sgk - issiz - gv - dv;

    var indirimPuan = p.indirimler[indirim || 'genel'];
    if (indirimPuan === undefined) indirimPuan = p.indirimler.genel;
    var sgkIsv = yuzde(sgkMatrah, p.sgkIsveren - indirimPuan);
    var issizIsv = yuzde(sgkMatrah, p.issizIsveren);

    return {
      ay: AYLAR[ayNo], ayNo: ayNo,
      brut: brutK, sgkMatrah: sgkMatrah, sgk: sgk, issiz: issiz,
      matrah: matrah, kumMatrah: kum,
      hesaplananGv: hesaplananGv, gvIstisna: gvIstisna, gv: gv,
      hesaplananDv: hesaplananDv, dvIstisna: dvIstisna, dv: dv,
      net: net,
      sgkIsveren: sgkIsv, issizIsveren: issizIsv,
      maliyet: brutK + sgkIsv + issizIsv,
      sonraki: { matrah: kum, asgariMatrah: auKum }
    };
  }

  /* Yıl boyu aynı brütle 12 ay. */
  function yillikBrut(brutK, yil, indirim) {
    var onceki = { matrah: 0, asgariMatrah: 0 }, aylar = [];
    for (var i = 0; i < 12; i++) {
      var a = ay(brutK, i, onceki, yil, indirim);
      aylar.push(a);
      onceki = a.sonraki;
    }
    return ozetle(aylar);
  }

  /* Her ay aynı net için brütü bulur (kümülatif matrah aylara göre değişir). */
  function yillikNet(netK, yil, indirim) {
    var onceki = { matrah: 0, asgariMatrah: 0 }, aylar = [];
    for (var i = 0; i < 12; i++) {
      var a = bruteCevir(netK, i, onceki, yil, indirim);
      aylar.push(a);
      onceki = a.sonraki;
    }
    return ozetle(aylar);
  }

  /* Net → brüt: net, brütün azalmayan fonksiyonudur; ikili arama ile en küçük
     brüt bulunur, sonra o brütün neti hedefe en yakın olacak biçimde seçilir. */
  function bruteCevir(netK, ayNo, onceki, yil, indirim) {
    var alt = netK, ust = netK * 3 + 100;
    while (ay(ust, ayNo, onceki, yil, indirim).net < netK) ust *= 2;
    while (ust - alt > 1) {
      var orta = Math.floor((alt + ust) / 2);
      if (ay(orta, ayNo, onceki, yil, indirim).net >= netK) ust = orta; else alt = orta;
    }
    var a1 = ay(alt, ayNo, onceki, yil, indirim), a2 = ay(ust, ayNo, onceki, yil, indirim);
    return Math.abs(a1.net - netK) < Math.abs(a2.net - netK) ? a1 : a2;
  }

  function ozetle(aylar) {
    var alanlar = ['brut', 'sgk', 'issiz', 'hesaplananGv', 'gvIstisna', 'gv', 'hesaplananDv', 'dvIstisna', 'dv', 'net', 'sgkIsveren', 'issizIsveren', 'maliyet'];
    var toplam = {};
    alanlar.forEach(function (k) {
      toplam[k] = aylar.reduce(function (s, a) { return s + a[k]; }, 0);
    });
    return { aylar: aylar, toplam: toplam };
  }

  /* Yıllık gelir vergisi: matrah (kuruş), yıl, tür. */
  function gelirVergisi(matrahK, yil, tur) {
    var v = vergi(matrahK, yil, tur);
    return {
      matrah: matrahK, vergi: v,
      ortalama: matrahK > 0 ? v / matrahK * 100 : 0,
      dilimler: vergiDokum(matrahK, yil, tur)
    };
  }

  return {
    TARIFE: TARIFE, BORDRO: BORDRO, AYLAR: AYLAR,
    vergi: vergi, vergiDokum: vergiDokum, gelirVergisi: gelirVergisi,
    ay: ay, yillikBrut: yillikBrut, yillikNet: yillikNet, bruteCevir: bruteCevir
  };
});
