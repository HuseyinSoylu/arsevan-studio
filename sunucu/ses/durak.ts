/** Konuşmanın yerini bulur, durakları kısar ve kısaltır. Saf hesaptır. */
import type { HaritaParcasi } from '../../src/ses/harita.ts';
import { dB, orandan, rmsler, sinirla, suz, suzgec, yuzdelik } from './dsp.ts';

/** Konuşmanın bir bölümü (ms). */
export interface Bolum { bas: number; son: number }
const ADIM = 10;
/** Konuşulan yerler. Eşik iki basamaklıdır: söz yüksek eşikte bulunur, iki ucu alçak eşiğe kadar uzar; kısık biten sözün sonu böylece dışarıda kalmaz. */
export function konusmaYerleri(x: Float32Array, hiz: number): Bolum[] {
  const db = rmsler(suz(x, suzgec('yuksek', 130, 0.71, hiz), suzgec('alcak', 7000, 0.71, hiz)), Math.round((hiz * ADIM) / 1000)).map(dB); if (!db.length) return [];
  const ust = yuzdelik(db, 0.95), alt = Math.max(yuzdelik(db, 0.05), ust - 70), ac = Math.max(ust - 32, Math.min(alt + 9, ust - 10)), kapa = Math.min(ac - 3, Math.max(ust - 44, alt + 4)), l: Bolum[] = []; if (ust < -65) return [];
  for (let i = 0; i < db.length; i++) { if (db[i]! < ac) continue; let a = i, b = i; while (a > 0 && db[a - 1]! > kapa && (l.at(-1)?.son ?? -1) < a * ADIM) a--; while (b + 1 < db.length && db[b + 1]! > kapa) b++; const onceki = l.at(-1); if (onceki && a * ADIM - onceki.son < 150) onceki.son = (b + 1) * ADIM; else l.push({ bas: a * ADIM, son: (b + 1) * ADIM }); i = b; }
  return l.filter((k) => k.son - k.bas >= 40);   // tek tıkırtı söz değildir
}
/** Bundan uzun durak kısalır (ms). Kısa durak anlatımın parçasıdır, kalır. */
const UZUN_DURAK = 800;
/** Kısalan duraktan kalan: sözden sonra ve sonraki sözden önce (ms). */
const DURAK_SONRA = 320, DURAK_ONCE = 180;
/** Baştaki ve sondaki boşluktan kalan (ms). */
const BAS_PAY = 120, SON_PAY = 300;
/** Söz ile kısılan durak arasındaki pay (ms). Sözün sönen sonu bu payın içinde kalır. */
const ONCE = 60, SONRA = 160, GECIS = 80;
/** Ek yerindeki geçişin yarısı (örnek). */
const EK = 480;

/** Durakları kis dB kısar. Geçiş yumuşaktır; söze ve sönen sonuna değmez. */
export function duraklariKis(x: Float32Array, hiz: number, l: readonly Bolum[], kis: number): Float32Array {
  if (kis <= 0 || !l.length) return x; const y = Float32Array.from(x), ms = hiz / 1000, tam = orandan(-kis), sonMs = x.length / ms;
  const bolge = (a: number, b: number, basta: boolean, sonda: boolean) => { if (b - a < 2 * GECIS && !basta && !sonda) return; const i0 = Math.max(0, Math.round(a * ms)), i1 = Math.min(x.length, Math.round(b * ms)); for (let i = i0; i < i1; i++) { const t = i / ms, k = Math.min(basta ? 1 : (t - a) / GECIS, sonda ? 1 : (b - t) / GECIS, 1); y[i]! *= 1 + (tam - 1) * k * k * (3 - 2 * k); } };
  bolge(0, l[0]!.bas - ONCE, true, false); l.forEach((k, i) => bolge(k.son + SONRA, l[i + 1] ? l[i + 1]!.bas - ONCE : sonMs, false, !l[i + 1])); return y;
}
/** Baştaki ve sondaki boşluğu atar, uzun durakları kısaltır. Ses hızlanmaz; harita her bölümün eski ve yeni yerini verir. */
export function duraklariKisalt(x: Float32Array, hiz: number, l: readonly Bolum[]): { ses: Float32Array; harita: HaritaParcasi[] } {
  const sureMs = Math.floor((x.length / hiz) * 1000), ms = hiz / 1000; if (!l.length) return { ses: x, harita: [[0, 0, sureMs]] };
  const kal: [number, number][] = []; let bas = Math.max(0, l[0]!.bas - BAS_PAY); l.forEach((k, i) => { const s = l[i + 1]; if (s && s.bas - k.son > UZUN_DURAK) { kal.push([bas, k.son + DURAK_SONRA]); bas = s.bas - DURAK_ONCE; } }); kal.push([bas, Math.min(sureMs, l.at(-1)!.son + SON_PAY)]);
  const harita: HaritaParcasi[] = []; let t = 0; for (const [a, b] of kal) { harita.push([a, t, b - a]); t += b - a; } const ses = new Float32Array(Math.round(t * ms));
  for (const [h, y, sure] of harita) ses.set(x.subarray(Math.round(h * ms), Math.round((h + sure) * ms)), Math.round(y * ms));
  // Ek yerinde iki yanın sesi 20 ms boyunca iç içe geçer, tıkırtı kalmaz
  for (let i = 1; i < harita.length; i++) { const [oh, , os] = harita[i - 1]!, [h, y] = harita[i]!, sol = Math.round((oh + os) * ms), sag = Math.round(h * ms), yer = Math.round(y * ms); for (let j = -EK; j < EK; j++) { const p = (j + EK) / (2 * EK); if (ses[yer + j] !== undefined) ses[yer + j] = (x[sol + j] ?? 0) * (1 - p) + (x[sag + j] ?? 0) * p; } }
  const uc = Math.min(EK, ses.length >> 1); for (let i = 0; i < uc; i++) { ses[i]! *= sinirla(i / uc, 0, 1); ses[ses.length - 1 - i]! *= i / uc; } return { ses, harita };
}
