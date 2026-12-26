/* KDV Çapraz Kontrol — sayfa davranışı
   GSAP + ScrollTrigger: hareket katmanı · three.js: çapraz kontrol sahnesi (scene.js)
   prefers-reduced-motion: içerik hep görünür, yalnız yolculuk kalkar. */
(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.add('js');

  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* telefonda giriş animasyonu yok: içerik hep görünür, kaydırınca boş ekran kalmaz */
  var dar = window.matchMedia('(max-width: 767px)').matches;

  /* ---------- girişler: bölüm parçaları sırayla yükselir ---------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
  if (calm || dar || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        el.classList.add('is-in');
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px 30% 0px', threshold: 0 });
    revealEls.forEach(function (el) { io.observe(el); });
  }

  /* ---------- çıktılar: isim seçince sayfa değişir (200ms) ---------- */
  var names = Array.prototype.slice.call(document.querySelectorAll('.showcase__names button'));
  var panes = Array.prototype.slice.call(document.querySelectorAll('.showcase__pane'));
  names.forEach(function (btn) {
    btn.addEventListener('click', function () {
      names.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      panes.forEach(function (p) {
        p.classList.toggle('is-on', p.id === btn.getAttribute('data-target'));
      });
    });
  });

  /* ---------- iletişim alanı: doğrulama + e-posta taslağı (sunucu yok) ---------- */
  /* ---------- ana sayfa: lisans senaryosu (pencere canlı gösterim) ---------- */
  var launch = document.querySelector('[data-senaryo]');
  if (launch) {
    var senBtns = Array.prototype.slice.call(launch.querySelectorAll('.senaryo button'));
    senBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        launch.setAttribute('data-senaryo', btn.getAttribute('data-sen'));
        senBtns.forEach(function (b) {
          b.setAttribute('aria-pressed', String(b === btn));
        });
      });
    });
  }

  var form = document.querySelector('.contact__form');
  if (form) {
    var eposta = document.getElementById('eposta');
    var formErr = form.querySelector('.contact__error');
    var epostaGecerli = function (v) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
    };
    var hataGoster = function (mesaj) {
      if (!formErr) return;
      formErr.textContent = mesaj;
      formErr.hidden = false;
      if (eposta) {
        eposta.setAttribute('aria-invalid', 'true');
        eposta.focus();
      }
    };
    var hatayiTemizle = function () {
      if (!formErr) return;
      formErr.hidden = true;
      if (eposta) eposta.removeAttribute('aria-invalid');
    };
    if (eposta) {
      eposta.addEventListener('input', function () {
        if (epostaGecerli(eposta.value.trim())) hatayiTemizle();
      });
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = eposta ? eposta.value.trim() : '';
      var ingilizce = (document.documentElement.lang || 'tr').slice(0, 2) === 'en';
      if (!v) {
        hataGoster(ingilizce ? 'Please enter your email address.' : 'Lütfen e-posta adresinizi yazın.');
        return;
      }
      if (!epostaGecerli(v)) {
        hataGoster(ingilizce
          ? 'Enter a valid email address (example: name@site.com).'
          : 'Geçerli bir e-posta adresi yazın (örnek: ad@site.com).');
        return;
      }
      hatayiTemizle();
      var subject = form.getAttribute('data-subject') || '';
      var href = 'mailto:info@muhasebepaketi.com.tr';
      href += '?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(v + '\n\n(' + (eposta ? eposta.name : '') + ')');
      window.location.href = href;
    });
  }

  /* ---------- hareket katmanı (GSAP) ---------- */
  /* GSAP (46 KB) yalnız kullanılacağı yerde iner: telefonda ve hareket azaltılmışsa hiç istenmez */
  if (calm || dar) return;
  var vendor = document.currentScript.src.replace(/app\.js.*$/, 'vendor/');
  function yukle(ad, bitince) {
    var s = document.createElement('script');
    s.src = vendor + ad;
    s.onload = bitince;
    document.head.appendChild(s);
  }
  yukle('gsap.min.js', function () { yukle('ScrollTrigger.min.js', hareket); });

  function hareket() {
  var gsap = window.gsap;
  var ST = window.ScrollTrigger;
  if (ST) gsap.registerPlugin(ST);

  function rise(trigger, items, vars) {
    if (!ST || !items.length) return;
    vars = vars || {};
    /* dokunmatik/ince ekranda kaydırma sırasında geçici örtüşme olmasın */
    var y = vars.y === undefined ? 18 : vars.y;
    if (window.matchMedia('(max-width: 767px), (hover: none)').matches) y = Math.min(y, 10);
    gsap.from(items, {
      opacity: 0,
      y: y,
      duration: vars.duration || 0.55,
      ease: 'power2.out',
      stagger: vars.stagger === undefined ? 0.06 : vars.stagger,
      scrollTrigger: { trigger: trigger, start: vars.start || 'top 82%', once: true }
    });
  }

  /* 1 · imza: hero fragmanı kaydırmayla sürüklenir (scrub) */
  var heroFrag = document.querySelector('.hero__fragment');
  if (heroFrag && ST) {
    gsap.to(heroFrag, {
      y: -46,
      ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.6 }
    });
  }

  /* 2 · hero tablo satırları okuma sırasıyla yerleşir (yalnız KDV sayfalarında
       fragman var; boş seçici GSAP uyarısı üretmesin diye hedef denetlenir) */
  var heroRows = gsap.utils.toArray('.hero__fragment tbody tr');
  if (heroRows.length) {
    gsap.from(heroRows, {
      opacity: 0, x: -14, duration: 0.5, ease: 'power2.out', stagger: 0.06, delay: 0.35
    });
  }

  /* 3 · karşılaştırma tablosu satırları */
  rise('.compare__rows', gsap.utils.toArray('.compare__row'), { y: 18, duration: 0.55, stagger: 0.06, start: 'top 80%' });

  /* 4 · kanıt satırı ögeleri */
  rise('.proof', gsap.utils.toArray('.proof li'), { y: 12, duration: 0.5, stagger: 0.07, start: 'top 85%' });

  /* 5 · lisans kartları yan yana oturur (ROUND 7: stagger sıkılaştı) */
  rise('.plans', gsap.utils.toArray('.plan'), { y: 26, duration: 0.7, stagger: 0.08 });

  /* 6 · SSS satırları sırayla açılır */
  rise('.faq__list', gsap.utils.toArray('.faq__list details'), { y: 16, duration: 0.5, stagger: 0.05 });

  /* 7 · iletişim satırları */
  rise('.contact__rows', gsap.utils.toArray('.contact__rows div'), { y: 12, duration: 0.45, stagger: 0.08 });

  /* 8 · kapanış bandı: başlık ve yan sütun birlikte yükselir */
  rise('.cta', gsap.utils.toArray('.cta h2, .cta__side > *'), { y: 22, duration: 0.65, stagger: 0.09 });

  /* 9 · çalışma adımları: isim seçiciler */
  rise('.showcase__grid', gsap.utils.toArray('.showcase__names button'), { y: 14, duration: 0.5, stagger: 0.06 });

  /* 10 · footer satırı */
  if (ST) {
    gsap.from('.foot > *', {
      opacity: 0, y: 12, duration: 0.5, ease: 'power2.out', stagger: 0.07,
      scrollTrigger: { trigger: '.foot', start: 'top 96%', once: true }
    });
  }

  /* 11 · ROUND 7: fiyat rakamına METİN/GÖRÜNÜRLÜK animasyonu UYGULANMAZ.
     İki deneme de geri alındı: (a) sıfırdan sayan sayaç 1,1 saniye boyunca
     12.900 yerine 12.405 gibi ara değer gösteriyordu; (b) kırpma maskesi
     animasyon ortasında yarı kırpık fiyat bırakıyordu ("6.900" %75 gizli).
     Bir ziyaretçi, arama motoru ya da örnek ekran görüntüsü yanlış/okunmaz
     fiyat görebilir — kabul edilemez. Fiyat kaynakta ne yazıyorsa her an
     odur; hareketi taşıyan üst kapsayıcı (.plan) zaten rise() ile yükseliyor.
     prefers-reduced-motion yukarıdaki erken dönüşte kalır. */
  }
})();

  /* ---------- cerez bilgi notu (cerez yok; yalniz bilgi) ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    var cerezNotu = document.getElementById('cerez-notu');
    if (!cerezNotu) return;
    var ANAHTAR = 'kdv-cerez-notu-kapandi';
    var kapandi = false;
    try { kapandi = localStorage.getItem(ANAHTAR) === '1'; } catch (err) {}
    if (!kapandi) {
      /* ilk ekrandan sonra gorunur: fold'da icerige cakismasin */
      cerezNotu.hidden = true;
      var goster = function () {
        if (window.scrollY > window.innerHeight * 0.6) {
          cerezNotu.hidden = false;
          window.removeEventListener('scroll', goster);
        }
      };
      goster();
      window.addEventListener('scroll', goster, { passive: true });
    }
    var kapatBtn = cerezNotu.querySelector('[data-cerez-kapat]');
    if (kapatBtn) {
      kapatBtn.addEventListener('click', function () {
        cerezNotu.hidden = true;
        try { localStorage.setItem(ANAHTAR, '1'); } catch (err) {}
      });
    }
  });

