/** Bilgisayardan çıkan ve uzadıkça uzayan fiş. */
export const ayarlar = {
  baslik: 'BU AYIN FİŞİ',
  /** "yazı | tutar" */
  satirlar: ['Bir kahve | 95', 'Bir kahve daha | 95', 'Kargo bedava olsun diye | 340', 'Deneme süresi bitmiş | 279', 'Çok ucuzdu | 610', 'Bunu kim aldı | 189'],
  toplam: 'TOPLAM | 1.608',
  /** bilgisayarın ekranındaki yazı */
  ekran: 'ÖDENDİ',
};

export function ciz(c, { t, sure, en, boy, karakter, altyazi, ayar, kalem: K, renk: R, yazi, kis, yumusak }) {
  const dikey = boy > en, orta = en / 2, masa = dikey ? 1000 : boy - 70, bilEn = dikey ? 470 : 430, bilBoy = dikey ? 300 : 230, bilUst = masa - bilBoy - 34, yarik = bilUst + 6;
  // Oda: duvar ve masa
  c.fillStyle = R.duvar; c.fillRect(0, 0, en, boy); c.fillStyle = R.ahsap; c.fillRect(0, masa, en, boy - masa); K.hat(c, [[-10, masa], [orta, masa - 2], [en + 10, masa]], 8, R.murekkep, true);
  K.tarama(c, [40, masa + 60], [en - 90, masa + 90], 9, 60, 4, 3, 'rgba(30,31,38,.35)');

  // Kâğıt satır satır çıkar: her satırda kısa bir itiş, arada bekleme
  const satirlar = Array.isArray(ayar.satirlar) ? ayar.satirlar : [], hepsi = [{ y: ayar.baslik, tur: 'baslik' }, ...satirlar.map((y) => ({ y, tur: 'satir' })), { y: ayar.toplam, tur: 'toplam' }], adim = Math.min(0.62, Math.max(0.12, (sure * 0.8) / hepsi.length)), satirBoy = dikey ? 74 : 62;
  const cikan = hepsi.reduce((n, _, i) => n + yumusak(i * adim, i * adim + Math.min(0.2, adim * 0.7), t), 0), uzun = cikan * satirBoy + 26, kagitEn = dikey ? 430 : 390, sol = orta - kagitEn / 2;
  /** Kâğıt yükseldikçe sallanır. h: yarıktan yukarı uzaklık. */
  const kay = (h) => Math.sin(t * 2.1 + h * 0.004) * (h / 500) ** 1.4 * 16, ust = yarik - uzun, N = 14, sagKenar = [], solKenar = [];
  for (let i = 0; i <= N; i++) { const h = (uzun * i) / N, y = yarik - h; sagKenar.push([sol + kagitEn + kay(h), y]); solKenar.unshift([sol + kay(h), y]); }
  const tirtik = []; for (let i = 1; i < 16; i++) tirtik.push([sol + kagitEn - (kagitEn * i) / 16 + kay(uzun), ust + (i % 2 ? 9 : 0)]);
  if (uzun > 30) {
    c.save(); c.beginPath(); c.rect(0, 0, en, yarik + 4); c.clip();
    c.save(); c.globalAlpha = 0.22; c.translate(14, 12); K.doldur(c, [...sagKenar, ...tirtik, ...solKenar], R.murekkep); c.restore();
    const kagit = [...sagKenar, ...tirtik, ...solKenar]; K.doldur(c, K.disari(kagit, 5), R.murekkep); K.doldur(c, kagit, '#FFF6E6');
    hepsi.forEach((s, i) => {
      const h = (cikan - i - 0.5) * satirBoy + 8, y = yarik - h; if (h < -satirBoy || y < -satirBoy) return; const x = kay(Math.max(0, h)), [ad, tutar] = String(s.y ?? '').split('|').map((p) => p.trim());
      if (s.tur === 'baslik') { yazi(ad, orta + x, y, 40, { en: kagitEn - 60 }); K.hat(c, [[sol + 26 + x, y + 33], [orta + x, y + 31], [sol + kagitEn - 26 + x, y + 33]], 4); return; }
      const son = s.tur === 'toplam', r = son ? R.kayit : R.murekkep, b = son ? 42 : 31; if (son) K.hat(c, [[sol + 26 + x, y - 34], [orta + x, y - 36], [sol + kagitEn - 26 + x, y - 34]], 4);
      yazi(ad, sol + 28 + x, y, b, { hiza: 'left', renk: r, en: kagitEn - (tutar ? 160 : 56) }); if (tutar) yazi(tutar, sol + kagitEn - 28 + x, y, b, { hiza: 'right', renk: r, en: 120 });
    });
    c.restore();
  }

  // Bilgisayar, kâğıt çıkarken titrer
  const itis = (t / adim) % 1, calisir = t < hepsi.length * adim, tit = calisir ? Math.sin(t * 70) * 2.4 * kis(1 - itis * 1.6) : 0, bx = orta - bilEn / 2 + tit;
  K.kutu(c, orta - 60 + tit, masa - 44, 120, 40, R.metalAcik); K.kutu(c, orta - 120, masa - 12, 240, 14, R.metal);
  K.kutu(c, bx, bilUst, bilEn, bilBoy, '#D8CDB8', { k: 7, doku: 0.7 }); K.kutu(c, bx + 26, bilUst + 34, bilEn - 52, bilBoy - 84, R.metal, { k: 5 }); K.kutu(c, orta - kagitEn / 2 - 14 + tit, bilUst - 7, kagitEn + 28, 16, R.metal, { k: 4 });
  // Ekrandaki yazı altyazıya değmez: altında veya üstünde yer varsa oraya geçer, yoksa yazılmaz
  let ekranY = bilUst + (dikey ? 196 : 34 + (bilBoy - 84) / 2), harf = dikey ? 54 : 48;
  if (altyazi && ekranY + harf / 2 > altyazi.ust && ekranY - harf / 2 < altyazi.alt) { const ust = bilUst + 42, alt = bilUst + bilBoy - 56, asagi = alt - altyazi.alt, yukari = altyazi.ust - ust, yer = Math.max(asagi, yukari); ekranY = asagi >= yukari ? alt - yer / 2 : ust + yer / 2; harf = yer < 40 ? 0 : Math.min(harf, yer - 4); }
  if (harf) yazi(ayar.ekran, orta + tit + (karakter === 'sol' ? 74 : karakter === 'sag' ? -74 : 0), ekranY, harf, { renk: calisir && Math.floor(t * 5) % 2 ? '#7E9A6B' : '#A9C58F', en: karakter ? 230 : bilEn - 90 });
  K.daire(c, bx + bilEn - 40, bilUst + bilBoy - 25, 8, calisir ? R.kayit : R.yesil, { k: 3 }); K.hat(c, [[bx + 30, bilUst + bilBoy - 26], [bx + 80, bilUst + bilBoy - 25], [bx + 130, bilUst + bilBoy - 26]], 5);
}
