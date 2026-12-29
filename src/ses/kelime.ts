/** Söylenen sözlerin zamanı. Program sesi yazıya dökünce duyduğu sözler ham kaydın zamanıyla saklanır ve hiç değişmez; ekrandaki yazı değişince zamanlar her seferinde ondan yeniden kurulur. */
import type { Sahne } from '../ortak.ts';
import { temizeCevir } from './harita.ts';

/** soz: noktalamasıyla birlikte. bas ve son: ms. */
export interface Kelime { soz: string; bas: number; son: number }
/** Karşılaştırmada büyük küçük harf ve noktalama sayılmaz. */
const duz = (m: string) => m.toLocaleLowerCase('tr').replace(/[^\p{L}\p{N}]/gu, '');
const sozler = (m: string) => m.split(/\s+/).filter((x) => duz(x));
export const metinYap = (l: readonly Kelime[]) => l.map((k) => k.soz).join(' ');

/** İki sözün harf harf farkı, 0 (aynı) ile 1 (hiç benzemiyor) arası. */
function fark(a: string, b: string): number {
  if (a === b) return 0; let o = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) { const y = [i]; for (let j = 1; j <= b.length; j++) y[j] = Math.min(o[j]! + 1, y[j - 1]! + 1, o[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)); o = y; } return o[b.length]! / Math.max(a.length, b.length, 1);
}
/** Söz eklemenin ve atmanın bedeli. İkisi birlikte, sözü değiştirmekten pahalıdır; düzeltilen söz eskisinin yerine oturur. */
const EKLE = 0.62;
/** Yazıdaki her sözün duyulan sözlerdeki karşılığı; karşılığı yoksa -1. */
function esle(duyulan: readonly Kelime[], yazi: readonly string[]): number[] {
  const a = duyulan.map((k) => duz(k.soz)), b = yazi.map(duz), n = a.length, m = b.length, t = Array.from({ length: n + 1 }, (_, i) => Float64Array.from({ length: m + 1 }, (_, j) => (i ? 0 : j) * EKLE)), e = (i: number, j: number) => (a[i - 1] === b[j - 1] ? 0 : 0.25 + 0.75 * fark(a[i - 1]!, b[j - 1]!));
  for (let i = 1; i <= n; i++) { t[i]![0] = i * EKLE; for (let j = 1; j <= m; j++) t[i]![j] = Math.min(t[i - 1]![j - 1]! + e(i, j), t[i - 1]![j]! + EKLE, t[i]![j - 1]! + EKLE); }
  const c = new Array<number>(m).fill(-1); for (let i = n, j = m; j > 0;) { if (i > 0 && t[i]![j]! >= t[i - 1]![j - 1]! + e(i, j) - 1e-9) c[--j] = --i; else if (i > 0 && t[i]![j]! >= t[i - 1]![j]! + EKLE - 1e-9) i--; else j--; } return c;
}
/** Yazı, duyulan sözlere ne kadar benziyor (0-1). Kişi yazdığını okuduysa 1'e yakındır. */
export function benzerlik(duyulan: readonly Kelime[], yazi: string): number { const y = sozler(yazi); if (!y.length || !duyulan.length) return 0; let t = 0; esle(duyulan, y).forEach((k, i) => { if (k >= 0) t += 1 - fark(duz(duyulan[k]!.soz), duz(y[i]!)); }); return t / Math.max(y.length, duyulan.length); }

/** Yazıdaki sözleri duyulanların zamanına oturtur. Karşılığı olan söz onun zamanını aynen alır; bu yüzden bir sözü düzeltmek ötekilerin zamanını değiştirmez. Karşılığı olmayan söz aradaki boşluğa, boşluk yoksa önceki sözün sonuna yerleşir. */
export function oturt(duyulan: readonly Kelime[], yazi: string): Kelime[] {
  const y = sozler(yazi); if (!duyulan.length) return []; const e = esle(duyulan, y), c: Kelime[] = y.map((soz, i) => ({ soz, bas: duyulan[e[i]!]?.bas ?? -1, son: duyulan[e[i]!]?.son ?? -1 }));
  for (let i = 0; i < c.length;) {
    if (e[i]! >= 0) { i++; continue; } let j = i; while (j < c.length && e[j]! < 0) j++; const once = c[i - 1], sonra = c[j], bosBas = once ? once.son : Math.min(duyulan[0]!.bas, sonra?.bas ?? Infinity), bosSon = sonra ? sonra.bas : duyulan.at(-1)!.son; let bas = bosBas, son = bosSon, ilk = i;
    if (son - bas < 60 * (j - i)) { if (once) { ilk = i - 1; bas = once.bas; son = Math.max(once.son, bosSon); } else if (sonra) { bas = sonra.bas; son = sonra.son; j++; } }   // yer yoksa komşu sözün süresi harf sayısına göre paylaşılır
    const l = c.slice(ilk, j), harf = l.map((k) => duz(k.soz).length + 1), hepsi = harf.reduce((p, q) => p + q, 0); let t = bas; l.forEach((k, n) => { k.bas = Math.round(t); t += ((son - bas) * harf[n]!) / hepsi; k.son = Math.round(t); }); i = j;
  } return c;
}
/** Bölümde söylenen sözler ve zamanları. Zaman, bölümde seçili sesin (ses.dosya) başından ölçülür. Ses yazıya dökülmediyse veya yazı boşsa liste boştur. */
export function sahneKelimeleri(s: Pick<Sahne, 'anlati' | 'ses'>): Kelime[] {
  if (!s.ses?.duyulan.length) return []; const { temiz, harita, duyulan } = s.ses, l = oturt(duyulan, s.anlati); return temiz ? l.map((k) => { const bas = temizeCevir(harita, k.bas); return { soz: k.soz, bas, son: Math.max(bas, temizeCevir(harita, k.son)) }; }) : l;
}
