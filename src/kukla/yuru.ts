/**
 * Yürüyüş. Basan ayağın yere değen noktası (topuk veya burun) adım bitene kadar aynı yerdedir; gövde onun üstünden geçer. Adımın evresi zamandan değil gidilen yoldan çıkar, bu yüzden ayak kaymaz.
 * Karakter kendi baktığı yöne yürür; x ekseni o yöndür. Kapalı formüldür.
 */
import { ara, kis, yumusak } from '../sahne/zaman.ts';
import { RAD } from './uzuv.ts';
import type { AyakPozu, Bacak } from './tur.ts';

const TEMAS = -18, KALKIS = 36, KALKMA = 0.2;   // topuk inişi, burun kalkışı; öbür ayak bastıktan sonra geçen yol (adımın oranı)
/** Bacağı `bacak` uzunluğunda olan karakterin doğal adımı ve bir adımın süresi (ms). hiz: 0-100. */
export const adimBoyu = (bacak: number, hiz = 50) => bacak * ara(0.4, 0.62, hiz / 100);
export const adimSuresi = (hiz = 50) => ara(700, 420, hiz / 100);
/** Kucağında büyük eşya olan karakter kısa ve biraz ağır adım atar. */
const YUKLU = { adim: 0.66, sure: 1.12 };
/** Adım sayısı çifttir: karakter yürüyüşe ve duruşa aynı ayak düzeniyle girer. Doğal adıma en yakın sayı seçilir. */
const adimSayisi = (yol: number, bacak: number, hiz: number, yuk = false) => { const a = adimBoyu(bacak, hiz) * (yuk ? YUKLU.adim : 1), alt = Math.max(2, 2 * Math.floor(yol / a / 2)), uzak = (n: number) => Math.abs(Math.log(yol / n / a)); return uzak(alt) <= uzak(alt + 2) ? alt : alt + 2; };
/** Bu yolu yürümenin doğal süresi (ms). yuk: kucakta büyük eşya var. */
export const yurumeSuresi = (yol: number, bacak: number, hiz = 50, yuk = false) => adimSayisi(Math.abs(yol), bacak, hiz, yuk) * adimSuresi(hiz) * (yuk ? YUKLU.sure : 1) + 350;

export interface Yuruyus { yol: number; sure: number; adim: number; sayi: number; /** ayakların duruştaki yeri, köke göre */ yakinYer: number; uzakYer: number; /** yakın ayağın öbürünün yanına gelmeye başladığı an (ms) */ kapanis: number }
export function yuruyusKur(yol: number, sure: number, bacak: number, yakinYer: number, uzakYer: number, hiz = 50, yuk = false): Yuruyus {
  const sayi = adimSayisi(yol, bacak, hiz, yuk), w: Yuruyus = { yol, sure: Math.max(sure, 200), sayi, adim: yol / sayi, yakinYer, uzakYer, kapanis: 0 }, hedef = uzakYer + w.adim * (sayi - 0.42); let a = 0, b = w.sure;
  for (let i = 0; i < 30; i++) { const o = (a + b) / 2; if (ilerle(w, o).u < hedef) a = o; else b = o; } w.kapanis = Math.min(a, w.sure - Math.min(280, w.sure * 0.3)); return w;
}

