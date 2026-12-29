/** Altyazı: cümleyi okunur öbeklere böler, yüzün ve elin üstüne gelmeyen yere yazar. */
import { EN } from '../ortak.ts';
import type { Cumle, Kelime } from './cumle.ts';
import { kis } from '../sahne/zaman.ts';

/** Zamanlar filmin başındandır. */
export interface Yazi { bas: number; son: number; satirlar: string[]; /** hardal boyanan kelimelerin öbekteki yeri [ilk, son sonrası] */ vurgu: readonly [number, number]; /** her kelimenin söylenmeye başladığı an; yoksa yazı baştan koyudur */ anlar?: readonly number[] }
/** Bir satırın ve bir öbeğin en çok harfi. */
export const SATIR = 16, OBEK = 32;
/** Bu kelimeler kendinden öncekine bağlıdır; satır onlarla başlamaz. */
const EKLENEN = new Set(['de', 'da', 'ki', 'mi', 'mı', 'mu', 'mü', 'ile', 'için', 'gibi', 'kadar', 'bile', 'ise', 'diye', 'dedim', 'dedi', 'var', 'yok', 'değil']);
/** Bu kelimeler sonrakini bekler; satır onlarla bitmez. */
const BEKLEYEN = new Set(['bir', 'bu', 'şu', 'o', 'çok', 'en', 've', 'ama', 'her', 'hiç', 'daha', 'ne', 'acaba', 'çünkü', 'benim', 'senin', 'onun', 'kendi', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'yüz', 'bin']);
/** Rakam da sayı sözü gibi sonrakini bekler: "5 dakika" bölünmez. */
const bekler = (m: string) => BEKLEYEN.has(m) || /^\d+$/.test(m);
/** Kelimenin harf ve rakamları, küçük harfle. */
export const sade = (m: string) => m.toLocaleLowerCase('tr').replace(/[^\p{L}\p{N}]/gu, ''), boy = (l: readonly Kelime[]) => l.reduce((t, k) => t + k.kelime.length + 1, -1);
/** a ile b arasından bölmenin bedeli. */
const arasi = (a: Kelime, b: Kelime) => (/[,;:–]["”’')\]]*$/.test(a.kelime) ? -0.5 : 0) + (EKLENEN.has(sade(b.kelime)) && !/[,;:]$/.test(a.kelime) ? 1.2 : 0) + (bekler(sade(a.kelime)) && !/[,;:]$/.test(a.kelime) ? 0.9 : 0) - Math.min(0.8, Math.max(0, b.basMs - a.bitMs) / 500);
/** Tek satıra sığmıyorsa iki dengeli satır; sığmazsa null. Uzun satırın altında tek kelime kalmaz. */
function satirla(l: readonly Kelime[]): string[] | null {
  const yaz = (x: readonly Kelime[]) => x.map((k) => k.kelime).join(' '); if (boy(l) <= SATIR || l.length === 1) return [yaz(l)]; let en: string[] | null = null, puan = Infinity;
  for (let i = 1; i < l.length; i++) { const a = l.slice(0, i), b = l.slice(i), u = boy(a), v = boy(b); if ((u > SATIR && a.length > 1) || (v > SATIR && b.length > 1)) continue; const p = Math.abs(u - v) / 9 + (b.length === 1 && a.length > 2 ? 0.5 : 0) + arasi(a.at(-1)!, b[0]!); if (p < puan) { puan = p; en = [yaz(a), yaz(b)]; } } return en;
}
/** Cümleyi öbeklere böler. enGec: sonraki cümlenin başladığı an. */
export function yaziBol(c: Cumle & { vurguYeri?: readonly [number, number] | null }, enGec: number): Yazi[] {
  const k = c.kelimeler, n = k.length; if (!n) return []; const bedel = Array<number>(n + 1).fill(Infinity), nereden = Array<number>(n + 1).fill(0), satir: (string[] | null)[] = Array(n + 1).fill(null); bedel[0] = 0;
  for (let j = 1; j <= n; j++) for (let i = j - 1; i >= 0; i--) {
    const l = k.slice(i, j), u = boy(l); if (u > OBEK + 2 && l.length > 1) break; const s = satirla(l); if (!s) continue; const sure = l.at(-1)!.bitMs - l[0]!.basMs, ic = l.slice(1).reduce((t, x, m) => t + Math.max(0, x.basMs - l[m]!.bitMs - 350) / 400, 0);
    const b = bedel[i]! + 0.55 + (l.length === 1 && n > 1 && u < 9 ? 1.1 : 0) + Math.max(0, 900 - sure) / 700 + Math.max(0, sure - 3200) / 900 + ic + ((OBEK - u) / OBEK) ** 2 * 0.6 + (j < n ? arasi(k[j - 1]!, k[j]!) : 0); if (b < bedel[j]!) { bedel[j] = b; nereden[j] = i; satir[j] = s; }
  }
  const l: Yazi[] = []; for (let j = n; j > 0; j = nereden[j]!) { const i = nereden[j]!; l.unshift({ bas: k[i]!.basMs - 70, son: k[j - 1]!.bitMs + 320, satirlar: satir[j]!.map((x, m, h) => (m === h.length - 1 ? x.replace(/[.,;:]+$/, '') : x)), vurgu: c.vurguYeri ? [c.vurguYeri[0] - i, c.vurguYeri[1] - i] : [0, 0], anlar: k.slice(i, j).map((x) => x.basMs) }); }
  l.forEach((y, i) => { const s = l[i + 1]; if (s && (y.son > s.bas || s.bas - y.son < 240)) y.son = s.bas; if (!s) y.son = Math.min(y.son, enGec - 70); }); return l;
}

export type Kutu = readonly [x: number, y: number, en: number, boy: number];
/** Yazının durduğu yerin orta yüksekliği. Uygulamaların üstteki, alttaki ve sağdaki düğmelerine girmez. */
export const YAZI = { boy: 52, satir: 60, /** kâğıdın en geniş hâli */ en: 540, x: 360, ust: 128, alt: 1022, /** bir harfin ortalama eni */ harf: 32, /** kâğıdın yazıdan taşan kenarı */ kenar: 20 } as const;
const YARI = YAZI.satir + 14, ortus = (a: Kutu, b: Kutu) => Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));
export interface Engel { kutu: Kutu; /** örtmenin bedeli */ agir: number }
/** En az şeyi örten yükseklik; eşitse alt üçte bire yakın olan. */
export function yaziYeri(engeller: readonly Engel[], yaziEni: number = YAZI.en, tercih = 930): number {
  let en = tercih, puan = Infinity; for (let y = YAZI.ust + YARI; y <= YAZI.alt - YARI; y += 6) { const kutu: Kutu = [YAZI.x - yaziEni / 2, y - YARI, yaziEni, 2 * YARI], p = Math.abs(y - tercih) / 1400 + engeller.reduce((t, e) => t + (e.agir * ortus(kutu, e.kutu)) / (kutu[2] * kutu[3]), 0); if (p < puan) { puan = p; en = y; } } return en;
}
export const YAZI_TIPI = '"Shantell Sans Variable", "Segoe UI", sans-serif';
/** Harfler tuvale çizilmeden önce yazı tipi açılmış olmalıdır. */
export const yaziTipiAc = () => Promise.all([800].map((w) => document.fonts.load(`${w} 50px ${YAZI_TIPI}`, 'aAğĞüÜşŞıİöÖçÇ?!'))).then(() => undefined, () => undefined);
const MUREKKEP = '#1e1f26', KAGIT = '#fbf6e8', HARDAL = '#e9b13c', PAY = 24, SOLUK = 0.42;
interface Dizgi { /** kâğıdın yarı ölçüsü */ en: number; boy: number; /** uzun söz sığsın diye küçülme */ olcek: number; kelimeler: { soz: string; x: number; y: number; en: number }[]; /** söylenen kelime sayısına göre çizilmiş kâğıtlar */ resimler: Map<string, HTMLCanvasElement> }
const dizgiler = new WeakMap<Yazi, Dizgi>(), yaziAyar = (c: CanvasRenderingContext2D) => { c.font = `800 ${YAZI.boy}px ${YAZI_TIPI}`; c.textBaseline = 'middle'; c.textAlign = 'left'; };
/** Kelimelerin kâğıttaki yeri; kâğıdın ortası (0, 0). */
function dizgi(c: CanvasRenderingContext2D, a: Yazi): Dizgi {
  let d = dizgiler.get(a); if (d) return d; c.save(); yaziAyar(c); const bosluk = c.measureText(' ').width, enler = a.satirlar.map((s) => c.measureText(s).width), genis = Math.max(1, ...enler), olcek = Math.min(1, (YAZI.en - 2 * YAZI.kenar) / genis), kelimeler = a.satirlar.flatMap((s, i) => { let x = -enler[i]! / 2; return s.split(' ').map((soz) => { const en = c.measureText(soz).width, k = { soz, x, y: (i - (a.satirlar.length - 1) / 2) * YAZI.satir, en }; x += en + bosluk; return k; }); }); c.restore();
  dizgiler.set(a, (d = { en: (genis * olcek) / 2 + YAZI.kenar, boy: (a.satirlar.length * YAZI.satir * olcek) / 2 + 9, olcek, kelimeler, resimler: new Map() })); return d;
}
/** Kâğıt ve üstündeki yazı, videonun ölçüsünde bir kez çizilir. n: kaç kelimenin söylendiği. */
function kagitResmi(a: Yazi, d: Dizgi, n: number, olcek: number): HTMLCanvasElement {
  const iz = `${n}/${olcek}`, eski = d.resimler.get(iz); if (eski) return eski; const t = document.createElement('canvas'); t.width = Math.ceil(2 * (d.en + PAY) * olcek); t.height = Math.ceil(2 * (d.boy + PAY) * olcek); const c = t.getContext('2d')!; c.scale(olcek, olcek); c.translate(d.en + PAY, d.boy + PAY);
  c.save(); c.shadowColor = 'rgba(30,31,38,.28)'; c.shadowBlur = 12 * olcek; c.shadowOffsetY = 4 * olcek; c.fillStyle = KAGIT; c.beginPath(); c.moveTo(-d.en, -d.boy + 1.5); c.lineTo(d.en - 1, -d.boy); c.lineTo(d.en, d.boy - 2); c.lineTo(-d.en + 1.5, d.boy); c.closePath(); c.fill(); c.restore(); c.scale(d.olcek, d.olcek); yaziAyar(c);
  d.kelimeler.forEach((k, i) => { const soylendi = i < n; if (soylendi && i >= a.vurgu[0] && i < a.vurgu[1]) { c.fillStyle = HARDAL; c.beginPath(); c.moveTo(k.x - 5, k.y - 13); c.lineTo(k.x + k.en + 4, k.y - 16); c.lineTo(k.x + k.en + 6, k.y + 17); c.lineTo(k.x - 3, k.y + 20); c.closePath(); c.fill(); } c.globalAlpha = soylendi ? 1 : SOLUK; c.fillStyle = MUREKKEP; c.fillText(k.soz, k.x, k.y + 2); c.globalAlpha = 1; }); d.resimler.set(iz, t); return t;
}
/** O anda söylenmiş kelime sayısı. */
export const soylenen = (a: Yazi, ms: number): number => (a.anlar ? a.anlar.filter((t) => ms >= t - 20).length : Infinity);
/** Kâğıt şerit üstünde söz söze yanan altyazı: söylenen söz koyu, sıradaki soluk, o an söylenenin altı çizili. y: yazının orta yüksekliği. sakin değilse kâğıt hafifçe büyüyerek gelir. */
export function yaziCiz(c: CanvasRenderingContext2D, a: Yazi, ms: number, y: number, sakin: boolean): void {
  const d = dizgi(c, a), n = Math.min(d.kelimeler.length, soylenen(a, ms)), gir = kis((ms - a.bas) / (sakin ? 140 : 90)), b = sakin ? 1 : 0.94 + 0.06 * gir, olcek = c.canvas.width / EN, en = 2 * (d.en + PAY), boy = 2 * (d.boy + PAY); c.save(); c.globalAlpha = 0.35 + 0.65 * gir; c.translate(YAZI.x, y); c.rotate(((a.satirlar.join('').length % 5) - 2) * 0.0035); c.scale(b, b); c.drawImage(kagitResmi(a, d, n, olcek), -en / 2, -boy / 2, en, boy);
  const k = d.kelimeler[n - 1], t = a.anlar?.[n - 1]; if (k && t !== undefined) { const u = kis((ms - t + 20) / 160), x = k.x * d.olcek, alt = (k.y + 25) * d.olcek; c.strokeStyle = MUREKKEP; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, alt + 1); c.quadraticCurveTo(x + (k.en * d.olcek * u) / 2, alt - 1.5, x + k.en * d.olcek * u, alt + 0.5); c.stroke(); } c.restore();
}
