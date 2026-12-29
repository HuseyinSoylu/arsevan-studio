/** Testler için kodla çizilen küçük karakter ve resim oyunları (kaydır, büyüt, döndür). */
import type { Resim } from '../src/cekim/set.ts';

type Renk = [number, number, number];
export interface Secenek { agiz?: 'kapali' | 'a' | 'e' | /** kapalıdan ayırt edilmeyen, yalnız dudağı koyulaşan ağız */ 'ince'; zemin?: Renk; kol?: boolean; el?: boolean; kas?: number; /** gözler kapalı */ goz?: boolean }
/** 320x480 yüz: saç, göz, kaş, gömlek çizgileri. Ağız (160, 170) çevresindedir. */
export function yuz(s: Secenek = {}): Resim {
  const en = 320, boy = 480, veri = new Uint8ClampedArray(en * boy * 4), { agiz = 'kapali', zemin = [2, 250, 3], kol = false, el = false, kas = 0, goz = false } = s, ten: Renk = [240, 170, 110], kara: Renk = [28, 24, 22];
  const oval = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
  const nokta = (x: number, y: number): Renk => {
    if (el && oval(x, y, 165, 178, 44, 30) < 1) return Math.abs((x % 14) - 7) < 2 ? kara : [225, 150, 95];
    const a = agiz === 'a' ? oval(x, y, 160, 172, 24, 20) : agiz === 'e' ? oval(x, y, 160, 170, 28, 9) : 9;
    if (a < 0.7) return agiz === 'a' ? (y > 178 ? [220, 90, 80] : [50, 10, 12]) : [245, 240, 225]; if (a < 1) return kara;
    if (agiz === 'ince' && oval(x, y, 160, 179, 22, 6) < 1) return [205, 136, 80];
    if (agiz !== 'a' && agiz !== 'e' && Math.abs(y - 170 - ((x - 160) / 14) ** 2) < 2 && Math.abs(x - 160) < 24) return kara;
    for (const g of [128, 192]) { const d = goz ? 9 : oval(x, y, g, 118, 13, 8); if (goz && Math.abs(y - 121) < 2 && Math.abs(x - g) < 13) return kara; if (d < 0.25) return kara; if (d < 0.8) return [250, 246, 238]; if (d < 1.15) return kara; if (Math.abs(y - 98 - kas - (x - g) * (g < 160 ? 0.2 : -0.2)) < 4 && Math.abs(x - g) < 20) return kara; }
    if (Math.abs(x - 160 - (y - 125) * 0.2) < 2 && y > 122 && y < 148) return kara;
    const b = oval(x, y, 160, 130, 72, 86); if (b < 0.93) return y < 78 + 8 * Math.sin(x / 5) ? [110 + ((x * 7 + y * 3) % 23), 100, 92] : ten; if (b < 1) return kara;
    const g = oval(x, y, 160, 420, kol ? 130 : 105, 200); if (g < 0.94) return (x + (y >> 3)) % 26 < 5 ? kara : y % 60 < 4 ? [150, 60, 50] : [70, 100, 160]; if (g < 1) return kara;
    return zemin;
  };
  for (let y = 0, p = 0; y < boy; y++) for (let x = 0; x < en; x++, p += 4) {
    let c: Renk = [0, 0, 0]; for (const [u, v] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]] as const) { const q = nokta(x + u, y + v); c = [c[0] + q[0] / 4, c[1] + q[1] / 4, c[2] + q[2] / 4]; }
    const t = ((x * 31 + y * 17 + ((x * y) % 13)) % 11) - 5; for (let k = 0; k < 3; k++) veri[p + k] = c[k]! + (Math.abs(c[0] - zemin[0]) + Math.abs(c[1] - zemin[1]) > 20 ? t : 0); veri[p + 3] = 255;
  }
  return { en, boy, veri };
}
/** Resmi merkezinden büyütür, döndürür ve kaydırır. Boş kalan yer sol üst köşenin rengiyle dolar. */
export function oynat(r: Resim, dx: number, dy: number, oran = 1, derece = 0): Resim {
  const veri = new Uint8ClampedArray(r.veri.length), a = (derece * Math.PI) / 180, c = Math.cos(a) / oran, s = Math.sin(a) / oran, mx = r.en / 2, my = r.boy / 2;
  for (let y = 0, p = 0; y < r.boy; y++) for (let x = 0; x < r.en; x++, p += 4) {
    const u = x - mx - dx, v = y - my - dy, X = c * u + s * v + mx, Y = -s * u + c * v + my, X0 = Math.floor(X), Y0 = Math.floor(Y), fx = X - X0, fy = Y - Y0, dis = X0 < 0 || Y0 < 0 || X0 >= r.en - 1 || Y0 >= r.boy - 1, q = dis ? 0 : (Y0 * r.en + X0) * 4, w = r.en * 4;
    for (let k = 0; k < 4; k++) veri[p + k] = dis ? r.veri[k]! : (r.veri[q + k]! * (1 - fx) + r.veri[q + 4 + k]! * fx) * (1 - fy) + (r.veri[q + w + k]! * (1 - fx) + r.veri[q + w + 4 + k]! * fx) * fy;
  }
  return { en: r.en, boy: r.boy, veri };
}
export const piksel = (r: Resim, x: number, y: number) => [...r.veri.subarray((y * r.en + x) * 4, (y * r.en + x) * 4 + 4)];
