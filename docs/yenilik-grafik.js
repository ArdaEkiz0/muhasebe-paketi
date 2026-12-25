/* Yenilikler sayfası: özet rakamlar, sürüm başına değişiklik grafiği ve
   uygulamaya göre süzme. Veri sayfadaki <article data-*> özniteliklerinden. */
(function () {
  'use strict';
  var G = window.Grafik;
  var surumler = [].slice.call(document.querySelectorAll('.yn-surum'));
  if (!surumler.length) return;
  var kap = document.querySelector('[data-yenilik-rakam]');
  var grafik = document.querySelector('[data-yenilik-grafik]');
  function veri(filtre) {
    return surumler.filter(function (a) { return filtre === 'hepsi' || a.getAttribute('data-urun') === filtre; }).map(function (a) {
      return {
        urun: a.getAttribute('data-urun'), surum: a.getAttribute('data-surum'), tarih: a.getAttribute('data-tarih'),
        e: +a.getAttribute('data-eklendi'), i: +a.getAttribute('data-iyilestirildi'), d: +a.getAttribute('data-duzeltildi')
      };
    }).reverse();
  }
  function ciz(filtre) {
    var v = veri(filtre);
    var top = function (k) { return v.reduce(function (a, x) { return a + x[k]; }, 0); };
    var tar = v.map(function (x) { return x.tarih; }).filter(Boolean).sort();
    var gun = tar.length > 1 ? (Date.parse(tar[tar.length - 1]) - Date.parse(tar[0])) / 864e5 : 0;
    var yaz = function (ad, d) { var e = kap && kap.querySelector('[data-r="' + ad + '"]'); if (e) e.textContent = d; };
    yaz('surum', v.length);
    yaz('eklendi', top('e'));
    yaz('duzeltildi', top('d') + top('i'));
    yaz('gun', v.length > 1 ? (gun / (v.length - 1)).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) : '–');
    if (!G || !grafik) return;
    G.cubuk(grafik, {
      kategoriler: v.map(function (x) { return (x.urun === 'Mevzuat Radarı' ? 'R ' : '') + x.surum; }),
      seriler: [
        { ad: 'Yeni özellik', renk: G.RENK[0], degerler: v.map(function (x) { return x.e; }) },
        { ad: 'İyileştirme', renk: G.RENK[2], degerler: v.map(function (x) { return x.i; }) },
        { ad: 'Düzeltme', renk: G.RENK[6], degerler: v.map(function (x) { return x.d; }) }
      ],
      yigin: true, bicim: function (n) { return n + ' madde'; }, etiket: 'Sürüm başına değişiklik sayısı', yukseklik: 260
    });
  }
  var dugmeler = [].slice.call(document.querySelectorAll('[data-yn-filtre]'));
  dugmeler.forEach(function (b) {
    b.addEventListener('click', function () {
      var f = b.getAttribute('data-yn-filtre');
      dugmeler.forEach(function (x) { var s = x === b; x.classList.toggle('is-secili', s); x.setAttribute('aria-pressed', s ? 'true' : 'false'); });
      surumler.forEach(function (a) { a.hidden = !(f === 'hepsi' || a.getAttribute('data-urun') === f); });
      ciz(f);
    });
  });
  ciz('hepsi');
})();
