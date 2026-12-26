// Tarayıcı testleri (Playwright + Chromium): yeni sayfalar telefonda ve
// masaüstünde taşmıyor, hata vermiyor, hesaplar ve akışlar çalışıyor.
// Playwright yoksa atlanır. Çalıştırma: node --test tests/
// Ekran görüntüsü için: EKRAN_DIZINI=/yol node --test tests/tarayici.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

let pw = null;
try { pw = require('playwright'); } catch (e) { /* yoksa atla */ }
const DOCS = path.join(__dirname, '..', 'docs');
const TUR = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.ics': 'text/calendar', '.json': 'application/json' };
const EKRAN = process.env.EKRAN_DIZINI || '';

function sunucu() {
  return new Promise((coz) => {
    const s = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p.endsWith('/')) p += 'index.html';
      const f = path.join(DOCS, p);
      if (!f.startsWith(DOCS) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(res);
    });
    s.listen(0, '127.0.0.1', () => coz(s));
  });
}

const SAYFALAR = ['index.html', 'index-en.html', 'satin-al.html', 'kdv.html', 'hakkimizda.html', 'hakkimizda-en.html', 'gorusme.html', 'gorusme-en.html', 'demo.html',
  'maas-hesaplama.html', 'isveren-maliyeti-hesaplama.html', 'gelir-vergisi-hesaplama.html', 'vergi-takvimi.html', 'kdv-hesaplama.html',
  'destek.html', 'destek-en.html', 'guvenlik.html', 'guvenlik-en.html', 'mevzuat-gundemi.html', 'excelden-gecis.html',
  'luca-kullanan-ofisler.html', 'tarim-bolgesi-muhasebe-ofisleri.html',
  'bayilik.html', 'bayilik-en.html', 'egitim.html', 'egitim-en.html',
  'mizan.html', 'mizan-en.html', 'sgk.html', 'sgk-en.html', 'kasa.html', 'kasa-en.html', 'radar.html', 'radar-en.html',
  'finansal-hesaplayici.html', 'finansal-hesaplayici-en.html', 'kdv-en.html'];

