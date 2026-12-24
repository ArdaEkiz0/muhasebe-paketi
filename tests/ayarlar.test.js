'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { AYAR, htmlUygula, jsUygula, calistir } = require('../araclar/ayarlari-uygula.js');

const DOCS = path.join(__dirname, '..', 'docs');

test('ayarlar: her değerin Türkçesi ve İngilizcesi var', () => {
  for (const [k, v] of Object.entries(AYAR)) {
    if (k.startsWith('_')) continue;
    assert.ok(v.tr && v.en, k);
  }
});

test('ayarlar: sayfalar site-ayarlari.json ile aynı (değişirse ayarlari-uygula.js çalıştırın)', () => {
  assert.deepEqual(calistir(true), []);
});

test('ayarlar: span doldurulur, dil sayfadan alınır', () => {
  assert.equal(htmlUygula('<html lang="tr"><span data-ayar="saat">eski</span>'), '<html lang="tr"><span data-ayar="saat">' + AYAR.saat.tr + '</span>');
  assert.equal(htmlUygula('<html lang="en"><span data-ayar="saat"></span>'), '<html lang="en"><span data-ayar="saat">' + AYAR.saat.en + '</span>');
  assert.throws(() => htmlUygula('<span data-ayar="yok_boyle">x</span>'), /Bilinmeyen ayar/);
  assert.match(jsUygula("var SAAT = en ? '' : ''; /* ayar:saat */"), new RegExp("'" + AYAR.saat.tr + "'"));
});

test('ayarlar: bayilik ve eğitim sayfalarında değerler görünür', () => {
  const b = fs.readFileSync(path.join(DOCS, 'bayilik.html'), 'utf8');
  assert.ok(b.includes('>' + AYAR.bayi_komisyon.tr + '<'));
  const e = fs.readFileSync(path.join(DOCS, 'egitim.html'), 'utf8');
  for (const k of ['egitim_gun', 'egitim_saat', 'egitim_platform', 'egitim_konu']) assert.ok(e.includes('>' + AYAR[k].tr + '<'), k);
  const js = fs.readFileSync(path.join(DOCS, 'ortak.js'), 'utf8');
  assert.ok(js.includes("'" + AYAR.saat.tr + "'"));
});
