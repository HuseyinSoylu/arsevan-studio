/**
 * Mürekkep kalemi: kalınlığı değişen titrek kontur, kâğıt dokusu ve seyrek tarama.
 * Her şey verilen noktalardan hesaplanır. Rastgele sayı ve saat kullanılmaz, aynı girdi aynı çizimi verir.
 */
export type Ctx = CanvasRenderingContext2D;
/** Üçüncü değer 1 ise eğri o noktada köşe yapar. */
export type Nokta = readonly [number, number, 1?];

export const RENK = {
  murekkep: '#1E1F26', kagit: '#F8E6D0', krem: '#F3DFC2', hardal: '#E0A32E', hardalAcik: '#E5AE4C',
  duvar: '#8DA9B5', supurgelik: '#6F8B98', zemin: '#7E5B49', zeminHat: '#5E4032',
  kayit: '#E2402F', kayitSonuk: '#6B3A38', kiremit: '#B4553F', yesil: '#7E9A6B', gri: '#8A8D9B', mavi: '#5A6F8C',
  metal: '#2F3140', metalAcik: '#3A3C4E', ahsap: '#A9774A', gul: '#D99A86', goz: '#FBE3BE',
} as const;

const TAU = Math.PI * 2;
const ara = (a: number, b: number, u: number): number => a + (b - a) * u;
export const kis = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);

/** 0-1 arası yumuşak gürültü. */
export function gurultu(i: number, tohum: number): number {
  const x = i * 0.37 + tohum * 7.13, k = Math.floor(x), f = x - k;
  const r = (n: number): number => { const s = Math.sin(n * 127.1 + tohum * 311.7) * 43758.5453; return s - Math.floor(s); };
  return ara(r(k), r(k + 1), f * f * (3 - 2 * f));
}
const tohumla = (p: readonly Nokta[]): number => { const a = p[0]!, b = p[p.length - 1]!; return Math.abs(Math.round(a[0] * 3.1 + a[1] * 7.7 + b[0] * 1.3 + p.length)) % 997; };

