// RSS akışları: geçerli yapı, https bağlantılar, sayfalarda keşif bağlantısı;
// gündem açık verisi sayfayla aynı; yenilikler sayfası JSON'la aynı.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const DOCS = path.join(__dirname, '..', 'docs');
const oku = (p) => fs.readFileSync(path.join(DOCS, p), 'utf8');

for (const [xml, sayfa] of [['mevzuat-gundemi.xml', 'mevzuat-gundemi.html'], ['vergi-takvimi.xml', 'vergi-takvimi.html'], ['yenilikler.xml', 'yenilikler.html']]) {
  test('RSS ' + xml + ': yapı ve bağlantılar', () => {
    const s = oku(xml);
    assert.match(s, /^<\?xml version="1.0" encoding="UTF-8"\?>\n<rss version="2.0"/);
    assert.ok(s.trimEnd().endsWith('</rss>'));
    assert.equal((s.match(/<item>/g) || []).length, (s.match(/<\/item>/g) || []).length);
    assert.ok(s.includes(`<atom:link href="https://muhasebepaketi.com.tr/${xml}" rel="self"`));
    for (const m of s.matchAll(/<link>([^<]+)<\/link>/g)) assert.match(m[1], /^https:\/\//);
    for (const m of s.matchAll(/<pubDate>([^<]+)<\/pubDate>/g)) assert.ok(!isNaN(Date.parse(m[1])), m[1]);
    assert.doesNotMatch(s.replace(/&(amp|lt|gt|quot);/g, ''), /&/, 'kaçışlanmamış &');
    assert.doesNotMatch(s, /<(?!\/?(rss|channel|title|link|description|language|lastBuildDate|ttl|item|guid|pubDate|category)\b|\?xml|atom:link)/, 'beklenmeyen etiket');
    assert.ok(oku(sayfa).includes(xml), sayfa + ' akışa bağlanmıyor');
  });
}

test('gündem: açık veri, sayfa ve RSS aynı maddeleri taşır', () => {
  const v = JSON.parse(oku('mevzuat-gundemi.json'));
  const s = oku('mevzuat-gundemi.html');
  const x = oku('mevzuat-gundemi.xml');
  assert.ok(v.kayitlar.length >= 1);
  for (const k of v.kayitlar) {
    assert.match(k.baglanti, /^https:\/\/www\.resmigazete\.gov\.tr\//);
    assert.ok(s.includes(`href="${k.baglanti}"`), k.baglanti);
  }
  for (const k of v.kayitlar.slice(0, 50)) assert.ok(x.includes(`<guid isPermaLink="true">${k.baglanti}</guid>`));
});

test('yenilikler: sayfadaki sürümler JSON ile aynı, iç iş ve yasak metin yok', () => {
  const v = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'araclar', 'yenilikler.json'), 'utf8'));
  const s = oku('yenilikler.html');
  for (const sr of v.surumler) assert.ok(s.includes(`id="${sr.kimlik}"`), sr.kimlik);
  const govde = s.slice(s.indexOf('<!-- YENILIK:BAS -->'), s.indexOf('<!-- YENILIK:SON -->'));
  assert.doesNotMatch(govde, /\(#\d+\)|github|(^|[^a-zçğıöşü])deneme([^a-zçğıöşü]|$)|Cloudflare|User-Agent|`/i);
});

test('üreticiler: yenilikler süzgeci ve başlık ayırma', () => {
  const Y = require('../araclar/yenilikler-uret.js');
  const md = '## [9.9.9] - 2026-12-31\n\n### Eklendi\n- Yazdırma: Ctrl+P ile (#12).\n- CI: lint eklendi.\n### Değişti\n- iç değişiklik\n### Düzeltildi\n- **Kayıt kayboluyordu.** Artık korunur (`x_y`).\n';
  const r = Y.ayristir(md, 'Muhasebe Paketi', {});
  assert.equal(r.length, 1);
  assert.deepEqual(r[0].bolumler.map((b) => b.tur), ['eklendi', 'duzeltildi']);
  assert.deepEqual(r[0].bolumler[0].maddeler, [{ baslik: 'Yazdırma', metin: 'Ctrl+P ile.' }]);
  assert.deepEqual(r[0].bolumler[1].maddeler, [{ baslik: 'Kayıt kayboluyordu', metin: 'Artık korunur.' }]);
});
