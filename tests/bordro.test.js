// node --test tests/  — bordro motorunun yayımlanmış örneklerle karşılaştırması.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('../docs/bordro.js');

const k = (tl) => Math.round(tl * 100);

test('2026 asgari ücret: her ay net 28.075,50, vergi ve damga sıfır', () => {
  const y = B.yillikBrut(k(33030), 2026, 'genel');
  for (const a of y.aylar) {
    assert.equal(a.sgk, k(4624.20));
    assert.equal(a.issiz, k(330.30));
    assert.equal(a.gv, 0, a.ay);
    assert.equal(a.dv, 0, a.ay);
    assert.equal(a.net, k(28075.50), a.ay);
  }
  assert.equal(y.aylar[0].hesaplananGv, k(4211.33));
  assert.equal(y.aylar[0].hesaplananDv, k(250.70));
});

test('2026 asgari ücret işveren maliyeti: teşviksiz, 2 puan, 5 puan', () => {
  assert.equal(B.ay(k(33030), 0, { matrah: 0, asgariMatrah: 0 }, 2026, 'yok').maliyet, k(40874.63));
  assert.equal(B.ay(k(33030), 0, { matrah: 0, asgariMatrah: 0 }, 2026, 'genel').maliyet, k(40214.03));
  assert.equal(B.ay(k(33030), 0, { matrah: 0, asgariMatrah: 0 }, 2026, 'imalat').maliyet, k(39223.13));
});

test('2026 brüt 100.000: aylık netler yayımlanmış tabloyla aynı', () => {
  // Kaynak: eleman.net maaş hesaplama, 2026 verisi (erişim 24.12.2026), Ocak-Kasım.
  // Aralık o sitede 65.556,80: 1.000.000 TL'yi aşan matraha %35 uyguluyor, yani
  // ücret dışı tarifeyi. Ücrette 2026'nın üçüncü dilimi 1.500.000 TL'ye kadar %27
  // (GVK 332 Seri No.lu Genel Tebliğ), bu yüzden Aralık elle hesaplandı:
  // 85.000 × %27 = 22.950,00 − 5.615,10 istisna = 17.334,90 → net 67.156,80.
  const beklenen = [75953.03, 75953.03, 72703.03, 71703.03, 69953.03, 65753.03,
    66079.45, 67156.80, 67156.80, 67156.80, 67156.80, 67156.80];
  const istisna = [4211.33, 4211.33, 4211.33, 4211.33, 4211.33, 4211.33,
    4537.75, 5615.10, 5615.10, 5615.10, 5615.10, 5615.10];
  const y = B.yillikBrut(k(100000), 2026, 'genel');
  y.aylar.forEach((a, i) => {
    assert.equal(a.net, k(beklenen[i]), a.ay);
    assert.equal(a.gvIstisna, k(istisna[i]), a.ay);
    assert.equal(a.dv, k(508.30), a.ay);
  });
});

test('SGK tavanı: tavanı aşan brütte prim tavandan kesilir', () => {
  const a = B.ay(k(400000), 0, { matrah: 0, asgariMatrah: 0 }, 2026, 'genel');
  assert.equal(a.sgkMatrah, k(297270));
  assert.equal(a.sgk, k(41617.80));
  assert.equal(a.issiz, k(2972.70));
});

test('netten brüte: bulunan brütün neti hedefle kuruşu kuruşuna aynı', () => {
  for (const net of [28075.50, 40000, 75953.03, 150000]) {
    const y = B.yillikNet(k(net), 2026, 'genel');
    for (const a of y.aylar) assert.ok(Math.abs(a.net - k(net)) <= 1, `${net} ${a.ay} ${a.net}`);
  }
  // asgari ücret neti, asgari ücret brütüne döner
  assert.equal(B.yillikNet(k(28075.50), 2026, 'genel').aylar[0].brut, k(33030));
  // 100.000 brütün Ocak neti geri çevrilince 100.000
  assert.equal(B.yillikNet(k(75953.03), 2026, 'genel').aylar[0].brut, k(100000));
});

test('gelir vergisi tarifesi: dilim sınırlarında birikmiş vergi', () => {
  // 2026 ücret: 190.000 → 28.500; 400.000 → 70.500; 1.500.000 → 367.500; 5.300.000 → 1.697.500
  assert.equal(B.vergi(k(190000), 2026, 'ucret'), k(28500));
  assert.equal(B.vergi(k(400000), 2026, 'ucret'), k(70500));
  assert.equal(B.vergi(k(1500000), 2026, 'ucret'), k(367500));
  assert.equal(B.vergi(k(5300000), 2026, 'ucret'), k(1697500));
  // 2026 ücret dışı: 1.000.000 → 232.500; 5.300.000 → 1.737.500
  assert.equal(B.vergi(k(1000000), 2026, 'ucretDisi'), k(232500));
  assert.equal(B.vergi(k(5300000), 2026, 'ucretDisi'), k(1737500));
  // 2025: 158.000 → 23.700; 330.000 → 58.100; ücret dışı 800.000 → 185.000; ücret 1.200.000 → 293.000
  assert.equal(B.vergi(k(158000), 2025, 'ucret'), k(23700));
  assert.equal(B.vergi(k(330000), 2025, 'ucret'), k(58100));
  assert.equal(B.vergi(k(800000), 2025, 'ucretDisi'), k(185000));
  assert.equal(B.vergi(k(1200000), 2025, 'ucret'), k(293000));
  assert.equal(B.vergi(k(4300000), 2025, 'ucretDisi'), k(1410000));
  assert.equal(B.vergi(k(4300000), 2025, 'ucret'), k(1378000));
  assert.equal(B.vergi(0, 2026, 'ucret'), 0);
});

test('gelir vergisi dökümü: dilim vergilerinin toplamı vergiye eşit', () => {
  const g = B.gelirVergisi(k(2345678.9), 2026, 'ucretDisi');
  const toplam = g.dilimler.reduce((s, d) => s + d.vergi, 0);
  assert.ok(Math.abs(toplam - g.vergi) <= 2);
  assert.equal(g.dilimler.reduce((s, d) => s + d.matrah, 0), k(2345678.9));
});

test('2027 asgari ücret: brüt 42.966,00 → net 36.521,10, vergi ve damga sıfır', () => {
  // Asgari Ücret Tespit Komisyonu 22.12.2026: brüt 42.966,00, net 36.521,10.
  const y = B.yillikBrut(k(42966), 2027, 'genel');
  for (const a of y.aylar) {
    assert.equal(a.sgk, k(6015.24));
    assert.equal(a.issiz, k(429.66));
    assert.equal(a.gv, 0, a.ay);
    assert.equal(a.dv, 0, a.ay);
    assert.equal(a.net, k(36521.10), a.ay);
  }
  assert.equal(B.BORDRO[2027].sgkTavan, 9 * B.BORDRO[2027].asgariBrut);
});

test('2027 tarifesi: GVK 337 tebliğindeki birikmiş vergiler (RG 31.12.2026, 5. mükerrer)', () => {
  const T = [[240000, 36000, 36000], [500000, 88000, 88000], [1270000, 295900, 295900],
    [1900000, 466000, 516400], [6700000, 2146000, 2196400]];
  for (const [m, ucret, disi] of T) {
    assert.equal(B.vergi(k(m), 2027, 'ucret'), k(ucret), 'ücret ' + m);
    assert.equal(B.vergi(k(m), 2027, 'ucretDisi'), k(disi), 'ücret dışı ' + m);
  }
  assert.equal(B.TARIFE[2027].tahmini, undefined);
});