/* ana sayfa: pencere menüleri arasında gezinme + örnek hesaplayıcı (sunucu yok) */
(function () {
  var kabuk = document.querySelector('.kabuk--yan');
  if (!kabuk) return;
  var items = Array.prototype.slice.call(kabuk.querySelectorAll('.kabuk__navit'));
  var panes = Array.prototype.slice.call(kabuk.querySelectorAll('.kabuk__pane'));
  items.forEach(function (it) {
    it.addEventListener('click', function () {
      var k = it.getAttribute('data-sayfa');
      items.forEach(function (o) {
        var on = o === it;
        o.classList.toggle('is-on', on);
        o.setAttribute('aria-selected', String(on));
      });
      panes.forEach(function (p) { p.hidden = p.getAttribute('data-pane') !== k; });
    });
  });
  var calc = kabuk.querySelector('[data-calc]');
  if (calc) {
    var tutar = calc.querySelector('[data-calc-tutar]');
    var oran = calc.querySelector('[data-calc-oran]');
    var kdv = calc.querySelector('[data-calc-kdv]');
    var top = calc.querySelector('[data-calc-top]');
    var fmt = function (n) { return n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
    var oku = function (s) {
      s = String(s).trim().replace(/\s/g, '');
      if (/^\d{1,3}(\.\d{3})*(,\d+)?$/.test(s)) return parseFloat(s.replace(/\./g, '').replace(',', '.'));
      if (/^\d+(,\d+)?$/.test(s)) return parseFloat(s.replace(',', '.'));
      return NaN;
    };
    var hesapla = function () {
      var t = oku(tutar.value);
      if (isNaN(t)) { kdv.textContent = '—'; top.textContent = '—'; return; }
      var k = Math.round(t * Number(oran.value)) / 100;
      kdv.textContent = fmt(k);
      top.textContent = fmt(t + k);
    };
    tutar.addEventListener('input', hesapla);
    oran.addEventListener('change', hesapla);
    hesapla();
  }
})();

/* ana sayfa: ekranda görünmeyen sürekli animasyonları durdur (boşta işlemci yemesin) */
(function () {
  if (!('IntersectionObserver' in window)) return;
  var hedefler = document.querySelectorAll('.h-hero, .h-art--radar');
  if (!hedefler.length) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { e.target.classList.toggle('is-durgun', !e.isIntersecting); });
  });
  Array.prototype.forEach.call(hedefler, function (el) { io.observe(el); });
})();

