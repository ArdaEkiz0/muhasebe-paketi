// Mevzuat gündemi üreticisinin seçim kuralı ve sayfa ile verinin uyumu.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { secilir, okunur } = require('../araclar/mevzuat-gundemi-uret.js');

const m = (puan, kategoriler, baslik) => ({ puan, kategoriler, baslik, baglanti: 'x' });

test('seçim: eşik ve mesleki kategori', () => {
  assert.equal(secilir(m(54, ['vergi', 'diger'], 'Gelir Vergisi Genel Tebliği')), true);
  assert.equal(secilir(m(24, ['sgk-prim'], 'TMSF Fon Kurulu Kararı')), false, 'eşik altı');
  assert.equal(secilir(m(60, ['diger'], 'Karayolları Trafik Yönetmeliği')), false, 'yalnız diğer');
});

test('seçim: kategoriye düşen ama meslekle ilgisiz başlıklar elenir', () => {
  assert.equal(secilir(m(49, ['sgk-prim'], 'Sigorta ve Reasürans ile Emeklilik Şirketlerinin Mali Bünyelerine İlişkin Yönetmelik')), false);
  assert.equal(secilir(m(33, ['sgk-prim'], 'Tarım Sigortaları Havuzu Tarafından 2027 Yılında Kapsama Alınacak Riskler')), false);
  assert.equal(secilir(m(37, ['sgk-prim', 'diger'], '5510 Sayılı Sosyal Sigortalar ve Genel Sağlık Sigortası Kanununun Geçici 108 inci Maddesi')), true);
  assert.equal(secilir(m(52, ['muhasebe'], 'Türkiye Odalar ve Borsalar Birliği ile Odalar ve Borsalar Bütçe ve Muhasebe Yönetmeliği')), false);
  assert.equal(secilir(m(47, ['ceza-yaptirim'], '4054 Sayılı Rekabetin Korunması Hakkında Kanun idari para cezası')), false);
  assert.equal(secilir(m(27, ['calisma-asgari-ucret'], '2027 Yılı Tanıklık Ücret Tarifesi')), false);
});

test('seçim: yalnız "çalışma/asgari ücret" yanlış eşleşmeleri elenir', () => {
  assert.equal(secilir(m(42, ['calisma-asgari-ucret', 'diger'], 'Su, Elektrik ve Gaz Sayaçları Tamir ve Ayar Ücret Tarifesi Hakkında Tebliğ')), false);
  assert.equal(secilir(m(35, ['calisma-asgari-ucret', 'diger'], 'Bankalarca Ticari Müşterilerden Alınabilecek Ücretlere İlişkin Tebliğ')), false);
  assert.equal(secilir(m(60, ['calisma-asgari-ucret'], 'Asgari Ücret Tespit Komisyonu Kararı')), true);
  assert.equal(secilir(m(40, ['calisma-asgari-ucret', 'sgk-prim'], 'Prim desteği')), true);
});

test('tarih Türkçe okunur', () => {
  assert.equal(okunur('2026-12-24'), '24 Aralık 2026, Perşembe');
});

test('sayfa verideki maddeleri gösterir', () => {
  const veri = JSON.parse(fs.readFileSync(path.join(__dirname, '../araclar/mevzuat-gundemi.json'), 'utf8'));
  const sayfa = fs.readFileSync(path.join(__dirname, '../docs/mevzuat-gundemi.html'), 'utf8');
  assert.ok(veri.kayitlar.length > 0);
  for (const k of veri.kayitlar) assert.ok(sayfa.includes('href="' + k.baglanti + '"'), 'sayfada yok: ' + k.baslik + ' — node araclar/mevzuat-gundemi-uret.js ile yeniden üretin');
  assert.equal((sayfa.match(/class="mg-baslik"/g) || []).length, veri.kayitlar.length);
});

test('gündem: yalnız Resmî Gazete https bağlantısı kabul edilir', () => {
  const { baglantiGuvenli } = require('../araclar/mevzuat-gundemi-uret.js');
  assert.ok(baglantiGuvenli('https://www.resmigazete.gov.tr/eskiler/2026/12/20261224-1.htm'));
  for (const kotu of ['javascript:alert(1)', 'http://www.resmigazete.gov.tr/x', 'https://www.resmigazete.gov.tr.kotu.example/x',
    'https://kotu.example/x', 'https://www.resmigazete.gov.tr/a"onmouseover=x', '', null]) {
    assert.ok(!baglantiGuvenli(kotu), 'kabul edilmemeli: ' + kotu);
  }
});

test('süzme programı: kayıtlı Resmî Gazete sayfasından puanlı madde çıkarır, başka komut tanımaz', { skip: process.platform !== 'linux' || process.arch !== 'x64' }, () => {
  const { execFileSync } = require('child_process');
  const suz = path.join(__dirname, '../araclar/gundem-suz/gundem-suz');
  const d = JSON.parse(execFileSync(suz, ['ayristir', path.join(__dirname, 'ornek/rg-2026-12-26.htm'), '--tarih', '2026-12-26'], { encoding: 'utf8' }));
  assert.equal(d.maddeler.length, 11);
  assert.ok(d.maddeler.every((x) => x.baslik && x.baglanti && Number.isInteger(x.puan) && Array.isArray(x.kategoriler)));
  assert.throws(() => execFileSync(suz, ['topla', '2026-12-26', 'x', 'y'], { stdio: 'pipe' }));
});
