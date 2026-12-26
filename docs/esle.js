/* Oynanabilir demo: ziyaretçi yedi örnek faturayı muavin kayıtlarıyla kendisi eşler,
   deftere hiç işlenmemiş olanı bulur; isterse aynı işi programa yaptırır.
   Sunucu yok, veri gönderilmez. Satır içi betik yok (CSP). Sesler canli-ses.js'te. */
(function () {
  'use strict';
  var kok = document.querySelector('[data-eo]');
  if (!kok) return;
  var bul = function (s) { return kok.querySelector(s); };
  var hepsi = function (s) { return Array.prototype.slice.call(kok.querySelectorAll(s)); };
  var sakin = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* no: belge numarasının son dört hanesi. Tutarlar kuruş değil, TL. */
  var ON = 'GFE20260000';
  var FATURA = [
    { no: '0004', tarih: '08.07.2026', alici: 'Akın Lokanta', matrah: 2400, kdv: 480 },
    { no: '0001', tarih: '05.07.2026', alici: 'Yıldız Market', matrah: 1000, kdv: 200 },
    { no: '0003', tarih: '11.07.2026', alici: 'Ege Kafe', matrah: 500, kdv: 50 },
    { no: '9003', tarih: '17.07.2026', alici: 'Kıyı Büfe', matrah: 1000, kdv: 200 },
    { no: '0009', tarih: '19.07.2026', alici: 'Çınar Pastanesi', matrah: 1000, kdv: 200 },
    { no: '0007', tarih: '21.07.2026', alici: 'Liman Restoran', matrah: 2400, kdv: 480 },
    { no: '0006', tarih: '14.07.2026', alici: 'Mavi Otel', matrah: 3750, kdv: 750 }
  ];
  var KAYIT = [
    { no: '0006', tarih: '14.07.2026', matrah: 3750, kdv: 750 },
    { no: '0001', tarih: '05.07.2026', matrah: 1000, kdv: 200 },
    { no: '0009', tarih: '19.07.2026', matrah: 1000, kdv: 200 },
    { no: '0003', tarih: '11.07.2026', matrah: 500, kdv: 100 },
    { no: '0007', tarih: '21.07.2026', matrah: 2400, kdv: 480 },
    { no: '0004', tarih: '08.07.2026', matrah: 2400, kdv: 480 },
    { no: '0007', tarih: '21.07.2026', matrah: 2400, kdv: 480 }
  ];
  var FATURA_MK = 60;    /* mükellef başına aylık satış faturası (demo.js ile aynı varsayım) */
  var PROG_DK_100 = 1;   /* programda 100 kayıt ≈ 1 dakika (demo.js, kdv.html) */
  var ELLE_SN = 30;      /* oynanmadan programa bırakılırsa kayıt başına elle süre (demo.js) */

  var deste = bul('[data-eo-deste]'), kart = bul('[data-eo-kart]'), mesaj = bul('[data-eo-mesaj]');
  var duyuru = bul('[data-eo-duyuru]'), liste = bul('[data-eo-liste]'), yok = bul('[data-eo-yok]');
  var sonuc = bul('[data-eo-sonuc]');
  var sira = -1, yanlis = 0, buYanlis = 0, oynuyor = false, otomatik = false, elleSn = ELLE_SN, mukellef = 40;
  var gecen = 0, sonAn = 0, saat = 0, bekleyen = [];

  var ses = function (ad, i) { document.dispatchEvent(new CustomEvent('sahne-ses', { detail: { ad: ad, i: i || 0 } })); };
  var olay = function (ad, ek) { if (window.mpOlay) window.mpOlay(ad, ek || {}); };
  var para = function (n) { return n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var sonra = function (f, ms) { bekleyen.push(setTimeout(f, ms)); };
  var yaz = function (s, t) { bul(s).textContent = t; };
  var sure = function (dk) {
    if (dk < 90) return Math.max(1, Math.round(dk)) + ' dakika';
    var s = dk / 60;
    return s.toLocaleString('tr-TR', { maximumFractionDigits: s < 10 ? 1 : 0 }) + ' saat';
  };
  var soyle = function (t, tur) {
    mesaj.textContent = t;
    mesaj.className = 'eo__mesaj' + (tur ? ' eo__mesaj--' + tur : '');
  };

  /* ---------- defter ---------- */
  function hucre(sinif, metin) {
    var s = document.createElement('span');
    s.className = sinif; s.textContent = metin;
    return s;
  }
  function belge(no) {
    var s = hucre('eo-no', ON), b = document.createElement('b');
    b.textContent = no; s.appendChild(b);
    return s;
  }
  var satirlar = KAYIT.map(function (k) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'eo-sat';
    b.appendChild(hucre('eo-tarih', k.tarih));
    b.appendChild(belge(k.no));
    b.appendChild(hucre('eo-tutar', para(k.matrah)));
    b.appendChild(hucre('eo-tutar eo-kdv', para(k.kdv)));
    b.appendChild(hucre('eo-durum', ''));
    b.addEventListener('click', function () { cevap(b); });
    b._kayit = k;
    liste.insertBefore(b, yok);
    return b;
  });
  yok.addEventListener('click', function () { cevap(yok); });

  function isaretle(el, durum, tur) {
    el.classList.add('is-tamam', 'is-' + tur);
    el.setAttribute('aria-disabled', 'true');
    el.querySelector('.eo-durum').textContent = durum;
  }
  function satiri(no) { return satirlar.filter(function (s) { return s._kayit.no === no; }); }

  /* ---------- kurallar: bir fatura hangi satıra, hangi durumla oturur ---------- */
  function yerlestir(f, secilen) {
    var s = satiri(f.no);
    if (!s.length) {
      isaretle(yok, 'Muavinde yok', 'yok');
      yok.querySelector('.eo-tarih').textContent = f.tarih;
      yok.querySelector('.eo-no').replaceWith(belge(f.no));
      yok.querySelector('.eo-tutar').textContent = para(f.matrah);
      yok.querySelector('.eo-kdv').textContent = para(f.kdv);
      return ['Buldunuz! Bu fatura deftere hiç işlenmemiş.', 'yok', 'uyari'];
    }
    var el = secilen || s[0], k = el._kayit;
    if (k.kdv !== f.kdv) {
      isaretle(el, 'Tutar farkı', 'fark');
      return ['Belge no tuttu, KDV tutmadı: faturada ' + para(f.kdv) + ', defterde ' + para(k.kdv) + '.', 'fark', 'uyari'];
    }
    isaretle(el, 'Eşleşti', 'ok');
    if (s.length > 1) {
      s.forEach(function (x) { if (x !== el) isaretle(x, 'Mükerrer', 'fark'); });
      return ['Eşleşti, ama aynı fatura deftere iki kez işlenmiş.', 'fark', 'uyari'];
    }
    return ['Eşleşti.', 'ok', 'esles'];
  }

  function cevap(el) {
    if (!oynuyor || el.getAttribute('aria-disabled') === 'true') return;
    var f = FATURA[sira], s = satiri(f.no), dogru = el === yok ? !s.length : el._kayit.no === f.no;
    if (!dogru) {
      yanlis++; buYanlis++;
      ses('tikla');
      if (!sakin && el.animate) el.animate([{ transform: 'none' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], { duration: 240, easing: 'ease-out' });
      if (el === yok) soyle('Bu faturanın kaydı defterde var. Son dört haneye bakın: ' + f.no + '.', 'yanlis');
      else if (el._kayit.matrah === f.matrah) soyle('Tutar aynı ama belge no farklı: ' + el._kayit.no + ' ile ' + f.no + '.', 'yanlis');
      else soyle('Belge no tutmuyor: ' + el._kayit.no + ' ile ' + f.no + '.', 'yanlis');
      if (buYanlis >= 2) (s[0] || yok).classList.add('is-ipucu');
      return;
    }
    uc(el);
    var m = yerlestir(f, el === yok ? null : el);
    soyle(m[0], m[1]);
    ses(m[2], sira);
    siradaki();
  }

  /* kart, eşleştiği satıra gidip oturur */
  function uc(hedef) {
    if (sakin || !kart.animate) return;
    var a = kart.getBoundingClientRect(), b = hedef.getBoundingClientRect(), k = kart.cloneNode(true);
    k.className += ' eo-kart--ucan';
    k.setAttribute('aria-hidden', 'true');
    k.style.cssText = 'left:' + a.left + 'px;top:' + a.top + 'px;width:' + a.width + 'px;height:' + a.height + 'px';
    kok.appendChild(k);
    k.animate([
      { transform: 'none', opacity: 1 },
      { opacity: 0.9, offset: 0.7 },
      { transform: 'translate(' + (b.left - a.left) + 'px,' + (b.top - a.top) + 'px) scale(' + b.width / a.width + ',' + b.height / a.height + ')', opacity: 0 }
    ], { duration: 420, easing: 'cubic-bezier(0.33, 1, 0.68, 1)' });
    setTimeout(function () { k.remove(); }, 420);
  }

  /* ---------- sıra ve süre ---------- */
  function kartiYaz(f) {
    yaz('[data-eo-alici]', f.alici);
    kart.querySelector('.eo-no').replaceWith(belge(f.no));
    yaz('[data-eo-tarih]', f.tarih);
    yaz('[data-eo-matrah]', para(f.matrah));
    yaz('[data-eo-kdv]', para(f.kdv));
  }
  function siradaki() {
    buYanlis = 0;
    hepsi('.is-ipucu').forEach(function (x) { x.classList.remove('is-ipucu'); });
    sira++;
    if (sira >= FATURA.length) return bitir();
    var f = FATURA[sira];
    kartiYaz(f);
    yaz('[data-eo-sayac]', 'Fatura ' + (sira + 1) + ' / ' + FATURA.length);
    deste.style.setProperty('--kalan', FATURA.length - sira - 1);
    duyuru.textContent = 'Fatura ' + (sira + 1) + ': ' + f.alici + ', belge no ' + ON + f.no + ', matrah ' + para(f.matrah) + ', KDV ' + para(f.kdv) + '.';
    if (!sakin && kart.animate) kart.animate([{ transform: 'translateY(10px) rotate(1.6deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, delay: sira ? 120 : 0, fill: 'backwards', easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  }
  /* sekme arka plandayken süre işlemez */
  function vur() {
    var an = Date.now();
    if (!document.hidden) gecen += Math.min(1000, an - sonAn);
    sonAn = an;
    var sn = Math.floor(gecen / 1000);
    yaz('[data-eo-saat]', Math.floor(sn / 60) + ':' + ('0' + sn % 60).slice(-2));
  }
  function sifirla() {
    clearInterval(saat); bekleyen.forEach(clearTimeout); bekleyen = [];
    sira = -1; yanlis = 0; gecen = 0; oynuyor = false;
    satirlar.concat(yok).forEach(function (s) {
      s.classList.remove('is-tamam', 'is-ok', 'is-fark', 'is-yok', 'is-ipucu', 'is-hedef');
      s.removeAttribute('aria-disabled');
      s.querySelector('.eo-durum').textContent = '';
    });
    yok.querySelector('.eo-tarih').textContent = '';
    yok.querySelector('.eo-no').replaceWith(hucre('eo-no', 'Bu fatura defterde yok'));
    yok.querySelector('.eo-tutar').textContent = '';
    yok.querySelector('.eo-kdv').textContent = '';
    sonuc.hidden = true;
    deste.hidden = false;
    soyle('');
    yaz('[data-eo-saat]', '0:00');
  }
  function kaydir(el) {
    var r = el.getBoundingClientRect();
    if (r.top >= 60 && r.bottom <= window.innerHeight && window.innerWidth >= 768) return;
    el.scrollIntoView({ block: window.innerWidth < 768 ? 'start' : 'nearest', behavior: sakin ? 'auto' : 'smooth' });
  }

  function basla(e) {
    sifirla();
    otomatik = false; oynuyor = true;
    kok.classList.remove('is-bekliyor', 'is-program', 'is-bitti');
    kok.classList.add('is-oyunda');
    sonAn = Date.now();
    saat = setInterval(vur, 250);
    ses('kagit');
    siradaki();
    soyle('Belge numarası aynı olan kayda ' + (window.innerWidth < 768 ? 'dokunun.' : 'tıklayın ya da faturayı üstüne sürükleyin.'));
    kaydir(deste);
    if (e && e.detail === 0) satirlar[0].focus({ preventScroll: true }); /* klavyeyle başladıysa */
    olay('demo_oyna', { adim: 'basla' });
  }

  /* ---------- aynı işi program yapar ---------- */
  function program() {
    sifirla();
    otomatik = true;
    kok.classList.remove('is-bekliyor', 'is-bitti');
    kok.classList.add('is-oyunda', 'is-program');
    ses('tara');
    kaydir(deste);
    soyle('Program belge numarasıyla eşliyor…');
    var ara = sakin ? 0 : 230;
    FATURA.forEach(function (f, i) {
      sonra(function () {
        kartiYaz(f);
        yaz('[data-eo-sayac]', 'Fatura ' + (i + 1) + ' / ' + FATURA.length);
        deste.style.setProperty('--kalan', FATURA.length - i - 1);
        yerlestir(f);
        ses('esles', i);
      }, ara * (i + 1));
    });
    sonra(bitir, ara * (FATURA.length + 2));
    olay('demo_oyna', { adim: 'program' });
  }

  /* ---------- sonuç ---------- */
  function karsilastir() {
    var kayit = mukellef * FATURA_MK, elle = kayit * elleSn / 60, prog = kayit / 100 * PROG_DK_100;
    yaz('[data-eo-elle]', sure(elle));
    yaz('[data-eo-prog]', sure(prog));
    var enCok = Math.max(elle, prog);
    bul('[data-eo-cubuk-elle]').style.transform = 'scaleX(' + elle / enCok + ')';
    bul('[data-eo-cubuk-prog]').style.transform = 'scaleX(' + Math.max(0.012, prog / enCok) + ')';
    yaz('[data-eo-kayit]', kayit.toLocaleString('tr-TR'));
  }
  function bitir() {
    clearInterval(saat);
    if (oynuyor) { vur(); elleSn = Math.max(1, gecen / 1000 / FATURA.length); }
    var oynadi = oynuyor;
    oynuyor = false;
    sonra(function () {
      kok.classList.remove('is-oyunda', 'is-program');
      kok.classList.add('is-bitti');
      deste.hidden = true;
      sonuc.hidden = false;
      yaz('[data-eo-baslik]', oynadi ? 'Eksik faturayı buldunuz.' : 'Program eksik faturayı buldu.');
      yaz('[data-eo-ozet]', oynadi
        ? 'Yedi fatura ' + Math.max(1, Math.round(gecen / 1000)) + ' saniye sürdü' + (yanlis ? ', ' + yanlis + ' kez yanlış kayda gittiniz.' : ', hiç yanılmadınız.')
        : 'Eksik fatura, tutar farkı ve mükerrer kayıt tek geçişte listelendi.');
      yaz('[data-eo-kim]', elleSn === ELLE_SN ? 'Elle' : 'Sizin hızınızla');
      yaz('[data-eo-varsayim]', 'Mükellef başına ayda ' + FATURA_MK + ' fatura' + (elleSn === ELLE_SN ? ', elle kayıt başına ' + ELLE_SN + ' saniye' : '') + ', programda 100 kayıt yaklaşık 1 dakika varsayıldı.');
      bul('[data-eo-program-son]').hidden = !oynadi;
      karsilastir();
      sonuc.classList.remove('is-gel'); void sonuc.offsetWidth; sonuc.classList.add('is-gel');
      ses('bitti');
      kaydir(sonuc);
      sonuc.focus({ preventScroll: true });
      if (oynadi) olay('demo_oyna', { adim: 'bitti', saniye: Math.round(gecen / 1000), yanlis: yanlis });
    }, sakin ? 0 : 900);
  }

  hepsi('[data-eo-basla]').forEach(function (b) { b.addEventListener('click', basla); });
  hepsi('[data-eo-program]').forEach(function (b) { b.addEventListener('click', program); });
  hepsi('[data-eo-mk]').forEach(function (b) {
    b.addEventListener('click', function () {
      mukellef = +b.getAttribute('data-eo-mk');
      hepsi('[data-eo-mk]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      ses('tikla');
      karsilastir();
    });
  });

  /* ---------- fareyle sürükleme (telefonda kaydırmayı bozmasın diye yalnız fare) ---------- */
  var tut = null;
  var altindaki = function (e) {
    var el = document.elementFromPoint(e.clientX, e.clientY);
    el = el && el.closest('.eo-sat');
    return el && kok.contains(el) && el.getAttribute('aria-disabled') !== 'true' ? el : null;
  };
  var birak = function () {
    if (!tut) return;
    if (tut.hedef) tut.hedef.classList.remove('is-hedef');
    kart.classList.remove('is-tutuldu');
    kart.style.transform = '';
    tut = null;
  };
  kart.addEventListener('pointerdown', function (e) {
    if (!oynuyor || e.pointerType !== 'mouse' || e.button) return;
    e.preventDefault();
    tut = { x: e.clientX, y: e.clientY, hedef: null };
    kart.setPointerCapture(e.pointerId);
    kart.classList.add('is-tutuldu');
    ses('kagit');
  });
  kart.addEventListener('pointermove', function (e) {
    if (!tut) return;
    kart.style.transform = 'translate(' + (e.clientX - tut.x) + 'px,' + (e.clientY - tut.y) + 'px) rotate(-1.5deg)';
    var h = altindaki(e);
    if (h === tut.hedef) return;
    if (tut.hedef) tut.hedef.classList.remove('is-hedef');
    if (h) h.classList.add('is-hedef');
    tut.hedef = h;
  });
  kart.addEventListener('pointerup', function () {
    var h = tut && tut.hedef;
    if (h) cevap(h);
    birak();
  });
  kart.addEventListener('pointercancel', birak);
})();