test('tarayıcı', { skip: !pw && 'playwright yok' }, async (t) => {
  const srv = await sunucu();
  const kok = 'http://127.0.0.1:' + srv.address().port + '/';
  const tarayici = await pw.chromium.launch();
  // Testin tarihi sabit: 24 Aralık 2026 öğlen, Türkiye saati
  const SABIT = Date.parse('2026-12-24T09:00:00Z');
  const baglam = async (opt) => {
    const b = await tarayici.newContext(opt);
    await b.addInitScript(`{ const S = ${SABIT}; const D = Date; class F extends D { constructor(...a) { a.length ? super(...a) : super(S); } static now() { return S; } } globalThis.Date = F; }`);
    await b.route(/googletagmanager|google-analytics/, (r) => r.abort());
    return b;
  };
  try {
    for (const [ad, opt] of [['telefon', { viewport: { width: 360, height: 740 }, deviceScaleFactor: 1 }], ['masaustu', { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }]]) {
      await t.test(ad + ': taşma ve sayfa hatası yok', async () => {
        const b = await baglam(opt);
        const hatalar = [];
        for (const s of SAYFALAR) {
          const p = await b.newPage();
          p.on('pageerror', (e) => hatalar.push(s + ': ' + e.message));
          p.on('console', (m) => { if (m.type() === 'error' && !/net::ERR_FAILED|ERR_BLOCKED|Failed to load resource/.test(m.text())) hatalar.push(s + ': ' + m.text()); });
          await p.goto(kok + s, { waitUntil: 'load' });
          await p.waitForTimeout(150);
          const tasma = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
          assert.ok(tasma <= 1, `${s} ${ad} yatay taşma ${tasma}px`);
          if (EKRAN && ['hakkimizda.html', 'gorusme.html', 'demo.html', 'maas-hesaplama.html', 'vergi-takvimi.html', 'index.html'].includes(s)) {
            await p.screenshot({ path: path.join(EKRAN, s.replace('.html', '') + '-' + ad + '.png'), fullPage: s !== 'index.html' && s !== 'vergi-takvimi.html' });
          }
          await p.close();
        }
        assert.deepEqual(hatalar, []);
        await b.close();
      });
    }

    const b = await baglam({ viewport: { width: 1280, height: 900 } });
    const p = await b.newPage();
    const dokum = () => p.locator('[data-dokum]').innerText();

    await t.test('maaş: brüt 100.000 → Ocak neti 75.953,03; net 28.075,50 → brüt 33.030', async () => {
      await p.goto(kok + 'maas-hesaplama.html');
      // Varsayılan yıl 2027: asgari ücret brüt 42.966 → net 36.521,10.
      await p.fill('#tutar', '42.966');
      assert.match(await dokum(), /36\.521,10 TL/);
      await p.selectOption('#yil', '2026');
      await p.fill('#tutar', '100.000');
      assert.match(await dokum(), /75\.953,03 TL/);
      assert.equal(await p.locator('[data-aylik] tbody tr').count(), 12);
      await p.check('input[name="yon"][value="net"]');
      await p.fill('#tutar', '28.075,50');
      assert.match(await dokum(), /33\.030,00 TL/);
    });

    await t.test('işveren maliyeti: 2027 asgari 52.311,11; 2026 asgari 40.214,03, imalatta 39.223,13', async () => {
      await p.goto(kok + 'isveren-maliyeti-hesaplama.html');
      // 2027: 42.966 + %19,75 (8.485,79) + %2 (859,32)
      assert.match(await dokum(), /52\.311,11 TL/);
      await p.selectOption('#yil', '2026');
      await p.fill('#tutar', '33.030');
      assert.match(await dokum(), /40\.214,03 TL/);
      await p.selectOption('#indirim', 'imalat');
      assert.match(await dokum(), /39\.223,13 TL/);
    });

    await t.test('gelir vergisi: 750.000 ücret dışı 2026 → 165.000', async () => {
      await p.goto(kok + 'gelir-vergisi-hesaplama.html');
      assert.match(await dokum(), /165\.000,00 TL/);
      await p.selectOption('#yil', '2025');
      // 2025: 23.700 + 34.400 + (750.000-330.000)×%27 = 171.500
      assert.match(await dokum(), /171\.500,00 TL/);
    });

    await t.test('görüşme: gün ve saat seçilince WhatsApp mesajı dolar; test öneri verir', async () => {
      await p.goto(kok + 'gorusme.html');
      const wa = p.locator('[data-gonder-wa]');
      assert.equal(await wa.getAttribute('aria-disabled'), 'true');
      const gunler = await p.locator('[data-gunler] button').allInnerTexts();
      assert.equal(gunler.length, 6);
      // 25 Aralık Cuma ilk iş günü; hafta sonu yok
      assert.equal(gunler[0], 'Cum 25 Ara');
      assert.ok(!gunler.some((g) => /Cmt|Paz /.test(g)), gunler.join(','));
      await p.locator('[data-gunler] button').nth(1).click();
      await p.locator('[data-saatler] button', { hasText: '14:00' }).click();
      await p.fill('input[name="ofis"]', 'Deniz Mali Müşavirlik');
      const href = decodeURIComponent(await wa.getAttribute('href'));
      assert.match(href, /Zaman: Pzt 28 Ara 2026, 14:00/);
      assert.match(href, /Ofis: Deniz Mali Müşavirlik/);
      assert.equal(await wa.getAttribute('aria-disabled'), null);
      // Test adım adım: her seferinde yalnız bir soru görünür, kartlar tıklanır.
      const kart = (ad, d) => p.locator('label.test__kart:has(input[name="' + ad + '"][value="' + d + '"])');
      const sayac = p.locator('[data-test-adim]');
      assert.equal(await sayac.innerText(), 'Soru 1 / 3');
      assert.equal(await p.locator('[data-soru]:visible').count(), 1);
      assert.ok(await p.locator('[data-test-geri]').isHidden());
      await kart('m', 'orta').click();
      await p.waitForFunction(() => document.querySelector('[data-test-adim]').textContent === 'Soru 2 / 3');
      assert.ok(await kart('is', 'mizan').isVisible());
      await kart('is', 'mizan').click();
      await p.waitForFunction(() => document.querySelector('[data-test-adim]').textContent === 'Soru 3 / 3');
      await kart('pc', '1').click();
      await p.locator('[data-test-sonuc]:visible').waitFor();
      assert.equal(await p.locator('[data-soru]:visible').count(), 0);
      assert.match(await p.locator('[data-test-sonuc]').innerText(), /Altı Uygulama Birlikte/);
      assert.equal(await p.locator('[data-test-sonuc] .test__ikonlar img').count(), 6);
      // Geri: önceki soruya döner, seçim korunur; birinci soruyu değiştirince öneri değişir.
      await p.click('[data-test-geri]');
      await p.click('[data-test-geri]');
      await p.click('[data-test-geri]');
      assert.equal(await sayac.innerText(), 'Soru 1 / 3');
      assert.ok(await p.locator('input[name="m"][value="orta"]').isChecked());
      await kart('m', 'az').click();
      await p.waitForFunction(() => document.querySelector('[data-test-adim]').textContent === 'Soru 2 / 3');
      await kart('is', 'mizan').click();
      await p.waitForFunction(() => document.querySelector('[data-test-adim]').textContent === 'Soru 3 / 3');
      await kart('pc', '1').click();
      await p.locator('[data-test-sonuc]:visible').waitFor();
      assert.match(await p.locator('[data-test-sonuc]').innerText(), /Luca Mizan Kontrol[\s\S]*8\.900/);
      assert.match(await p.locator('[data-test-sonuc] a.button').getAttribute('href'), /konu=Canl%C4%B1%20demo%3A%20Luca/);
      // Baştan başla: seçimler silinir, ilk soruya döner.
      await p.click('.test__bastan');
      assert.equal(await sayac.innerText(), 'Soru 1 / 3');
      assert.equal(await p.locator('[data-test] input:checked').count(), 0);
      await kart('m', 'az').click();
      await p.waitForFunction(() => document.querySelector('[data-test-adim]').textContent === 'Soru 2 / 3');
      await kart('is', 'kdv').click();
      await p.waitForFunction(() => document.querySelector('[data-test-adim]').textContent === 'Soru 3 / 3');
      await kart('pc', '3').click();
      await p.locator('[data-test-sonuc]:visible').waitFor();
      assert.match(await p.locator('[data-test-sonuc]').innerText(), /Ofis · 3 Cihaz/);
    });

    await t.test('demo: ofis tipi süreleri değiştirir, 8 adım sonra çağrı', async () => {
      await p.goto(kok + 'demo.html');
      await p.click('[data-tip="120"]');
      await p.fill('[data-demo-ad]', 'Ege Müşavirlik');
      for (let i = 0; i < 7; i++) await p.click('[data-demo-ileri]');
      assert.match(await p.locator('[data-demo-sayac]').innerText(), /Adım 7 \/ 8/);
      assert.match(await p.locator('[data-demo-elle]').innerText(), /^60 saat$/);
      assert.match(await p.locator('[data-demo-prog]').innerText(), /^72 dakika$/);
      assert.match(await p.locator('[data-adim]:not([hidden]) h2').innerText(), /Ege Müşavirlik/);
      await p.click('[data-demo-ileri]');
      assert.ok(await p.locator('[data-demo-ileri]').isHidden());
      assert.ok(await p.locator('a[href^="gorusme.html"]').first().isVisible());
    });

    await t.test('geri sayım şeridi ve vergi takvimi sıradaki satır', async () => {
      await p.goto(kok + 'index.html');
      const serit = p.locator('[data-geri-sayim]');
      assert.ok(await serit.isVisible());
      assert.match(await serit.innerText(), /Kasım 2026 dönemi KDV beyannamesine 4 gün kaldı[\s\S]*28 Aralık Pazartesi/);
      await p.goto(kok + 'vergi-takvimi.html');
      // Ocak 2027'deki ilk satır sıradaki (tüm tablo 2027'de)
      assert.equal(await p.locator('tr.is-siradaki').count(), 1);
      assert.equal(await p.locator('tr.is-siradaki').getAttribute('data-son'), '2027-01-11');
    });

    await t.test('yardım düğmesi: masaüstünde açılır, sayfaya özel WhatsApp; telefonda yok', async () => {
      const b = await baglam({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
      const p = await b.newPage();
      await p.goto(kok + 'destek.html');
      const dugme = p.locator('.yardim__dugme');
      assert.ok(await dugme.isVisible());
      assert.equal(await dugme.getAttribute('aria-expanded'), 'false');
      await dugme.click();
      assert.equal(await dugme.getAttribute('aria-expanded'), 'true');
      const bag = await p.locator('.yardim__panel a').allInnerTexts();
      assert.deepEqual(bag, ["WhatsApp'tan yazın", 'Arayın: 0546 208 38 54', 'Görüşme planlayın', 'Destek merkezi']);
      assert.match(decodeURIComponent(await p.locator('.yardim__bag--wa').getAttribute('href')), /“Destek” sayfasından/);
      assert.equal(await p.locator('.yardim__saat').innerText(), 'Hafta içi 09:00-18:00');
      await p.keyboard.press('Escape');
      assert.ok(await p.locator('.yardim__panel').isHidden());
      await p.goto(kok + 'index-en.html');
      await p.click('.yardim__dugme');
      assert.deepEqual(await p.locator('.yardim__panel a').allInnerTexts(), ['Write on WhatsApp', 'Call 0546 208 38 54', 'Book a call', 'Help centre']);
      assert.match(await p.locator('.yardim__saat').innerText(), /^Weekdays/);
      await b.close();
      const bt = await baglam({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1 });
      const pt = await bt.newPage();
      await pt.goto(kok + 'destek.html');
      assert.ok(await pt.locator('.yardim__dugme').isHidden());
      assert.ok(await pt.locator('.alt-bar').isVisible());
      await bt.close();
    });

    await t.test('mevzuat gündemi: tarihli maddeler resmî metne bağlanır', async () => {
      const b = await baglam({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
      const p = await b.newPage();
      await p.goto(kok + 'mevzuat-gundemi.html');
      const n = await p.locator('.mg-liste li').count();
      assert.ok(n >= 1, 'madde yok');
      const hrefler = await p.locator('.mg-baslik').evaluateAll((a) => a.map((x) => x.getAttribute('href')));
      assert.ok(hrefler.every((h) => h.startsWith('https://www.resmigazete.gov.tr/eskiler/')), hrefler.join(' '));
      assert.match(await p.locator('[data-gundem-tarih]').innerText(), /\d+ [A-ZÇĞİÖŞÜ][a-zçğıöşü]+ \d{4}/);
      await b.close();
    });
    await t.test('eşleşme sahnesi: kaydırma bitince 7 eşleşir, 1 muavinde yok; hareket azaltılmışsa hazır durur', async () => {
      const olcum = (p) => p.evaluate(() => ({
        es: document.querySelectorAll('.es__sat.is-es').length,
        sayi: document.querySelector('[data-es-sayi]').textContent,
        kayik: [...document.querySelectorAll('.es__fis')].filter((f) => getComputedStyle(f).transform !== 'none').length,
      }));
      const git = (p, oran) => p.evaluate((o) => {
        const r = document.querySelector('.es'), ic = r.querySelector('.es__in');
        window.scrollTo({ top: r.offsetTop - 72 + o * (r.offsetHeight - ic.offsetHeight), behavior: 'instant' });
      }, oran);
      for (const viewport of [{ width: 1280, height: 800 }, { width: 360, height: 640 }]) {
        const b = await baglam({ viewport });
        const p = await b.newPage();
        await p.goto(kok + 'index.html');
        await git(p, 0); await p.waitForTimeout(150);
        assert.deepEqual(await olcum(p), { es: 0, sayi: '0', kayik: 8 });
        await git(p, 1); await p.waitForTimeout(150);
        assert.deepEqual(await olcum(p), { es: 8, sayi: '7', kayik: 0 });
        const alt = await p.locator('.es__alt').boundingBox();
        assert.ok(alt.y + alt.height <= viewport.height, 'sahnenin altı ekrana sığmıyor');
        await b.close();
      }
      const b = await baglam({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
      const p = await b.newPage();
      await p.goto(kok + 'index.html');
      assert.deepEqual(await olcum(p), { es: 8, sayi: '7', kayik: 0 });
      assert.equal(await p.locator('.hazir, .kv-demo').count(), 0);
      await b.close();
    });
    await t.test('ana sayfa penceresi: gösteri çalışır, ziyaretçi dokununca çekilir', async () => {
      const b = await baglam({ viewport: { width: 1280, height: 800 } });
      const p = await b.newPage();
      await p.goto(kok + 'index.html');
      await p.waitForSelector('.kv-demo.is-acik', { timeout: 6000 });
      await p.locator('.kabuk__navit[data-sayfa="moduller"]').click();
      assert.equal(await p.locator('.kv-demo.is-acik').count(), 0);
      assert.equal(await p.locator('[data-pane="moduller"]').isVisible(), true);
      await b.close();
    });
    await t.test('açılış cisimleri: her sayfada düşer, çarpınca ses olayı yayar, tıklamayı engellemez', async () => {
      const b = await baglam({ viewport: { width: 1280, height: 800 } });
      await b.addInitScript(() => { window.sesler = 0; document.addEventListener('sahne-ses', (e) => { if (e.detail.guc) window.sesler++; }); });
      await Promise.all(['index.html', 'rehber.html', 'kvkk.html', 'indir/', 'satin-al.html', 'mizan-en.html'].map(async (s) => {
        const p = await b.newPage();
        await p.goto(kok + s);
        await p.waitForSelector('.cisim-alani > .cisimler', { state: 'attached' });
        await p.waitForFunction(() => window.sesler > 5, null, { timeout: 15000 });
        assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('.cisimler')).pointerEvents), 'none', s);
      }));
      await b.close();
    });
    await t.test('fiyat bölümü: çizimler metni ve düğmeleri örtmez, rakamlar oynamaz, kapanış sahneleri tamamlanır', async () => {
      const b = await baglam({ viewport: { width: 1102, height: 817 } });
      for (const s of ['index.html', 'index-en.html']) {
        const p = await b.newPage();
        await p.goto(kok + s);
        const sonuc = await p.evaluate(() => {
          const kes = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
          const yazi = (el) => { const r = document.createRange(); r.selectNodeContents(el); return Array.from(r.getClientRects()); };
          const c = document.querySelector('.cuzdan').getBoundingClientRect();
          const k = document.querySelector('.paket').getBoundingClientRect();
          return {
            baslik: yazi(document.querySelector('#fiyatlar h2')).some((r) => kes(r, c)),
            kart: Array.from(document.querySelectorAll('.h-deal h3, .h-deal p, .h-deal li, .h-deal a')).filter((e) => yazi(e).some((r) => kes(r, k))).map((e) => e.textContent),
            resim: document.querySelectorAll('.h-deal__price .hazir, .h-office__price .hazir').length,
          };
        });
        assert.deepEqual(sonuc, { baslik: false, kart: [], resim: 0 }, s);
        await p.locator('.h-office .h-btn').evaluate((e) => window.scrollTo({ top: e.getBoundingClientRect().top + window.scrollY - 700, behavior: 'instant' }));
        // kapanış bölümü: cisimler ancak görününce düşer; üç soruluk sahne son hâline gelir
        assert.equal(await p.locator('.cisimler').count(), 1);
        await p.locator('.h-final').scrollIntoViewIfNeeded();
        await p.waitForSelector('.h-final > .cisimler', { state: 'attached' });
        await p.locator('.bul').evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await p.waitForFunction(() => document.querySelector('.bul').classList.contains('oyna') && !document.querySelector('.bul').getAnimations({ subtree: true }).length);
        assert.equal(await p.evaluate(() => {
          const k = document.querySelector('.bul__son').getBoundingClientRect(), r = document.querySelector('.bul__son img:last-child').getBoundingClientRect();
          return Math.abs(k.top - r.top) < 1;
        }), true, 'makara son uygulamada durmadı');
        await p.close();
      }
      await b.close();
    });
    await t.test('telefon: bölümler arasında cisim alanları, fiyat/SSS/rehber çizimleri görünür, geri gelince sahne yeniden oynar', async () => {
      const b = await baglam({ viewport: { width: 360, height: 664 }, hasTouch: true, isMobile: true });
      const p = await b.newPage();
      await p.goto(kok + 'index.html');
      await p.waitForSelector('.cisim-serit', { state: 'attached' });
      assert.ok(await p.locator('.cisim-serit').count() >= 3);
      for (const s of ['.cuzdan', '.soru', '.kitap']) assert.ok(await p.locator(s).isVisible(), s);
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth) <= 360, 'yatay taşma');
      const git = (s) => p.locator(s).first().evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await git('.cisim-serit');
      await p.waitForSelector('.cisim-serit > .cisimler', { state: 'attached' });
      await git('.cuzdan');
      await p.waitForSelector('.cuzdan.oyna');
      await git('.kitap');
      await p.waitForSelector('.cuzdan.hazir:not(.oyna)', { state: 'attached' });
      await git('.cuzdan');
      await p.waitForSelector('.cuzdan.oyna');
      await b.close();
    });
    await t.test('ses: izin varsa açılışta, yoksa ilk tıklamada başlar; kapatma düğmesi yok; hareket azaltılmışsa ses de yok', async () => {
      const kanca = () => { const A = window.AudioContext; window.AudioContext = class extends A { constructor() { super(); window.sesCtx = this; } }; };
      const b = await baglam({ viewport: { width: 1280, height: 800 } });
      await b.addInitScript(kanca);
      await b.addInitScript(() => localStorage.setItem('mp-ses', '0')); // eski düğmeyle kapatanda da çalar
      const p = await b.newPage();
      await p.goto(kok + 'mizan.html');
      assert.equal(await p.evaluate(() => window.sesCtx.state), 'suspended');
      await p.locator('h1').click(); // sayfaya ilk tıklama yeter
      await p.waitForFunction(() => window.sesCtx.state === 'running');
      assert.equal(await p.locator('.ses-dugme').count(), 0);
      await b.close();
      const izinli = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
      try {
        const p3 = await izinli.newPage();
        await p3.addInitScript(kanca);
        await p3.goto(kok + 'index.html');
        await p3.waitForFunction(() => window.sesCtx && window.sesCtx.state === 'running');
      } finally { await izinli.close(); }
      const b2 = await baglam({ reducedMotion: 'reduce' });
      await b2.addInitScript(kanca);
      const p2 = await b2.newPage();
      await p2.goto(kok + 'mizan.html');
      assert.equal(await p2.locator('.cisimler').count(), 0);
      assert.equal(await p2.evaluate(() => typeof window.sesCtx), 'undefined');
      await b2.close();
    });
    await b.close();
  } finally {
    await tarayici.close();
    srv.close();
  }
});
