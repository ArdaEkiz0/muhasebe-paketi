'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../docs/takvim.js');

const bul = (yil, id, ham) => T.vadeler(yil).find((v) => v.id === id && v.ham === ham);

test('VUK 18: hafta sonu ve tam gün tatil ilk iş gününe kayar', () => {
  // 28 Mart 2027 Pazar → 29 Mart Pazartesi
  assert.equal(bul(2027, 'kdv-aylik', '2027-03-28').son, '2027-03-29');
  // 26 Aralık 2027 Pazar → 27 Aralık
  assert.equal(bul(2027, 'muhtasar-aylik', '2027-12-26').son, '2027-12-27');
  // 17 Mayıs 2027 Kurban Bayramı (16-19 Mayıs) → 20 Mayıs Perşembe
  assert.equal(bul(2027, 'gecici', '2027-05-17').son, '2027-05-20');
  // 1 Mayıs düşerse kayar; 31 Mart 2027 Çarşamba kaymaz
  assert.equal(bul(2027, 'gelir', '2027-03-31').son, '2027-03-31');
  // 30 Nisan 2027 Cuma: kurumlar kaymaz
  assert.equal(bul(2027, 'kurumlar', '2027-04-30').son, '2027-04-30');
});

test('dönem adları: aylık bir önceki ay, geçici vergi iki ay geride biten çeyrek', () => {
  assert.equal(bul(2027, 'kdv-aylik', '2027-01-28').donem, 'Aralık 2026');
  assert.equal(bul(2027, 'gecici', '2027-02-17').donem, 'Ekim–Aralık 2026');
  assert.equal(bul(2027, 'gecici', '2027-11-17').donem, 'Temmuz–Eylül 2027');
  assert.equal(bul(2027, 'kdv-ucaylik', '2027-04-28').donem, 'Ocak–Mart 2027');
  assert.equal(bul(2027, 'edefter-gv', '2027-05-10').donem, 'Ocak 2027');
  // Aralık dönemi beratı (Nisan) özel süreye tabi, listede yok
  assert.equal(bul(2027, 'edefter-gv', '2027-04-10'), undefined);
});

test('geri sayım: 24 Aralık 2026 → Kasım dönemi KDV 28 Aralık, 4 gün', () => {
  const s = T.seritMetni('2026-12-24', false);
  assert.equal(s.son, '2026-12-28');
  assert.equal(s.kalan, 4);
  assert.match(s.metin, /^Kasım 2026 dönemi KDV beyannamesine 4 gün kaldı$/);
  assert.equal(s.tarih, '28 Aralık Pazartesi');
  assert.equal(T.seritMetni('2026-12-28', false).metin, 'Kasım 2026 dönemi KDV beyannamesine son gün bugün');
  // son gün geçince bir sonraki aya geçer
  assert.equal(T.seritMetni('2026-12-29', false).son, '2027-01-28');
  assert.match(T.seritMetni('2026-12-24', true).metin, /^November 2026 VAT return is due in 4 days$/);
});

test('bugün Türkiye saatine göre: 23.30 UTC ertesi gün sayılır', () => {
  assert.equal(T.bugun(new Date('2026-12-24T21:30:00Z')), '2026-12-25');
  assert.equal(T.bugun(new Date('2026-12-24T20:30:00Z')), '2026-12-24');
});

test('yıl listesi sıralı ve her kalem en az bir kez var', () => {
  const l = T.vadeler(2027);
  for (let i = 1; i < l.length; i++) assert.ok(l[i - 1].son <= l[i].son);
  for (const k of T.KALEMLER) assert.ok(l.some((v) => v.id === k.id), k.id);
  // aylık KDV 12 kez
  assert.equal(l.filter((v) => v.id === 'kdv-aylik').length, 12);
});
