// Sayfa betikleri yüklenmeden önce JS sınıfını ekler (CSP: satır içi betik yok).
document.documentElement.className += ' js';
// Çerez sorusu cevaplanmadıysa telefonda ana düğme başlığın altına alınır (mobil.css); seçim yapılınca cerez.js kaldırır.
try {
  if (!/^(kabul|red)$/.test(localStorage.getItem('mp-cerez-tercihi') || '')) document.documentElement.className += ' cerez-bekliyor';
} catch (e) {}