/** Noktalardan geçen yumuşak eğri. */
export function egri(p: readonly Nokta[], kapali = false, adim = 8): Nokta[] {
  const n = p.length, c: Nokta[] = [], al = (k: number): Nokta => p[kapali ? (k + n) % n : kis(k, 0, n - 1)]!;
  for (let i = 0; i < (kapali ? n : n - 1); i++) {
    const a = al(i - 1), b = al(i), d = al(i + 1), e = al(i + 2);
    const m1: Nokta = b[2] ? [0, 0] : [(d[0] - a[0]) / 2, (d[1] - a[1]) / 2], m2: Nokta = d[2] ? [0, 0] : [(e[0] - b[0]) / 2, (e[1] - b[1]) / 2];
    for (let j = 0; j < adim; j++) {
      const u = j / adim, u2 = u * u, u3 = u2 * u, h1 = 2 * u3 - 3 * u2 + 1, h2 = u3 - 2 * u2 + u, h3 = 3 * u2 - 2 * u3, h4 = u3 - u2;
      c.push([h1 * b[0] + h2 * m1[0] + h3 * d[0] + h4 * m2[0], h1 * b[1] + h2 * m1[1] + h3 * d[1] + h4 * m2[1]]);
    }
  }
  if (!kapali) c.push(p[n - 1]!);
  return c;
}
/** Düz kenarları hafifçe titretir. */
export function kenar(p: readonly Nokta[], tohum = tohumla(p), titreme = 2.2): Nokta[] {
  const c: Nokta[] = [], n = p.length;
  p.forEach((a, i) => {
    const b = p[(i + 1) % n]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = kis(Math.round(l / 26), 1, 40);
    for (let j = 0; j < k; j++) { const u = j / k, w = j ? (gurultu(j * 2 + i * 9, tohum) - 0.5) * titreme : 0; c.push([ara(a[0], b[0], u) + (w * (b[1] - a[1])) / l, ara(a[1], b[1], u) - (w * (b[0] - a[0])) / l]); }
  });
  return c;
}
export function elips(x: number, y: number, rx: number, ry = rx, aci = 0, n = 22): Nokta[] {
  const co = Math.cos(aci), si = Math.sin(aci);
  return Array.from({ length: n }, (_, i): Nokta => { const t = (i / n) * TAU, a = Math.cos(t) * rx, b = Math.sin(t) * ry; return [x + a * co - b * si, y + a * si + b * co]; });
}
/** İki ucu yuvarlak düz kol. Uçların merkezi a ve b noktalarıdır. */
export function kapsul(a: Nokta, b: Nokta, r: number): Nokta[] {
  const t = Math.atan2(b[1] - a[1], b[0] - a[0]), l = Math.hypot(b[0] - a[0], b[1] - a[1]), c: Nokta[] = [], k = Math.max(1, Math.round(l / 14));
  const yay = (m: Nokta, t0: number): void => { for (let i = 0; i <= 10; i++) { const q = t0 + (i / 10) * Math.PI; c.push([m[0] + r * Math.cos(q), m[1] + r * Math.sin(q)]); } };
  const yan = (m: Nokta, o: Nokta, q: number): void => { for (let i = 1; i < k; i++) c.push([ara(m[0], o[0], i / k) + r * Math.cos(q), ara(m[1], o[1], i / k) + r * Math.sin(q)]); };
  yay(a, t + Math.PI / 2); yan(a, b, t - Math.PI / 2); yay(b, t - Math.PI / 2); yan(b, a, t + Math.PI / 2);
  return c;
}
const dik = (c: readonly Nokta[], i: number, kapali: boolean): Nokta => {
  const n = c.length, a = c[kapali ? (i - 1 + n) % n : Math.max(0, i - 1)]!, b = c[kapali ? (i + 1) % n : Math.min(n - 1, i + 1)]!, x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1;
  return [y / l, -x / l];
};
const siklik = (c: readonly Nokta[]): number => { let l = 0; for (let i = 1; i < c.length; i++) l += Math.hypot(c[i]![0] - c[i - 1]![0], c[i]![1] - c[i - 1]![1]); return kis(l / c.length / 13, 0.12, 1); };
/** Kapalı şeklin dışına, kalınlığı değişen kontur payı ekler. */
export function disari(c: readonly Nokta[], kalin: number, tohum = tohumla(c)): Nokta[] {
  let alan = 0; c.forEach((a, i) => { const b = c[(i + 1) % c.length]!; alan += a[0] * b[1] - b[0] * a[1]; });
  // Küçük şekilde noktalar sıktır, kalınlık orada daha yavaş değişir.
  const yon = alan > 0 ? 1 : -1, hiz = siklik(c);
  return c.map((p, i): Nokta => { const k = dik(c, i, true), w = kalin * (0.62 + 0.7 * gurultu(i * hiz, tohum)) * yon; return [p[0] + k[0] * w, p[1] + k[1] * w]; });
}
/** Yarı genişliği en listesine göre değişen uzuv. */
export function uzuv(p: readonly Nokta[], en: readonly number[]): Nokta[] {
  const c = egri(p, false, 9), n = c.length, sag: Nokta[] = [], sol: Nokta[] = [];
  c.forEach((q, i) => { const u = (i / (n - 1)) * (en.length - 1), j = Math.min(en.length - 2, Math.floor(u)), w = ara(en[j]!, en[j + 1]!, u - j), k = dik(c, i, false); sag.push([q[0] + k[0] * w, q[1] + k[1] * w]); sol.unshift([q[0] - k[0] * w, q[1] - k[1] * w]); });
  const s = c[n - 1]!, k = dik(c, n - 1, false), r = en[en.length - 1]!, uc = [0.5, 0, -0.5].map((d): Nokta => [s[0] + k[0] * r * d - k[1] * r * (d ? 0.7 : 0.95), s[1] + k[1] * r * d + k[0] * r * (d ? 0.7 : 0.95)]);
  return [...sag, ...uc, ...sol];
}
/** Uçları incelen çizgi. dolu verilirse uçlar incelmez. */
function serit(p: readonly Nokta[], kalin: number, tohum: number, dolu: boolean): Nokta[] {
  const c = egri(p, false, 7), n = c.length, sag: Nokta[] = [], sol: Nokta[] = [], hiz = siklik(c);
  c.forEach((q, i) => {
    const u = i / (n - 1), k = dik(c, i, false), incel = dolu ? 1 : 0.3 + 0.7 * Math.sqrt(Math.max(0, Math.sin(Math.PI * kis(u * 0.92 + 0.04)))), w = (kalin * incel * (0.75 + 0.5 * gurultu(i * hiz, tohum))) / 2;
    sag.push([q[0] + k[0] * w, q[1] + k[1] * w]); sol.unshift([q[0] - k[0] * w, q[1] - k[1] * w]);
  });
  return [...sag, ...sol];
}

