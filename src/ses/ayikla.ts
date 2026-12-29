/** Kayıttaki takılmaları bulur ve keser. Kişi bir sözü yeniden söylediyse son söylediği kalır. Saf hesaptır. */
import type { Kelime } from '../kurgu/cumle.ts';
import type { HaritaParcasi } from './harita.ts';
import { benzerlik, type Kelime as Duyulan, metinYap, oturt } from './kelime.ts';

export interface Kesim { basMs: number; bitMs: number; /** kesilen sözler */ metin: string; neden: 'tekrar' | 'dolgu' | 'elle' }
const duz = (m: string) => m.toLocaleLowerCase('tr').replace(/[^\p{L}\p{N}]/gu, ''), sozler = (m: string) => m.split(/\s+/).map(duz).filter(Boolean);
/** Düşünürken çıkan sesler. "şey" ve "yani" söz sayılır, kesilmez. */
const DOLGU = /^(ı{2,}|ıh+|e{2,}h*|ı+mm*|hı+m*|hmm+|mm+)$/u;
/** İki söz arasında değişen harf sayısı. */
function farkli(a: string, b: string): number {
  let o = Array.from({ length: b.length + 1 }, (_, j) => j); for (let i = 1; i <= a.length; i++) { const y = [i]; for (let j = 1; j <= b.length; j++) y[j] = Math.min(o[j]! + 1, y[j - 1]! + 1, o[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)); o = y; } return o[b.length]!;
}
/** Yazıya dökme bir sözü senaryodakinden biraz başka yazabilir. */
const benzer = (a: string, b: string) => a === b || (Math.min(a.length, b.length) >= 3 && farkli(a, b) / Math.max(a.length, b.length) <= 0.34);
/** Sayı farkı anlam farkıdır: "birinci gün" ile "ikinci gün" iki ayrı sözdür. */
const SAYI = /^(\d|bir|iki|üç|dör[td]|beş|alt[ıi]|yedi|sekiz|dokuz|on|yirmi|otuz|kırk|elli|yetmiş|seksen|doksan|yüz|bin|ilk|son)/u;
/** Aynı sözün iki söylenişi: birebir aynı, ya da uzun sözde tek harf farkı ("yaptım", "yaptın"). yarim: söyleyişin son sözü yarıda kesilmiş olabilir ("anlata", "anlatacağım"). */
const ayniSoz = (a: string, b: string, yarim = false) => a === b || (!SAYI.test(a) && !SAYI.test(b) && ((Math.min(a.length, b.length) >= 5 && Math.abs(a.length - b.length) <= 1 && farkli(a, b) <= 1) || (yarim && a.length >= 4 && b.startsWith(a))));
/** Tek söz art arda gelince çoğu kez pekiştirmedir ("yavaş yavaş"). Bunlardan uzun tekrar takılmadır. */
const EN_AZ = 2, EN_COK = 60, ARAYA_GIREN = 4;
/** Bu payda benzeyen iki söz belki tekrardır; kendiliğinden kesilmez, sorulur. */
const YETER = 0.75;
type Soz = Kelime & { d: string };
const sirala = (l: readonly Kelime[]): Soz[] => [...l].sort((a, b) => a.basMs - b.basMs).map((x) => ({ ...x, d: duz(x.kelime) })).filter((x) => x.d), birlestir = (l: readonly Soz[]) => l.map((x) => x.kelime).join(' ');
/** Kesin takılmalar: düşünme sesi ve art arda, bütün sözleriyle iki kez söylenen parça. İki söyleyişin arasında yalnız düşünme sesi olabilir. En kısa ve en yakın tekrar önce denenir. */
export function tekrarBul(kelimeler: readonly Kelime[], senaryo: string): Kesim[] {
  const k = sirala(kelimeler), s = sozler(senaryo), c: Kesim[] = [], dolgu = (x: Soz) => DOLGU.test(x.d) && !s.includes(x.d), kes = (i: number, j: number, neden: Kesim['neden']) => c.push({ basMs: k[i]!.basMs, bitMs: j < k.length ? k[j]!.basMs : k[j - 1]!.bitMs, metin: birlestir(k.slice(i, j)), neden });
  for (let i = 0; i < k.length;) {
    if (dolgu(k[i]!)) { kes(i, i + 1, 'dolgu'); i++; continue; } let bulundu = 0;
    for (let n = EN_AZ; n <= Math.min(EN_COK, k.length - i - 1) && !bulundu; n++) {
      let j = i + n; while (j < k.length && dolgu(k[j]!)) j++; if (j + n > k.length) break; const a = k.slice(i, i + n), b = k.slice(j, j + n); if (!a.every((x, m) => ayniSoz(x.d, b[m]!.d, m === n - 1)) || !a.some((x, m) => x.d === b[m]!.d) || gecer(s, k.slice(i, j + n).map((x) => x.d))) continue; bulundu = j - i;
    }
    if (bulundu) { kes(i, i + bulundu, 'tekrar'); i += bulundu; } else i++;
  } return c;
}
/** Birbirine benzeyen ama bir sözü farklı olan veya arasına söz giren iki söyleyiş. İkisi de anlatının parçası olabilir; dinlemeden bilinmez. */
export interface Suphe { ilk: { metin: string; basMs: number; bitMs: number }; sonra: { metin: string; basMs: number; bitMs: number } }
export function supheBul(kelimeler: readonly Kelime[], senaryo: string): Suphe[] {
  const k = sirala(kelimeler), s = sozler(senaryo), c: Suphe[] = [], parca = (l: readonly Soz[]) => ({ metin: birlestir(l), basMs: l[0]!.basMs, bitMs: l.at(-1)!.bitMs });
  for (let i = 0; i < k.length;) {
    let son = 0; for (let n = 3; n <= Math.min(EN_COK, k.length - i - 1) && !son; n++) for (let ara = 0; ara <= ARAYA_GIREN && i + 2 * n + ara <= k.length; ara++) {
      const a = k.slice(i, i + n), b = k.slice(i + n + ara, i + 2 * n + ara); if (!ayniSoz(a[0]!.d, b[0]!.d) || a.filter((x, m) => ayniSoz(x.d, b[m]!.d)).length < Math.max(3, n * YETER) || gecer(s, k.slice(i, i + 2 * n + ara).map((x) => x.d))) continue; c.push({ ilk: parca(a), sonra: parca(b) }); son = n + ara; break;
    } i += son || 1;
  } return c;
}
/** Sözler senaryoda art arda geçiyor mu; geçiyorsa tekrar bilerek yazılmıştır. */
function gecer(s: readonly string[], l: readonly string[]): boolean { for (let i = 0; i + l.length <= s.length; i++) if (l.filter((x, k) => benzer(s[i + k]!, x)).length >= l.length * 0.85) return true; return false; }

