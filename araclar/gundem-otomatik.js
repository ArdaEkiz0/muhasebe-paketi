#!/usr/bin/env node
// Mevzuat gündemini kendiliğinden günceller: son N günün Resmî Gazete
// fihristini indirir, Mevzuat Radarı'nın komut satırı çekirdeğiyle
// (`mevzuat-radari ayristir`) puanlar, sayfayı + açık veriyi + RSS akışlarını
// yeniden yazar. GitHub Actions'ta her sabah çalışır
// (.github/workflows/mevzuat-gundemi.yml); elle de çalıştırılabilir.
//
// Kullanım:
//   node araclar/gundem-otomatik.js --radar <mevzuat-radari yolu> [--gun 7] [--bugun YYYY-AA-GG]
//   node araclar/gundem-otomatik.js --klasor <indirilmiş .htm klasörü> --radar <yol>   (ağsız)
//
// Çıkış kodu: 0 = en az bir gün işlendi; 2 = hiçbir gün indirilemedi/ayrıştırılamadı
// (iş akışı kırmızı yanar, sayfa bozulmaz).
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const UA = 'Mozilla/5.0 (compatible; MuhasebePaketiGundem/1.0; +https://muhasebepaketi.com.tr/mevzuat-gundemi.html)';

function arg(ad, varsayilan) {
  const i = process.argv.indexOf('--' + ad);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : varsayilan;
}
function istanbulBugun() { return new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10); }
function gunler(bugun, n) {
  const out = [];
  const t = Date.parse(bugun + 'T00:00:00Z');
  for (let i = n - 1; i >= 0; i--) out.push(new Date(t - i * 864e5).toISOString().slice(0, 10));
  return out;
}
function rgAdres(t) {
  const [y, a, g] = t.split('-');
  return `https://www.resmigazete.gov.tr/eskiler/${y}/${a}/${y}${a}${g}.htm`;
}

// Resmî Gazete fihristini curl ile indirir (curl vekil sunucu ayarlarına uyar).
// Dönüş: dosya yolu | null (o gün yayımlanmamış / bulunamadı)
function indir(t, klasor) {
  const hedef = path.join(klasor, t + '.htm');
  let kod = '000';
  for (let deneme = 1; deneme <= 3; deneme++) {
    try {
      kod = execFileSync('curl', ['-sS', '-L', '--max-time', '40', '-A', UA, '-o', hedef, '-w', '%{http_code}', rgAdres(t)], { encoding: 'utf8' }).trim();
    } catch (e) {
      kod = 'hata';
    }
    if (kod === '200' || kod === '404') break;
    execFileSync('sleep', [String(deneme * 5)]);
  }
  if (kod !== '200') return { yol: null, kod };
  const boyut = fs.statSync(hedef).size;
  // Fihrist sayfası birkaç KB'dir; hata sayfaları ve boş yanıtlar elenir.
  if (boyut < 2000) return { yol: null, kod: 'kisa' };
  return { yol: hedef, kod };
}

function ayristir(radar, htm, t, klasor) {
  const cikti = path.join(klasor, t + '.json');
  const json = execFileSync(radar, ['ayristir', htm, '--tarih', t], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  const d = JSON.parse(json);
  if (!Array.isArray(d.maddeler)) throw new Error('beklenmeyen çıktı');
  d.tarih = d.tarih || t;
  fs.writeFileSync(cikti, JSON.stringify(d));
  return { yol: cikti, madde: d.maddeler.length };
}

function main() {
  const radar = arg('radar', process.env.MEVZUAT_RADARI || 'mevzuat-radari');
  const bugun = arg('bugun', istanbulBugun());
  const n = Math.max(1, Math.min(30, parseInt(arg('gun', '7'), 10)));
  const yerel = arg('klasor', null);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gundem-'));
  const jsonlar = [];
  const rapor = [];
  for (const t of gunler(bugun, n)) {
    let htm = null, kod = 'yerel';
    if (yerel) {
      const aday = [t + '.htm', t.replace(/-/g, '') + '.htm'].map((f) => path.join(yerel, f)).find((f) => fs.existsSync(f));
      htm = aday || null;
    } else {
      const r = indir(t, tmp);
      htm = r.yol; kod = r.kod;
    }
    if (!htm) { rapor.push(`${t}: yok (${kod})`); continue; }
    try {
      const a = ayristir(radar, htm, t, tmp);
      jsonlar.push(a.yol);
      rapor.push(`${t}: ${a.madde} madde`);
    } catch (e) {
      rapor.push(`${t}: ayrıştırılamadı (${String(e.message).split('\n')[0].slice(0, 120)})`);
    }
  }
  console.log(rapor.join('\n'));
  if (!jsonlar.length) {
    console.error('Hiçbir gün işlenemedi; sayfa değiştirilmedi.');
    process.exit(2);
  }
  require('./mevzuat-gundemi-uret.js').main(jsonlar, { kontrol: bugun });
  for (const s of require('./rss-uret.js').hepsi(bugun)) console.log(`${s.dosya}: ${s.madde} madde${s.degisti ? ' (güncellendi)' : ''}`);
  fs.rmSync(tmp, { recursive: true, force: true });
}

if (require.main === module) main();
module.exports = { gunler, rgAdres };
