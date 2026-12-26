/* Kıdem/ihbar, gecikme zammı, damga vergisi ve amortisman sayfalarının
   arayüzü (ek-hesap.js motoru + grafik.js). Sunucu yok, veri gönderilmez.
   Geçerli bir sonuç çıkınca document'a "mp:hesap" olayı gönderilir
   (cerez.js izin varsa Analytics'e "hesaplama_yapildi" olarak iletir). */
(function () {
  'use strict';
  var E = window.EkHesap, G = window.Grafik;
  var form = document.querySelector('[data-ek]');
  if (!E || !form) return;
  var tur = form.getAttribute('data-ek');
  var dokum = form.querySelector('[data-dokum]');
  var uyari = form.querySelector('[data-uyari]');
  var kopyala = form.querySelector('[data-kopyala]');
  var tablo = document.querySelector('[data-aylik]');
  var grafikKap = document.querySelector('[data-grafik]');
  var grafik1 = document.querySelector('[data-grafik="1"]');
  var grafik2 = document.querySelector('[data-grafik="2"]');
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
  function tlKisa(v) { return v.toLocaleString('tr-TR', { maximumFractionDigits: 0 }) + ' TL'; }
  function trTarih(s) { var p = s.split('-'); return p[2] + '.' + p[1] + '.' + p[0]; }
  function alan(ad) { return form.elements[ad]; }
  function secili(ad) { var e = form.querySelector('input[name="' + ad + '"]:checked'); return e ? e.value : ''; }
  function bugun() { var d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); }

  function yaz(satirlar, not) {
    dokum.innerHTML = '';
    sonMetin = '';
    satirlar.forEach(function (s) {
      var dt = document.createElement('dt'); dt.textContent = s[0];
      var dd = document.createElement('dd'); dd.textContent = s[1];
      if (String(s[1]).length > 22) dd.className = 'is-uzun';
      if (s[2]) { dt.className = 'is-ana'; dd.className = (dd.className + ' is-ana').trim(); }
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
  function gizle() {
    if (tablo) tablo.hidden = true;
    document.querySelectorAll('[data-grafik-kart]').forEach(function (k) { k.hidden = true; });
  }
  function goster() { document.querySelectorAll('[data-grafik-kart]').forEach(function (k) { k.hidden = false; }); }

  function tabloYaz(basliklar, satirlar, toplam) {
    if (!tablo) return;
    var t = document.createElement('table');
    t.className = 'aylik';
    var h = t.createTHead().insertRow();
    basliklar.forEach(function (b, i) { var th = document.createElement('th'); th.scope = 'col'; th.textContent = b; if (i) th.className = 'num'; h.appendChild(th); });
    var gov = t.createTBody();
    function satir(kap, r) {
      var tr = kap.insertRow();
      r.forEach(function (c, i) {
        var hc = document.createElement(i ? 'td' : 'th');
        if (i) { hc.className = 'num'; hc.setAttribute('data-e', basliklar[i]); } else hc.scope = 'row';
        hc.textContent = c;
        tr.appendChild(hc);
      });
    }
    satirlar.forEach(function (r) { satir(gov, r); });
    if (toplam) satir(t.createTFoot(), toplam);
    tablo.innerHTML = '';
    tablo.appendChild(t);
    tablo.hidden = false;
  }

  /* ---- Kıdem ve ihbar ---- */
  function kidem() {
    var giris = alan('giris').value, cikis = alan('cikis').value;
    var t = tutarOku(alan('tutar').value);
    if (!giris || !cikis) { yaz([], 'İşe giriş ve çıkış tarihini seçin.'); gizle(); return; }
    if (cikis < giris) { yaz([], 'Çıkış tarihi giriş tarihinden önce olamaz.'); gizle(); return; }
    if (isNaN(t) || t <= 0) { yaz([], alan('tutar').value.trim() ? 'Ücreti 45.000,00 biçiminde yazın.' : 'Giydirilmiş brüt ücreti yazın.'); gizle(); return; }
    var B = window.Bordro;
    var yil = +cikis.slice(0, 4);
    var vergiFn = B && B.TARIFE[yil] ? function (m, y) { return B.vergi(m, y, 'ucret'); } : null;
    var once = tutarOku(alan('onceki').value);
    var r = E.kidem({
      giris: giris, cikis: cikis, brutK: Math.round(t * 100), ihbar: alan('ihbar').checked,
      oncekiMatrahK: isNaN(once) ? 0 : Math.round(once * 100), vergiFn: vergiFn
    });
    var s = r.sure;
    var satirlar = [['Çalışma süresi', s.yil + ' yıl ' + s.ay + ' ay ' + s.gun + ' gün']];
    if (r.hakVar) {
      satirlar.push(['Hesaba esas ücret' + (r.tavanUygulandi ? ' (tavan)' : ''), tl(r.esasK)]);
      satirlar.push(['Brüt kıdem tazminatı', tl(r.kidemBrut)]);
      satirlar.push(['Damga vergisi (binde 7,59)', tl(r.kidemDamga)]);
      satirlar.push(['Net kıdem tazminatı', tl(r.kidemNet), true]);
    }
    if (alan('ihbar').checked) {
      satirlar.push(['İhbar süresi', r.ihbarHafta + ' hafta (' + r.ihbarHafta * 7 + ' gün)']);
      satirlar.push(['Brüt ihbar tazminatı', tl(r.ihbarBrut)]);
      satirlar.push(['Gelir vergisi + damga', tl(r.ihbarGv + r.ihbarDamga)]);
      satirlar.push(['Net ihbar tazminatı', tl(r.ihbarNet), true]);
    }
    if (r.hakVar && alan('ihbar').checked) satirlar.push(['Toplam net', tl(r.toplamNet), true]);
    var notlar = [];
    if (!r.hakVar) notlar.push('Kıdem tazminatı için en az 1 yıl çalışmış olmak gerekir.');
    if (r.tavanUygulandi) notlar.push('Ücret, ' + trTarih(cikis) + ' tarihindeki tavanı (' + tl(r.tavanK) + ') aşıyor; kıdem tavandan hesaplandı.');
    if (r.tavanTahmini) notlar.push('2027 tavanı henüz açıklanmadı; 2026 ikinci yarı tavanı kullanıldı.');
    if (alan('ihbar').checked && !vergiFn) notlar.push(yil + ' gelir vergisi tarifesi tanımlı değil; ihbar vergisi hesaplanmadı.');
    else if (alan('ihbar').checked && B.TARIFE[yil].tahmini) notlar.push(yil + ' gelir vergisi tarifesi tahminîdir.');
    yaz(satirlar, notlar.join(' '));
    if (!G) return;
    goster();
    var dilimler = [];
    if (r.hakVar) dilimler.push({ ad: 'Net kıdem', deger: r.kidemNet / 100, renk: G.RENK[0] });
    if (r.ihbarBrut) dilimler.push({ ad: 'Net ihbar', deger: r.ihbarNet / 100, renk: G.RENK[2] });
    dilimler.push({ ad: 'Gelir vergisi', deger: r.ihbarGv / 100, renk: G.RENK[3] });
    dilimler.push({ ad: 'Damga vergisi', deger: (r.kidemDamga + r.ihbarDamga) / 100, renk: G.RENK[4] });
    if (grafik1) G.halka(grafik1, { dilimler: dilimler, merkezUst: tlKisa(r.toplamNet / 100), merkezAlt: 'eline geçen', bicim: tlKisa, etiket: 'Tazminatın dağılımı' });
    /* yıllara göre birikim: her tam yıl için kıdem */
    if (grafik2) {
      var kat = [], deg = [];
      for (var y = 1; y <= Math.max(1, s.yil); y++) { kat.push(y + '. yıl'); deg.push(r.esasK * y / 100); }
      if (s.ay || s.gun) { kat.push('Çıkış'); deg.push(r.kidemBrut / 100); }
      G.cubuk(grafik2, { kategoriler: kat, seriler: [{ ad: 'Brüt kıdem', degerler: deg, renk: G.RENK[0] }], bicim: tlKisa, etiket: 'Kıdem tazminatının yıllara göre birikimi' });
    }
  }

  /* ---- Gecikme zammı ---- */
  function gecikme() {
    var t = tutarOku(alan('tutar').value), vade = alan('vade').value, odeme = alan('odeme').value;
    if (isNaN(t) || t <= 0) { yaz([], alan('tutar').value.trim() ? 'Tutarı 25.000,00 biçiminde yazın.' : 'Borç tutarını yazın.'); gizle(); return; }
    if (!vade || !odeme) { yaz([], 'Vade ve ödeme tarihini seçin.'); gizle(); return; }
    var r = E.gecikme(Math.round(t * 100), vade, odeme);
    if (r.hata === 'eski') { yaz([], 'Vade tarihi 19.10.2010\'dan önce; bu hesaplayıcı daha eski oranları içermiyor.'); gizle(); return; }
    if (r.hata) { yaz([], 'Tarihleri kontrol edin.'); gizle(); return; }
    var etiket = alan('tur') ? alan('tur').value : 'zam';
    var ad = etiket === 'faiz' ? 'Gecikme faizi' : 'Gecikme zammı';
    if (!r.toplamK) { yaz([['Gecikme süresi', '0 gün'], [ad, tl(0), true]], 'Ödeme vade günü ya da daha önce; ' + ad.toLowerCase() + ' doğmaz.'); gizle(); return; }
    yaz([
      ['Asıl borç', tl(Math.round(t * 100))],
      ['Gecikme süresi', r.ay + ' ay ' + r.gun + ' gün'],
      ['Uygulanan toplam oran', '%' + r.oranToplam.toLocaleString('tr-TR', { maximumFractionDigits: 3 })],
      [ad, tl(r.toplamK), true],
      ['Toplam ödenecek', tl(Math.round(t * 100) + r.toplamK), true]
    ], 'Oran değişen aylarda ve ay kesirlerinde gün hesabı yapılır (aylık oran ÷ 30). ' + ad + ' asıl borca uygulanır, zamma zam yürümez.');
    tabloYaz(['Dönem', 'Oran (aylık)', 'Ay', 'Gün', 'Tutar'],
      r.dilimler.map(function (d) { return [trTarih(d.bas) + ' – ' + trTarih(d.son), '%' + String(d.oran).replace('.', ','), String(d.ay), String(d.gun), sade(d.tutarK)]; }),
      ['Toplam', '', String(r.dilimler.reduce(function (a, d) { return a + d.ay; }, 0)), String(r.dilimler.reduce(function (a, d) { return a + d.gun; }, 0)), sade(r.toplamK)]);
    if (!G || !grafik1) return;
    goster();
    var ms = function (s) { return Date.parse(s + 'T00:00:00Z'); };
    var isaret = E.GECIKME_ORANLARI.filter(function (o) { return o.bas > vade && o.bas < odeme; })
      .map(function (o) { return { x: ms(o.bas), metin: '%' + String(o.oran).replace('.', ',') }; });
    G.cizgi(grafik1, {
      noktalar: r.seri.map(function (p) { return { x: ms(p.t), y: p.kumK / 100, etiket: trTarih(p.t) }; }),
      isaretler: isaret, bicim: tlKisa, etiket: ad + ' birikimi',
      xBicim: function (x) { return new Date(x).toLocaleDateString('tr-TR', { month: 'short', year: '2-digit', timeZone: 'UTC' }); }
    });
  }

  /* ---- Damga vergisi ---- */
  function damga() {
    var t = tutarOku(alan('tutar').value), kod = alan('tur').value;
    var nusha = parseInt(alan('nusha').value, 10) || 1;
    if (isNaN(t) || t <= 0) { yaz([], alan('tutar').value.trim() ? 'Tutarı 1.250.000,00 biçiminde yazın.' : 'Kâğıttaki tutarı yazın.'); gizle(); return; }
    var K = Math.round(t * 100), r = E.damga(K, kod, nusha);
    var satirlar = [
      ['Kâğıt türü', r.tur.ad],
      ['Oran', 'binde ' + String(r.tur.binde).replace('.', ',')],
      ['Nüsha başına', tl(r.nushaBasi)],
      ['Nüsha sayısı', String(r.nusha)],
      ['Ödenecek damga vergisi', tl(r.toplam), true]
    ];
    var not = 'Her nüsha ayrı kâğıt sayılır. KDV kâğıtta ayrıca gösterilmişse matraha girmez.';
    if (r.sinirlandi) not = 'Nüsha başına vergi 2026 üst sınırına (' + tl(E.DAMGA.ustSinirK) + ') indirildi. ' + not;
    yaz(satirlar, not);
    if (!G || !grafik1) return;
    goster();
    G.yatay(grafik1, {
      satirlar: E.DAMGA.nispi.map(function (k) { var x = E.damga(K, k.kod, nusha); return { ad: k.ad, deger: x.toplam / 100, vurgu: k.kod === kod }; })
        .sort(function (a, b) { return b.deger - a.deger; }),
      bicim: function (v) { return v.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL'; },
      etiket: 'Aynı tutar için kâğıt türüne göre damga vergisi'
    });
  }

  /* ---- Amortisman ---- */
  function amortisman() {
    var t = tutarOku(alan('tutar').value), omur = parseInt(alan('omur').value, 10);
    var yil = parseInt(alan('yil').value, 10), yontem = secili('yontem') || 'normal';
    var binek = alan('binek').checked, ay = parseInt(alan('ay').value, 10) || 1;
    var ayKap = form.querySelector('[data-ay-alan]');
    if (ayKap) ayKap.hidden = !binek;
    if (isNaN(t) || t <= 0) { yaz([], alan('tutar').value.trim() ? 'Maliyeti 850.000,00 biçiminde yazın.' : 'Maliyet bedelini yazın.'); gizle(); return; }
    if (!(omur >= 1 && omur <= 50)) { yaz([], 'Faydalı ömrü 1 ile 50 yıl arasında yazın.'); gizle(); return; }
    var r = E.amortisman({ maliyetK: Math.round(t * 100), omur: omur, yontem: yontem, yil: yil, binek: binek, ay: ay });
    var oranMetin = '%' + (r.oran * 100).toLocaleString('tr-TR', { maximumFractionDigits: 2 });
    yaz([
      ['Yöntem', yontem === 'azalan' ? 'Azalan bakiyeler' : 'Normal (eşit)'],
      ['Amortisman oranı', oranMetin],
      ['İlk yıl (' + r.satirlar[0].yil + ')', tl(r.satirlar[0].pay), true],
      ['Son yıl (' + r.satirlar[r.satirlar.length - 1].yil + ')', tl(r.satirlar[r.satirlar.length - 1].pay)],
      ['Toplam', tl(Math.round(t * 100))]
    ], (binek ? 'Binek otomobilde ilk yıl ' + (13 - ay) + '/12 oranında (kıst) ayrıldı; kalan ' + tl(r.ertelenen) + ' son yıla eklendi. ' : '') +
      (yontem === 'azalan' ? 'Azalan bakiyelerde oran normal oranın iki katıdır, %50\'yi geçemez; son yıl kalan değerin tamamı ayrılır.' : 'Oran, faydalı ömrün tersidir (1 / ' + omur + ').'));
    tabloYaz(['Yıl', 'Amortisman', 'Birikmiş amortisman', 'Net defter değeri'],
      r.satirlar.map(function (x) { return [String(x.yil), sade(x.pay), sade(x.birikmis), sade(x.kalan)]; }),
      ['Toplam', sade(Math.round(t * 100)), '', '']);
    if (!G || !grafik1) return;
    goster();
    G.cubuk(grafik1, {
      kategoriler: r.satirlar.map(function (x) { return String(x.yil); }),
      seriler: [{ ad: 'Yıllık amortisman', degerler: r.satirlar.map(function (x) { return x.pay / 100; }), renk: G.RENK[0] }],
      cizgi: { ad: 'Net defter değeri', degerler: r.satirlar.map(function (x) { return x.kalan / 100; }), renk: G.RENK[3] },
      bicim: tlKisa, etiket: 'Yıllara göre amortisman ve net defter değeri', lejant: true
    });
  }

  var IS = { kidem: kidem, gecikme: gecikme, damga: damga, amortisman: amortisman };
  function hesapla() { IS[tur](); }

  /* varsayılan tarihler: boşsa bugün */
  ['cikis', 'odeme'].forEach(function (a) { if (alan(a) && !alan(a).value) alan(a).value = bugun(); });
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