/* ana sayfa penceresi: uygulamadaki gibi saate göre selam, uzun tarih, kalan gün */
(function () {
  var k = document.querySelector('.kabuk--vitrin');
  if (!k) return;
  var en = (document.documentElement.lang || '').indexOf('en') === 0;
  var an = new Date();
  var s = an.getHours();
  var selam = en
    ? (s >= 5 && s < 12 ? 'Good morning' : s < 18 && s >= 12 ? 'Good afternoon' : s >= 18 && s < 23 ? 'Good evening' : 'Good night')
    : (s >= 5 && s < 12 ? 'Günaydın' : s < 18 && s >= 12 ? 'İyi günler' : s >= 18 && s < 23 ? 'İyi akşamlar' : 'İyi geceler');
  var el = k.querySelector('[data-selam]');
  if (el) el.textContent = selam;
  var t = k.querySelector('[data-tarih]');
  if (t) {
    var G = en ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
               : ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
    var A = en ? ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
               : ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
    t.textContent = G[an.getDay()] + ', ' + an.getDate() + ' ' + A[an.getMonth()] + ' ' + an.getFullYear();
  }
  var kal = k.querySelector('[data-kalan]');
  if (kal) {
    var p = kal.getAttribute('data-kalan').split('-');
    var bit = new Date(+p[0], +p[1] - 1, +p[2]);
    var gun = Math.ceil((bit - new Date(an.getFullYear(), an.getMonth(), an.getDate())) / 864e5);
    var tarih = p[2] + '.' + p[1] + '.' + p[0];
    if (gun > 0) kal.textContent = (en ? gun + ' days left · ' : gun + ' gün kaldı · ') + tarih;
  }
})();
