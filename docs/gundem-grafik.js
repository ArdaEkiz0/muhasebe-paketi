/* Mevzuat gündemi sayfasının özet rakamları ve grafikleri. Veri: aynı
   klasördeki mevzuat-gundemi.json (her sabah kendiliğinden üretilir). */
(function () {
  'use strict';
  var G = window.Grafik;
  var kap = document.querySelector('[data-gundem-rakam]');
  if (!G || !kap || typeof fetch !== 'function') return;
  function ms(t) { return Date.parse(t + 'T00:00:00Z'); }
  function pazartesi(t) { var d = new Date(ms(t)); var g = (d.getUTCDay() + 6) % 7; return new Date(d.getTime() - g * 864e5).toISOString().slice(0, 10); }
  fetch('mevzuat-gundemi.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (v) {
    var k = v.kayitlar || [], E = v.etiketler || {};
    if (!k.length) return;
    var son = v.kontrol || v.guncellendi || k[0].tarih;
    var hafta = k.filter(function (x) { return ms(son) - ms(x.tarih) < 7 * 864e5; }).length;
    var say = {};
    k.forEach(function (x) { (x.kategoriler || []).forEach(function (c) { say[c] = (say[c] || 0) + 1; }); });
    var konular = Object.keys(say).sort(function (a, b) { return say[b] - say[a]; });
    var gunSay = {};
    k.forEach(function (x) { gunSay[x.tarih] = 1; });
    var yaz = function (ad, deger) { var e = kap.querySelector('[data-r="' + ad + '"]'); if (e) e.textContent = deger; };
    yaz('toplam', k.length.toLocaleString('tr-TR'));
    yaz('hafta', hafta.toLocaleString('tr-TR'));
    yaz('konu', konular.length ? E[konular[0]] || konular[0] : '–');
    yaz('gun', Object.keys(gunSay).length.toLocaleString('tr-TR'));
    var konuKap = document.querySelector('[data-gundem-grafik="konu"]');
    if (konuKap) G.yatay(konuKap, {
      satirlar: konular.map(function (c, i) { return { ad: E[c] || c, deger: say[c], vurgu: i === 0 }; }),
      bicim: function (n) { return n + ' madde'; }, etiket: 'Son 60 günde konulara göre madde sayısı'
    });
    var haftaKap = document.querySelector('[data-gundem-grafik="hafta"]');
    if (haftaKap) {
      var basla = pazartesi(k[k.length - 1].tarih), bitis = pazartesi(son), haftalar = [];
      for (var t = ms(basla); t <= ms(bitis); t += 7 * 864e5) haftalar.push(new Date(t).toISOString().slice(0, 10));
      var ust = konular.slice(0, 3);
      var seriler = ust.map(function (c, i) { return { ad: E[c] || c, renk: G.RENK[i === 0 ? 0 : i === 1 ? 2 : 3], degerler: haftalar.map(function () { return 0; }) }; });
      seriler.push({ ad: 'Diğer', renk: G.RENK[6], degerler: haftalar.map(function () { return 0; }) });
      k.forEach(function (x) {
        var i = haftalar.indexOf(pazartesi(x.tarih));
        if (i < 0) return;
        var c = (x.kategoriler || [])[0], j = ust.indexOf(c);
        seriler[j < 0 ? seriler.length - 1 : j].degerler[i] += 1;
      });
      G.cubuk(haftaKap, {
        kategoriler: haftalar.map(function (h) { var p = h.split('-'); return p[2] + '.' + p[1]; }),
        seriler: seriler, yigin: true, bicim: function (n) { return n + ' madde'; },
        etiket: 'Haftalara göre madde sayısı', yukseklik: 250
      });
    }
  }).catch(function () { kap.hidden = true; });
})();
