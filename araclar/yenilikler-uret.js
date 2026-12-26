#!/usr/bin/env node
// "Yenilikler" sayfasını uygulamaların değişiklik günlüklerinden üretir.
//
// Kullanım:
//   node araclar/yenilikler-uret.js --paket <kdv-capraz-kontrol-kaynak/CHANGELOG.md> \
//        [--radar <mevzuat-radari/CHANGELOG.md>] [--surum 12]
//   (yalnız biri verilirse öbür uygulamanın sürümleri önceki JSON'dan korunur)
//   node araclar/yenilikler-uret.js --radar-tarihleri <releases.json>  (GitHub releases yanıtından surum-tarihleri.json)
//   node araclar/yenilikler-uret.js --yeniden      (yalnız sayfayı ve RSS'i JSON'dan yeniden yazar)
//
// Müşteriye yalnız "Eklendi", "Düzeltildi" ve "Hızlandı" bölümleri gider;
// iç işler (CI, test, yayın, sunucu, Cloudflare...) elenir, PR numaraları ve
// kod adları silinir. Sonuç araclar/yenilikler.json'a yazılır (elle düzeltilebilir:
// "gizle": true alan madde sayfaya çıkmaz), docs/yenilikler.html'deki
// <!-- YENILIK:BAS --> ... <!-- YENILIK:SON --> arası ve docs/yenilikler.xml yenilenir.
// Radar günlüğünde tarih yoksa araclar/surum-tarihleri.json'dan alınır.
'use strict';
const fs = require('fs');
const path = require('path');

const KOK = path.join(__dirname, '..');
const VERI = path.join(__dirname, 'yenilikler.json');
const TARIH = path.join(__dirname, 'surum-tarihleri.json');
const SAYFA = path.join(KOK, 'docs', 'yenilikler.html');
const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

const BOLUM = { eklendi: 'eklendi', düzeltildi: 'duzeltildi', hızlandı: 'iyilestirildi', iyileştirildi: 'iyilestirildi' };
const BOLUM_AD = { eklendi: 'Yeni', iyilestirildi: 'Daha hızlı, daha iyi', duzeltildi: 'Düzeltildi' };
// Müşteriyi ilgilendirmeyen iç işler
const IC = /\b(CI|GitHub|Actions|runner|pytest|testler?i?\b|lint|refactor|Cloudflare|User-Agent|wrangler|worker|yayın (doğrulaması|aracı|altyapısı|kapısı)|derleme|PyInstaller|bekçi|site_yayinla|orchestrator|admin uç|geri çağrı|PR)\b|(^|[^a-zçğıöşü])deneme([^a-zçğıöşü]|$)|trial|ücretsiz|github/i;