// Parçaların resim boyutunu bulmak için çizilen noktaların sınırı tutulur.
let sinir: [number, number, number, number] | null = null;
export function sinirOlc(is: () => void): [number, number, number, number] {
  sinir = [Infinity, Infinity, -Infinity, -Infinity];
  try { is(); return sinir; } finally { sinir = null; }
}
export function yol(c: Ctx, p: readonly Nokta[]): void {
  c.beginPath(); p.forEach((n, i) => (i ? c.lineTo(n[0], n[1]) : c.moveTo(n[0], n[1]))); c.closePath();
}
export function doldur(c: Ctx, p: readonly Nokta[], renk: string | CanvasGradient): void {
  if (sinir) for (const n of p) { sinir[0] = Math.min(sinir[0], n[0]); sinir[1] = Math.min(sinir[1], n[1]); sinir[2] = Math.max(sinir[2], n[0]); sinir[3] = Math.max(sinir[3], n[1]); }
  yol(c, p); c.fillStyle = renk; c.fill();
}
/** Yalnız şeklin içini boyar. */
export function icinde(c: Ctx, p: readonly Nokta[], ciz: () => void): void {
  const s = sinir; sinir = null; c.save(); yol(c, p); c.clip(); ciz(); c.restore(); sinir = s;
}
export interface SekilSecenek { k?: number; egri?: boolean; doku?: number; titreme?: number }
/** Konturlu şekil. k kontur kalınlığı (0 ise kontursuz), doku kâğıt lifi yoğunluğudur. */
export function sekil(c: Ctx, p: readonly Nokta[], renk: string, o: SekilSecenek = {}): Nokta[] {
  const s = o.egri ? egri(p, true) : kenar(p, tohumla(p), o.titreme), k = o.k ?? 5.5;
  if (k) doldur(c, disari(s, k), RENK.murekkep);
  doldur(c, s, renk);
  if (o.doku) doku(c, s, o.doku);
  return s;
}
/** Birkaç şekli tek kontur içinde birleştirir. */
export function birlik(c: Ctx, renk: string, k: number, ...s: (readonly Nokta[])[]): void {
  for (const p of s) doldur(c, disari(p, k), RENK.murekkep);
  for (const p of s) doldur(c, p, renk);
}
export const kutu = (c: Ctx, x: number, y: number, en: number, boy: number, renk: string, o?: SekilSecenek): Nokta[] => sekil(c, [[x, y], [x + en, y], [x + en, y + boy], [x, y + boy]], renk, o);
export const daire = (c: Ctx, x: number, y: number, r: number, renk: string, o?: SekilSecenek): Nokta[] => { const s = elips(x, y, r, r, 0, 12); return sekil(c, s, renk, { egri: true, ...o }); };
/** Mürekkep çizgisi. */
export function hat(c: Ctx, p: readonly Nokta[], k = 5, renk: string = RENK.murekkep, dolu = false): void { doldur(c, serit(p, k, tohumla(p), dolu), renk); }
/** Kâğıt lifi: şeklin içine serpilen kısa, açık ve koyu çizgiler. */
export function doku(c: Ctx, p: readonly Nokta[], yogun = 1, boy = 4, guc = 1): void {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of p) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const n = Math.min(14000, Math.round((((x1 - x0) * (y1 - y0)) / 210) * yogun));
  const r = (i: number, t: number): number => { const s = Math.sin(i * 127.1 + t * 311.7) * 43758.5453; return s - Math.floor(s); };
  icinde(c, p, () => {
    c.lineWidth = 1.6; c.lineCap = 'round'; c.globalAlpha *= guc;
    ([['rgba(255,255,255,.17)', 21], ['rgba(30,31,38,.1)', 27]] as const).forEach(([renk, t]) => {
      c.strokeStyle = renk; c.beginPath();
      for (let i = 0; i < n; i++) { const a = r(i, t + 2) * TAU, x = x0 + r(i, t) * (x1 - x0), y = y0 + r(i, t + 1) * (y1 - y0); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * boy, y + Math.sin(a) * boy); }
      c.stroke();
    });
  });
}
/** Seyrek tarama: a-b doğrusu boyunca dizilen, boyu değişen paralel çizgiler. aci derecedir. */
export function tarama(c: Ctx, a: Nokta, b: Nokta, adet: number, uzunluk: number, aci: number, k = 3.4, renk: string = RENK.murekkep): void {
  const r = (aci * Math.PI) / 180;
  for (let i = 0; i < adet; i++) {
    const u = adet === 1 ? 0.5 : i / (adet - 1), g = 0.6 + 0.8 * gurultu(i * 5, adet + a[0]), x = ara(a[0], b[0], u), y = ara(a[1], b[1], u), l = uzunluk * g;
    hat(c, [[x, y], [x + Math.cos(r) * l * 0.5 + 1.2, y + Math.sin(r) * l * 0.5], [x + Math.cos(r) * l, y + Math.sin(r) * l]], k, renk);
  }
}
/** Ayak altındaki iki kademeli gölge. Karakterden önce çizilir. */
export function golge(c: Ctx, x: number, y: number, en: number): void {
  c.save(); c.globalAlpha *= 0.4; doldur(c, elips(x, y, en, en * 0.14), RENK.murekkep); doldur(c, elips(x, y - 1, en * 0.63, en * 0.075), RENK.murekkep); c.restore();
}
export function isima(c: Ctx, x: number, y: number, rx: number, ry: number, renk: string, guc: number): void {
  if (guc <= 0) return;
  c.save(); c.translate(x, y); c.scale(rx, ry); c.globalAlpha *= guc;
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, renk); g.addColorStop(1, renk + '00');
  c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore();
}

