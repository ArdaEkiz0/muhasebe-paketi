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
