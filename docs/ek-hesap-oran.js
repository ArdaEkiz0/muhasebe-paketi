/* Gecikme zammı sayfası: 2010'dan bugüne aylık oran grafiği (ek-hesap.js
   GECIKME_ORANLARI tablosundan). Satır içi betik yok (CSP). */
(function () {
  'use strict';
  var E = window.EkHesap, G = window.Grafik;
  var kap = document.querySelector('[data-oran-grafik]');
  if (!E || !G || !kap) return;
  var o = E.GECIKME_ORANLARI;
  G.cubuk(kap, {
    kategoriler: o.map(function (x) { var p = x.bas.split('-'); return p[1] + '/' + p[0].slice(2); }),
    seriler: [{ ad: 'Aylık gecikme zammı', degerler: o.map(function (x) { return x.oran; }), renk: G.RENK[0] }],
    bicim: function (v) { return '%' + String(v).replace('.', ','); },
    etiket: 'Gecikme zammı oranlarının 2010\'dan bugüne seyri',
    yukseklik: 240
  });
})();
