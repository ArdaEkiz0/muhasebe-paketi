/* Canlı sahnelerin sesleri. Ses dosyası yok: her ses tarayıcıda (Web Audio) üretilir.
   Açık başlar (Arda'nın kararı). Tarayıcı izin vermezse sayfadaki ilk tıklama, dokunuş ya da
   tuşla başlar. Sağ alttaki düğme kapatır, tercih bu tarayıcıda saklanır.
   canli.js ve aşağıdaki animationstart dinleyicisi 'sahne-ses' olayı yayar, çalan yer tektir. */
(function (kok, kur) {
  if (typeof module === 'object' && module.exports) module.exports = kur().SESLER;
  else kur().baslat();
})(this, function () {
  'use strict';

  /* ---------- ses kutusu: her biri (ctx, çıkış, başlangıç anı, sıra) alır ---------- */
  function nota(c, cikis, t, frek, sure, guc, tur, sonFrek) {
    var o = c.createOscillator(), g = c.createGain();
    o.type = tur || 'sine';
    o.frequency.setValueAtTime(frek, t);
    if (sonFrek) o.frequency.exponentialRampToValueAtTime(sonFrek, t + sure);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(guc, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
    o.connect(g); g.connect(cikis);
    o.start(t); o.stop(t + sure + 0.02);
  }
  var hisirti = null;
  function gurultu(c, cikis, t, sure, guc, f1, f2, q, giris) {
    if (!hisirti || hisirti.sampleRate !== c.sampleRate) {
      hisirti = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
      var d = hisirti.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    var s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain();
    s.buffer = hisirti;
    b.type = 'bandpass'; b.Q.value = q || 0.8;
    b.frequency.setValueAtTime(f1, t);
    b.frequency.exponentialRampToValueAtTime(f2, t + sure);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(guc, t + sure * (giris || 0.15));
    g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
    s.connect(b); b.connect(g); g.connect(cikis);
    s.start(t, Math.random()); s.stop(t + sure + 0.02);
  }
  /* yumuşak tahta tuş: ana ses + kısa üst ses */
  function tus(c, k, t, f, guc) { nota(c, k, t, f, 0.32, guc); nota(c, k, t, f * 4, 0.07, guc * 0.3); }
  var DIZI = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51]; /* do majör pentatonik */

  var SESLER = {
    tikla: function (c, k, t) { gurultu(c, k, t, 0.03, 0.5, 2600, 1500, 1.2); nota(c, k, t, 190, 0.05, 0.25); },
    ac: function (c, k, t) { gurultu(c, k, t, 0.3, 0.14, 400, 2200, 0.7, 0.5); },
    kagit: function (c, k, t) { gurultu(c, k, t, 0.17, 0.3, 3200, 1100, 0.6, 0.3); },
    esles: function (c, k, t, i) { tus(c, k, t, DIZI[i % 8], 0.3); },
    para: function (c, k, t, i) { var f = 2350 + (i % 4) * 190; nota(c, k, t, f, 0.34, 0.16); nota(c, k, t, f * 1.51, 0.22, 0.09); nota(c, k, t + 0.045, f * 1.02, 0.25, 0.08); },
    metal: function (c, k, t, i) { var f = 1180 + (i % 5) * 130; nota(c, k, t, f, 0.16, 0.16, 'triangle'); nota(c, k, t, f * 2.76, 0.1, 0.08); gurultu(c, k, t, 0.03, 0.25, 4200, 2600, 1); },
    tik: function (c, k, t) { nota(c, k, t, 1500, 0.04, 0.11, 'triangle'); },
    centik: function (c, k, t) { nota(c, k, t, 2100, 0.022, 0.07, 'triangle'); },
    uyari: function (c, k, t) { tus(c, k, t, 466.16, 0.34); tus(c, k, t + 0.15, 349.23, 0.34); },
    bitti: function (c, k, t) { tus(c, k, t, 523.25, 0.24); tus(c, k, t + 0.09, 659.25, 0.24); tus(c, k, t + 0.18, 1046.5, 0.28); },
    imza: function (c, k, t) {
      [[0, 0.16], [0.17, 0.14], [0.33, 0.12], [0.47, 0.2], [0.7, 0.5]].forEach(function (v, i) {
        gurultu(c, k, t + v[0], v[1], 0.16, i % 2 ? 3400 : 4600, i % 2 ? 5200 : 3000, 1.6, 0.4);
      });
    },
    tara: function (c, k, t) { nota(c, k, t, 300, 1.5, 0.05, 'sine', 900); gurultu(c, k, t, 1.6, 0.05, 700, 2600, 2, 0.5); },
    kalem: function (c, k, t) { gurultu(c, k, t, 0.42, 0.13, 1500, 2700, 1, 0.4); },
    yaz: function (c, k, t) { for (var i = 0; i < 6; i++) gurultu(c, k, t + i * 0.085 + Math.random() * 0.02, 0.024, 0.28, 2200 + (i % 3) * 400, 1400, 1.4); },
    in: function (c, k, t) { nota(c, k, t, 220, 1.2, 0.1, 'sine', 520); },
    balon: function (c, k, t) { nota(c, k, t, 420, 0.13, 0.28, 'sine', 900); },
    kayar: function (c, k, t) { gurultu(c, k, t, 0.36, 0.13, 700, 2400, 0.9, 0.6); },
    kilit: function (c, k, t) {
      for (var i = 0; i < 11; i++) gurultu(c, k, t + i * 0.085 + (i > 6 ? 0.05 : 0), 0.02, 0.3, 1900, 1300, 3);
      nota(c, k, t + 1.12, 120, 0.2, 0.5); gurultu(c, k, t + 1.12, 0.05, 0.4, 900, 500, 1);
    },
    agirlik: function (c, k, t) { nota(c, k, t, 150, 0.24, 0.55, 'sine', 70); gurultu(c, k, t, 0.06, 0.25, 700, 300, 1); },
    sinyal: function (c, k, t, i) { nota(c, k, t, 880 + i * 110, 0.5, 0.13); nota(c, k, t + 0.13, 880 + i * 110, 0.35, 0.04); },
    yuksel: function (c, k, t) { tus(c, k, t, 659.25, 0.22); tus(c, k, t + 0.1, 987.77, 0.26); }
  };

  /* animasyon adı → ses. Dönen değer: ad ya da [ad, sıra, gecikme ms] listesi */
  function sesiSec(e) {
    var el = e.target, i = +(el.style && el.style.getPropertyValue('--i')) || 0;
    var ust = function (s) { return el.closest(s); };
    switch (e.animationName) {
      case 'c-ciz': return ust('.imza') ? [['imza']] : [['tik']];
      case 'k-tara': case 'kt-isik': return [['tara']];
      case 'k-tart': return [['agirlik']];
      case 'c-yaz': return [['yaz']];
      case 'c-dolar': return ust('.adim-g') ? [['in']] : ust('.h-under') ? [['kalem']] : [];
      case 'c-pat':
        if (ust('.adim-g__tik')) return [['esles', 5]];
        if (ust('.adim-g__balon')) return [['balon']];
        if (ust('.sg-sat')) return ust('.sg-sat--hata') ? [['uyari']] : [['esles', Math.min(i, 7)]];
        if (el.classList.contains('rd-n')) return [['sinyal', Array.prototype.indexOf.call(el.parentNode.querySelectorAll('.rd-n'), el)]];
        return [['bitti']];
      case 'adim-ac': return [['esles', i]];
      case 'sg-git': return [['kayar']];
      case 'mz-yan': return i === 0 ? [['tik'], ['agirlik', 0, 3020]] : [['tik']];
      case 'mz-hata': return [['uyari']];
      case 'ks-don': return [['kilit']];
      case 'ks-bas': case 'fh-sec': return [['tikla']];
      case 'ks-son': return [['centik']];
      case 'rd-yuksel': return [['kagit', 0, 3050]];
      case 'kt-et': return el.classList.contains('chip--flag') ? [['esles', 0]] : [['tik']];
      case 'c-kay':
        if (ust('.fh-son')) return [['esles', ust('.fh-son--top') ? 5 : 3]];
        return ust('.sahne__son') ? [['bitti']] : [];
      case 'fy-para': return [['para', i, 470]];
      case 'fy-dus': return i === 5 ? [['bitti', 0, 460]] : [['esles', i, 450]];
      case 'fy-gez': return [['metal', 0, 400], ['metal', 2, 1200], ['metal', 4, 2000]];
      case 'fy-ekran': return [['ac']];
      case 'fy-say': return [['esles', Array.prototype.indexOf.call(el.parentNode.parentNode.children, el.parentNode), 385]];
      case 'fy-soru': return [['balon']];
      case 'fy-yaprak': case 'fy-mektup': return [['kagit']];
      case 'fy-cevir': return [['tik', 0, 240]];
      case 'fy-makara': return [['tikla'], ['tikla', 0, 110], ['tikla', 0, 230], ['tikla', 0, 380], ['tikla', 0, 600]];
      case 'fy-son': return [['bitti']];
      case 'fy-cal': return [['sinyal', 0], ['sinyal', 1, 360]];
      case 'fy-mesaj': return [['balon']];
      case 'fy-tur': return [['centik']];
      case 'fy-tik': return [['tik']];
      default: return [];
    }
  }

  function baslat() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    var en = (document.documentElement.lang || '').indexOf('en') === 0;
    var ANAHTAR = 'mp-ses', acik = true;
    try { acik = localStorage.getItem(ANAHTAR) !== '0'; } catch (e) {}
    var c = null, cikis = null, son = {}, bekleyen = [];

    var hazirla = function () {
      if (!c) {
        c = new AC();
        cikis = c.createGain();
        /* sıkıştırıcı yok: sessizlikten sonra gelen ilk notayı kısıyordu */
        cikis.gain.value = 0.7;
        cikis.connect(c.destination);
        c.onstatechange = function () { goster(); };
      }
      if (c.state !== 'running') c.resume();
    };
    var cal = function (ad, i, guc) {
      if (!acik || !c || c.state !== 'running' || document.hidden) return;
      var an = c.currentTime;
      if (son[ad] && an - son[ad] < 0.045) return; /* hızlı kaydırmada üst üste binmesin */
      son[ad] = an;
      var yol = cikis;
      if (guc) {
        yol = c.createGain(); yol.gain.value = guc; yol.connect(cikis);
        setTimeout(function () { yol.disconnect(); }, 1500);
      }
      SESLER[ad](c, yol, an + 0.005, i || 0);
    };
    document.addEventListener('sahne-ses', function (e) { if (SESLER[e.detail.ad]) cal(e.detail.ad, e.detail.i, e.detail.guc); });
    document.addEventListener('animationstart', function (e) {
      var sahne = e.target.closest && e.target.closest('.oyna');
      if (!sahne) return;
      sesiSec(e).forEach(function (s) {
        var yay = function () { document.dispatchEvent(new CustomEvent('sahne-ses', { detail: { ad: s[0], i: s[1] || 0 } })); };
        if (s[2]) bekleyen.push(setTimeout(yay, s[2])); else yay();
      });
    });
    /* sahne baştan alınınca önceki turun gecikmeli sesi çalmasın */
    document.addEventListener('sahne-sustur', function () { bekleyen.forEach(clearTimeout); bekleyen = []; });

    var d = document.createElement('button');
    d.type = 'button';
    d.className = 'ses-dugme';
    d.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z"/><path class="ses-dugme__dalga" d="M15.5 9.2a4 4 0 0 1 0 5.6M18.3 6.5a8 8 0 0 1 0 11"/><path class="ses-dugme__kapali" d="m16 9.5 5 5m0-5-5 5"/></svg><span></span>';
    var yazi = d.querySelector('span');
    var goster = function () {
      var calar = acik && c && c.state === 'running';
      d.classList.toggle('is-acik', !!calar);
      yazi.textContent = calar ? (en ? 'Turn sound off' : 'Sesi kapat') : (en ? 'Turn sound on' : 'Sesi aç');
      d.title = yazi.textContent;
    };
    d.addEventListener('click', function () {
      acik = !(acik && c && c.state === 'running');
      try { localStorage.setItem(ANAHTAR, acik ? '1' : '0'); } catch (e) {}
      if (!acik) { if (c) c.suspend(); goster(); return; }
      hazirla();
      goster();
      /* açar açmaz duyulsun: ekrandaki sahne baştan oynar */
      document.dispatchEvent(new CustomEvent('sahne-tekrar'));
      document.dispatchEvent(new CustomEvent('cisim-zipla'));
    });
    if (acik) hazirla(); /* tarayıcı izin veriyorsa ses açılışta başlar */
    goster();
    document.body.appendChild(d);
    /* altına düğme ya da iletişim bilgisi gelince kenara çekilir */
    var sira = false;
    var cekil = function () {
      sira = false;
      var x = window.innerWidth - d.offsetWidth - 26, y = d.getBoundingClientRect();
      d.classList.toggle('is-kenarda', Array.prototype.some.call(document.querySelectorAll('main .h-btn, main .button, .contact__rows dd'), function (b) {
        var r = b.getBoundingClientRect();
        return r.width > 0 && r.right > x && r.bottom > y.top - 4 && r.top < y.bottom + 4;
      }));
    };
    window.addEventListener('scroll', function () { if (!sira) { sira = true; requestAnimationFrame(cekil); } }, { passive: true });
    window.addEventListener('resize', cekil);
    cekil();
    /* tarayıcı, sayfada bir dokunuş olmadan ses çaldırmaz; tercih açıksa ilk dokunuşta başlar */
    ['mousedown', 'pointerup', 'keydown'].forEach(function (o) {
      document.addEventListener(o, function (e) {
        if (!acik || d.contains(e.target) || c.state === 'running') return;
        c.resume().then(function () { document.dispatchEvent(new CustomEvent('cisim-zipla')); });
      });
    });
    document.addEventListener('visibilitychange', function () {
      if (!c || !acik) return;
      if (document.hidden) c.suspend(); else c.resume();
    });
  }
  return { SESLER: SESLER, baslat: baslat };
});
