#!/usr/bin/env node
// Mevzuat gündemi sayfasını Mevzuat Radarı çıktılarından üretir.
//
// Kullanım:
//   node araclar/mevzuat-gundemi-uret.js <radar-json>...
//
// <radar-json>: `mevzuat-radari ayristir <gün.htm> --tarih YYYY-AA-GG` ya da
// `mevzuat-radari indir YYYY-AA-GG` çıktısı (tek gün, "tarih" ve "maddeler").
// Seçilen maddeler araclar/mevzuat-gundemi.json'a eklenir (bağlantıya göre
// tekil), son 60 gün tutulur ve docs/mevzuat-gundemi.html içindeki
// <!-- GUNDEM:BAS --> ... <!-- GUNDEM:SON --> arası yeniden yazılır.
//
// Seçim kuralı: puan >= ESIK ve "diğer" dışında en az bir mesleki kategori;
// bazı kategoriler için başlıkta mesleki iz de aranır (KOSUL). Elle eklenen
// "not" alanı korunur. Kural değişirse veriyi sıfırdan üretmek için
// araclar/mevzuat-gundemi.json silinip tüm günler yeniden verilir.
'use strict';
const fs = require('fs');
const path = require('path');

const KOK = path.join(__dirname, '..');
const VERI = path.join(__dirname, 'mevzuat-gundemi.json');
const SAYFA = path.join(KOK, 'docs', 'mevzuat-gundemi.html');
// Sayfadaki grafikler ve dışarıdan okumak isteyenler için açık veri
const ACIK_VERI = path.join(KOK, 'docs', 'mevzuat-gundemi.json');
const ESIK = 25;
const GUN_SAKLA = 60;

const ETIKET = {
  vergi: 'Vergi', 'sgk-prim': 'SGK / Prim', beyanname: 'Beyanname', 'e-belge': 'E-Belge',
  muhasebe: 'Muhasebe', 'tesvik-istisna': 'Teşvik / İstisna', 'ceza-yaptirim': 'Ceza / Yaptırım',
  'amme-alacagi': 'Amme Alacağı', 'gumruk-dis-ticaret': 'Gümrük / Dış Ticaret',
  'calisma-asgari-ucret': 'Çalışma / Asgari Ücret',
};
const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

// Radar'ın kategorisi tek başına yetmeyen durumlar: başlıkta mesleki bir iz
// aranır (örneğin "sigorta" kelimesi özel sigorta şirketlerini de yakalar).
const KOSUL = {
  'sgk-prim': (b) => /sosyal sigorta|5510|sgk|prim|bağ-?kur|genel sağlık sigortası|sigortalı/i.test(b)
    && !/reasürans|şirketlerinin|motorlu araç|tarım sigortaları|zorunlu mali sorumluluk|mevduat sigorta/i.test(b),
  muhasebe: (b) => !/odalar ve borsalar|bütçe ve muhasebe yönetmeliği|üniversite/i.test(b),
  'calisma-asgari-ucret': (b) => /asgari ücret/i.test(b),
  'ceza-yaptirim': (b) => /vergi|usulsüzlük|amme|sgk|prim/i.test(b),
};

function secilir(m) {
  if (m.puan < ESIK) return false;
  const k = (m.kategoriler || []).filter((x) => x !== 'diger' && ETIKET[x]);
  return k.some((x) => !KOSUL[x] || KOSUL[x](m.baslik));
}

