/** Arayüzün ve çizilen ağzın mürekkep çizgisi: kalınlığı değişir, kenarı hafif titrer. Yalnız yol yazısı üretir; tuval ve SVG aynı yolu kullanır. */
export type Nokta = readonly [x: number, y: number, /** 1 ise köşedir, eğri orada kırılır */ kose?: 1];
export const MUREKKEP = '#1e1f26';

const y1 = (n: number) => Math.round(n * 10) / 10, ara = (a: number, b: number, u: number) => a + (b - a) * u;
/** Aynı tohuma hep aynı dalgayı verir, 0-1. */
function gurultu(i: number, tohum: number): number {
  const x = i * 0.37 + tohum * 7.13, k = Math.floor(x), r = (n: number) => { const s = Math.sin(n * 127.1 + tohum * 311.7) * 43758.5453; return s - Math.floor(s); }; let f = x - k;
  f = f * f * (3 - 2 * f); return ara(r(k), r(k + 1), f);
}
/** Noktalardan yumuşak eğri örnekler. */
function egri(p: readonly Nokta[], kapali: boolean, adim: number): Nokta[] {
  const n = p.length, c: Nokta[] = [], al = (k: number) => (kapali ? p[(k + n) % n]! : p[Math.max(0, Math.min(n - 1, k))]!);
  for (let i = 0; i < (kapali ? n : n - 1); i++) {
    const a = al(i - 1), b = al(i), d = al(i + 1), e = al(i + 2), m1 = b[2] ? [0, 0] : [(d[0] - a[0]) / 2, (d[1] - a[1]) / 2], m2 = d[2] ? [0, 0] : [(e[0] - b[0]) / 2, (e[1] - b[1]) / 2];
    for (let j = 0; j < adim; j++) { const u = j / adim, u2 = u * u, u3 = u2 * u, h1 = 2 * u3 - 3 * u2 + 1, h2 = u3 - 2 * u2 + u, h3 = -2 * u3 + 3 * u2, h4 = u3 - u2; c.push([h1 * b[0] + h2 * m1[0]! + h3 * d[0] + h4 * m2[0]!, h1 * b[1] + h2 * m1[1]! + h3 * d[1] + h4 * m2[1]!]); }
  }
  if (!kapali) c.push(p[n - 1]!); return c;
}
/** Düz kenarı böler ve çok az oynatır; cetvelle çizilmiş gibi durmaz. */
function kenar(p: readonly Nokta[], tohum: number): Nokta[] {
  const c: Nokta[] = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = Math.max(1, Math.min(24, Math.round(l / 26))); for (let j = 0; j < k; j++) { const u = j / k, w = j ? (gurultu(j * 2 + i * 9, tohum) - 0.5) * 3 : 0; c.push([ara(a[0], b[0], u) + (w * (b[1] - a[1])) / l, ara(a[1], b[1], u) - (w * (b[0] - a[0])) / l]); } }); return c;
}
const yol = (c: readonly Nokta[]) => `${c.map((n, i) => `${i ? 'L' : 'M'}${y1(n[0])} ${y1(n[1])}`).join('')}Z`;
function dik(c: readonly Nokta[], i: number, kapali: boolean): [number, number] { const n = c.length, a = kapali ? c[(i - 1 + n) % n]! : c[Math.max(0, i - 1)]!, b = kapali ? c[(i + 1) % n]! : c[Math.min(n - 1, i + 1)]!, x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [y / l, -x / l]; }

/** Kapalı şekil: iç dolgunun yolu ve altındaki mürekkep konturunun yolu. */
export function sekil(p: readonly Nokta[], kalin: number, tohum: number, yumusak = false): { ic: string; dis: string } {
  const c = yumusak ? egri(p, true, 7) : kenar(p, tohum), n = c.length; let alan = 0; c.forEach((a, i) => { const b = c[(i + 1) % n]!; alan += a[0] * b[1] - b[0] * a[1]; });
  return { ic: yol(c), dis: yol(c.map((a, i): Nokta => { const k = dik(c, i, true), w = kalin * (0.62 + 0.7 * gurultu(i, tohum)) * (alan > 0 ? 1 : -1); return [a[0] + k[0] * w, a[1] + k[1] * w]; })) };
}
/** Uçları incelen tek çizgi. */
export function hat(p: readonly Nokta[], kalin: number, tohum: number): string {
  const c = egri(p, false, 6), n = c.length, sag: Nokta[] = [], sol: Nokta[] = [];
  c.forEach((a, i) => { const k = dik(c, i, false), u = i / (n - 1), w = (kalin * (0.3 + 0.7 * Math.sin(Math.PI * Math.min(1, Math.max(0, u * 0.92 + 0.04))) ** 0.5) * (0.75 + 0.5 * gurultu(i, tohum))) / 2; sag.push([a[0] + k[0] * w, a[1] + k[1] * w]); sol.unshift([a[0] - k[0] * w, a[1] - k[1] * w]); });
  return yol([...sag, ...sol]);
}
export const halka = (x: number, y: number, rx: number, ry = rx): Nokta[] => Array.from({ length: 10 }, (_, i): Nokta => [x + rx * Math.cos(i * 0.62832), y + ry * Math.sin(i * 0.62832)]);
export const dortgen = (x: number, y: number, en: number, boy: number): Nokta[] => [[x, y], [x + en, y], [x + en, y + boy], [x, y + boy]];