const alan = (t: number) => t * t * t - (t * t * t * t) / 2;   // yumuşak kalkışın yolu
/** Gidilen yol ve hızın en yüksek hıza oranı. */
function ilerle({ yol, sure }: Yuruyus, t: number): { u: number; guc: number } {
  const T = sure / 1000, a = Math.min(0.35, T * 0.3), b = Math.min(0.5, T * 0.35), V = yol / (T - a / 2 - b / 2), s = kis(t / 1000, 0, T);
  const u = s < a ? V * a * alan(s / a) : s < T - b ? V * (s - a / 2) : yol - V * b * alan((T - s) / b); return { u, guc: s < a ? yumusak(0, a, s) : s > T - b ? yumusak(0, b, T - s) : 1 };
}
/** Yere basan ayağın bileği. aci > 0: topuk kalkık, burun yerde. aci < 0: burun kalkık, topuk yerde. */
export function basiliBilek(b: Pick<Bacak, 'topuk' | 'burun' | 'taban'>, x: number, aci: number): AyakPozu { const p = aci > 0 ? b.burun * 0.86 : b.topuk, c = Math.cos(aci * RAD), s = Math.sin(aci * RAD); return { x: x + p - p * c + b.taban * s, y: -p * s - b.taban * c, aci }; }
export interface YuruyusAni { /** kökün gittiği yol */ u: number; guc: number; /** yakın ayağın basışından başlayan döngü, 0-1 */ faz: number; yakin: AyakPozu; uzak: AyakPozu }
/** Ayakların yeri köke göre değil, yürüyüşün başladığı yere göredir. */
export function yuruyusAni(w: Yuruyus, yakin: Bacak, uzak: Bacak, t: number, olcu: number): YuruyusAni {
  const { u, guc } = ilerle(w, t), L = w.adim, n = w.sayi, s2 = w.uzakYer, q = (u - s2) / L, q0 = -s2 / L;
  // Basışlar: çift sayılar uzak ayağın, tek sayılar yakın ayağın. -1 ve 0 duruştaki ayaklardır. Uzak ayak n. basışta yerine varır, yakın ayak n + 1. basışta onun yanına gelir
  const yer = (i: number) => (i === -1 ? w.yakinYer : i === n + 1 ? w.yol + w.yakinYer : s2 + L * i), kalkis = (i: number) => Math.max(q0, i - 1.5 + KALKMA), inis = (i: number) => i - 0.5, inisGucu = (i: number) => (i > n ? 0 : i === n ? 0.6 : 1);
  const yerde = (b: Bacak, i: number, v: number): AyakPozu => { const oran = kis((v - inis(i)) / (1 + KALKMA)), k = i >= n ? 0 : KALKIS * guc * yumusak(0.5, 1.04, oran), a = i <= 0 ? 0 : TEMAS * inisGucu(i) * (1 - yumusak(0, 0.24, v - inis(i))); return basiliBilek(b, yer(i), k > 0.01 ? k : a); };
  const havada = (b: Bacak, s: number, r: number, once: AyakPozu): AyakPozu => {
    const ia = TEMAS * inisGucu(s), son = basiliBilek(b, yer(s), ia), e = ara(r, yumusak(0, 1, r), 0.75), g = s > n ? 0.3 : Math.max(guc, 0.35), aci = r < 0.5 ? ara(once.aci + 14 * g * Math.sin(Math.PI * r * 2), 8 * g, yumusak(0.05, 0.5, r)) : ara(8 * g, ia, yumusak(0.5, 0.92, r));
    // Dönen ayağın burnu ve topuğu yerin altına inmez
    const enAlt = -Math.max(b.burun * 0.86 * Math.sin(aci * RAD), b.topuk * Math.sin(aci * RAD)) - b.taban * Math.cos(aci * RAD);
    return { x: ara(once.x, son.x, e), y: Math.min(enAlt, ara(once.y, son.y, yumusak(0, 1, r)) - (26 + 30 * g) * olcu * Math.sin(Math.PI * Math.pow(r, 0.85))), aci };
  };
  const ayak = (b: Bacak, ilk: 0 | -1): AyakPozu => {
    let i: number = ilk; while (i + 2 <= n && q >= inis(i + 2)) i += 2; const s = i + 2; if (s <= n && q >= kalkis(s)) return havada(b, s, kis((q - kalkis(s)) / (inis(s) - kalkis(s))), yerde(b, i, kalkis(s)));
    if (ilk === -1 && t >= w.kapanis) return havada(b, n + 1, kis((t - w.kapanis) / (w.sure - w.kapanis)), yerde(b, n - 1, (ilerle(w, w.kapanis).u - s2) / L)); return yerde(b, i, q);
  };
  return { u, guc, faz: (q - 0.5) / 2, yakin: ayak(yakin, -1), uzak: ayak(uzak, 0) };
}
/** Yürürken gövdenin ve kolların salınımı. Gecikme kalçadan uca doğru artar. Kol açıları: artı öne. */
export function salinim(faz: number, g: number, canli = 1) {
  const T = 2 * Math.PI, bir = (o: number) => Math.cos(T * (faz - o)), iki = (o: number) => Math.cos(2 * T * (faz - o)), kol = 21 * g * canli, sarkac = (y: 1 | -1) => ({ omuz: 2 * g - y * kol * bir(-0.07), dirsek: g * (12 - y * 10 * canli * bir(0.02)), bilek: g * (3 - y * 7 * canli * bir(0.1)) });
  return { kalcaX: 5 * g * Math.sin(2 * T * (faz - 0.02)), kalcaY: g * (10 + 13 * canli * iki(0.07)), govde: g * (2.6 + 1.5 * canli * iki(0.15)), bas: g * (-1.6 - 2.2 * canli * iki(0.17)), esne: -0.012 * g * canli * iki(0.1), yakin: sarkac(1), uzak: sarkac(-1) };
}
