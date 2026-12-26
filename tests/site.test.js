// Sitenin statik bekçileri: CSP, canonical, iç bağlantılar, sitemap/hreflang,
// yasak metinler. Çalıştırma: node --test tests/
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const DOCS = path.join(__dirname, '..', 'docs');
const BASE = 'https://muhasebepaketi.com.tr/';
const ATLA = new Set(['google5a8698470ca4a067.html']);
const YONLENDIRME = (s) => /http-equiv="refresh"/i.test(s);

function sayfalar() {
  const out = [];
  (function gez(d) {
    for (const ad of fs.readdirSync(d)) {
      const p = path.join(d, ad);
      if (fs.statSync(p).isDirectory()) { if (!['vendor', 'video', 'ikon'].includes(ad)) gez(p); continue; }
      if (ad.endsWith('.html')) out.push(path.relative(DOCS, p).split(path.sep).join('/'));
    }
  })(DOCS);
  return out.filter((p) => !ATLA.has(path.basename(p)));
}
const oku = (p) => fs.readFileSync(path.join(DOCS, p), 'utf8');
const urlDen = (p) => BASE + (p === 'index.html' ? '' : p.replace(/index\.html$/, ''));

test('her sayfada CSP, referrer, dil, başlık ve açıklama var; satır içi betik yok', () => {
  for (const p of sayfalar()) {
    const s = oku(p);
    if (YONLENDIRME(s)) continue;
    assert.match(s, /<meta http-equiv="Content-Security-Policy" content="default-src 'self'/, p);
    assert.match(s, /<meta name="referrer"/, p);
    assert.match(s, /<html lang="(tr|en)"/, p);
    assert.match(s, /<title>[^<]{10,}<\/title>/, p);
    if (p !== '404.html') assert.match(s, /<meta name="description" content="[^"]{50,}">/, p);
    const satirIci = s.match(/<script(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>/g);
    assert.equal(satirIci, null, p + ' satır içi betik: ' + satirIci);
  }
});

test('canonical sayfanın kendi adresi', () => {
  for (const p of sayfalar()) {
    const s = oku(p);
    if (YONLENDIRME(s) || p === '404.html') continue;
    const m = s.match(/<link rel="canonical" href="([^"]+)">/);
    assert.ok(m, p + ' canonical yok');
    assert.equal(m[1], urlDen(p), p);
  }
});

test('iç bağlantılar ve sayfa içi çapalar var olan yere gider', () => {
  const hatalar = [];
  const idler = {};
  const idOf = (p) => idler[p] || (idler[p] = new Set([...oku(p).matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
  for (const p of sayfalar()) {
    const s = oku(p);
    const dir = path.posix.dirname(p);
    for (const m of s.matchAll(/\s(?:href|src|srcset|data-srcset|data-tam|poster|data-poster)="([^"]+)"/g)) {
      let u = m[1].split(' ')[0];
      if (/^(https?:|mailto:|tel:|data:|javascript:)/.test(u)) continue;
      const [yolSorgu, capa] = u.split('#');
      const yol = yolSorgu.split('?')[0];
      let hedef;
      if (!yol) hedef = p;
      else if (yol.startsWith('/')) hedef = yol.slice(1) || 'index.html';
      else hedef = path.posix.normalize(path.posix.join(dir === '.' ? '' : dir, yol));
      if (hedef.endsWith('/') || hedef === '') hedef += 'index.html';
      if (!fs.existsSync(path.join(DOCS, hedef))) { hatalar.push(`${p}: ${u} (dosya yok)`); continue; }
      if (capa && hedef.endsWith('.html') && !idOf(hedef).has(capa)) hatalar.push(`${p}: ${u} (çapa yok)`);
    }
  }
  assert.deepEqual(hatalar, []);
});

test('sitemap: dizine girecek her sayfa listede, hreflang çiftleri karşılıklı', () => {
  const sm = oku('sitemap.xml');
  const loclar = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  for (const loc of loclar) {
    let p = loc.slice(BASE.length) || 'index.html';
    if (p.endsWith('/')) p += 'index.html';
    assert.ok(fs.existsSync(path.join(DOCS, p)), 'sitemap ölü: ' + loc);
  }
  for (const p of sayfalar()) {
    const s = oku(p);
    if (YONLENDIRME(s) || p === '404.html' || p.startsWith('duyuru/')) continue;
    if (/<meta name="robots" content="noindex/.test(s)) continue;
    assert.ok(loclar.includes(urlDen(p)), 'sitemap eksik: ' + p);
    // sayfadaki hreflang ile karşı sayfanınki birbirini göstermeli
    const alt = [...s.matchAll(/<link rel="alternate" hreflang="(tr|en)" href="([^"]+)">/g)];
    for (const [, dil, href] of alt) {
      const karsi = href.slice(BASE.length).replace(/^$/, 'index.html').replace(/\/$/, '/index.html');
      assert.ok(fs.existsSync(path.join(DOCS, karsi)), p + ' hreflang ölü ' + href);
      if (karsi !== p) assert.ok(oku(karsi).includes(`href="${urlDen(p)}"`), `${karsi} → ${p} hreflang yok (${dil})`);
    }
  }
});

test('içerik kuralları: deneme vaadi, GitHub göndermesi ve kişisel e-posta yok', () => {
  // "Deneme süresi yoktur" gibi dürüst ifadeler serbest; vaat yasak.
  const YASAK = [/ücretsiz deneyin/i, /ücretsiz deneme/i, /gün ücretsiz/i, /denemeye başla/i, /free trial/i, /try (it )?for free/i, /github\.(com|io)/i, /ardaekiz72@/i];
  for (const p of sayfalar()) {
    const s = oku(p).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '');
    for (const y of YASAK) assert.doesNotMatch(s, y, p);
    // GitHub adı yalnız KVKK'daki barındırma (yurt dışı aktarım) bildiriminde geçer
    if (!/^kvkk(-en)?\.html$/.test(p)) assert.doesNotMatch(s, /\bgithub\b/i, p);
  }
});

test('yeni sayfalar: sürüm etiketi yok, WhatsApp metni sayfaya özel, ortak menü ve alt bilgi var', () => {
  const YENI = {
    'hakkimizda.html': 'Hakkımızda', 'gorusme.html': 'Görüşme planla', 'demo.html': 'Demo',
    'maas-hesaplama.html': 'Maaş hesaplama', 'isveren-maliyeti-hesaplama.html': 'İşveren maliyeti',
    'gelir-vergisi-hesaplama.html': 'Gelir vergisi hesaplama', 'vergi-takvimi.html': 'Vergi takvimi',
    'hakkimizda-en.html': 'About us', 'gorusme-en.html': 'Book a call',
    'destek.html': 'Destek', 'destek-en.html': 'Help centre', 'guvenlik.html': 'Güvenlik', 'guvenlik-en.html': 'Security',
    'mevzuat-gundemi.html': 'Mevzuat gündemi', 'excelden-gecis.html': 'Excel’den geçiş',
    'luca-kullanan-ofisler.html': 'Luca kullanan ofisler', 'tarim-bolgesi-muhasebe-ofisleri.html': 'Tarım bölgesindeki ofisler',
    'bayilik.html': 'Bayilik', 'bayilik-en.html': 'Reseller programme', 'egitim.html': 'Online eğitim', 'egitim-en.html': 'Online training',
    'kidem-tazminati-hesaplama.html': 'Kıdem tazminatı hesaplama', 'gecikme-zammi-hesaplama.html': 'Gecikme zammı hesaplama',
    'damga-vergisi-hesaplama.html': 'Damga vergisi hesaplama', 'amortisman-hesaplama.html': 'Amortisman hesaplama',
    'hesaplamalar.html': 'Hesaplayıcılar', 'yenilikler.html': 'Yenilikler'
  };
  for (const [p, etiket] of Object.entries(YENI)) {
    const s = oku(p);
    assert.doesNotMatch(s, /\bv\d+\.\d+\.\d+\b/, p + ' sürüm etiketi site_yayinla ile tazelenmez');
    assert.ok(s.includes(encodeURIComponent('“' + etiket + '”')), p + ' WhatsApp metni');
    assert.match(s, /<header class="h-top">/, p);
    assert.match(s, /<footer class="foot foot--duzen">/, p);
    assert.match(s, /<div class="alt-bar"/, p);
    assert.match(s, /ortak\.js\?v=/, p);
  }
});

test('fiyat tutarlılığı: aylık karşılıklar yıllık fiyattan türer', () => {
  assert.equal(Math.round(23900 / 12), 1992);
  assert.equal(Math.round(59900 / 12), 4992);
  for (const p of ['index.html', 'satin-al.html']) {
    assert.ok(oku(p).includes('1.992 TL'), p);
    assert.ok(oku(p).includes('4.992 TL'), p);
  }
  for (const p of ['index-en.html', 'satin-al-en.html']) {
    assert.ok(oku(p).includes('1,992 TL'), p);
    assert.ok(oku(p).includes('4,992 TL'), p);
  }
});

test('vergi takvimi sayfası ve .ics, takvim.js kurallarıyla aynı', () => {
  const T = require('../docs/takvim.js');
  const s = oku('vergi-takvimi.html');
  const sayfa = [...s.matchAll(/data-son="([\d-]+)" data-ad="([^"]+)"/g)].map((m) => m[1] + ' ' + m[2]);
  const kural = T.vadeler(2027).filter((v) => v.son.startsWith('2027')).map((v) => v.son + ' ' + v.ad);
  assert.deepEqual(sayfa, kural, 'sayfa eski: node araclar/vergi-takvimi-uret.js 2027 ile yeniden üretin');
  const ics = oku('vergi-takvimi-2027.ics');
  assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, kural.length);
  for (const satir of ics.split('\r\n')) assert.ok(Buffer.byteLength(satir) <= 75, 'ics satırı uzun');
});

test('SEO: paylaşım görseli var olan dosya; dizine giren sayfalarda sayfa yolu (BreadcrumbList) güncel', () => {
  const Y = require('../araclar/yol-uret.js');
  for (const p of sayfalar()) {
    const s = oku(p);
    if (YONLENDIRME(s)) continue;
    const og = s.match(/<meta property="og:image" content="https:\/\/muhasebepaketi\.com\.tr\/([^"]+)">/);
    if (og) assert.ok(fs.existsSync(path.join(DOCS, og[1])), p + ' og:image yok: ' + og[1]);
  }
  for (const p of Y.sayfalar()) assert.notEqual(Y.isle(p, false), true, p + ': sayfa yolu eski, node araclar/yol-uret.js çalıştırın');
  for (const p of ['kidem-tazminati-hesaplama.html', 'hesaplamalar.html', 'rehber-kdv-capraz-kontrol.html', 'kdv-en.html']) {
    assert.match(oku(p), /"@type": "BreadcrumbList"/, p);
  }
});

test('hız: js sınıfı <head> içinde eklenir (telefonda menü açılıp kapanmasın); GSAP sayfaya yazılmaz, video kapağı tembel iner', () => {
  for (const p of sayfalar()) {
    const s = oku(p);
    if (!/ortak\.js\?v=/.test(s)) continue;
    assert.match(s.slice(0, s.indexOf('</head>')), /js-baslat\.js/, p);
    assert.doesNotMatch(s, /gsap\.min\.js|<video[^>]* poster=/, p);
  }
});
