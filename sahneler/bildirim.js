/** Telefona üst üste düşen bildirimler. Yeni gelen üste oturur, eskiler aşağı kayar. */
export const ayarlar = {
  /** "kimden | yazı" */
  bildirimler: ['Aile grubu | 48 yeni mesaj', 'Kargo | Paketin yola çıktı', 'Banka | Ekstren hazır', 'Aile grubu | Fotoğraf gönderdi', 'Takvim | Toplantın 5 dakika önce başladı', 'Spor salonu | Seni özledik', 'Aile grubu | Gördün de yazmadın'],
  saat: '09.41',
};

const RENKLER = ['#7E9A6B', '#E0A32E', '#5A6F8C', '#B4553F', '#8A8D9B'];

export function ciz(c, { t, sure, en, boy, ayar, kalem: K, renk: R, yazi, yumusak, rasgele }) {
  const dikey = boy > en, orta = en / 2, liste = Array.isArray(ayar.bildirimler) ? ayar.bildirimler : [], n = liste.length;
  c.fillStyle = '#C98B5E'; c.fillRect(0, 0, en, boy); K.tarama(c, [30, 60], [en - 160, boy - 60], 16, 150, 3, 3, 'rgba(30,31,38,.16)');
  // Bildirimler gittikçe sıklaşır; hepsi sürenin ilk üç çeyreğinde gelir
  const an = (i) => 0.15 + sure * 0.75 * (n > 1 ? 1 - (1 - i / n) ** 1.55 : 0), gelen = liste.map((_, i) => i).filter((i) => t >= an(i)), son = gelen.at(-1), gecen = son === undefined ? 9 : t - an(son), sars = Math.sin(gecen * 62) * 9 * Math.exp(-gecen * 9);

  // Telefon
  const telEn = dikey ? 560 : 520, telUst = dikey ? 44 : 30, telBoy = dikey ? 1150 : boy + 60, x0 = orta - telEn / 2 + sars;
  c.save(); c.globalAlpha = 0.28; K.kutu(c, x0 + 18, telUst + 20, telEn, telBoy, R.murekkep, { k: 0 }); c.restore();
  K.kutu(c, x0, telUst, telEn, telBoy, R.metal, { k: 8 }); K.kutu(c, x0 + 20, telUst + 22, telEn - 40, telBoy - 44, '#C9D6D8', { k: 4 }); K.hat(c, [[orta - 50 + sars, telUst + 11], [orta + sars, telUst + 12], [orta + 50 + sars, telUst + 11]], 6, R.gri);
  const saatY = telUst + (dikey ? 80 : 74); yazi(ayar.saat, orta + sars, saatY, dikey ? 72 : 64, { en: telEn - 120 });

  // Kartlar: yeni gelen, eskileri bir kart boyu iter. Dördüncüden sonrakiler altta üst üste yığılır, altyazıya yer kalır
  const kartEn = dikey ? 620 : 640, kartBoy = dikey ? 102 : 104, ara = kartBoy + 12, ilkY = saatY + (dikey ? 52 : 54), kimler = [...new Set(liste.map((x) => String(x).split('|')[0].trim()))], itis = yumusak(0, 0.18, gecen);
  for (const i of gelen) {
    const yas = son - i, kacinci = yas === 0 ? 0 : yas - 1 + itis, y = ilkY + Math.min(3, kacinci) * ara + Math.min(4, Math.max(0, kacinci - 3)) * 13, g = yumusak(0, 0.16, t - an(i)); if (y > boy + 20) continue; const [kim, metin] = String(liste[i]).split('|').map((p) => p.trim());
    c.save(); c.translate(orta + (rasgele(i * 7 + 3) - 0.5) * 26 + sars * 0.5, y + kartBoy / 2 - (1 - g) * 150); c.rotate((rasgele(i * 5 + 1) - 0.5) * 0.07); const b = 1 + 0.12 * (1 - g); c.scale(b, b); c.globalAlpha = g;
    c.save(); c.globalAlpha = g * 0.25; c.fillStyle = R.murekkep; c.fillRect(-kartEn / 2 + 8, -kartBoy / 2 + 12, kartEn, kartBoy); c.restore();
    K.kutu(c, -kartEn / 2, -kartBoy / 2, kartEn, kartBoy, '#FFF6E6', { k: 5.5 }); const harf = [...(kim || '?')][0].toLocaleUpperCase('tr'), renk = RENKLER[kimler.indexOf(kim) % RENKLER.length];
    K.daire(c, -kartEn / 2 + 58, 0, 34, renk, { k: 4 }); yazi(harf, -kartEn / 2 + 58, 2, 40, { renk: '#FFF6E6' }); yazi(kim, -kartEn / 2 + 112, -22, 28, { hiza: 'left', renk: 'rgba(30,31,38,.68)', en: kartEn - 150 }); yazi(metin, -kartEn / 2 + 112, 19, 38, { hiza: 'left', en: kartEn - 140 }); c.restore();
  }
  // Okunmamış sayısı
  if (gelen.length > 1) { const v = 1 + 0.35 * Math.exp(-gecen * 11); c.save(); c.translate(x0 + telEn - 18, telUst + 26); c.scale(v, v); K.daire(c, 0, 0, 46, R.kayit, { k: 5 }); yazi(gelen.length, 0, 3, 50, { renk: '#FFF6E6', en: 70 }); c.restore(); }
}
