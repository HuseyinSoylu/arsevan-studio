/** S, Ş, Ç, Z seslerini yumuşatır. FFmpeg'in deesser süzgeci sert bir seste S düzeyini en çok 3 dB indirebiliyordu; burada tiz bant fazsız ayrılır ve yalnız taştığı anda kısılır. */
import { orandan, sinirla, suz, suzgec } from './dsp.ts';

/** S sesleri konuşmanın bu kadar altında durmalı (dB); üstüne çıkan bölüm kısılır. */
export const ISLIK_SINIRI = -12;
/** Bir anda en çok bu kadar kısılır (dB). Yalnız sınırı aşan bölüm kısılır; S ile başlayan sözün başı bu yüzden yutulmaz. */
const EN_COK = 14, BANT = 4500;
/** konusma: konuşmanın düzeyi (dBFS, RMS). */
export function isligiYumusat(x: Float32Array, hiz: number, konusma: number): Float32Array {
  const yuksek = suzgec('yuksek', BANT, 0.71, hiz), tiz = suz(suz(x, yuksek).reverse(), yuksek).reverse(), y = Float32Array.from(x), kat = (sn: number) => Math.exp(-1 / (hiz * sn)), olc = kat(0.004), hizli = kat(0.002), yavas = kat(0.03), ileri = Math.round(hiz * 0.004); let guc = 0, k = 0;
  for (let i = 0; i < x.length + ileri; i++) { const v = tiz[i] ?? 0; guc = olc * guc + (1 - olc) * v * v; const tasan = sinirla(10 * Math.log10(guc + 1e-14) - konusma - ISLIK_SINIRI, 0, EN_COK), h = tasan > k ? hizli : yavas; k = h * k + (1 - h) * tasan; if (i >= ileri && k > 0.05) y[i - ileri]! -= (1 - orandan(-k)) * tiz[i - ileri]!; } return y;
}
