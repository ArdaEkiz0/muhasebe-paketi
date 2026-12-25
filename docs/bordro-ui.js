/* Maaş, işveren maliyeti ve gelir vergisi sayfalarının arayüzü (bordro.js
   motorunu kullanır). Sunucu yok, veri gönderilmez. Satır içi betik yok. */
(function () {
  'use strict';
  var B = window.Bordro;
  var form = document.querySelector('[data-bordro]');
  if (!B || !form) return;
  var tur = form.getAttribute('data-bordro');
  var dokum = form.querySelector('[data-dokum]');
  var uyari = form.querySelector('[data-uyari]');
  var kopyala = form.querySelector('[data-kopyala]');
  var tablo = document.querySelector('[data-aylik]');
  var sonMetin = '', bildirildi = false, kullanici = false;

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
  function tl(k) { return (k / 100).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL'; }
  function sade(k) { return (k / 100).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function secili(ad) { var e = form.querySelector('input[name="' + ad + '"]:checked'); return e ? e.value : ''; }
  function alan(ad) { return form.elements[ad]; }

  function yaz(satirlar, not) {
    dokum.innerHTML = '';
    sonMetin = '';
    satirlar.forEach(function (s) {
      var dt = document.createElement('dt'); dt.textContent = s[0];
      var dd = document.createElement('dd'); dd.textContent = s[1];
      if (s[2]) { dt.className = 'is-ana'; dd.className = 'is-ana'; }
      dokum.appendChild(dt); dokum.appendChild(dd);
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

  function tabloYaz(basliklar, satirlar, toplam) {
    if (!tablo) return;
    var html = '<table class="aylik"><thead><tr>';
    basliklar.forEach(function (b, i) { html += '<th' + (i ? ' class="num"' : '') + ' scope="col">' + b + '</th>'; });
    html += '</tr></thead><tbody>';
    satirlar.forEach(function (r) {
      html += '<tr>';
      r.forEach(function (c, i) { html += i ? '<td class="num" data-e="' + basliklar[i] + '">' + c + '</td>' : '<th scope="row">' + c + '</th>'; });
      html += '</tr>';
    });
    html += '</tbody>';
    if (toplam) {
      html += '<tfoot><tr>';
      toplam.forEach(function (c, i) { html += i ? '<td class="num" data-e="' + basliklar[i] + '">' + c + '</td>' : '<th scope="row">' + c + '</th>'; });
      html += '</tr></tfoot>';
    }
    tablo.innerHTML = html + '</table>';
    tablo.hidden = false;
  }

  function bordro() {
    var t = tutarOku(alan('tutar').value);
    var yon = secili('yon') || 'brut';
    var indirim = alan('indirim') ? alan('indirim').value : 'genel';
    var yil = alan('yil') ? parseInt(alan('yil').value, 10) : 2026, P = B.BORDRO[yil];
    var tahmin = B.TARIFE[yil].tahmini ? yil + ' gelir vergisi tarifesi tahminîdir; tebliğ Resmî Gazete\'de yayımlanınca güncellenecek. ' : '';
    if (isNaN(t) || t <= 0) {
      yaz([], alan('tutar').value.trim() ? 'Tutarı 45.000,00 biçiminde yazın.' : 'Tutarı yazın, sonuç burada belirir.');
      if (tablo) tablo.hidden = true;
      return;
    }
    var K = Math.round(t * 100);
    var y = yon === 'net' ? B.yillikNet(K, yil, indirim) : B.yillikBrut(K, yil, indirim);
    var o = y.aylar[0], top = y.toplam;
    var not = '';
    var minBrut = Math.min.apply(null, y.aylar.map(function (a) { return a.brut; }));
    if (minBrut < P.asgariBrut) not = 'Tutar ' + yil + ' asgari ücretinin (brüt ' + tl(P.asgariBrut) + ') altında; tam ay çalışan için bordro asgari ücretten az olamaz.';

    if (tur === 'maliyet') {
      yaz([
        ['Brüt ücret (Ocak)', tl(o.brut)],
        ['SGK işveren payı %' + String(P.sgkIsveren - P.indirimler[indirim]).replace('.', ','), tl(o.sgkIsveren)],
        ['İşsizlik işveren payı %' + P.issizIsveren, tl(o.issizIsveren)],
        ['Aylık işveren maliyeti (Ocak)', tl(o.maliyet), true],
        ['Çalışanın eline geçen (Ocak)', tl(o.net)],
        ['Yıllık işveren maliyeti', tl(top.maliyet), true]
      ], tahmin + not);
      tabloYaz(['Ay', 'Brüt', 'SGK işveren', 'İşsizlik işveren', 'Toplam maliyet', 'Net ücret'],
        y.aylar.map(function (a) { return [a.ay, sade(a.brut), sade(a.sgkIsveren), sade(a.issizIsveren), sade(a.maliyet), sade(a.net)]; }),
        ['Toplam', sade(top.brut), sade(top.sgkIsveren), sade(top.issizIsveren), sade(top.maliyet), sade(top.net)]);
    } else {
      var satir = yon === 'net'
        ? [['Net ücret (her ay)', tl(o.net)], ['Brüt ücret (Ocak)', tl(o.brut), true]]
        : [['Brüt ücret', tl(o.brut)], ['Net ücret (Ocak)', tl(o.net), true]];
      satir.push(['SGK + işsizlik işçi payı (Ocak)', tl(o.sgk + o.issiz)]);
      satir.push(['Gelir vergisi (istisna sonrası, Ocak)', tl(o.gv)]);
      satir.push(['Damga vergisi (istisna sonrası, Ocak)', tl(o.dv)]);
      satir.push([yon === 'net' ? 'Yıllık brüt toplamı' : 'Yıllık net toplamı', tl(yon === 'net' ? top.brut : top.net)]);
      satir.push(['İşveren maliyeti (Ocak)', tl(o.maliyet)]);
      yaz(satir, tahmin + (not || (yon === 'net' ? 'Net sabit kalır; vergi dilimi yükseldikçe brüt aylara göre artar.' : 'Brüt sabit kalır; kümülatif matrah vergi dilimini aşınca net düşer.')));
      tabloYaz(['Ay', 'Brüt', 'SGK + işsizlik', 'Gelir vergisi', 'Damga', 'Net', 'İşveren maliyeti'],
        y.aylar.map(function (a) { return [a.ay, sade(a.brut), sade(a.sgk + a.issiz), sade(a.gv), sade(a.dv), sade(a.net), sade(a.maliyet)]; }),
        ['Toplam', sade(top.brut), sade(top.sgk + top.issiz), sade(top.gv), sade(top.dv), sade(top.net), sade(top.maliyet)]);
    }
  }

  function gelirVergisi() {
    var t = tutarOku(alan('tutar').value);
    var yil = parseInt(alan('yil').value, 10);
    var gtur = secili('tur') || 'ucretDisi';
    if (isNaN(t) || t < 0) {
      yaz([], alan('tutar').value.trim() ? 'Matrahı 750.000,00 biçiminde yazın.' : 'Matrahı yazın, sonuç burada belirir.');
      if (tablo) tablo.hidden = true;
      return;
    }
    var g = B.gelirVergisi(Math.round(t * 100), yil, gtur);
    var marj = g.dilimler.filter(function (d) { return d.matrah > 0; }).pop();
    yaz([
      ['Vergi matrahı', tl(g.matrah)],
      ['Hesaplanan gelir vergisi', tl(g.vergi), true],
      ['Ortalama vergi oranı', '%' + g.ortalama.toFixed(2).replace('.', ',')],
      ['Son dilim (marjinal oran)', marj ? '%' + marj.oran : '-']
    ], (B.TARIFE[yil].tahmini ? 'Tahminî ' : '') + yil + ' tarifesi, ' + (gtur === 'ucret' ? 'ücret gelirleri' : 'ücret dışı gelirler') + ' · ' + B.TARIFE[yil].kaynak + '.');
    tabloYaz(['Dilim', 'Oran', 'Dilimdeki matrah', 'Dilimin vergisi'],
      g.dilimler.map(function (d) {
        var ad = d.ust === Infinity ? sade(d.alt) + ' TL üzeri' : (d.alt ? sade(d.alt) + ' – ' : '0 – ') + sade(d.ust) + ' TL';
        return [ad, '%' + d.oran, sade(d.matrah), sade(d.vergi)];
      }),
      ['Toplam', '', sade(g.matrah), sade(g.vergi)]);
  }

  function hesapla() { if (tur === 'gelir') gelirVergisi(); else bordro(); }

  /* ölçüm yalnız ziyaretçi bir alanı değiştirince (açılıştaki örnek hesap sayılmaz) */
  ['input', 'change'].forEach(function (o) { form.addEventListener(o, function () { kullanici = true; }, true); });
  form.addEventListener('input', hesapla);
  form.addEventListener('change', hesapla);
  form.addEventListener('submit', function (e) { e.preventDefault(); hesapla(); });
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
