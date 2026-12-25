#!/usr/bin/env node
// Sitemap'teki tüm adresleri IndexNow'a bildirir (Bing, Yandex, Seznam, Naver).
// Kullanım: node araclar/indexnow-gonder.js            (tüm sitemap)
//           node araclar/indexnow-gonder.js kdv.html   (yalnız verilen sayfalar)
// Yayından (main'e merge) ~1 dk sonra çalıştırın; anahtar dosyası canlıda olmalı.
'use strict';
const fs = require('fs');
const path = require('path');

const HOST = 'muhasebepaketi.com.tr';
const KEY = '1962bceef069877a6ab164aee372b68a';
const DOCS = path.join(__dirname, '..', 'docs');

let urller;
const arg = process.argv.slice(2);
if (arg.length) {
  urller = arg.map((p) => `https://${HOST}/${p.replace(/^\/+/, '')}`);
} else {
  const sm = fs.readFileSync(path.join(DOCS, 'sitemap.xml'), 'utf8');
  urller = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
}

fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({
    host: HOST,
    key: KEY,
    keyLocation: `https://${HOST}/${KEY}.txt`,
    urlList: urller,
  }),
}).then((r) => {
  console.log(`IndexNow: HTTP ${r.status} (${urller.length} adres)`);
  if (r.status >= 300) process.exitCode = 1;
}).catch((e) => { console.error('IndexNow hatası:', e.message); process.exitCode = 1; });
