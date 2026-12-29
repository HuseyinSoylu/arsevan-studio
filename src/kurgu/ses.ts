/** Kurgunun sesi: kodla üretilen kısa efektler ve konuşurken kısılan müzik. Sesin kendisi değişmez. */
import { type Efekt, HZ } from '../ortak.ts';
import { kis, rasgele } from '../sahne/zaman.ts';
import type { Zarf } from '../ses/zarf.ts';

type Ad = Exclude<Efekt, 'yok'>; const TAU = 2 * Math.PI, sn = (s: number, f: (t: number, i: number) => number) => Float32Array.from({ length: Math.round(s * HZ) }, (_, i) => f(i / HZ, i));
/** Süzülmüş gürültü. f: anlık orta frekans, q küçükse ses daha tiz ve dardır. */
function hisirti(s: number, tohum: number, f: (t: number) => number, q: number, g: (t: number) => number): Float32Array { let a = 0, b = 0; return sn(s, (t, i) => { const w = (TAU * Math.min(9000, f(t))) / HZ, x = 2 * rasgele(i * 3 + tohum) - 1; a += w * b; b += w * (x - a - q * b); return b * g(t); }); }
const kubbe = (t: number, s: number) => Math.sin(Math.PI * kis(t / s)) ** 1.6;
const URET: Record<Ad, () => Float32Array> = {
  tik: () => sn(0.07, (t) => Math.sin(TAU * (900 - 4200 * t) * t) * Math.exp(-t * 60)),
  pat: () => { const h = hisirti(0.16, 5, () => 1900, 0.9, (t) => Math.exp(-t * 60)); return sn(0.16, (t, i) => 0.9 * Math.sin(TAU * (120 - 260 * t) * t) * Math.exp(-t * 26) + 0.7 * h[i]!); },
  zil: () => sn(0.9, (t) => (Math.sin(TAU * 1318 * t) + 0.5 * Math.sin(TAU * 2637 * t + 0.4) + 0.25 * Math.sin(TAU * 3951 * t)) * Math.exp(-t * 5.5) * kis(t * 300)),
  yay: () => sn(0.55, (t) => Math.sin(TAU * (210 * t + 5.5 * Math.sin(TAU * 11 * t) * Math.exp(-t * 4) * 0.35 + 90 * t * t)) * Math.exp(-t * 6.5) * kis(t * 200)),
  sayfa: () => { const h = hisirti(0.5, 11, (t) => 2600 + 2600 * t, 0.8, (t) => kubbe(t, 0.5) * (0.45 + 0.55 * rasgele(Math.floor(t * 95) * 13 + 2))); return h; },
  firca: () => hisirti(0.48, 23, (t) => 1100 + 1900 * kubbe(t, 0.48), 0.7, (t) => kubbe(t, 0.48) * (0.75 + 0.25 * Math.sin(TAU * 23 * t))),
  ruzgar: () => hisirti(0.36, 31, (t) => 500 + 2300 * kubbe(t, 0.36), 0.5, (t) => kubbe(t, 0.36) ** 1.4),
};
const hazir = new Map<Ad, Float32Array>();
/** Tepesi 1 olan efekt sesi. */
export function efektUret(ad: Ad): Float32Array { let e = hazir.get(ad); if (!e) { e = URET[ad](); const t = e.reduce((a, x) => Math.max(a, Math.abs(x)), 1e-6); hazir.set(ad, (e = e.map((x) => x / t))); } return e; }
/** Konuşmanın sesli yerlerindeki ortalama gücü. */
function guc(pcm: Float32Array): number { let en = 0; const l: number[] = [], n = 4800; for (let i = 0; i < pcm.length; i += n) { let t = 0; const s = Math.min(pcm.length, i + n); for (let j = i; j < s; j++) t += pcm[j]! ** 2; const r = Math.sqrt(t / (s - i)); l.push(r); en = Math.max(en, r); } const s = l.filter((x) => x > en * 0.25); return s.length ? Math.sqrt(s.reduce((t, x) => t + x * x, 0) / s.length) : 0; }
/** Müzik konuşurken sesten 20, susunca 11 desibel aşağıdadır. konusma: filmin zamanında ağız açıklığını verir. */
function muzikKat(pcm: Float32Array, muzik: Float32Array, sesGucu: number, konusma: (ms: number) => boolean) {
  const g = guc(muzik); if (!g || !sesGucu) return; const alcak = (sesGucu / g) * 0.1, yuksek = (sesGucu / g) * 0.28, ADIM = 480, bakis = 18; let z = alcak; const n = pcm.length;
  for (let i = 0; i < n; i += ADIM) { let soz = false; for (let k = -bakis; k <= bakis && !soz; k++) soz = konusma(((i / ADIM + k) * ADIM * 1000) / HZ); const once = z; z += ((soz ? alcak : yuksek) - z) * (soz ? 0.12 : 0.025); for (let j = i; j < Math.min(n, i + ADIM); j++) pcm[j]! += muzik[j % muzik.length]! * (once + ((z - once) * (j - i)) / ADIM) * kis(j / (0.5 * HZ)) * kis((n - j) / (0.9 * HZ)); }
}
/** Efektleri ve müziği konuşmanın üstüne ekler. Toplam sınırı aşarsa yalnız taşan tepe yumuşar. */
export function miksle(pcm: Float32Array, efektler: readonly { ms: number; ad: Ad }[], muzik: Float32Array | null, zarflar: readonly { basMs: number; zarf: Zarf }[]): void {
  const g = guc(pcm), tepe = Math.min(0.3, Math.max(0.05, g * 1.1)); if (muzik?.length) muzikKat(pcm, muzik, g, (ms) => zarflar.some(({ basMs, zarf }) => (zarf.acik[Math.round((ms - basMs) / 10)] ?? 0) > 0.07));
  for (const e of efektler) { const s = efektUret(e.ad), b = Math.round((e.ms / 1000) * HZ); for (let i = 0; i < s.length; i++) if (b + i >= 0 && b + i < pcm.length) pcm[b + i]! += s[i]! * tepe; }
  if (efektler.length || muzik?.length) for (let i = 0; i < pcm.length; i++) { const x = pcm[i]!, a = Math.abs(x); if (a > 0.92) pcm[i] = Math.sign(x) * (0.92 + 0.07 * Math.tanh((a - 0.92) / 0.07)); }
}
