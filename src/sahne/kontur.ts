/**
 * Karakterin çevresindeki kalın veya titrek çizgi. Karakterin dolu yeri küçük bir ızgarada ölçülür, yumuşatılır ve kenarı tek bir yol olarak çizilir.
 * Yumuşatma bıyık ve tel saç gibi ince parçaları siler: onlar kendi çizgileriyle kalır. Bütün ölçüler ekrana göredir, kadraj yaklaşınca çizgi kalınlaşmaz.
 */
import { rasgele } from './zaman.ts';

export type KonturTuru = 'kalin' | 'titrek';
/** Izgaranın gözü (720 genişlikteki karede birim). Yumuşatmayla birlikte 1080 karede yaklaşık 10 pikselden dar parçayı siler. */
export const GOZ = 2.5;
/** Yumuşak kenarın sınırı: iki kez alınan beşli toplamın tam dolu yerdeki değerinin yüzde 42'si. Yarıdan az olması sivri kulak ucunu korur, çizgiyi de çizimin dışına iter. */
const SINIR = 0.42 * 255 * 5 ** 4;
/** Çizginin eni; iç yarısını karakter örter. 1080 karede görünen: kalın yaklaşık 8, titrek 2-6 piksel. */
const EN: Record<KonturTuru, number> = { kalin: 8.7, titrek: 6 };
/** Titrek kenar içeri ve dışarı en çok bu kadar oynar, dalga boyu yaklaşık DALGA'dır. */
const ICERI = 2.6, DISARI = 0.5, DALGA = 11;
/** Bundan kısa halka çizilmez, iki katına kadar incelerek belirir; kol ile gövde arasındaki küçük delik birden yanıp sönmez. */
const KISA = 13;

/** Doluluğu (0-255) yatayda ve düşeyde ikişer kez beşli toplar; sapması 2 göz olan yumuşatmaya denktir. Kenardaki ikişer göz boş sayılır. */
export function yumusat(f: Int32Array, en: number, boy: number): void {
  const g = new Int32Array(f.length), top = new Int32Array(en);
  for (let tur = 0; tur < 2; tur++) {
    for (let y = 0; y < boy; y++) { const s = y * en, son = s + en - 2; let t = f[s]! + f[s + 1]! + f[s + 2]! + f[s + 3]!; g[s] = g[s + 1] = g[son] = g[son + 1] = 0; for (let i = s + 2; i < son; i++) { t += f[i + 2]!; g[i] = t; t -= f[i - 2]!; } }
    top.fill(0); f.fill(0, 0, 2 * en); f.fill(0, (boy - 2) * en); for (let i = 0; i < 4 * en; i++) top[i % en]! += g[i]!;
    for (let y = 2; y < boy - 2; y++) { const s = y * en, a = s + 2 * en, c = s - 2 * en; for (let x = 0; x < en; x++) { const t = top[x]! + g[a + x]!; f[s + x] = t; top[x] = t - g[c + x]!; } }
  }
}
/** Alanın sınır değerini geçtiği kapalı yollar; [x0, y0, x1, y1, …] göz biriminde. Dolu yer yolun hep aynı yanındadır. */
export function halkalar(f: Int32Array, en: number, boy: number, sinir = SINIR): number[][] {
  // Kenar numarası: çift, gözün üst kenarı; tek, sol kenarı. Her kesik kenardan tek yol çıkar, bu yüzden halkalar kendiliğinden kapanır
  const sonraki = new Map<number, number>(), dolu = (i: number) => f[i]! > sinir;
  for (let y = 0; y + 1 < boy; y++) for (let x = 0; x + 1 < en; x++) {
    const i = y * en + x, a = dolu(i), b = dolu(i + 1), c = dolu(i + en + 1), d = dolu(i + en); if (a === b && b === c && c === d) continue;
    const k = [[2 * i, a, b], [2 * (i + 1) + 1, b, c], [2 * (i + en), c, d], [2 * i + 1, d, a]] as const; for (let n = 0; n < 4; n++) if (k[n]![1] && !k[n]![2]) for (let m = 1; m < 4; m++) { const h = k[(n + m) % 4]!; if (!h[1] && h[2]) { sonraki.set(k[n]![0], h[0]); break; } }
  }
  const l: number[][] = [], nokta = (k: number, y: number[]) => { const i = k >> 1, j = k & 1 ? i + en : i + 1, u = (sinir - f[i]!) / (f[j]! - f[i]!), x = i % en, s = (i / en) | 0; if (k & 1) y.push(x, s + u); else y.push(x + u, s); };
  for (const bas of sonraki.keys()) { const y: number[] = []; let k: number | undefined = bas; while (k !== undefined) { nokta(k, y); const h: number | undefined = sonraki.get(k); sonraki.delete(k); k = h === bas ? undefined : h; } if (y.length >= 6) l.push(y); } return l;
}
const kafes = (x: number, y: number, adim: number) => rasgele(Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(adim + 1, 83492791));
/** Yere bağlı yumuşak gürültü, 0-1. Yolun nereden başladığına bağlı olmadığı için ağız veya kol oynayınca bütün çizgi değişmez. */
function dalga(x: number, y: number, adim: number): number { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (kafes(i, j, adim) * (1 - a) + kafes(i + 1, j, adim) * a) * (1 - b) + (kafes(i, j + 1, adim) * (1 - a) + kafes(i + 1, j + 1, adim) * a) * b; }

