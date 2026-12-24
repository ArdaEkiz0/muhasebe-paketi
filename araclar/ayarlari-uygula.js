#!/usr/bin/env node
// araclar/site-ayarlari.json'daki değerleri sayfalara yazar.
//   HTML: <span data-ayar="anahtar">…</span>  (dil, sayfanın <html lang> değerinden)
//   ortak.js: var SAAT = en ? '…' : '…'; /* ayar:saat */
// --kontrol: değişiklik gerekiyorsa listeler ve 1 ile çıkar (testler kullanır).
'use strict';
const fs = require('fs');
const path = require('path');

const KOK = path.join(__dirname, '..');
const DOCS = path.join(KOK, 'docs');
const AYAR = JSON.parse(fs.readFileSync(path.join(__dirname, 'site-ayarlari.json'), 'utf8'));

function kacis(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function htmlDosyalari(dizin) {
  const out = [];
  for (const ad of fs.readdirSync(dizin, { withFileTypes: true })) {
    const p = path.join(dizin, ad.name);
    if (ad.isDirectory()) out.push(...htmlDosyalari(p));
    else if (ad.name.endsWith('.html')) out.push(p);
  }
  return out;
}

function htmlUygula(s) {
  const dil = /<html[^>]*lang="en"/.test(s) ? 'en' : 'tr';
  return s.replace(/(<span data-ayar="([a-z_]+)">)([^<]*)(<\/span>)/g, (tam, ac, k, _eski, kapa) => {
    if (!AYAR[k]) throw new Error('Bilinmeyen ayar: ' + k);
    return ac + kacis(AYAR[k][dil]) + kapa;
  });
}

function jsUygula(s) {
  const q = (v) => "'" + v.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
  return s.replace(/var SAAT = en \? '(?:[^'\\]|\\.)*' : '(?:[^'\\]|\\.)*'; \/\* ayar:saat \*\//,
    'var SAAT = en ? ' + q(AYAR.saat.en) + ' : ' + q(AYAR.saat.tr) + '; /* ayar:saat */');
}

function calistir(kontrol) {
  const degisen = [];
  const isle = (p, f) => {
    const s = fs.readFileSync(p, 'utf8');
    const y = f(s);
    if (y !== s) {
      degisen.push(path.relative(KOK, p));
      if (!kontrol) fs.writeFileSync(p, y);
    }
  };
  for (const p of htmlDosyalari(DOCS)) isle(p, htmlUygula);
  isle(path.join(DOCS, 'ortak.js'), jsUygula);
  return degisen;
}

if (require.main === module) {
  const kontrol = process.argv.includes('--kontrol');
  const d = calistir(kontrol);
  if (kontrol && d.length) {
    console.error('Ayarla uyuşmayan dosyalar:\n  ' + d.join('\n  '));
    process.exit(1);
  }
  console.log(kontrol ? 'ayarlar: tüm sayfalar güncel' : 'ayarlar: ' + d.length + ' dosya güncellendi');
}

module.exports = { AYAR, htmlUygula, jsUygula, calistir };
