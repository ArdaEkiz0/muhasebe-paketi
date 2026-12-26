/* "Takip et" kutusu: RSS adresini panoya kopyalar. Satır içi betik yok. */
(function () {
  'use strict';
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-kopyala-adres]');
    if (!b) return;
    var adres = b.getAttribute('data-kopyala-adres');
    var ilk = b.getAttribute('data-ilk') || b.textContent;
    b.setAttribute('data-ilk', ilk);
    var bitti = function (m) { b.textContent = m; setTimeout(function () { b.textContent = ilk; }, 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(adres).then(function () { bitti('Kopyalandı'); }, function () { bitti(adres); });
    else bitti(adres);
    if (typeof window.mpOlay === 'function') window.mpOlay('rss_kopyala', { akis: adres.split('/').pop() });
  });
})();
