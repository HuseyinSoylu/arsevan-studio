/* Program kendi penceresinde açıldığında pencereyi sayfanın rahat sığdığı boya getirir. Kişi sonra boyutu değiştirirse ona dokunmaz. */
(function () {
  if (!matchMedia('(display-mode: standalone)').matches) return;
  try { if (sessionStorage.getItem('pencere')) return; sessionStorage.setItem('pencere', '1'); } catch (h) { return; }
  var en = Math.min(screen.availWidth, 1382), boy = Math.min(screen.availHeight, 900); if (outerWidth >= en && outerHeight >= Math.min(boy, 760)) return;
  resizeTo(en, boy); moveTo(screen.availLeft + (screen.availWidth - en) / 2, screen.availTop + (screen.availHeight - boy) / 2);
})();
/* Kendi penceresinde adres çubuğu yoktur, bu yüzden kapatılmış mikrofon izni orada geri açılamaz.
   ARS-304 kutusundaki söze bir bağlantı konur: bağlantı adres çubuklu pencereyi açar, orada izin verilince program da görür. */
(function () {
  if (!navigator.permissions || !window.MutationObserver) return;
  var oku = function (is) { navigator.permissions.query({ name: 'microphone' }).then(is, function () {}); };
  if (location.search === '?mikrofon') {
    addEventListener('DOMContentLoaded', function () {
      var k = document.createElement('div'), b = document.createElement('h1'), p = document.createElement('p'); k.id = 'mikrofon'; k.setAttribute('role', 'alert'); k.append(b, p); document.body.append(k);
      Object.assign(k.style, { position: 'fixed', inset: '0', zIndex: '99', padding: '48px 56px', background: '#f8e6d0', display: 'grid', gap: '20px', alignContent: 'start' }); p.style.fontSize = '1.4rem';
      oku(function (d) { d.onchange = yaz; yaz(); function yaz() { var acik = d.state !== 'denied'; b.textContent = acik ? 'Oldu.' : 'Mikrofonu buradan aç'; p.textContent = acik ? 'Bu pencereyi kapat, programa dön ve kaydı yeniden başlat. Soru çıkarsa izin ver.' : 'Yukarıda, adresin hemen solundaki simgeye bas. Açılan kutuda Mikrofon\'u aç. Kutuda bağlantının güvenli olmadığı yazar. Bu sayfa internetten değil, kendi bilgisayarından açılıyor, sorun yok.'; } });
    }); return;
  }
  if (!matchMedia('(display-mode: standalone)').matches) return;
  new MutationObserver(function () {
    var p = document.querySelector('[data-kod="ARS-304"]:not([data-izin]) > p'); if (!p) return; p.parentNode.setAttribute('data-izin', '');
    oku(function (d) {
      if (d.state !== 'denied') { p.textContent = 'Düğmeye yeniden bas ve çıkan soruda izin ver. Soru çıkmıyorsa Windows ayarlarında mikrofonu aç. İstersen "Ses dosyası seç"e bas.'; return; }
      var a = document.createElement('a'); a.href = '/?mikrofon'; a.target = '_blank'; a.textContent = 'Mikrofon iznini aç'; a.style.color = 'inherit'; p.replaceChildren('Bu programa mikrofon izni kapatılmış. ', a, '. İstersen "Ses dosyası seç"e bas.');
    });
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
