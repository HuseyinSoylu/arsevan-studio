/** Yer değişince gelen üç geçiş. Tuvalde yeni kare durur; eski kare onun üstünden kalkar. t: 0-1. */
import { BOY, EN, type GECISLER } from '../ortak.ts';
import { kis, rasgele, yumusak } from '../sahne/zaman.ts';

type N = readonly [number, number]; const MUR = '#1e1f26';
export const GECIS_MS: Record<keyof typeof GECISLER, number> = { kesme: 0, kagit: 620, murekkep: 560, kay: 340 };
/** Dikdörtgenin, çizginin bir yanında kalan parçası. isaret 1: n·p < d olan yan. */
function kirp(p: readonly N[], n: N, d: number, isaret: 1 | -1): N[] { const f = (a: N) => isaret * (d - n[0] * a[0] - n[1] * a[1]), c: N[] = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length]!, u = f(a), v = f(b); if (u >= 0) c.push(a); if (u * v < 0) { const t = u / (u - v); c.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }); return c; }
function yolla(c: CanvasRenderingContext2D, p: readonly N[]) { c.beginPath(); p.forEach((a, i) => (i ? c.lineTo(a[0], a[1]) : c.moveTo(a[0], a[1]))); c.closePath(); }
/** Eski kare bir defter sayfası gibi sağ alttan kalkıp sola çevrilir. */
function kagit(c: CanvasRenderingContext2D, t: number, eski: CanvasImageSource) {
  const aci = 0.42 - 0.3 * t, n: N = [Math.cos(aci), Math.sin(aci)], kose: N[] = [[0, 0], [EN, 0], [EN, BOY], [0, BOY]], en = Math.max(...kose.map((k) => n[0] * k[0] + n[1] * k[1])), e = yumusak(0, 1, t) * 0.75 + t * 0.25, d = en + (-EN * 0.12 - en) * e, kalan = kirp(kose, n, d, 1), giden = kirp(kose, n, d, -1); if (kalan.length > 2) { c.save(); yolla(c, kalan); c.clip(); c.drawImage(eski, 0, 0, EN, BOY); c.restore(); } if (giden.length < 3) return;
  const arka = giden.map((p): N => { const u = 2 * (n[0] * p[0] + n[1] * p[1] - d); return [p[0] - u * n[0], p[1] - u * n[1]]; }), g = c.createLinearGradient(d * n[0], d * n[1], (d - 260) * n[0], (d - 260) * n[1]); for (const [x, r] of [[0, '#c9ab86'], [0.12, '#fff3e0'], [0.45, '#f6e2c6'], [1, '#ead0ab']] as const) g.addColorStop(x, r);
  const o = c.canvas.width / EN; /* gölge, tuvalin ölçeğini kendi izlemez */ c.save(); c.shadowColor = 'rgba(30,31,38,.45)'; c.shadowBlur = 46 * o; c.shadowOffsetX = 14 * o; yolla(c, arka); c.fillStyle = g; c.fill(); c.shadowColor = 'transparent'; c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = MUR; c.stroke(); c.restore();
}
/** Kalın bir mürekkep fırçası soldan sağa geçer; önünde eski, arkasında yeni kare vardır. */
function murekkep(c: CanvasRenderingContext2D, t: number, eski: CanvasImageSource) {
  const on = -0.25 * EN + 1.75 * EN * yumusak(0, 0.92, t), arka = -0.5 * EN + 1.85 * EN * yumusak(0.1, 1, t), ADET = 26;
  /** Fırçanın kıl izleri: düzensiz aralıklı, yuvarlak uçlu girinti ve çıkıntılar. */
  const kenar = (x: number, tohum: number, sacak: number): N[] => Array.from({ length: ADET }, (_, i): N => { const y = ((i + 0.55 * rasgele(i * 11 + tohum)) / (ADET - 1)) * (BOY + 80) - 40; return [x + (0.5 - y / BOY) * 170 + 30 * Math.sin(i * 0.8 + tohum) + sacak * rasgele(i * 7 + tohum) ** 2.2, y]; });
  const a = kenar(on, 3, 150), b = kenar(arka, 11, -130).map((p, i): N => [Math.min(p[0], a[i]![0]), p[1]]), egri = (p: readonly N[], ilk: boolean) => p.forEach((n, i) => { const o = p[i - 1]; if (!o) { if (ilk) c.moveTo(n[0], n[1]); else c.lineTo(n[0], n[1]); return; } const y = (o[1] + n[1]) / 2; c.bezierCurveTo(o[0], y, n[0], y, n[0], n[1]); });
  c.save(); c.beginPath(); egri(a, true); c.lineTo(EN + 500, BOY + 60); c.lineTo(EN + 500, -60); c.closePath(); c.clip(); c.drawImage(eski, 0, 0, EN, BOY); c.restore(); c.fillStyle = MUR; c.beginPath(); egri(a, true); egri([...b].reverse(), false); c.closePath(); c.fill();
  for (let i = 0; i < 12; i++) { const r = 5 + 15 * rasgele(i * 3 + 1), y = BOY * rasgele(i * 9 + 4), x = on + (0.5 - y / BOY) * 170 + 60 + 130 * rasgele(i * 5 + 2); c.beginPath(); c.ellipse(x, y, r * 1.5, r, 0, 0, 7); c.fill(); }
}
/** Kamera hızla yana döner: iki kare yan yana kayar, ortada hız izi vardır. */
function kay(c: CanvasRenderingContext2D, t: number, eski: CanvasImageSource, yeni: CanvasImageSource) {
  const e = yumusak(0, 1, t), hiz = 6 * t * (1 - t), iz = Math.max(1, Math.ceil((150 * hiz) / 9)); for (let i = 0; i < iz; i++) { const x = -e * EN + (iz > 1 ? (i / (iz - 1) - 0.5) * 150 * hiz : 0); c.globalAlpha = 1 / (i + 1); c.drawImage(eski, x, 0, EN + 1, BOY); c.drawImage(yeni, x + EN, 0, EN + 1, BOY); if (x > 0) c.drawImage(eski, x - EN, 0, EN + 1, BOY); if (x < -EN) c.drawImage(yeni, x + 2 * EN, 0, EN + 1, BOY); } c.globalAlpha = 1;
}
export function gecisCiz(c: CanvasRenderingContext2D, ad: keyof typeof GECISLER, t: number, eski: CanvasImageSource, yeni: () => CanvasImageSource) { const u = kis(t); if (ad === 'kagit') kagit(c, u, eski); else if (ad === 'murekkep') murekkep(c, u, eski); else if (ad === 'kay') kay(c, u, eski, yeni()); }
