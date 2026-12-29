/** Oda ve yerlerin ortak eşyaları. Ölçüler çağıranın birimindedir, b eşyanın büyüklük çarpanıdır. */
import { RENK, daire, doku, doldur, elips, hat, icinde, isima, kis, kutu, sekil, type Ctx, type Nokta } from './kalem';

const M = RENK.murekkep;
/** b çarpanıyla, x-y noktasını başlangıç yaparak çizer. */
export function tasi(c: Ctx, x: number, y: number, b: number, ciz: () => void): void { c.save(); c.translate(x, y); c.scale(b, b); ciz(); c.restore(); }

export interface DuvarSecenek { en: number; boy: number; ufuk: number; duvar: string; supurgelik: string; zemin: string; zeminHat: string; b: number }
/** Dokulu duvar, süpürgelik ve kaçış noktalı ahşap zemin. */
export function duvarZemin(c: Ctx, o: DuvarSecenek): void {
  const { en, boy, ufuk, b } = o, orta = en / 2, alt = boy - ufuk;
  doldur(c, [[0, 0], [en, 0], [en, ufuk], [0, ufuk]], o.duvar); doku(c, [[0, 0], [en, 0], [en, ufuk], [0, ufuk]], 0.9 / (b * b), 4 * b);
  isima(c, orta, ufuk * 0.52, en * 0.62, ufuk * 0.62, '#FFF3D8', 0.36);
  doldur(c, [[0, ufuk], [en, ufuk], [en, boy], [0, boy]], o.zemin);
  const n = Math.ceil(en / (150 * b)) + 6;
  for (let i = -n; i <= n; i++) { const d = i * 150 * b; hat(c, [[orta + d, ufuk + 20 * b], [orta + d * (1 + alt * 0.0021 / b * 0.5), ufuk + 10 * b + alt / 2], [orta + d * (1 + alt * 0.0021 / b), boy + 20]], 3.4 * b, o.zeminHat); }
  for (let s = 0, y = ufuk + 78 * b; y < boy + 20; s++, y += (90 + s * 34) * b) for (let i = -n; i <= n; i++) if ((i + s) % 2 === 0) { const x = orta + i * 150 * b * (1 + (y - ufuk) * 0.0012 / b); hat(c, [[x - 44 * b, y], [x + 50 * b, y + 1], [x + 118 * b, y]], 3 * b, o.zeminHat); }
  const g = c.createLinearGradient(0, ufuk, 0, ufuk + 150 * b); g.addColorStop(0, 'rgba(30,31,38,.42)'); g.addColorStop(1, 'rgba(30,31,38,0)'); c.fillStyle = g; c.fillRect(0, ufuk, en, 150 * b);
  doldur(c, [[0, ufuk - 38 * b], [en, ufuk - 38 * b], [en, ufuk], [0, ufuk]], o.supurgelik);
  for (const y of [ufuk - 40 * b, ufuk]) hat(c, Array.from({ length: Math.ceil(en / 180) + 2 }, (_, i): Nokta => [i * 180 - 20, y + (i % 3 - 1) * 0.8]), 6.4 * b, M, true);
}

/** Üç ayaklı sehpa. Direk y1'den y2'ye iner, ayaklar y2 hizasında açılır. */
export function sehpa(c: Ctx, x: number, y1: number, y2: number, ac: number, b = 1): void {
  c.save(); c.globalAlpha *= 0.28; doldur(c, elips(x, y2 + 4 * b, ac * 1.25, 12 * b), M); c.restore();
  const d = y2 - Math.min(120 * b, (y2 - y1) * 0.45);
  hat(c, [[x, y1], [x - 1, (y1 + y2) / 2], [x, y2]], 12 * b, M, true);
  for (const s of [-1, 1]) hat(c, [[x, d], [x + s * ac * 0.55, (d + y2) / 2 + 4 * b], [x + s * ac, y2]], 11 * b);
}
/** Softbox: başlangıç noktası ışık kutusunun ortasıdır, yer aşağıdaki zemin mesafesidir. */
export function softbox(c: Ctx, x: number, y: number, b: number, yerY: number, yon: 1 | -1 = 1): void {
  sehpa(c, x, y, yerY, 58 * b, b);
  c.save(); c.translate(x, y); c.scale(b * yon, b);
  sekil(c, [[-80, -66], [44, -98], [86, 62], [-38, 96]], RENK.metal, { k: 6 }); sekil(c, [[-57, -50], [36, -75], [66, 48], [-28, 74]], '#FFF3D8', { k: 4 });
  hat(c, [[-40, -36], [-26, 12], [-14, 56]], 3, '#E5D3AE');
  c.restore();
}
/** Softbox ışığının duvardaki izi. */
export function huzme(c: Ctx, p: readonly Nokta[], x0: number, x1: number, guc: number): void {
  icinde(c, p, () => { const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, `rgba(255,243,216,${guc})`); g.addColorStop(1, 'rgba(255,243,216,0)'); c.fillStyle = g; c.fillRect(-4000, -4000, 9000, 9000); });
}

const HARFLER: readonly (readonly Nokta[])[] = [
  [[-58, -13], [-58, 13]], [[-58, 1], [-44, -13]], [[-53, -3], [-42, 13]],
  [[-33, 13], [-24, -13], [-14, 13]], [[-29, 5], [-18, 5]],
  [[-6, -13], [3, 0], [12, -13]], [[3, 0], [3, 13]], [[25, -13], [25, 13]], [[37, -13], [57, -13]], [[47, -13], [47, 13]],
];
/** Tavandan sarkan KAYIT lambası. yan 0 sönük, 1 yanıktır. */
export function kayitLamba(c: Ctx, x: number, y: number, b: number, yan: number, askili = 40): void {
  const v = kis(yan);
  tasi(c, x, y, b, () => {
    for (const s of [-50, 50]) hat(c, [[s, -34], [s, -34 - askili / 2], [s, -34 - askili]], 7, M, true);
    kutu(c, -86, -37, 172, 74, '#4B2C2E', { k: 7 }); kutu(c, -74, -26, 148, 52, RENK.kayitSonuk, { k: 0 });
    if (v > 0) { isima(c, 0, 0, 215, 160, '#FF4A33', 0.72 * v); c.save(); c.globalAlpha *= v; kutu(c, -74, -26, 148, 52, RENK.kayit, { k: 0 }); c.restore(); }
    c.save(); c.globalAlpha *= 0.55 + 0.45 * v; c.strokeStyle = '#FFE9D2'; c.lineWidth = 7.5; c.lineCap = c.lineJoin = 'round';
    c.beginPath(); for (const h of HARFLER) h.forEach((n, i) => (i ? c.lineTo(n[0], n[1]) : c.moveTo(n[0], n[1]))); c.stroke(); c.restore();
  });
}
export function raptiye(c: Ctx, x: number, y: number, b = 1): void { daire(c, x, y, 10 * b, RENK.kiremit, { k: 4 * b }); doldur(c, elips(x - 3 * b, y - 3 * b, 2.6 * b), '#FFE9D2'); }