const depo = new Map<string, HTMLCanvasElement>();
/** Değişmeyen katmanı bir kez çizip saklar. Çözünürlük, çağıranın ölçeğine göre seçilir. */
export function sabit(c: Ctx, ad: string, en: number, boy: number, ciz: (c: Ctx) => void): void {
  const m = c.getTransform(), o = Math.min(kis(Math.ceil(Math.hypot(m.a, m.b) * 4 - 0.01) / 4, 0.25, 4), 4096 / Math.max(en, boy)), anahtar = `${ad}|${en}|${boy}|${o}`;
  let t = depo.get(anahtar);
  if (!t) {
    t = document.createElement('canvas'); t.width = Math.ceil(en * o); t.height = Math.ceil(boy * o);
    const k = t.getContext('2d')!; k.scale(o, o); ciz(k);
    if (depo.size >= 12) depo.delete(depo.keys().next().value!);
  } else depo.delete(anahtar);
  depo.set(anahtar, t);
  c.drawImage(t, 0, 0, t.width / o, t.height / o);
}

/** Arayüzün de kullanabileceği çizim yardımcıları. */
export const Kalem = { gurultu, egri, kenar, elips, kapsul, uzuv, disari, yol, doldur, icinde, sekil, birlik, kutu, daire, hat, doku, tarama, golge, isima } as const;
