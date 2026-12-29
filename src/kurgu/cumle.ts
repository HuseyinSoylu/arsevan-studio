/** Yazılan metni cümlelere böler ve sesteki duraklara oturtur. Kelime zamanı verilirse onu kullanır. Saf hesaptır: aynı ses ve metin hep aynı zamanı verir. */
import { type Obek, obekBul } from '../sahne/jest.ts';
import type { Zarf } from '../ses/zarf.ts';

/** Sesin içindeki zaman (ms). Yazıya dökme de bu biçimi verir. */
export interface Kelime { kelime: string; basMs: number; bitMs: number }
export interface Cumle { metin: string; basMs: number; sonMs: number; kelimeler: Kelime[] }

const DURAK = /[.!?…]+["”’')\]]*$/, ARA = /[,;:–]["”’')\]]*$/;
/** Noktayla bitse de cümleyi bitirmeyen kısaltmalar. */
const KISALTMA = new Set(['dr.', 'prof.', 'av.', 'vb.', 'vs.', 'örn.', 'yy.', 'no.', 'st.', 'mr.', 'bkz.', 'cad.', 'sok.', 'tel.']);
const kelimele = (m: string) => m.split(/\s+/).filter((x) => /[\p{L}\p{N}]/u.test(x));
/** Metnin cümleleri. Satır sonu da cümleyi bitirir. Küçük harfle süren söz aynı cümledir: "Olmaz." dedi. */
export function cumlelereBol(metin: string): string[] {
  return metin.split(/\n+/).flatMap((satir) => { const l: string[][] = [[]]; const sozler = satir.split(/\s+/).filter(Boolean); for (const [i, k] of sozler.entries()) { if (!/[\p{L}\p{N}]/u.test(k)) { if (l.at(-1)!.length) l.at(-1)!.push(k); else l.at(-2)?.push(k); continue; } l.at(-1)!.push(k); if (DURAK.test(k) && !/^\p{Ll}/u.test(sozler.slice(i + 1).find((x) => /[\p{L}\p{N}]/u.test(x)) ?? '') && !KISALTMA.has(k.toLocaleLowerCase('tr')) && !/^\d+\.$/.test(k)) l.push([]); } return l.filter((x) => x.length).map((x) => x.join(' ')); });
}
/** Türkçede hece sayısı ünlü sayısıdır. Rakam okunurken yaklaşık iki hece sürer. */
export const hece = (m: string) => Math.max(1, (m.match(/[aeıioöuüâîû]/giu)?.length ?? 0) + (m.match(/İ/g)?.length ?? 0) + 2 * (m.match(/\d/g)?.length ?? 0));

/** Susmalar atılmış ses: sesli zaman ile gerçek zaman arasında gidip gelir. */
class Sesli {
  readonly l: Obek[]; private once: number[] = []; readonly tam: number;
  constructor(l: Obek[]) { this.l = l; let t = 0; for (const o of l) { this.once.push(t); t += o.son - o.bas; } this.tam = t; }
  /** Sesli zamandan gerçek zamana. bas: sınırdaysa sonraki öbeğin başı, değilse öncekinin sonu. */
  gercek(v: number, bas: boolean): number { let i = this.once.findLastIndex((x) => (bas ? x <= v + 0.5 : x < v - 0.5)); i = Math.max(0, i); const o = this.l[i]!; return Math.min(o.son, o.bas + Math.max(0, v - this.once[i]!)); }
  /** Öbek sınırlarının sesli zamanı ve susmanın boyu. */
  get sinirlar(): { v: number; susma: number }[] { return this.l.slice(1).map((o, i) => ({ v: this.once[i + 1]!, susma: o.bas - this.l[i]!.son })); }
}
interface Parca { cumle: number; kelimeler: string[]; agir: number }
const ADIM = 90;
/** Parçaların bittiği yerleri bulur: süre hece sayısına uymalı, cümle sonu uzun susmaya denk gelmeli. En ucuz dizilişi seçer. */
function sinirBul(p: Parca[], s: Sesli): number[] {
  const susmalar = s.sinirlar, yer = [{ v: 0, susma: 0 }, ...susmalar, { v: s.tam, susma: 0 }]; for (let v = ADIM; v < s.tam; v += ADIM) if (!susmalar.some((x) => Math.abs(x.v - v) < ADIM * 0.7)) yer.push({ v, susma: 0 }); yer.sort((a, b) => a.v - b.v);
  const m = yer.length, hiz = s.tam / p.reduce((t, x) => t + x.agir, 0), uzun = susmalar.map((x) => x.susma).sort((a, b) => b - a), olcu = Math.max(320, uzun[Math.min(uzun.length - 1, Math.max(0, (p.at(-1)?.cumle ?? 0) - 1))] ?? 320); const pay = (x: number) => Math.min(1.3, x / olcu);
  // atlanan: iki yer arasında kullanılmadan geçilen susmaların bedeli
  const atlanan: number[] = [0]; for (let i = 1; i < m; i++) atlanan.push(atlanan[i - 1]! + (yer[i - 1]!.susma ? 0.75 * pay(yer[i - 1]!.susma) ** 2 : 0));
  let bedel = Array<number>(m).fill(Infinity); bedel[0] = 0; const iz: Int32Array[] = [];
  p.forEach((x, n) => {
    const yeni = Array<number>(m).fill(Infinity), nereden = new Int32Array(m).fill(-1), beklenen = x.agir * hiz, son = n === p.length - 1, cumleSonu = son || p[n + 1]!.cumle !== x.cumle;
    for (let j = 1; j < m; j++) { if (son && j < m - 1) continue; const y = yer[j]!, sinir = son ? 0 : y.susma ? -(cumleSonu ? 1.6 : 0.7) * pay(y.susma) : cumleSonu ? 1.3 : 0.12; for (let i = j - 1; i >= 0; i--) { if (bedel[i] === Infinity) continue; const d = y.v - yer[i]!.v; if (d > beklenen * 4 + 900) break; const f = (d - beklenen) / (beklenen * 0.42 + 170), b = bedel[i]! + f * f + sinir + (atlanan[j]! - atlanan[i + 1]!); if (b < yeni[j]!) { yeni[j] = b; nereden[j] = i; } } }
    bedel = yeni; iz.push(nereden);
  });
  if (bedel[m - 1] === Infinity) { let t = 0; return p.map((x) => (t += x.agir * hiz)); }
  const c: number[] = []; for (let n = p.length - 1, j = m - 1; n >= 0; n--) { c.unshift(yer[j]!.v); j = iz[n]![j]!; } return c;
}
/** Metni sese oturtur. Sessiz kayıtta boş döner. */
export function zamanla(metin: string, z: Zarf, kelimeler?: readonly Kelime[] | null): Cumle[] {
  const obekler = obekBul(z, 130), cumleler = cumlelereBol(metin); if (!obekler.length) return []; if (!cumleler.length) return sozler(z);
  if (kelimeler?.length) return kelimeyleOturt(cumleler, kelimeler, z.acik.length * 10);
  const s = new Sesli(obekler), p: Parca[] = cumleler.flatMap((m, cumle) => { const l: Parca[] = []; let k: string[] = []; const bitir = () => { if (k.length) l.push({ cumle, kelimeler: k, agir: k.reduce((t, x) => t + hece(x), 0) }); k = []; }; for (const x of kelimele(m)) { k.push(x); if (ARA.test(x) && k.length > 1) bitir(); } bitir(); return l; }), sinir = sinirBul(p, s);
  const c: Cumle[] = cumleler.map((m) => ({ metin: m, basMs: 0, sonMs: 0, kelimeler: [] })); let v = 0;
  p.forEach((x, i) => { const son = sinir[i]!, hiz = (son - v) / x.agir; for (const k of x.kelimeler) { const bas = v; v += hece(k) * hiz; c[x.cumle]!.kelimeler.push({ kelime: k, basMs: Math.round(s.gercek(bas, true)), bitMs: Math.round(s.gercek(v, false)) }); } v = son; });
  return c.filter((x) => x.kelimeler.length).map((x) => ({ ...x, basMs: x.kelimeler[0]!.basMs, sonMs: x.kelimeler.at(-1)!.bitMs }));
}
/** Metin yoksa söz, sesteki uzun susmalara göre bölünür. Yazısı boştur. */
export function sozler(z: Zarf): Cumle[] {
  const l: Obek[] = []; for (const o of obekBul(z, 130)) { const a = l.at(-1), susma = a ? o.bas - a.son : 0; if (a && (susma < 260 || a.son - a.bas < 1100 || (susma < 520 && a.son - a.bas < 3200))) a.son = o.son; else l.push({ ...o }); }
  const son = l.at(-1), once = l.at(-2); if (son && once && son.son - son.bas < 700) { once.son = son.son; l.pop(); } return l.map((o) => ({ metin: '', basMs: o.bas, sonMs: o.son, kelimeler: [] }));
}

const sade = (m: string) => m.toLocaleLowerCase('tr').replace(/[^\p{L}\p{N}]/gu, '');
/** Yazıya dökülen kelimelerle kullanıcının düzelttiği metin eşlenir. Eşi bulunmayan kelime komşularının arasına hecesine göre dağılır. */
function kelimeyleOturt(cumleler: string[], ham: readonly Kelime[], sureMs: number): Cumle[] {
  const a = cumleler.flatMap((m, cumle) => kelimele(m).map((kelime) => ({ cumle, kelime }))), b = [...ham].sort((x, y) => x.basMs - y.basMs), n = a.length, m = b.length, es = (i: number, j: number) => { const x = sade(a[i]!.kelime), y = sade(b[j]!.kelime); return x === y ? 3 : x.length > 3 && y.length > 3 && x.slice(0, 4) === y.slice(0, 4) ? 2 : 0; };
  const t = Array.from({ length: n + 1 }, () => new Int32Array(m + 1)); for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i]![j] = Math.max(t[i + 1]![j]!, t[i]![j + 1]!, es(i, j) ? t[i + 1]![j + 1]! + es(i, j) : 0);
  const eslesen = Array<number>(n).fill(-1); for (let i = 0, j = 0; i < n && j < m;) { if (es(i, j) && t[i]![j] === t[i + 1]![j + 1]! + es(i, j)) eslesen[i++] = j++; else if (t[i]![j] === t[i + 1]![j]) i++; else j++; }
  const c: Cumle[] = cumleler.map((x) => ({ metin: x, basMs: 0, sonMs: 0, kelimeler: [] })); let onceki = 0, sonra = 0; const koy = (i: number, bas: number, bit: number) => { const basMs = Math.round(Math.max(onceki, bas)); onceki = Math.round(Math.max(basMs + 40, bit)); c[a[i]!.cumle]!.kelimeler.push({ kelime: a[i]!.kelime, basMs, bitMs: onceki }); };
  for (let i = 0; i < n;) {
    const k = eslesen[i]!; if (k >= 0) { koy(i, b[k]!.basMs, b[k]!.bitMs); sonra = k + 1; i++; continue; } let j = i; while (j < n && eslesen[j]! < 0) j++;
    // Aradaki duyulan kelimeler başka yazılmıştır: zaman onlarındır. Hiç duyulmayan kelime cümlesindeki komşusunun yanına girer
    const ara = b.slice(sonra, j < n ? eslesen[j] : m), adet = j - i, engel = j < n ? b[eslesen[j]!]!.basMs : sureMs; if (ara.length === adet) { for (const x of ara) koy(i++, x.basMs, x.bitMs); continue; }
    const sonrakine = j < n && a[i]!.cumle === a[j]!.cumle && (i === 0 || a[i - 1]!.cumle !== a[i]!.cumle), bas = ara[0]?.basMs ?? (sonrakine ? Math.max(onceki, engel - 240 * adet) : onceki), son = Math.max(bas + 60 * adet, ara.at(-1)?.bitMs ?? (j < n ? Math.min(engel, bas + 400 * adet) : Math.min(sureMs, bas + 250 * adet))), agir = a.slice(i, j).reduce((x, y) => x + hece(y.kelime), 0); let v = bas; for (; i < j; i++) { const bit = v + ((son - bas) * hece(a[i]!.kelime)) / agir; koy(i, v, bit); v = bit; }
  }
  return c.filter((x) => x.kelimeler.length).map((x) => ({ ...x, basMs: x.kelimeler[0]!.basMs, sonMs: x.kelimeler.at(-1)!.bitMs }));
}