function kacis(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function okunur(t) {
  if (!t) return '';
  const d = new Date(t + 'T00:00:00Z');
  return d.getUTCDate() + ' ' + AYLAR[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
}

// Bir maddenin metnini sadeleştirir: PR numaraları, kod adları, markdown.
function sadelestir(s) {
  return s
    .replace(/\s*\((?:#\d+(?:,\s*)?)+\)/g, '')
    .replace(/\s*\(`[^`]*`\)/g, '')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}
// Başlık: kalın giriş cümlesi, yoksa ilk ":" öncesi, yoksa ilk cümle (kısaltılmış)
function baslikAyir(ham) {
  const kalin = /^\*\*(.+?)\*\*\s*(.*)$/.exec(ham);
  if (kalin) return { baslik: kalin[1].replace(/[.:]$/, ''), metin: (kalin[2] || '').replace(/\*\*/g, '') };
  const temiz = ham.replace(/\*\*/g, '');
  const iki = temiz.indexOf(': ');
  if (iki >= 3 && iki < 90) return { baslik: temiz.slice(0, iki), metin: temiz.slice(iki + 2) };
  const nokta = temiz.search(/[^\d\s]\.\s/);
  if (nokta > 8 && nokta < 110) return { baslik: temiz.slice(0, nokta + 1), metin: temiz.slice(nokta + 3) };
  return { baslik: temiz.replace(/\.$/, ''), metin: '' };
}

function ayristir(metin, urun, tarihler) {
  const surumler = [];
  let s = null, b = null, madde = null;
  const bitir = () => { if (madde && b) b.ham.push(madde); madde = null; };
  for (const satir of metin.split(/\r?\n/)) {
    let m;
    if ((m = /^## \[?(\d+\.\d+\.\d+)\]?(?:\s*[-—]\s*(\d{4}-\d{2}-\d{2}))?(?:\s*[-—]\s*(.+))?/.exec(satir))) {
      bitir();
      s = { urun, surum: m[1], tarih: m[2] || (tarihler[urun] || {})[m[1]] || null, konu: m[3] || '', bolumler: [] };
      surumler.push(s); b = null;
      continue;
    }
    if (/^## /.test(satir)) { bitir(); s = null; b = null; continue; }
    if ((m = /^### (\S+)/.exec(satir))) {
      bitir();
      const tur = s && BOLUM[m[1].toLocaleLowerCase('tr')];
      // "### Düzeltildi — CI: ..." gibi başlıklı bölümler: başlık da süzgeçten geçer
      b = tur && !IC.test(satir) ? { tur, ham: [] } : null;
      if (b) s.bolumler.push(b);
      continue;
    }
    if (!b) continue;
    if ((m = /^\s*[-*] (.+)/.exec(satir)) && !/^\s{4,}/.test(satir)) { bitir(); madde = m[1]; continue; }
    if (madde && /^\s+\S/.test(satir)) madde += ' ' + satir.trim();
    else if (!satir.trim()) bitir();
  }
  bitir();
  for (const sr of surumler) {
    for (const bl of sr.bolumler) {
      bl.maddeler = bl.ham.filter((h) => !IC.test(h)).map((h) => baslikAyir(sadelestir(h)))
        .filter((x) => x.baslik.length > 3);
      delete bl.ham;
    }
    sr.bolumler = sr.bolumler.filter((bl) => bl.maddeler.length);
    sr.kimlik = (sr.urun === 'Mevzuat Radarı' ? 'radar-' : 'paket-') + sr.surum.replace(/\./g, '-');
  }
  // tarihi olmayan sürüm yayımlanmamıştır (Radar'da sürüm-tarihleri dosyasında yok)
  return surumler.filter((sr) => sr.bolumler.length && sr.tarih);
}

function sayilar(sr) {
  const o = { eklendi: 0, iyilestirildi: 0, duzeltildi: 0 };
  for (const b of sr.bolumler) o[b.tur] += b.maddeler.filter((m) => !m.gizle).length;
  return o;
}

function htmlUret(veri) {
  let o = '';
  for (const sr of veri.surumler) {
    const n = sayilar(sr);
    const toplam = n.eklendi + n.iyilestirildi + n.duzeltildi;
    if (!toplam) continue;
    o += `    <article class="yn-surum" id="${sr.kimlik}" data-urun="${kacis(sr.urun)}" data-surum="${sr.surum}" data-tarih="${sr.tarih || ''}" data-eklendi="${n.eklendi}" data-iyilestirildi="${n.iyilestirildi}" data-duzeltildi="${n.duzeltildi}">\n`;
    o += `      <header class="yn-ust"><span class="yn-urun yn-urun--${sr.urun === 'Mevzuat Radarı' ? 'radar' : 'paket'}">${kacis(sr.urun)}</span><h2 class="yn-baslik">Sürüm ${sr.surum}${sr.konu ? ' · ' + kacis(sr.konu) : ''}</h2>`;
    if (sr.tarih) o += `<time class="yn-tarih" datetime="${sr.tarih}">${okunur(sr.tarih)}</time>`;
    o += '</header>\n';
    for (const b of sr.bolumler) {
      const g = b.maddeler.filter((m) => !m.gizle);
      if (!g.length) continue;
      o += `      <h3 class="yn-bolum yn-bolum--${b.tur}">${BOLUM_AD[b.tur]}</h3>\n      <ul class="yn-liste">\n`;
      for (const m of g) {
        const ek = !m.metin ? '' : /^[a-zçğıöşü]/.test(m.metin) ? ':' : '.';
        o += `        <li><b>${kacis(m.baslik)}${ek}</b>${m.metin ? ' ' + kacis(m.metin) : ''}</li>\n`;
      }
      o += '      </ul>\n';
    }
    o += '    </article>\n';
  }
  return o;
}

function yaz(veri) {
  fs.writeFileSync(VERI, JSON.stringify(veri, null, 1) + '\n');
  let s = fs.readFileSync(SAYFA, 'utf8');
  const bas = '<!-- YENILIK:BAS -->', son = '<!-- YENILIK:SON -->';
  const i = s.indexOf(bas), j = s.indexOf(son);
  if (i < 0 || j < i) throw new Error('işaretler yok: ' + SAYFA);
  s = s.slice(0, i + bas.length) + '\n' + htmlUret(veri) + '    ' + s.slice(j);
  const enYeni = veri.surumler.map((x) => x.tarih).filter(Boolean).sort().pop();
  if (enYeni) {
    s = s.replace(/(<span data-yenilik-tarih>)[^<]*(<\/span>)/, '$1' + okunur(enYeni) + '$2');
    s = s.replace(/"dateModified": "[^"]*"/, '"dateModified": "' + enYeni + '"');
  }
  fs.writeFileSync(SAYFA, s);
  require('./rss-uret.js').yenilikler();
}

function main() {
  const arg = (ad) => { const i = process.argv.indexOf('--' + ad); return i > 0 ? process.argv[i + 1] : null; };
  const rt = arg('radar-tarihleri');
  if (rt) {
    const t = fs.existsSync(TARIH) ? JSON.parse(fs.readFileSync(TARIH, 'utf8')) : {};
    t['Mevzuat Radarı'] = t['Mevzuat Radarı'] || {};
    for (const r of JSON.parse(fs.readFileSync(rt, 'utf8'))) {
      if (r.draft || r.prerelease || !r.published_at) continue;
      t['Mevzuat Radarı'][String(r.tag_name).replace(/^v/, '')] = r.published_at.slice(0, 10);
    }
    fs.writeFileSync(TARIH, JSON.stringify(t, null, 1) + '\n');
    if (!arg('radar') && !arg('paket')) return;
  }
  if (process.argv.includes('--yeniden')) { yaz(JSON.parse(fs.readFileSync(VERI, 'utf8'))); console.log('yenilikler yeniden yazıldı'); return; }
  const paket = arg('paket'), radar = arg('radar');
  const adet = parseInt(arg('surum') || '12', 10);
  if (!paket && !radar) { console.error('kullanım: node araclar/yenilikler-uret.js --paket <CHANGELOG.md> [--radar <CHANGELOG.md>]'); process.exit(1); }
  const tarihler = fs.existsSync(TARIH) ? JSON.parse(fs.readFileSync(TARIH, 'utf8')) : {};
  // önceki JSON'daki elle "gizle" işaretleri korunur
  const eski = fs.existsSync(VERI) ? JSON.parse(fs.readFileSync(VERI, 'utf8')) : { surumler: [] };
  const gizli = new Set();
  for (const s of eski.surumler) for (const b of s.bolumler) for (const m of b.maddeler) if (m.gizle) gizli.add(s.kimlik + '|' + m.baslik);
  let surumler = [];
  if (paket) surumler = surumler.concat(ayristir(fs.readFileSync(paket, 'utf8'), 'Muhasebe Paketi', tarihler).slice(0, adet));
  if (radar) surumler = surumler.concat(ayristir(fs.readFileSync(radar, 'utf8'), 'Mevzuat Radarı', tarihler).slice(0, Math.ceil(adet / 2)));
  // Yalnız bir günlük verildiyse öbür uygulamanın sürümleri önceki JSON'dan korunur
  // (site_yayinla yalnız paketi, günlük iş akışı yalnız Radar'ı verir).
  if (!paket) surumler = surumler.concat(eski.surumler.filter((x) => x.urun === 'Muhasebe Paketi'));
  if (!radar) surumler = surumler.concat(eski.surumler.filter((x) => x.urun === 'Mevzuat Radarı'));
  for (const s of surumler) for (const b of s.bolumler) for (const m of b.maddeler) if (gizli.has(s.kimlik + '|' + m.baslik)) m.gizle = true;
  surumler.sort((a, b) => ((b.tarih || '') > (a.tarih || '') ? 1 : (b.tarih || '') < (a.tarih || '') ? -1 : 0));
  const veri = { surumler };
  yaz(veri);
  console.log('yenilikler:', surumler.length, 'sürüm,', surumler.reduce((a, s) => a + s.bolumler.reduce((x, b) => x + b.maddeler.length, 0), 0), 'madde');
}

if (require.main === module) main();
module.exports = { ayristir, sadelestir, baslikAyir, htmlUret, IC };
