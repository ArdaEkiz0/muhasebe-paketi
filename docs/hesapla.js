/* Tarayıcıda çalışan hesaplayıcılar: KDV, KDV tevkifatı, stopaj.
   Sunucu yok, veri gönderilmez. Tüm tutarlar kuruş (tam sayı) üzerinden
   hesaplanır, yarım kuruş yukarı yuvarlanır. Satır içi betik yok (CSP). */
(function () {
  'use strict';
  var form = document.querySelector('[data-hesap]');
  if (!form) return;
  var tur = form.getAttribute('data-hesap');

  /* "1.234,56", "1234,56", "1234.56", "1.234" (binlik) kabul edilir */
  function tutarOku(s) {
    s = String(s || '').trim().replace(/\s/g, '').replace(/₺|TL/gi, '');
    if (!s) return NaN;
    if (s.indexOf(',') !== -1) {
      if (!/^\d{1,3}(\.\d{3})*(,\d{0,2})?$|^\d+(,\d{0,2})?$/.test(s)) return NaN;
      return parseFloat(s.replace(/\./g, '').replace(',', '.'));
    }
    if (/^\d{1,3}(\.\d{3})+$/.test(s)) return parseFloat(s.replace(/\./g, ''));
    if (/^\d+(\.\d{1,2})?$/.test(s)) return parseFloat(s);
    return NaN;
  }
  function oranOku(s) {
    s = String(s || '').trim().replace(/%/g, '').replace(/,/g, '.');
    if (!/^\d+(\.\d+)?$/.test(s)) return NaN;
    return parseFloat(s);
  }
  function yuvarla(x) { return Math.sign(x) * Math.round(Math.abs(x) + 1e-7); }
  function kurus(tl) { return yuvarla(tl * 100); }
  function tl(k) {
    return (k / 100).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL';
  }
  function oranYaz(r) { return '%' + String(r).replace('.', ','); }

  var dokum = form.querySelector('[data-dokum]');
  var uyari = form.querySelector('[data-uyari]');
  var kopyala = form.querySelector('[data-kopyala]');
  var sonMetin = '', bildirildi = false, kullanici = false;

  function alan(ad) { return form.elements[ad]; }
  function secili(ad) {
    var el = form.querySelector('input[name="' + ad + '"]:checked');
    return el ? el.value : '';
  }

  function yaz(satirlar, not) {
    dokum.innerHTML = '';
    sonMetin = '';
    satirlar.forEach(function (s) {
      var dt = document.createElement('dt');
      dt.textContent = s[0];
      var dd = document.createElement('dd');
      dd.textContent = s[1];
      if (s[2]) { dt.className = 'is-ana'; dd.className = 'is-ana'; }
      dokum.appendChild(dt);
      dokum.appendChild(dd);
      sonMetin += s[0] + ': ' + s[1] + '\n';
    });
    uyari.textContent = not || '';
    uyari.hidden = !not;
    if (kopyala) kopyala.disabled = !satirlar.length;
    if (satirlar.length && kullanici && !bildirildi) {
      bildirildi = true;
      try { document.dispatchEvent(new CustomEvent('mp:hesap', { detail: { hesap: tur } })); } catch (e) {}
    }
  }

  function hesapla() {
    var t = tutarOku(alan('tutar').value);
    var r = oranOku(alan('oran').value);
    if (isNaN(t)) { yaz([], alan('tutar').value.trim() ? 'Tutarı 1.234,56 biçiminde yazın.' : 'Tutarı yazın, sonuç burada belirir.'); return; }
    if (isNaN(r) || r >= 100) { yaz([], 'Oranı yüzde olarak yazın ya da düğmelerden seçin.'); return; }
    var T = kurus(t);

    if (tur === 'kdv') {
      var yon = secili('yon');
      var matrah, kdv;
      if (yon === 'dahil') {
        matrah = yuvarla(T / (1 + r / 100));
        kdv = T - matrah;
      } else {
        matrah = T;
        kdv = yuvarla(T * r / 100);
      }
      yaz([
        ['KDV hariç tutar (matrah)', tl(matrah)],
        ['KDV ' + oranYaz(r), tl(kdv)],
        ['KDV dahil toplam', tl(matrah + kdv), true]
      ]);
    } else if (tur === 'tevkifat') {
      var pay = parseInt(alan('pay').value, 10);
      var kdv2 = yuvarla(T * r / 100);
      var tevk = yuvarla(kdv2 * pay / 10);
      yaz([
        ['Matrah', tl(T)],
        ['Hesaplanan KDV ' + oranYaz(r), tl(kdv2)],
        ['Tevkif edilen KDV (' + pay + '/10), alıcı beyan eder', tl(tevk)],
        ['Satıcıya ödenecek KDV', tl(kdv2 - tevk)],
        ['Fatura toplamı (matrah + KDV)', tl(T + kdv2)],
        ['Satıcıya ödenecek toplam', tl(T + kdv2 - tevk), true]
      ]);
    } else if (tur === 'stopaj') {
      var yon2 = secili('yon');
      var brut, kesinti;
      if (yon2 === 'net') {
        brut = yuvarla(T / (1 - r / 100));
        kesinti = brut - T;
      } else {
        brut = T;
        kesinti = yuvarla(T * r / 100);
      }
      var net = brut - kesinti;
      var satir = [
        ['Brüt tutar', tl(brut)],
        ['Stopaj ' + oranYaz(r), tl(kesinti)],
        ['Net ödenen', tl(net), true]
      ];
      var kStr = alan('kdv').value.trim();
      if (kStr) {
        var k = oranOku(kStr);
        if (isNaN(k) || k >= 100) { yaz(satir, 'KDV oranını yüzde olarak yazın ya da boş bırakın.'); return; }
        var kdv3 = yuvarla(brut * k / 100);
        satir[2][2] = false;
        satir.push(['KDV ' + oranYaz(k) + ' (brüt üzerinden)', tl(kdv3)]);
        satir.push(['Tahsil edilecek toplam (net + KDV)', tl(net + kdv3), true]);
      }
      yaz(satir);
    }
  }

  /* ölçüm yalnız ziyaretçi bir alanı değiştirince (açılıştaki örnek hesap sayılmaz) */
  ['input', 'change'].forEach(function (o) { form.addEventListener(o, function () { kullanici = true; }, true); });
  form.addEventListener('input', hesapla);
  form.addEventListener('change', hesapla);
  form.addEventListener('submit', function (e) { e.preventDefault(); hesapla(); });

  /* oran düğmeleri kutuyu doldurur */
  Array.prototype.forEach.call(form.querySelectorAll('[data-oran]'), function (b) {
    b.addEventListener('click', function () {
      var hedef = form.elements[b.getAttribute('data-hedef') || 'oran'];
      hedef.value = b.getAttribute('data-oran');
      hesapla();
    });
  });

  if (kopyala) {
    var ilk = kopyala.textContent;
    kopyala.addEventListener('click', function () {
      if (!sonMetin || !navigator.clipboard) return;
      navigator.clipboard.writeText(sonMetin.trim()).then(function () {
        kopyala.textContent = 'Kopyalandı';
        setTimeout(function () { kopyala.textContent = ilk; }, 1600);
      });
    });
  }

  hesapla();
})();
