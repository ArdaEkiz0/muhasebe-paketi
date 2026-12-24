// Vergi takvimi sayfasının tablo bölümünü takvim.js kurallarından üretir.
// Kullanım: node araclar/vergi-takvimi-uret.js 2027 > /tmp/tablo.html
//          node araclar/vergi-takvimi-uret.js 2027 --ics > docs/vergi-takvimi-2027.ics
// Çıktı docs/vergi-takvimi.html içindeki <!-- TAKVIM:BAS --> ... <!-- TAKVIM:SON --> arasına konur.
'use strict';
const T = require('../docs/takvim.js');
const yil = parseInt(process.argv[2] || '2027', 10);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const aylar = {};
for (const v of T.vadeler(yil)) {
  const a = +v.son.slice(5, 7);
  if (+v.son.slice(0, 4) !== yil) continue;
  (aylar[a] = aylar[a] || []).push(v);
}
let out = '';
for (let a = 1; a <= 12; a++) {
  const l = aylar[a] || [];
  const kimlik = T.AY[a - 1].toLocaleLowerCase('tr').replace(/[şğıüöç]/g, (c) => ({ ş: 's', ğ: 'g', ı: 'i', ü: 'u', ö: 'o', ç: 'c' })[c]);
  out += `    <section class="tk-ay" id="${kimlik}">\n`;
  out += `      <h2 class="tk-ay__baslik">${T.AY[a - 1]} ${yil}</h2>\n`;
  out += '      <table class="tk-tablo">\n        <thead><tr><th scope="col">Son gün</th><th scope="col">Yükümlülük</th><th scope="col">Dönem</th></tr></thead>\n        <tbody>\n';
  for (const v of l) {
    const d = new Date(v.son + 'T00:00:00Z');
    const gun = `${d.getUTCDate()} ${T.AY[d.getUTCMonth()]} <span>${T.GUN[d.getUTCDay()]}</span>`;
    const hamGun = new Date(v.ham + 'T00:00:00Z').getUTCDay();
    const neden = hamGun === 0 || hamGun === 6 ? 'hafta sonu' : 'resmî tatil';
    const not = v.kaydi ? ` <small class="tk-kay">${+v.ham.slice(8)} ${T.AY[+v.ham.slice(5, 7) - 1]} ${neden}, ilk iş gününe kaydı</small>` : '';
    out += `          <tr data-son="${v.son}" data-ad="${esc(v.ad)}" class="tk-${v.kat}"><td class="tk-gun"><time datetime="${v.son}">${gun}</time></td><td>${esc(v.ad)}${not}</td><td>${esc(v.donem)}</td></tr>\n`;
  }
  out += '        </tbody>\n      </table>\n    </section>\n';
}
if (process.argv[3] === '--ics') {
  // Takvim dosyası: her son gün tüm gün etkinliği.
  const satir = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Muhasebe Paketi//Vergi Takvimi ' + yil + '//TR', 'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:Vergi takvimi ' + yil + ' (Muhasebe Paketi)'];
  for (const v of T.vadeler(yil)) {
    if (+v.son.slice(0, 4) !== yil) continue;
    const g = v.son.replace(/-/g, '');
    const ertesi = new Date(Date.parse(v.son + 'T00:00:00Z') + 864e5).toISOString().slice(0, 10).replace(/-/g, '');
    satir.push('BEGIN:VEVENT', 'UID:' + v.id + '-' + g + '@muhasebepaketi.com.tr', 'DTSTAMP:' + yil + '0101T000000Z',
      'DTSTART;VALUE=DATE:' + g, 'DTEND;VALUE=DATE:' + ertesi,
      'SUMMARY:' + (v.ad + ' (' + v.donem + ')').replace(/[,;]/g, (c) => '\\' + c),
      'DESCRIPTION:Son gün. İdari uzatma için GİB ve SGK duyurularına bakın. muhasebepaketi.com.tr/vergi-takvimi.html',
      'END:VEVENT');
  }
  satir.push('END:VCALENDAR');
  // RFC 5545: satır 75 baytı geçmez; devam satırı bir boşlukla başlar.
  const katla = (l) => {
    const parca = [];
    let cur = '';
    for (const ch of l) {
      if (Buffer.byteLength(cur + ch) > (parca.length ? 74 : 75)) { parca.push(cur); cur = ''; }
      cur += ch;
    }
    parca.push(cur);
    return parca.join('\r\n ');
  };
  process.stdout.write(satir.map(katla).join('\r\n') + '\r\n');
} else {
  process.stdout.write(out);
}
