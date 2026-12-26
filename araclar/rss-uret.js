#!/usr/bin/env node
// Sitenin RSS akışlarını üretir (RSS 2.0, UTF-8):
//   docs/mevzuat-gundemi.xml  ← araclar/mevzuat-gundemi.json (son 50 madde)
//   docs/vergi-takvimi.xml    ← docs/takvim.js (bugünden itibaren 45 gün)
//   docs/yenilikler.xml       ← araclar/yenilikler.json (son 30 madde)
//
// Kullanım: node araclar/rss-uret.js [--bugun YYYY-AA-GG]
// lastBuildDate en yeni maddenin tarihidir; içerik değişmedikçe dosya da
// değişmez (otomatik güncellemede boş commit olmasın).
'use strict';
const fs = require('fs');
const path = require('path');

const KOK = path.join(__dirname, '..');
const DOCS = path.join(KOK, 'docs');
const SITE = 'https://muhasebepaketi.com.tr/';
const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const GUN_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const AY_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function kacis(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
// "YYYY-AA-GG" → RFC 822, Türkiye saatiyle sabah 06:00 (+0300)
function rfc822(t, saat) {
  const d = new Date(t + 'T00:00:00Z');
  const s = saat || '06:00';
  const p = (n) => String(n).padStart(2, '0');
  return `${GUN_EN[d.getUTCDay()]}, ${p(d.getUTCDate())} ${AY_EN[d.getUTCMonth()]} ${d.getUTCFullYear()} ${s}:00 +0300`;
}
function okunur(t) {
  const d = new Date(t + 'T00:00:00Z');
  return d.getUTCDate() + ' ' + AYLAR[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
}
function istanbulBugun() {
  return new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
}

function akis({ dosya, baslik, sayfa, aciklama, maddeler }) {
  const enYeni = maddeler.reduce((a, m) => (m.tarih > a ? m.tarih : a), '');
  let x = '<?xml version="1.0" encoding="UTF-8"?>\n';
  x += '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n<channel>\n';
  x += `<title>${kacis(baslik)}</title>\n<link>${SITE}${sayfa}</link>\n`;
  x += `<atom:link href="${SITE}${dosya}" rel="self" type="application/rss+xml"/>\n`;
  x += `<description>${kacis(aciklama)}</description>\n<language>tr</language>\n`;
  if (enYeni) x += `<lastBuildDate>${rfc822(enYeni)}</lastBuildDate>\n`;
  x += '<ttl>720</ttl>\n';
  for (const m of maddeler) {
    x += '<item>\n';
    x += `<title>${kacis(m.baslik)}</title>\n<link>${kacis(m.link)}</link>\n`;
    x += `<guid isPermaLink="${m.guidLink ? 'true' : 'false'}">${kacis(m.guid)}</guid>\n`;
    x += `<pubDate>${rfc822(m.tarih, m.saat)}</pubDate>\n`;
    for (const k of m.kategoriler || []) x += `<category>${kacis(k)}</category>\n`;
    if (m.aciklama) x += `<description>${kacis(m.aciklama)}</description>\n`;
    x += '</item>\n';
  }
  x += '</channel>\n</rss>\n';
  const yol = path.join(DOCS, dosya);
  const eski = fs.existsSync(yol) ? fs.readFileSync(yol, 'utf8') : '';
  if (eski !== x) fs.writeFileSync(yol, x);
  return { dosya, madde: maddeler.length, degisti: eski !== x };
}

function gundem() {
  const ETIKET = require('./mevzuat-gundemi-uret.js').ETIKET;
  const v = JSON.parse(fs.readFileSync(path.join(__dirname, 'mevzuat-gundemi.json'), 'utf8'));
  const maddeler = v.kayitlar.slice(0, 50).map((k) => ({
    baslik: k.baslik, link: k.baglanti, guid: k.baglanti, guidLink: true, tarih: k.tarih,
    kategoriler: (k.kategoriler || []).map((c) => ETIKET[c]).filter(Boolean),
    aciklama: `${okunur(k.tarih)} tarihli Resmî Gazete. ${(k.kategoriler || []).map((c) => ETIKET[c]).filter(Boolean).join(', ')}.` + (k.not ? ' ' + k.not : '')
  }));
  return akis({
    dosya: 'mevzuat-gundemi.xml', sayfa: 'mevzuat-gundemi.html',
    baslik: 'Mevzuat gündemi · Muhasebe Paketi',
    aciklama: 'Resmî Gazete\'den vergi, SGK, beyanname, e-belge ve muhasebeyle ilgili maddeler. Mevzuat Radarı her gün süzer.',
    maddeler
  });
}

function takvim(bugun) {
  const T = require('../docs/takvim.js');
  const y = +bugun.slice(0, 4);
  const sinir = new Date(Date.parse(bugun + 'T00:00:00Z') + 45 * 864e5).toISOString().slice(0, 10);
  const liste = T.vadeler(y).concat(T.vadeler(y + 1)).filter((v) => v.son >= bugun && v.son <= sinir);
  const maddeler = liste.map((v) => {
    // madde, son günden 10 gün önce yayımlanmış sayılır (okuyucuda sıralı görünsün)
    const yayin = new Date(Date.parse(v.son + 'T00:00:00Z') - 10 * 864e5).toISOString().slice(0, 10);
    return {
      baslik: `${okunur(v.son)} · ${v.ad}`,
      link: SITE + 'vergi-takvimi.html',
      guid: `vergi-takvimi:${v.id}:${v.son}`,
      tarih: yayin, saat: '08:00',
      kategoriler: [v.kat],
      aciklama: `${v.ad}, ${v.donem} dönemi. Son gün ${okunur(v.son)}.` + (v.kaydi ? ' Asıl son gün tatile denk geldiği için ilk iş gününe kaydı.' : '') + (v.uzatma ? ' Süre uzatıldı.' : '')
    };
  }).reverse();
  return akis({
    dosya: 'vergi-takvimi.xml', sayfa: 'vergi-takvimi.html',
    baslik: 'Yaklaşan vergi son günleri · Muhasebe Paketi',
    aciklama: 'Önümüzdeki 45 günün beyanname ve ödeme son günleri. Resmî tatil ve süre uzatmaları işlenmiştir.',
    maddeler
  });
}

function yenilikler() {
  const yol = path.join(__dirname, 'yenilikler.json');
  if (!fs.existsSync(yol)) return null;
  const v = JSON.parse(fs.readFileSync(yol, 'utf8'));
  const maddeler = [];
  for (const s of v.surumler) {
    for (const b of s.bolumler) {
      if (b.tur !== 'eklendi' && b.tur !== 'iyilestirildi') continue;
      b.maddeler.forEach((m, i) => {
        if (maddeler.length >= 30) return;
        maddeler.push({
          baslik: `${s.urun} ${s.surum}: ${m.baslik}`,
          link: `${SITE}yenilikler.html#${s.kimlik}`,
          guid: `yenilik:${s.kimlik}:${b.tur}:${i}`,
          tarih: s.tarih, saat: '12:00',
          kategoriler: [s.urun],
          aciklama: m.metin
        });
      });
    }
  }
  return akis({
    dosya: 'yenilikler.xml', sayfa: 'yenilikler.html',
    baslik: 'Muhasebe Paketi yenilikleri',
    aciklama: 'Muhasebe Paketi ve Mevzuat Radarı\'nın her sürümünde eklenen özellikler.',
    maddeler
  });
}

function hepsi(bugun) {
  bugun = bugun || istanbulBugun();
  return [gundem(), takvim(bugun), yenilikler()].filter(Boolean);
}

if (require.main === module) {
  const i = process.argv.indexOf('--bugun');
  const sonuc = hepsi(i > 0 ? process.argv[i + 1] : null);
  for (const s of sonuc) console.log(`${s.dosya}: ${s.madde} madde${s.degisti ? ' (güncellendi)' : ''}`);
}
module.exports = { hepsi, gundem, takvim, yenilikler, rfc822 };
