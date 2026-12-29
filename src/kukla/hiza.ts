/** Kağıttaki yüzü sakin başın üstüne oturtur. Çizen, başı her gözde birkaç piksel kaydırır veya büyütür; doğru çizilmiş yüz bu yüzden geri çevrilmez. */
import type { Ham } from '../ice-al/zeminSil.ts';

/** Kesitteki nokta = sakin baştaki nokta * oran + (x, y). tutan: yerine oturan noktaların payı. */
export interface Hiza { oran: number; x: number; y: number; tutan: number }
/** Başka biri çizilmişse noktaların en çok dörtte biri rastgele tutar; aynı başın ağlayan hâlinde bile yarısı tutar. */
export const TUTAN = 0.36;
/** Zemin rengi resmin köşesindendir. Zeminin saydamlığı renge katılır; her nokta dört sayıdır: kırmızı, yeşil, mavi, doluluk. */
interface Kat { v: Float32Array; en: number; boy: number; bol: number }
function ikili({ data: d, en, boy }: Ham): Kat {
  const W = en >> 1, H = boy >> 1, v = new Float32Array(W * H * 4), z = (2 * en + 2) * 4, zr = d[z]!, zg = d[z + 1]!, zb = d[z + 2]!;
  for (let y = 0; y < H * 2; y++) for (let x = 0; x < W * 2; x++) { const p = (y * en + x) * 4, r = d[p]!, g = d[p + 1]!, b = d[p + 2]!, a = Math.min(1, (Math.abs(r - zr) + Math.abs(g - zg) + Math.abs(b - zb) - 60) / 90) / 4; if (a <= 0) continue; const q = ((y >> 1) * W + (x >> 1)) * 4; v[q]! += r * a; v[q + 1]! += g * a; v[q + 2]! += b * a; v[q + 3]! += 255 * a; } return { v, en: W, boy: H, bol: 2 };
}
function yarila({ v: a, en, boy, bol }: Kat): Kat { const W = en >> 1, H = boy >> 1, v = new Float32Array(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W * 4; x++) { const p = (y * 2 * en + (x >> 2) * 2) * 4 + (x & 3), q = p + en * 4; v[y * W * 4 + x] = (a[p]! + a[p + 4]! + a[q]! + a[q + 4]!) / 4; } return { v, en: W, boy: H, bol: bol * 2 }; }
/** y1 satırına kadar belirgin noktalar. Her karede en keskin nokta alınır; çizgisi çok olan yer ağır basmaz. */
function noktalar({ v, en, boy, bol }: Kat, y1: number, kare: number): number[] {
  const l: number[] = [], K = Math.round(kare / bol), son = Math.min(boy - 1, Math.floor(y1 / bol)); for (let Y = 1; Y < son; Y += K) for (let X = 1; X < en - 1; X += K) { let iyi = 40, yer = -1; for (let y = Y; y < Math.min(son, Y + K); y++) for (let x = X; x < Math.min(en - 1, X + K); x++) { const p = (y * en + x) * 4; let g = 0; for (let k = 0; k < 4; k++) g += Math.abs(v[p + 4 + k]! - v[p - 4 + k]!) + Math.abs(v[p + en * 4 + k]! - v[p - en * 4 + k]!); if (g > iyi) { iyi = g; yer = p; } } if (yer >= 0) l.push(yer); } return l;
}
/** Bundan büyük fark hep aynı sayılır; değişen kaş, göz ve ağız başın yerini bozmaz. */
const FARK = 200;
interface Yer { o: number; x: number; y: number }
/** Noktaların ortalama uyumsuzluğu, 0 ile 1 arası. */
function uyumsuz(a: Kat, b: Kat, l: readonly number[], { o, x, y }: Yer): number {
  let t = 0; const { v } = b, W = b.en * 4; for (const p of l) {
    const i = p >> 2, u = (((i % a.en) + 0.5) * a.bol * o + x) / b.bol - 0.5, w = ((Math.floor(i / a.en) + 0.5) * a.bol * o + y) / b.bol - 0.5, x0 = Math.floor(u), y0 = Math.floor(w); if (x0 < 0 || y0 < 0 || x0 >= b.en - 1 || y0 >= b.boy - 1) { t += FARK; continue; }
    const fx = u - x0, fy = w - y0, q = y0 * W + x0 * 4, r = q + W; let f = 0; for (let k = 0; k < 4; k++) f += Math.abs(a.v[p + k]! - ((v[q + k]! * (1 - fx) + v[q + 4 + k]! * fx) * (1 - fy) + (v[r + k]! * (1 - fx) + v[r + 4 + k]! * fx) * fy)); t += Math.min(FARK, f);
  } return t / l.length / FARK;
}
/** Sakin baş bir kez hazırlanır, on iki yüzün hepsi ona oturur. y1: boynun kesildiği yere yakın son satır. */
export function hizaci(sakin: Ham, y1: number): (yuz: Ham, pay: number, ara?: number) => Hiza | null {
  const a2 = ikili(sakin), a4 = yarila(a2), l4 = noktalar(a4, y1, 12), l2 = noktalar(a2, y1, 12), seyrek = l4.filter((_, i) => i % 4 === 0); let cx = 0, cy = 0; for (const p of l4) { cx += ((p >> 2) % a4.en) * 4; cy += Math.floor((p >> 2) / a4.en) * 4; } cx /= l4.length; cy /= l4.length;
  return (yuz, pay, ara = pay + 4) => {
    if (l4.length < 20) return null; const b2 = ikili(yuz), b4 = yarila(b2);
    // Büyütme noktaların ortasındandır, kaymayla karışmaz. Boyu değişmiş saymak için belirgin kazanç gerekir
    const yer = (o: number, x: number, y: number): Yer => ({ o, x: x + pay + cx * (1 - o), y: y + pay + cy * (1 - o) }); let iyi: [number, number, number] = [1, 0, 0], en = Infinity; const dene = (a: Kat, b: Kat, l: readonly number[], o: number, x: number, y: number) => { const t = uyumsuz(a, b, l, yer(o, x, y)) + Math.abs(o - 1) * BOY; if (t < en - 1e-6) { en = t; iyi = [o, x, y]; return true; } return false; };
    // Seyrek noktalarla her yere bakılır, en iyi birkaç yer inceltilir. Tek yerden inceltmek yanlış çukura düşebilir
    const adaylar: [number, number, number, number][] = []; for (const o of [1, 0.985, 1.015, 0.97, 1.03]) for (let y = -ara; y <= ara; y += 4) for (let x = -ara; x <= ara; x += 4) { const t = uyumsuz(a4, b4, seyrek, yer(o, x, y)) + Math.abs(o - 1) * BOY; if (adaylar.length < ADAY || t < adaylar.at(-1)![0]) { adaylar.push([t, o, x, y]); adaylar.sort((p, q) => p[0] - q[0]); adaylar.length = Math.min(ADAY, adaylar.length); } }
    const incelt = (a: Kat, b: Kat, l: readonly number[], adim: number, dur: number) => { en = Infinity; dene(a, b, l, ...iyi); for (let s = adim; s >= dur; s /= 2) for (let k = 0, degisti = true; degisti && k < 24; k++) { degisti = false; for (const [z, i, j] of [[0, s, 0], [0, -s, 0], [0, 0, s], [0, 0, -s], [s / 200, 0, 0], [-s / 200, 0, 0]] as const) if (dene(a, b, l, iyi[0] + z, iyi[1] + i, iyi[2] + j)) degisti = true; } return [en, iyi] as const; };
    iyi = adaylar.map(([, ...y]) => { iyi = y; return incelt(a4, b4, l4, 2, 1); }).reduce((p, q) => (q[0] < p[0] ? q : p))[1]; incelt(a2, b2, l2, 1, 0.25);
    // Boy aynıysa tam piksele oturur, resim yeniden örneklenip bulanmaz
    const [o, x, y] = iyi, aynisi = Math.abs(o - 1) < 0.003, r = aynisi ? yer(1, Math.round(x), Math.round(y)) : yer(o, x, y); return { oran: r.o, x: r.x, y: r.y, tutan: 1 - en + Math.abs(o - 1) * BOY };
  };
}
/** İnceltilen yer sayısı ve boyu değişmiş saymanın bedeli. */
const ADAY = 8, BOY = 0.3;
/** Komşu gözden taşan parçalar, 4 piksellik kareler hâlinde: en büyük parça baştır, kesitin kenarına değen öbürleri komşunundur. */
export function komsudan(yuz: Ham): (readonly [x: number, y: number])[] {
  const { v, en, boy } = yarila(ikili(yuz)), no = new Int32Array(en * boy).fill(-1), l: { p: number[]; kenar: boolean }[] = []; for (let s = 0; s < no.length; s++) { if (no[s]! >= 0 || v[s * 4 + 3]! < 20) continue; const p = [s]; let kenar = false; no[s] = l.length; for (let i = 0; i < p.length; i++) { const q = p[i]!, x = q % en, y = Math.floor(q / en); if (!x || !y || x === en - 1 || y === boy - 1) kenar = true; for (const k of [x ? q - 1 : -1, x < en - 1 ? q + 1 : -1, q - en, q + en]) if (k >= 0 && k < no.length && no[k]! < 0 && v[k * 4 + 3]! >= 20) { no[k] = l.length; p.push(k); } } l.push({ p, kenar }); }
  const bas = l.reduce((a, b) => (b.p.length > a ? b.p.length : a), 0); return l.filter((a) => a.kenar && a.p.length < bas).flatMap((a) => a.p.map((q) => [(q % en) * 4, Math.floor(q / en) * 4] as const));
}
