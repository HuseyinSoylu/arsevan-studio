/** Hikâyedeki öbür kişinin kağıdını okur. cizim/sahne.mjs içindeki kisiKagidi her kişinin iki hâlini, küçük yüz parçalarını ve onların yerini söyleyen kare kodu çizer. Kare kodu olmayan kağıt elle çizilmiştir, burada okunmaz. */
import { zeminSil } from '../ice-al/zeminSil.ts';
import type { Sekil } from '../cekim/tur.ts';
import type { Ham } from './parca.ts';

/** Bir yüz parçasının baştaki yeri ve kağıttaki büyüklüğü (binde). */
export interface YuzYeri { x: number; y: number; en: number; boy: number; olcek: number }
/** yuzler: sakin hâlin ağızları, kapalı gözü ve şaşkın hâlin iki ağzı; hepsi kendi hâliyle aynı büyüklüktedir. */
export interface YanResmi { normal: HTMLCanvasElement; saskin: HTMLCanvasElement; yuzler: Record<YanYuzu, HTMLCanvasElement> | null }
type YanYuzu = 'a' | 'e' | 'o' | 'goz' | 'saskin-kapali' | 'saskin-a';

// Bu sayılar cizim/sahne.mjs içindeki kisiKagidi ile aynıdır
const EN = 1024, GOZ_EN = 512, GOZ_BOY = 768, ISARET = 0b1011001110, KARE = 7, KOD = { x: 46, y: 14 }, YUZ_USTU = 42, YUZ_ARASI = 168, BANT = 138, SAYI = 15, /* parçanın kenarı zeminle karışır, bu kadar içeriden alınır */ PAY = 4;
const YUZLER: readonly [ad: YanYuzu, sutun: number, sira: number, yer: number][] = [['a', 0, 0, 0], ['e', 0, 1, 0], ['o', 0, 2, 0], ['goz', 1, 0, 1], ['saskin-kapali', 1, 1, 2], ['saskin-a', 1, 2, 2]];

/** Kare kodu okur: ağızların, kapalı gözün ve şaşkın ağızların yeri. Kod yoksa veya bozuksa null. satir: kişinin sırası, 0 veya 1. */
export function kodOku(d: Uint8ClampedArray, en: number, satir: number): YuzYeri[] | null {
  const kat = en / EN, l = Array.from({ length: SAYI + 2 }, (_, i) => { let n = 0; for (let j = 0; j < 10; j++) { const x = Math.floor((KOD.x + ((i % 6) * 10 + j + 0.5) * KARE) * kat), y = Math.floor((satir * GOZ_BOY + KOD.y + (Math.floor(i / 6) + 0.5) * KARE) * kat), p = (y * en + x) * 4; n = n * 2 + (d[p]! + d[p + 1]! + d[p + 2]! < 384 ? 1 : 0); } return n; });
  if (l[0] !== ISARET || l.slice(0, -1).reduce((a, b) => a + b, 0) % 1024 !== l.at(-1)) return null; return [0, 1, 2].map((i) => { const [x, y, w, h, olcek] = l.slice(1 + i * 5, 6 + i * 5) as [number, number, number, number, number]; return { x, y, en: w, boy: h, olcek: olcek / 1000 }; });
}
/** Söylenen sesin ağzı ve kapalı göz, o andaki resim. Yüz parçası yoksa hâlin kendisi. */
export function yanYuzu({ normal, saskin, yuzler: y }: YanResmi, saskinMi: boolean, konusur: boolean, sekil: Sekil, kirpik: boolean): HTMLCanvasElement {
  if (!y) return saskinMi ? saskin : normal; if (saskinMi) return !konusur || sekil === 'o' ? saskin : sekil === 'kapali' ? y['saskin-kapali'] : y['saskin-a']; return konusur && sekil !== 'kapali' ? (sekil === 'a' || sekil === 'o' ? y[sekil] : y.e) : kirpik ? y.goz : normal;
}
/** Yan kişi de göz kırpar; araları eşit değildir. no: kişinin sırası, iki kişi birlikte kırpmaz. */
export const yanKirpar = (ms: number, no: number): boolean => { const t = ms + 1300 + no * 1700, n = Math.floor(t / 3400); return t - n * 3400 - ((n * 977) % 1500) >= 0 && t - n * 3400 - ((n * 977) % 1500) < 130; };
/** Kağıttaki kişiler, yukarıdan aşağı. Kağıt kisiKagidi ile çizilmediyse null. */
export function yanKes(r: ImageBitmap): (YanResmi | null)[] | null {
  if (Math.abs(r.height - 1.5 * r.width) > 2) return null; const t = document.createElement('canvas'); t.width = r.width; t.height = r.height; const c = t.getContext('2d', { willReadFrequently: true })!; c.drawImage(r, 0, 0); const h: Ham = { data: c.getImageData(0, 0, r.width, r.height).data, en: r.width, boy: r.height }, kodlar = [0, 1].map((i) => kodOku(h.data, h.en, i)); if (!kodlar.some(Boolean)) return null;
  zeminSil(h); const kat = h.en / EN; c.putImageData(new ImageData(h.data as Uint8ClampedArray<ArrayBuffer>, h.en, h.boy), 0, 0);
  return kodlar.map((yerler, satir) => {
    if (!yerler) return null; const Y = satir * GOZ_BOY * kat, orta = (GOZ_EN / 2) * kat;
    /** Hâlin kağıttaki kutusu; eni ayakların ortasına göre eşittir, kişi hâl değiştirince yana kaymaz. */
    const kutu = (sutun: number) => { let ust = Infinity, alt = 0, yari = 0; for (let y = Math.floor(BANT * kat); y < GOZ_BOY * kat; y++) for (let x = 0; x < GOZ_EN * kat; x++) if (h.data[((Y + y) * h.en + sutun * GOZ_EN * kat + x) * 4 + 3]! > 8) { ust = Math.min(ust, y); alt = y; yari = Math.max(yari, Math.abs(x - orta) + 1); } for (const [, , , i] of YUZLER) if ((i === 2) === (sutun === 1)) yari = Math.max(yari, (yerler[i]!.x + yerler[i]!.en) * kat - orta); yari = Math.min(orta, Math.ceil(yari)); return { x: orta - yari, y: ust, en: 2 * yari, boy: alt - ust + 1 }; };
    const k = [kutu(0), kutu(1)] as const, kes = (sutun: 0 | 1) => { const q = k[sutun], y = document.createElement('canvas'); y.width = q.en; y.height = q.boy; y.getContext('2d')!.drawImage(t, sutun * GOZ_EN * kat + q.x, Y + q.y, q.en, q.boy, 0, 0, q.en, q.boy); return y; };
    const yuz = ([, sutun, sira, i]: (typeof YUZLER)[number]) => { const hal = i === 2 ? 1 : 0, p = yerler[i]!, y = kes(hal), c = y.getContext('2d')!, X = (p.x + PAY) * kat - k[hal].x, Z = (p.y + PAY) * kat - k[hal].y, en = (p.en - 2 * PAY) * kat, boy = (p.boy - 2 * PAY) * kat, o = p.olcek; c.clearRect(X, Z, en, boy); c.imageSmoothingQuality = 'high'; c.drawImage(t, (sutun * GOZ_EN + 8 + sira * YUZ_ARASI + PAY * o) * kat, Y + (YUZ_USTU + PAY * o) * kat, en * o, boy * o, X, Z, en, boy); return y; };
    return { normal: kes(0), saskin: kes(1), yuzler: Object.fromEntries(YUZLER.map((y) => [y[0], yuz(y)])) as Record<YanYuzu, HTMLCanvasElement> };
  });
}