/** Üst üste binen aralıkları birleştirir, sese sığmayanı atar. */
export function duzenle(l: readonly Pick<Kesim, 'basMs' | 'bitMs'>[], sureMs: number): [number, number][] {
  const c: [number, number][] = []; for (const { basMs, bitMs } of [...l].sort((a, b) => a.basMs - b.basMs)) { const a = Math.max(0, basMs), b = Math.min(sureMs, bitMs), son = c.at(-1); if (b - a < 10) continue; if (son && a <= son[1]) son[1] = Math.max(son[1], b); else c.push([a, b]); } return c;
}
/** Kesim, sözün hemen önündeki en sessiz yere kayar; harf ortasından kesilmez. */
export function sessizeKaydir(pcm: Float32Array, hz: number, ms: number, geri = 140, ileri = 25): number {
  const p = Math.round(hz * 0.01), i0 = Math.max(0, Math.round(((ms - geri) / 1000) * hz)), i1 = Math.min(pcm.length - p, Math.round(((ms + ileri) / 1000) * hz)); let en = Infinity, yer = Math.round((ms / 1000) * hz); for (let i = i0; i <= i1; i += p >> 1) { let t = 0; for (let j = 0; j < p; j++) t += pcm[i + j]! ** 2; if (t < en) { en = t; yer = i + (p >> 1); } } return (yer / hz) * 1000;
}
/** Aralıkları çıkarır. Birleşen yerlerde ses 12 ms'de geçer, çıt sesi olmaz. */
export function kes(pcm: Float32Array, hz: number, araliklar: readonly [number, number][]): Float32Array {
  const g = Math.round(hz * 0.012), kalan: [number, number][] = []; let bas = 0; for (const [a, b] of araliklar) { const i = Math.round((a / 1000) * hz); if (i > bas) kalan.push([bas, i]); bas = Math.round((b / 1000) * hz); } if (bas < pcm.length) kalan.push([bas, pcm.length]);
  const c = new Float32Array(kalan.reduce((t, [a, b]) => t + b - a, 0)); let o = 0; kalan.forEach(([a, b], n) => { for (let i = a; i < b; i++) { const giris = n ? Math.min(1, (i - a) / g) : 1, cikis = n < kalan.length - 1 ? Math.min(1, (b - 1 - i) / g) : 1; c[o++] = pcm[i]! * giris * cikis; } }); return c;
}
/** Kesimden sonra kalan kelimeler ve yeni zamanları. */
export function kaydir<T extends { basMs: number; bitMs: number }>(l: readonly T[], araliklar: readonly [number, number][]): T[] {
  return l.flatMap((x) => { const orta = (x.basMs + x.bitMs) / 2; if (araliklar.some(([a, b]) => orta >= a && orta < b)) return []; const at = araliklar.reduce((t, [a, b]) => (b <= orta ? t + b - a : t), 0); return [{ ...x, basMs: Math.max(0, Math.round(x.basMs - at)), bitMs: Math.round(x.bitMs - at) }]; });
}
/** Temiz sesteki an ham kaydın neresinde? Temizlenmemiş seste ikisi aynıdır. */
export const hamaCevir = (h: readonly HaritaParcasi[], ms: number): number => { const p = h.findLast(([, temiz]) => ms >= temiz) ?? h[0]; return p ? p[0] + Math.min(p[2], Math.max(0, ms - p[1])) : ms; };
/** Kesilen yerde söylenenler yazıdan da çıkar. Senaryoda bir kez yazılan, seste iki kez söylenen cümle yazıda kalır. */
export function sozKes(duyulan: readonly Duyulan[], yazi: string, araliklar: readonly [number, number][]): { duyulan: Duyulan[]; yazi: string } {
  const kal = (l: readonly Duyulan[]) => kaydir(l.map((k) => ({ soz: k.soz, basMs: k.bas, bitMs: k.son })), araliklar).map((k): Duyulan => ({ soz: k.soz, bas: k.basMs, son: k.bitMs })), yeni = kal(duyulan), kisa = metinYap(kal(oturt(duyulan, yazi))); return { duyulan: yeni, yazi: benzerlik(yeni, kisa) > benzerlik(yeni, yazi) ? kisa : yazi };
}
