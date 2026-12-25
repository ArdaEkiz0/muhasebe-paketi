#!/usr/bin/env node
// Her dizine girecek sayfaya BreadcrumbList (sayfa yolu) yapılandırılmış
// verisi ekler/yeniler: <script type="application/ld+json" data-yol>...</script>
// Google arama sonucunda adresin yerine "Muhasebe Paketi › Hesaplayıcılar › ..."
// gösterir. Yeni sayfa eklenince yeniden çalıştırın:  node araclar/yol-uret.js
// (tests/site.test.js eksik ya da eskimiş yolu yakalar.)
'use strict';
const fs = require('fs');
const path = require('path');

const DOCS = path.join(__dirname, '..', 'docs');
const SITE = 'https://muhasebepaketi.com.tr/';
const ATLA = new Set(['index.html', 'index-en.html', '404.html', 'google5a8698470ca4a067.html']);

// Ara düğüm: [ad, adres] (Türkçe / İngilizce)
function ara(p) {
  if (/^rehber-/.test(p) || ['excel-mi-muhasebe-paketi-mi.html', 'excelden-gecis.html', 'mevzuat-gundemi.html'].includes(p)) return ['Rehberler', 'rehber.html'];
  if (/-hesaplama\.html$/.test(p) || p === 'vergi-takvimi.html') return ['Hesaplayıcılar', 'hesaplamalar.html'];
  return null;
}
// Sayfanın kısa adı: başlığın " · ", " | ", ":" öncesi
function ad(s, p) {
  const t = (/<title>([^<]+)<\/title>/.exec(s) || [])[1] || p;
  return t.replace(/&amp;/g, '&').replace(/&#39;/g, '\'').split(/ · | \| |: /)[0].replace(/\s+\d{4}$/, '').trim();
}

function sayfalar() {
  const out = [];
  for (const f of fs.readdirSync(DOCS)) if (f.endsWith('.html')) out.push(f);
  for (const d of ['indir', 'indir-en']) if (fs.existsSync(path.join(DOCS, d, 'index.html'))) out.push(d + '/index.html');
  return out.filter((p) => !ATLA.has(p));
}

function yolJson(p, s) {
  const en = /-en\.html$|^indir-en\//.test(p);
  const url = SITE + p.replace(/index\.html$/, '');
  const ogeler = [{ ad: 'Muhasebe Paketi', url: en ? SITE + 'index-en.html' : SITE }];
  const a = !en && ara(p);
  if (a && a[1] !== p) ogeler.push({ ad: a[0], url: SITE + a[1] });
  ogeler.push({ ad: ad(s, p), url });
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: ogeler.map((o, i) => ({ '@type': 'ListItem', position: i + 1, name: o.ad, item: o.url }))
  };
}

function isle(p, yaz) {
  const yol = path.join(DOCS, p);
  const s = fs.readFileSync(yol, 'utf8');
  if (/http-equiv="refresh"/i.test(s) || /<meta name="robots" content="noindex/.test(s)) return null;
  // sayfa kendi BreadcrumbList'ini zaten elle taşıyorsa (ör. satin-al) dokunma
  if (/"BreadcrumbList"/.test(s.replace(/<script type="application\/ld\+json" data-yol>[\s\S]*?<\/script>\n?/, ''))) return null;
  const blok = '<script type="application/ld+json" data-yol>\n' + JSON.stringify(yolJson(p, s), null, 1) + '\n</script>\n';
  let t;
  if (/<script type="application\/ld\+json" data-yol>[\s\S]*?<\/script>\n?/.test(s)) t = s.replace(/<script type="application\/ld\+json" data-yol>[\s\S]*?<\/script>\n?/, blok);
  else t = s.replace('</head>', blok + '</head>');
  if (t !== s && yaz) fs.writeFileSync(yol, t);
  return t !== s;
}

if (require.main === module) {
  let n = 0;
  for (const p of sayfalar()) if (isle(p, true)) n++;
  console.log('sayfa yolu güncellenen:', n);
}
module.exports = { sayfalar, isle, yolJson };
