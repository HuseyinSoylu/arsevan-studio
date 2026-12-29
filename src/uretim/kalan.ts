/** Kalan süre tahmini. Son 12 saniyenin hızına bakar; baştaki hazırlık ve anlık takılma sonucu bozmaz. */
const PENCERE = 12_000, ISINMA = 2_500;
/** Kareler bittikten sonra kodlayıcının kuyruğu ve son kontrol, kare süresinin yaklaşık bu kadarını tutar. */
export const SON_PAY = 0.12;
export function kalanSure(toplam: number): (kare: number, an: number) => number | null {
  const l: [kare: number, an: number][] = []; let bas = -1;
  return (kare, an) => {
    if (bas < 0) bas = an; l.push([kare, an]); while (l.length > 2 && an - l[1]![1] > PENCERE) l.shift(); const [k0, a0] = l[0]!, gecen = an - a0; if (an - bas < ISINMA || kare <= k0 || gecen <= 0) return null;
    const kareMs = gecen / (kare - k0); return Math.max(1, Math.round(((toplam - kare) * kareMs + toplam * kareMs * SON_PAY) / 1000));
  };
}
/** Kalan sürenin yazısı; bilinmiyorsa boş. Sayı her an değişip göz yormasın diye beşer yuvarlanır. */
export const kalanSozu = (sn: number | null | undefined): string => (!sn ? '' : sn >= 90 ? `Yaklaşık ${Math.round(sn / 60)} dakika kaldı` : `Yaklaşık ${sn <= 10 ? sn : Math.round(sn / 5) * 5} saniye kaldı`);
