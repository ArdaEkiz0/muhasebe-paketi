// Kıdem/ihbar, gecikme zammı, damga vergisi ve amortisman motoru (docs/ek-hesap.js)
// ve sayfalardaki sabit metinlerin motorla uyumu.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const E = require('../docs/ek-hesap.js');
const B = require('../docs/bordro.js');
const oku = (p) => fs.readFileSync(path.join(__dirname, '..', 'docs', p), 'utf8');
const tl = (k) => (k / 100).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

test('çalışma süresi: bitiş günü dahil yıl/ay/gün', () => {
  assert.deepEqual(E.sure('2020-01-01', '2020-12-31'), { yil: 1, ay: 0, gun: 0, toplamGun: 366 });
  assert.deepEqual(E.sure('2019-03-15', '2026-12-24'), { yil: 7, ay: 9, gun: 10, toplamGun: 2842 });
  assert.equal(E.sure('2026-02-01', '2026-01-01'), null);
});

test('kıdem: tavan çıkış gününe göre, damga binde 7,59, ihbar 8 hafta ve vergisi', () => {
  const vergiFn = (m, y) => B.vergi(m, y, 'ucret');
  const r = E.kidem({ giris: '2019-03-15', cikis: '2026-12-24', brutK: 10000000, ihbar: true, oncekiMatrahK: 0, vergiFn });
  assert.equal(r.tavanK, 7372987);
  assert.equal(r.kidemBrut, 57342649);
  assert.equal(r.kidemDamga, 435231);
  assert.equal(r.ihbarHafta, 8);
  assert.equal(r.ihbarBrut, 18666667);
  assert.equal(r.ihbarGv, 2800000);
  assert.equal(E.kidemTavani('2026-06-30').tl, 64948.77);
  assert.equal(E.kidemTavani('2026-07-01').tl, 73729.87);
  assert.equal(E.kidem({ giris: '2026-01-01', cikis: '2026-06-30', brutK: 5000000 }).hakVar, false);
  assert.equal(E.ihbarHafta(E.sure('2026-01-01', '2026-05-31')), 2);
  assert.equal(E.ihbarHafta(E.sure('2025-01-01', '2026-05-31')), 4);
  assert.equal(E.ihbarHafta(E.sure('2024-01-01', '2026-05-31')), 6);
  // sayfadaki örnek motorla aynı
  const s = oku('kidem-tazminati-hesaplama.html');
  assert.ok(s.includes(tl(r.kidemBrut) + ' TL') && s.includes(tl(r.kidemNet) + ' TL'), 'kıdem örneği');
});

test('gecikme zammı: oranlar sıralı; tam ay + gün; oran değişen ay gün gün', () => {
  const o = E.GECIKME_ORANLARI;
  for (let i = 1; i < o.length; i++) assert.ok(o[i].bas > o[i - 1].bas);
  assert.equal(E.gecikmeOrani('2026-11-26').oran, 3.7);
  assert.equal(E.gecikmeOrani('2026-11-27').oran, 3.2);
  assert.equal(E.gecikme(1000000, '2026-03-26', '2026-04-26').toplamK, 37000);
  assert.equal(E.gecikme(1000000, '2026-10-26', '2026-12-25').toplamK, 68100);
  assert.equal(E.gecikme(1000000, '2026-10-26', '2026-10-26').toplamK, 0);
  assert.equal(E.gecikme(1000000, '2010-01-01', '2026-10-26').hata, 'eski');
  // sayfa dipnotu tüm oranları sayar
  const s = oku('gecikme-zammi-hesaplama.html');
  for (const x of o) {
    const [y, a, g] = x.bas.split('-');
    assert.ok(s.includes(`%${String(x.oran).replace('.', ',')} (${g}.${a}.${y})`), x.bas);
  }
  assert.ok(s.includes('681 TL'), 'örnek');
});

test('damga vergisi: oran, nüsha, üst sınır; sayfadaki maktu tablo motorla aynı', () => {
  assert.equal(E.damga(100000000, 'sozlesme', 2).toplam, 1896000);
  assert.equal(E.damga(100000000, 'kira', 1).toplam, 189000);
  const r = E.damga(1e12, 'sozlesme', 2);
  assert.ok(r.sinirlandi);
  assert.equal(r.toplam, 2 * E.DAMGA.ustSinirK);
  const s = oku('damga-vergisi-hesaplama.html');
  for (const m of E.DAMGA.maktu) assert.ok(s.includes(`<th scope="row">${m.ad}</th><td class="num" data-e="2026">${tl(m.k)} TL</td>`), m.ad);
  for (const n of E.DAMGA.nispi) assert.ok(s.includes(`value="${n.kod}"`), n.kod);
});

test('amortisman: normal, azalan (en çok %50), binek kıst; toplam maliyete eşit', () => {
  const n = E.amortisman({ maliyetK: 120000000, omur: 5, yontem: 'normal', yil: 2026, binek: true, ay: 10 });
  assert.deepEqual(n.satirlar.map((x) => x.pay), [6000000, 24000000, 24000000, 24000000, 42000000]);
  const a = E.amortisman({ maliyetK: 100000000, omur: 5, yontem: 'azalan', yil: 2026 });
  assert.equal(a.oran, 0.4);
  assert.deepEqual(a.satirlar.map((x) => x.pay), [40000000, 24000000, 14400000, 8640000, 12960000]);
  assert.equal(E.amortisman({ maliyetK: 100, omur: 3, yontem: 'azalan' }).oran, 0.5);
  for (const r of [n, a]) assert.equal(r.satirlar[r.satirlar.length - 1].kalan, 0);
  assert.equal(E.amortisman({ maliyetK: 0, omur: 5 }).hata, 'girdi');
});
