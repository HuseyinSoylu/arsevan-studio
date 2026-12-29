/** Kurulan kuklanın dik duruşunu yan çizimle karşılaştırır: başı gövdenin arkasında kalan veya yüzü eksik çıkan karakter konmaz. */
import type { Ham } from '../kukla/parca.ts';

/** Karşılaştırmanın kaba ölçeği: tüy ve çizgi titremesi fark sayılmaz. */
export const DURUS_OLCEGI = 0.25;
export interface DurusFarki { /** başın kuklada görünmeyen payı, 0-1 */ eksik: number; /** başın aşağı kayması, karakterin boyuna oranla; yukarı kaymışsa eksi */ kayma: number; /** kuklanın boyu, yan çizimin boyuna oranla */ boy: number }
const kutusu = ({ data, en, boy }: Ham) => { let x0 = en, x1 = -1, y0 = boy, y1 = -1; for (let y = 0; y < boy; y++) for (let x = 0; x < en; x++) if (data[(y * en + x) * 4 + 3]! > 128) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = y; } return { x0, x1, y0, y1 }; };
/**
 * İki resim aynı ölçekte ve ayakları aynı satırdadır, zeminleri silinmiştir. kesim: yan çizimde başın bittiği satır.
 * Baş, kuklada en iyi oturduğu yerde aranır; oradaki rengi bir komşusunda bile bulunmayan noktalar eksiktir.
 */
export function durusFarki(yan: Ham, kukla: Ham, kesim: number): DurusFarki {
  const a = kutusu(yan), b = kutusu(kukla); if (a.x1 < 0 || b.x1 < 0) return { eksik: 1, kayma: 0, boy: 0 }; const H = a.y1 - a.y0 + 1, l: [number, number, number][] = []; for (let y = a.y0; y < kesim; y++) for (let x = a.x0; x <= a.x1; x++) { const i = (y * yan.en + x) * 4; if (yan.data[i + 3]! > 200) l.push([x, y, i]); }
  const yok = (x: number, y: number, i: number) => { for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const X = x + k, Y = y + j; if (X < 0 || Y < 0 || X >= kukla.en || Y >= kukla.boy) continue; const p = (Y * kukla.en + X) * 4; if (kukla.data[p + 3]! > 128 && Math.abs(kukla.data[p]! - yan.data[i]!) + Math.abs(kukla.data[p + 1]! - yan.data[i + 1]!) + Math.abs(kukla.data[p + 2]! - yan.data[i + 2]!) < 90) return false; } return true; };
  const pay = (kay: number, dy: number, adim: number) => { let n = 0, t = 0; for (let m = 0; m < l.length; m += adim) { const [x, y, i] = l[m]!; t++; if (yok(x + kay, y + dy, i)) n++; } return n / Math.max(1, t); };
  let en = { n: 2, kay: 0, dy: 0 }; const ara = (x0: number, x1: number, y0: number, y1: number, adim: number, sik: number) => { for (let dy = y0; dy <= y1; dy += adim) for (let kay = x0; kay <= x1; kay += adim) { const n = pay(kay, dy, sik); if (n < en.n) en = { n, kay, dy }; } };
  ara(-26, 26, -Math.round(H * 0.08), Math.round(H * 0.3), 2, 7); const { kay, dy } = en; en = { n: 2, kay, dy }; ara(kay - 1, kay + 1, dy - 1, dy + 1, 1, 1);
  return { eksik: en.n, kayma: en.dy / H, boy: (b.y1 - b.y0 + 1) / H };
}
/** Ölçülen karakterlerde sağlam baş boyun yüzde 7'sine kadar aşağı oturur ve yüzde 5'ine kadarı yakanın arkasında kalır. Bozuk olanlarda baş en az yüzde 13 kayar. */
const COK_KAYAR = 0.1, COK_EKSIK = 0.2;
/** Baş yerinde değilse neyin değişeceği; yerindeyse boş. kodla: karakter dosyasından çizilmiş. */
export function durusSorunu({ eksik, kayma }: DurusFarki, kodla: boolean): string {
  if (kayma > COK_KAYAR) return `Baş gövdenin arkasında kaldı, olması gereken yerden çok aşağıda duruyor (karakterin boyuna göre yüzde ${Math.round(kayma * 100)}). ${kodla ? 'oran.boyun değerini küçült, örneğin 1 yap. Boyun omuzlardan belirgin biçimde ince olsun.' : 'Boynu daha ince ve açık olsun, omuzlar boyundan geniş dursun.'}`;
  return eksik > COK_EKSIK ? `Başın bir kısmı görünmüyor (yüzde ${Math.round(eksik * 100)}), önüne başka bir çizim geliyor. ${kodla ? 'Yakayı, atkıyı veya omuzları küçült (oran.omuz), yüzün önü açık kalsın.' : 'Yaka, atkı ve omuzlar yüzün önüne gelmesin.'}` : '';
}
