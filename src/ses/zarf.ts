/** Sesten ağız açıklığı ve hece vuruşları. Saf hesaptır: aynı ses hep aynı hareketi verir, önizleme ve video aynı diziyi okur. */
import { kis } from '../sahne/zaman.ts';

/** Saniyedeki ölçüm sayısı. */
export const OLCUM = 100;
export interface Zarf { acik: Float32Array; /** hece başları (ms) */ vuruslar: number[] }

export function zarfCikar(pcm: Float32Array, hz: number): Zarf {
  const adim = hz / OLCUM, n = Math.ceil(pcm.length / adim), db = new Float32Array(n), tiz = new Float32Array(n), acik = new Float32Array(n), vuruslar: number[] = [], pencere = Math.round(hz * 0.022);
  for (let i = 0; i < n; i++) {
    const orta = Math.round(i * adim), bas = Math.max(1, orta - (pencere >> 1)), son = Math.min(pcm.length, bas + pencere); let k = 0, f = 0;
    for (let j = bas; j < son; j++) { const x = pcm[j]!, e = x - pcm[j - 1]!; k += x * x; f += e * e; }
    db[i] = 10 * Math.log10(k / Math.max(1, son - bas) + 1e-10);
    tiz[i] = kis(((hz / Math.PI) * Math.asin(Math.min(1, Math.sqrt(f / (k + 1e-12)) / 2)) - 2300) / 3000);   // "s" ve "ş" seslerinde ağız az açılır
  }
  // Taban ve tepe kaydın kendisinden gelir: kısık ve gür kayıtta ağız aynı oranda açılır
  const sirali = Float32Array.from(db).sort(), taban = kis(sirali[Math.floor(n * 0.1)] ?? -60, -66, -38), tepe = Math.max(taban + 14, sirali[Math.floor(n * 0.96)] ?? -20);
  let a = 0, dip = 0, son = -1e9, hDip = taban, hTepe = taban; const dt = 1 / OLCUM;
  for (let i = 0; i < n; i++) {
    const d = db[i]!; hDip = Math.min(d, hDip + 45 * dt); hTepe = Math.max(d, hTepe - 45 * dt);   // heceler arasında kapanma
    const ham = d < -55 ? 0 : kis((d - taban - 6) / (tepe - taban - 6)), hece = kis((d - hDip) / Math.max(9, hTepe - hDip)), hedef = ham ** 1.4 * (0.35 + 0.65 * hece) * (1 - 0.6 * tiz[i]!);
    a += (hedef - a) * (1 - Math.exp(-dt / (hedef > a ? 0.03 : 0.055))); if (hedef === 0 && a < 0.015) a = 0; acik[i] = a;
    dip = Math.min(dip + dt * 0.9, a); const ms = i * 10; if (a - dip > 0.24 && ms - son > 170) { vuruslar.push(ms); son = ms; dip = a; }
  }
  return { acik, vuruslar };
}
export function acikOku(z: Zarf, ms: number): number { const y = (ms / 1000) * OLCUM, i = Math.floor(y); if (y < 0 || i >= z.acik.length) return 0; const a = z.acik[i]!, b = z.acik[i + 1] ?? 0; return a + (b - a) * (y - i); }
