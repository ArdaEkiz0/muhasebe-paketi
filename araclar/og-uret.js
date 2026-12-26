#!/usr/bin/env node
// Sayfaya özel paylaşım görsellerini (1200×630, og:image) üretir. Mevcut
// og-*.png düzeninin aynısı + sağda konuya uygun küçük bir grafik motifi.
// Playwright gerekir:  NODE_PATH=$(npm root -g) node araclar/og-uret.js [ad...]
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const DOCS = path.join(__dirname, '..', 'docs');
const font = (w) => 'data:font/woff2;base64,' + fs.readFileSync(path.join(DOCS, 'vendor/fonts/ClashGrotesk-' + w + '.woff2')).toString('base64');

// motif: 'cubuk' | 'cizgi' | 'halka' | 'yatay' | 'takvim' | 'liste'
const GORSELLER = {
  'og-kidem': { ust: 'Kıdem ve ihbar tazminatı', baslik: 'Kıdem tazminatını<br>tavanıyla hesaplayın.', alt: '2026 tavanı, damga vergisi, ihbar süresi ve gelir vergisi; grafikli döküm.', etiket: ['Tavan', 'İhbar', 'Net tutar'], motif: 'halka' },
  'og-gecikme': { ust: 'Gecikme zammı', baslik: 'Gecikme zammı,<br>güncel %3,2 oranla.', alt: '2010\'dan bugüne tüm oran değişiklikleri ay ay ve gün gün uygulanır.', etiket: ['6183 md. 51', 'VUK 112', 'Gün hesabı'], motif: 'cizgi' },
  'og-damga': { ust: 'Damga vergisi', baslik: 'Damga vergisi,<br>nüsha nüsha.', alt: 'Sözleşme, kira, makbuz; 2026 üst sınırı ve beyanname maktu tutarları.', etiket: ['Binde 9,48', 'Kira 1,89', 'Maktu'], motif: 'yatay' },
  'og-amortisman': { ust: 'Amortisman', baslik: 'Amortisman planı,<br>yıl yıl.', alt: 'Normal ve azalan bakiyeler, binek otomobil kıst amortismanı, net defter değeri.', etiket: ['Normal', 'Azalan', 'Kıst'], motif: 'cubuk' },
  'og-hesaplamalar': { ust: 'Hesaplayıcılar', baslik: 'On bir hesap,<br>tek sayfada.', alt: 'KDV, tevkifat, stopaj, maaş, işveren maliyeti, gelir vergisi, kıdem, gecikme, damga, amortisman.', etiket: ['Tarayıcıda', 'Kayıtsız', 'Veri gitmez'], motif: 'liste' },
  'og-yenilikler': { dip: 'Güncellemeler yıllık lisansa dahil', ust: 'Yenilikler', baslik: 'Her sürümde<br>ne değişti?', alt: 'Muhasebe Paketi ve Mevzuat Radarı sürüm notları, sade dille. RSS ile takip edin.', etiket: ['Yeni', 'İyileştirme', 'Düzeltme'], motif: 'cubuk' },
  'og-gundem': { dip: 'Mevzuat Radarı ile her gün süzülür', ust: 'Mevzuat gündemi', baslik: 'Resmî Gazete\'den<br>mesleği ilgilendirenler.', alt: 'Her sabah kendiliğinden güncellenir; vergi, SGK, beyanname, e-belge. RSS ile takip edin.', etiket: ['Her sabah', 'RSS', 'Resmî metin'], motif: 'yatay' },
  'og-takvim': { dip: 'Mevzuat Radarı son günleri hatırlatır', ust: 'Vergi takvimi 2027', baslik: 'Beyanname ve ödeme<br>son günleri.', alt: 'Resmî tatil ve hafta sonu kaydırmalarıyla; takviminize tek dosyayla ekleyin.', etiket: ['.ics', 'RSS', 'Tatil kaydırma'], motif: 'takvim' },
  'og-maas': { ust: 'Maaş hesaplama', baslik: 'Brütten nete,<br>12 ay dökümüyle.', alt: 'SGK, işsizlik, gelir vergisi dilimi, damga ve asgari ücret istisnası.', etiket: ['Brüt → net', 'Net → brüt', '2027'], motif: 'cubuk' },
  'og-hesap-kdv': { ust: 'KDV ve stopaj hesaplama', baslik: 'KDV, tevkifat,<br>stopaj; anında.', alt: 'KDV dahil ve hariç tutar, tevkif edilen KDV, serbest meslek makbuzu.', etiket: ['%1 · %10 · %20', 'Tevkifat', 'Stopaj'], motif: 'halka' }
};