/** Karakterin 1000 birimlik alanında ölçülecek dikdörtgen. */
export interface Bolge { x: number; y: number; en: number; boy: number }
export class Kontur {
  private c: CanvasRenderingContext2D | null = null;
  /**
   * Çizgiyi c'ye çizer; c'nin birimi karakterin alanıdır. ciz: karakteri aynı birimle verilen tuvale çizer. olcek: bir birimin karedeki eni, yakinlas: kameranın yavaş yaklaşması.
   * Izgara yaklaşmayla değişmez, yalnız çizgi incelir; böylece ince parçanın silinip silinmeyeceği çekim boyunca aynı kalır.
   */
  ciz(c: CanvasRenderingContext2D, ciz: (c: CanvasRenderingContext2D) => void, { x, y, en, boy }: Bolge, olcek: number, yakinlas: number, tur: KonturTuru, tMs: number): void {
    // İşlemcide çizilen küçük tuval: ekran kartından geri okumak kareyi yavaşlatır ve okuma sayısına göre sonucu değiştirebilir
    const g = GOZ / olcek, N = Math.ceil(en / g) + 6, M = Math.ceil(boy / g) + 6, t = (this.c ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true })!), k = t.canvas; if (k.width !== N || k.height !== M) { k.width = N; k.height = M; }
    t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, N, M); t.save(); t.setTransform(1 / g, 0, 0, 1 / g, 3 - x / g, 3 - y / g); ciz(t); t.restore();
    const d = t.getImageData(0, 0, N, M).data, f = new Int32Array(N * M); for (let i = 0; i < f.length; i++) f[i] = d[i * 4 + 3]!; yumusat(f, N, M);
    const adim = Math.floor(tMs / 125), e = 1 / (olcek * yakinlas), dalgaBoyu = (DALGA / GOZ); c.save(); c.strokeStyle = '#111114'; c.lineJoin = 'round';
    for (const h of halkalar(f, N, M)) {
      const n = h.length / 2; if (n < KISA) continue; let l = h;
      if (tur === 'titrek') { l = new Array<number>(h.length); for (let i = 0; i < n; i++) { const a = (i ? i - 1 : n - 1) * 2, b = (i + 1 < n ? i + 1 : 0) * 2, dx = h[b]! - h[a]!, dy = h[b + 1]! - h[a + 1]!, u = Math.hypot(dx, dy) || 1, px = h[i * 2]!, py = h[i * 2 + 1]!, w = (dalga(px / dalgaBoyu, py / dalgaBoyu, adim) * (ICERI + DISARI) - ICERI) / (GOZ * yakinlas); l[i * 2] = px + (dy / u) * w; l[i * 2 + 1] = py - (dx / u) * w; } }
      // Pikselin değeri ortasına aittir: ızgaranın sayısı yarım göz kayar. Baştaki üç göz boş kenardır
      const X = (i: number) => x + (l[(i % n) * 2]! - 2.5) * g, Y = (i: number) => y + (l[(i % n) * 2 + 1]! - 2.5) * g; c.lineWidth = EN[tur] * e * Math.min(1, n / KISA - 1); if (!(c.lineWidth > 0)) continue; c.beginPath(); c.moveTo((X(0) + X(1)) / 2, (Y(0) + Y(1)) / 2); for (let i = 1; i <= n; i++) c.quadraticCurveTo(X(i), Y(i), (X(i) + X(i + 1)) / 2, (Y(i) + Y(i + 1)) / 2); c.closePath(); c.stroke();
    }
    c.restore();
  }
}