function kacis(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Bağlantı yalnız Resmî Gazete'nin https adresi olabilir. Radar çıktısı dış
// kaynaktan ayrıştırıldığı için "javascript:" ya da başka alan adına giden bir
// bağlantı sayfaya yazılmaz (24 Ara 2026 güvenlik taraması).
function baglantiGuvenli(u) {
  return /^https:\/\/www\.resmigazete\.gov\.tr\/[^\s"'<>]*$/.test(String(u || ''));
}

function tarihOku(t) {
  const [y, a, g] = t.split('-').map(Number);
  return new Date(Date.UTC(y, a - 1, g));
}
function okunur(t) {
  const d = tarihOku(t);
  return d.getUTCDate() + ' ' + AYLAR[d.getUTCMonth()] + ' ' + d.getUTCFullYear() + ', ' + GUNLER[d.getUTCDay()];
}

function htmlUret(kayitlar) {
  const gunler = new Map();
  for (const k of kayitlar) {
    if (!gunler.has(k.tarih)) gunler.set(k.tarih, []);
    gunler.get(k.tarih).push(k);
  }
  const sirali = [...gunler.keys()].sort().reverse();
  if (!sirali.length) return '    <p class="muted">Bu dönemde mesleği ilgilendiren madde yok.</p>\n';
  let o = '';
  for (const t of sirali) {
    o += '    <section class="mg-gun" id="g' + t.replace(/-/g, '') + '">\n';
    o += '      <h2 class="mg-tarih"><time datetime="' + t + '">' + okunur(t) + '</time></h2>\n';
    o += '      <ul class="mg-liste">\n';
    for (const k of gunler.get(t).sort((a, b) => b.puan - a.puan)) {
      const et = k.kategoriler.filter((x) => ETIKET[x]).map((x) => '<span class="mg-etiket">' + ETIKET[x] + '</span>').join('');
      o += '        <li>\n';
      o += '          <p class="mg-ust">' + et + '<span class="mg-kaynak">' + kacis(k.kaynak) + '</span></p>\n';
      o += '          <a class="mg-baslik" href="' + kacis(k.baglanti) + '" rel="noopener">' + kacis(k.baslik) + '</a>\n';
      if (k.not) o += '          <p class="mg-not">' + kacis(k.not) + '</p>\n';
      o += '        </li>\n';
    }
    o += '      </ul>\n    </section>\n';
  }
  return o;
}

function main(dosyalar, secenek) {
  secenek = secenek || {};
  let veri = fs.existsSync(VERI) ? JSON.parse(fs.readFileSync(VERI, 'utf8')) : { kayitlar: [] };
  const var_ = new Map(veri.kayitlar.map((k) => [k.baglanti, k]));
  for (const f of dosyalar) {
    const d = JSON.parse(fs.readFileSync(f, 'utf8'));
    const tarih = d.tarih;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tarih || '')) throw new Error(f + ': tarih yok');
    for (const m of d.maddeler || []) {
      if (!secilir(m)) continue;
      if (!baglantiGuvenli(m.baglanti)) {
        console.warn('atlandı (güvensiz bağlantı): ' + String(m.baglanti).slice(0, 120));
        continue;
      }
      const eski = var_.get(m.baglanti);
      var_.set(m.baglanti, {
        tarih, puan: m.puan, kaynak: 'Resmî Gazete', baslik: m.baslik.trim(), baglanti: m.baglanti,
        kategoriler: (m.kategoriler || []).filter((x) => ETIKET[x]),
        ...(eski && eski.not ? { not: eski.not } : {}),
      });
    }
  }
  const tumu = [...var_.values()].sort((a, b) => (a.tarih < b.tarih ? 1 : a.tarih > b.tarih ? -1 : b.puan - a.puan));
  const enYeni = tumu.length ? tarihOku(tumu[0].tarih) : new Date();
  const sinir = new Date(enYeni.getTime() - GUN_SAKLA * 864e5);
  const eskiKontrol = veri.kontrol || null;
  veri = { guncellendi: tumu.length ? tumu[0].tarih : null, kontrol: secenek.kontrol || eskiKontrol, kayitlar: tumu.filter((k) => tarihOku(k.tarih) >= sinir) };
  if (!veri.kontrol) delete veri.kontrol;
  fs.writeFileSync(VERI, JSON.stringify(veri, null, 1) + '\n');
  const acik = {
    guncellendi: veri.guncellendi,
    kontrol: veri.kontrol || veri.guncellendi,
    kaynak: 'Resmî Gazete, Mevzuat Radarı puanlaması',
    etiketler: ETIKET,
    kayitlar: veri.kayitlar.map((k) => ({ tarih: k.tarih, baslik: k.baslik, baglanti: k.baglanti, kategoriler: k.kategoriler, puan: k.puan }))
  };
  fs.writeFileSync(ACIK_VERI, JSON.stringify(acik) + '\n');

  let s = fs.readFileSync(SAYFA, 'utf8');
  const bas = '<!-- GUNDEM:BAS -->', son = '<!-- GUNDEM:SON -->';
  const i = s.indexOf(bas), j = s.indexOf(son);
  if (i < 0 || j < i) throw new Error('işaretler yok: ' + SAYFA);
  s = s.slice(0, i + bas.length) + '\n' + htmlUret(veri.kayitlar) + '    ' + s.slice(j);
  if (veri.guncellendi) {
    s = s.replace(/(<span data-gundem-tarih>)[^<]*(<\/span>)/, '$1' + okunur(veri.guncellendi).replace(/, .*/, '') + '$2');
    s = s.replace(/"dateModified": "[^"]*"/, '"dateModified": "' + veri.guncellendi + '"');
  }
  if (veri.kontrol) s = s.replace(/(<span data-gundem-kontrol>)[^<]*(<\/span>)/, '$1' + okunur(veri.kontrol).replace(/, .*/, '') + '$2');
  fs.writeFileSync(SAYFA, s);
  console.log('gündem:', veri.kayitlar.length, 'madde, son', veri.guncellendi);
}

if (require.main === module) {
  const a = process.argv.slice(2);
  if (!a.length) { console.error('kullanım: node araclar/mevzuat-gundemi-uret.js <radar-json>... (yalnız yeniden yazmak için: --yeniden)'); process.exit(1); }
  main(a.filter((x) => x !== '--yeniden'));
}
module.exports = { secilir, htmlUret, okunur, baglantiGuvenli, main, ETIKET };