function motifSvg(m) {
  const A = '#2563eb', T = '#0d9488', O = '#d97706', S = '#334155';
  if (m === 'cubuk') {
    const h = [70, 120, 105, 160, 150, 210, 250];
    return h.map((v, i) => `<rect x="${i * 46}" y="${280 - v}" width="32" height="${v}" fill="${i === h.length - 1 ? A : i % 2 ? '#1e3a8a' : '#1d4ed8'}"/>`).join('') +
      `<path d="M16 230 L62 205 L108 190 L154 160 L200 140 L246 95 L292 60" fill="none" stroke="${O}" stroke-width="4"/>` +
      `<circle cx="292" cy="60" r="7" fill="#0f172a" stroke="${O}" stroke-width="4"/>`;
  }
  if (m === 'cizgi') {
    return `<defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${A}" stop-opacity=".45"/><stop offset="1" stop-color="${A}" stop-opacity="0"/></linearGradient></defs>` +
      '<path d="M0 270 L60 240 L120 205 L180 170 L230 140 L240 138 L300 115 L320 106 L320 280 L0 280 Z" fill="url(#g)"/>' +
      `<path d="M0 270 L60 240 L120 205 L180 170 L230 140 L240 138 L300 115 L320 106" fill="none" stroke="${A}" stroke-width="5" stroke-linejoin="round"/>` +
      `<line x1="235" y1="40" x2="235" y2="280" stroke="${O}" stroke-width="3" stroke-dasharray="8 6"/><text x="245" y="58" fill="${O}" font-size="22" font-weight="600">%3,2</text>`;
  }
  if (m === 'halka') {
    return `<g transform="translate(160 150)"><circle r="110" fill="none" stroke="${S}" stroke-width="44"/>` +
      `<circle r="110" fill="none" stroke="${A}" stroke-width="44" stroke-dasharray="520 692" transform="rotate(-90)"/>` +
      `<circle r="110" fill="none" stroke="${T}" stroke-width="44" stroke-dasharray="110 692" stroke-dashoffset="-520" transform="rotate(-90)"/>` +
      `<circle r="110" fill="none" stroke="${O}" stroke-width="44" stroke-dasharray="40 692" stroke-dashoffset="-630" transform="rotate(-90)"/></g>`;
  }
  if (m === 'yatay') {
    const v = [300, 230, 190, 140, 90, 60];
    return v.map((w, i) => `<rect x="0" y="${i * 46}" width="320" height="28" fill="#1e293b"/><rect x="0" y="${i * 46}" width="${w}" height="28" fill="${i === 0 ? A : '#3b5bdb'}" opacity="${i === 0 ? 1 : 0.75 - i * 0.08}"/>`).join('');
  }
  if (m === 'takvim') {
    let o = `<rect x="0" y="0" width="320" height="280" fill="#111c33" stroke="#334155" stroke-width="2"/><rect x="0" y="0" width="320" height="50" fill="${A}"/><text x="20" y="34" fill="#fff" font-size="24" font-weight="600">Ocak 2027</text>`;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) {
      const vurgu = (r === 3 && c === 1) || (r === 1 && c === 3);
      o += `<rect x="${14 + c * 43}" y="${66 + r * 52}" width="34" height="40" fill="${vurgu ? O : '#1e293b'}"/>`;
    }
    return o;
  }
  // liste
  return [0, 1, 2, 3].map((i) => `<rect x="0" y="${i * 70}" width="320" height="56" fill="#111c33" stroke="#334155" stroke-width="2"/><rect x="16" y="${i * 70 + 16}" width="24" height="24" fill="none" stroke="${[A, T, O, A][i]}" stroke-width="4"/><rect x="58" y="${i * 70 + 18}" width="${[170, 210, 140, 190][i]}" height="10" fill="#cbd5e1"/><rect x="58" y="${i * 70 + 34}" width="${[110, 90, 130, 80][i]}" height="7" fill="#64748b"/>`).join('');
}

function html(g) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:C;src:url(${font(400)}) format('woff2');font-weight:400}
@font-face{font-family:C;src:url(${font(600)}) format('woff2');font-weight:600}
*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;background:#0f172a;font-family:C,sans-serif;color:#fff;position:relative;overflow:hidden}
.serit{position:absolute;left:0;top:0;bottom:0;width:10px;background:#2563eb}
.kose{position:absolute;right:0;top:0;width:0;height:0;border-top:130px solid #1b2a47;border-left:130px solid transparent}
.ic{position:absolute;left:72px;top:58px;width:700px}
.ust{color:#7aa2f7;font-size:19px;letter-spacing:.01em;text-transform:uppercase}
h1{font-size:54px;line-height:1.16;font-weight:600;margin-top:40px;letter-spacing:-.01em}
p{color:#94a3b8;font-size:21px;line-height:1.45;margin-top:22px;width:640px}
.et{display:flex;gap:18px;margin-top:40px}.et span{border:1px solid #3b5bdb;background:#16213d;border-radius:24px;padding:11px 18px;font-size:18px}
.alt{position:absolute;left:72px;bottom:46px;color:#94a3b8;font-size:15px}
svg{position:absolute;right:72px;top:175px}
</style></head><body><div class="serit"></div><div class="kose"></div>
<div class="ic"><div class="ust">Muhasebe Paketi · ${g.ust}</div><h1>${g.baslik}</h1><p>${g.alt}</p>
<div class="et">${g.etiket.map((e) => `<span>${e}</span>`).join('')}</div></div>
<svg width="320" height="280" viewBox="0 0 320 280" font-family="C">${motifSvg(g.motif)}</svg>
<div class="alt">${g.dip || 'Tarayıcıda çalışır, kayıt gerektirmez'} — muhasebepaketi.com.tr</div></body></html>`;
}

(async () => {
  const adlar = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(GORSELLER);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  for (const ad of adlar) {
    const g = GORSELLER[ad];
    if (!g) { console.error('bilinmeyen: ' + ad); continue; }
    await p.setContent(html(g), { waitUntil: 'load' });
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(DOCS, ad + '.png') });
    console.log('yazıldı: docs/' + ad + '.png');
  }
  await b.close();
})();
