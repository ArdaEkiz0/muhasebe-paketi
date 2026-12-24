/* Etkileşimli KDV demosu: adım adım gezinti, ofis tipine göre sayılar.
   Sunucu yok, veri gönderilmez. Satır içi betik yok (CSP). */
(function () {
  'use strict';
  var kok = document.querySelector('[data-demo]');
  if (!kok) return;
  var adimlar = kok.querySelectorAll('[data-adim]');
  var geri = kok.querySelector('[data-demo-geri]');
  var ileri = kok.querySelector('[data-demo-ileri]');
  var cubuk = kok.querySelector('[data-demo-cubuk]');
  var sayac = kok.querySelector('[data-demo-sayac]');
  var adInput = kok.querySelector('[data-demo-ad]');
  var FATURA_MK = 60;          // mükellef başına aylık satış faturası (varsayım)
  var ELLE_SN = 30;            // elle kontrolde kayıt başına saniye (varsayım)
  var PROG_DK_100 = 1;         // programda 100 kayıt ≈ 1 dakika (kdv.html)
  var LISANS = 12900;
  var mukellef = 40, i = 0;

  function sayi(n) { return Math.round(n).toLocaleString('tr-TR'); }
  function sure(dk) {
    if (dk < 90) return sayi(Math.max(1, dk)) + ' dakika';
    var s = dk / 60;
    return (s < 10 ? s.toFixed(1).replace('.', ',') : sayi(s)) + ' saat';
  }
  function hepsi(sec, f) { Array.prototype.forEach.call(kok.querySelectorAll(sec), f); }

  function hesapla() {
    var kayit = mukellef * FATURA_MK;
    var elleDk = kayit * ELLE_SN / 60;
    var progDk = kayit / 100 * PROG_DK_100;
    hepsi('[data-demo-kayit]', function (e) { e.textContent = sayi(kayit); });
    hepsi('[data-demo-fatura-mk]', function (e) { e.textContent = String(FATURA_MK); });
    hepsi('[data-demo-elle]', function (e) { e.textContent = sure(elleDk); });
    hepsi('[data-demo-prog]', function (e) { e.textContent = sure(progDk); });
    var yillikSaat = (elleDk - progDk) * 12 / 60;
    hepsi('[data-demo-saatbasi]', function (e) {
      e.textContent = 'Yılda yaklaşık ' + sayi(yillikSaat) + ' saat kazanılır; kazanılan saat başına ' +
        sayi(LISANS / Math.max(1, yillikSaat)) + ' TL.';
    });
    var ad = (adInput && adInput.value.trim()) || 'Örnek Mali Müşavirlik';
    hepsi('[data-demo-ofis]', function (e) { e.textContent = ad; });
  }

  function goster(n) {
    i = Math.max(0, Math.min(adimlar.length - 1, n));
    Array.prototype.forEach.call(adimlar, function (a, k) { a.hidden = k !== i; });
    geri.disabled = i === 0;
    var son = i === adimlar.length - 1;
    ileri.hidden = son;
    ileri.textContent = i === 0 ? 'Başla →' : 'İleri →';
    cubuk.style.width = ((i + 1) / adimlar.length * 100) + '%';
    sayac.textContent = i === 0 ? 'Hazırlık: ofisinizi seçin' : 'Adım ' + i + ' / ' + (adimlar.length - 1);
  }

  hepsi('[data-tip]', function (b) {
    b.addEventListener('click', function () {
      mukellef = parseInt(b.getAttribute('data-tip'), 10);
      hepsi('[data-tip]', function (x) { x.setAttribute('aria-checked', String(x === b)); });
      hesapla();
    });
  });
  if (adInput) adInput.addEventListener('input', hesapla);
  geri.addEventListener('click', function () { goster(i - 1); kok.scrollIntoView({ block: 'start' }); });
  ileri.addEventListener('click', function () { goster(i + 1); kok.scrollIntoView({ block: 'start' }); });
  document.addEventListener('keydown', function (e) {
    if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.key === 'ArrowRight') goster(i + 1);
    if (e.key === 'ArrowLeft') goster(i - 1);
  });
  hesapla();
  goster(0);
})();
