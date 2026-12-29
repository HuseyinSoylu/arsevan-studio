/** Konuşan ağzı kare kare çizer. Üst dudak resmin kendi ağız çizgisinde kalır, alt dudak aşağı iner ve çenenin içinde kalır. */
import { MUREKKEP } from '../cizim/murekkep.ts';
import { type Agiz, agizBul, gagaBul, tenBul, tepeyeKadar } from './agizBul.ts';
import type { Ham } from './zeminSil.ts';
type N = [number, number]; const ADET = 25;
/** En yüksek seste ağız en az bu kadar açılır: yüzün boyuna ve ağzın enine göre. Kedi, televizyon ve teyzede ölçülen en küçük iyi görünen paylardır. */
const EN_AZ_BOY = 0.12, EN_AZ_EN = 0.3;

/** Ağzın altındaki sınır: çene çizgisi, gaganın alt kenarı veya resmin bittiği yer. Alt dudağın kısa çizgisi ve sakalın telleri sınır değildir. Üst dudağın her noktası için ilk sınır satırını verir. */
function sinirBul({ data: d, en, boy }: Ham, ust: N[], w: number, ten: readonly number[]): number[] {
  const x0 = Math.round(ust[0]![0] - w * 0.15), W = Math.round(w * 1.3), y0 = Math.round(Math.min(...ust.map((n) => n[1]))) + 2, H = Math.round(w * 0.75 + 34), ustY = (i: number) => ust[Math.max(0, Math.min(ADET - 1, Math.round(((i + x0 - ust[0]![0]) / w) * (ADET - 1))))]![1] - y0, m = new Uint8Array(W * H);
  for (let i = 0; i < W; i++) { const dolu = (j: number) => { const X = x0 + i, Y = y0 + j, q = (Y * en + X) * 4; return X < 0 || X >= en || Y >= boy || d[q + 3]! < 128 || Math.hypot(d[q]! - ten[0]!, d[q + 1]! - ten[1]!, d[q + 2]! - ten[2]!) > 66; }; let ilk = Math.max(0, Math.round(ustY(i)) + 2), atla = 9; while (atla-- > 0 && dolu(ilk)) ilk++; for (let j = ilk; j < H; j++) if (dolu(j)) m[j * W + i] = 1; }
  const son = new Array<number>(W).fill(Infinity), g = new Uint8Array(W * H);
  for (let b = 0; b < g.length; b++) {
    if (g[b] || !m[b]) continue; const l = [b]; g[b] = 1; let a = W, z = 0;
    for (let k = 0; k < l.length; k++) { const p = l[k]!, i = p % W; a = Math.min(a, i); z = Math.max(z, i); for (const q of [i ? p - 1 : -1, i < W - 1 ? p + 1 : -1, p - W, p + W, i ? p - W - 1 : -1, i < W - 1 ? p - W + 1 : -1, i ? p + W - 1 : -1, i < W - 1 ? p + W + 1 : -1]) if (q >= 0 && q < g.length && !g[q] && m[q]) { g[q] = 1; l.push(q); } }
    if (z - a >= w * 0.62) for (const p of l) son[p % W] = Math.min(son[p % W]!, y0 + ((p / W) | 0));
  }
  return ust.map(([x]) => { const i = Math.round(x - x0); return Math.min(son[i - 1] ?? Infinity, son[i] ?? Infinity, son[i + 1] ?? Infinity); });
}

export function agizKur(ham: Ham, ax: number, ay: number, w: number): (c: CanvasRenderingContext2D, acik: number) => void {
  const { data: d, en, boy } = ham, a: Agiz = agizBul(ham, ax, ay, w), l = a.cizgi, renk = (x: number, y: number): number[] => { const q = (Math.min(boy - 1, Math.max(0, Math.round(y))) * en + Math.min(en - 1, Math.max(0, Math.round(x)))) * 4; return d[q + 3]! < 128 ? [] : [d[q]!, d[q + 1]!, d[q + 2]!]; };
  // Ağız yüze göre çok geniş olmaz; yan bakan yüzde dış çizgide biter
  w = Math.min(w, a.enCok); const merkez = l.length ? a.x : ax, yer = l.length ? a.y : ay, dis = (yon: 1 | -1) => { let k = 0; while (k < w && renk(merkez + yon * (k + 3), yer + 3).length) k++; return Math.min(w / 2, Math.max(6, k)); }, solPay = dis(-1); w = solPay + dis(1);
  // Üst dudak: resmin çizgisi, istenen ene getirilmiş. Çizgi yoksa hafif bir gülümseme
  const x0 = merkez - solPay, ust: N[] = Array.from({ length: ADET }, (_, i) => { const t = i / (ADET - 1); if (!l.length) return [x0 + t * w, ay - 2 + Math.sin(Math.PI * t) * w * 0.05]; const g = l.at(-1)![0] - l[0]![0], n = l.reduce((e, p) => (Math.abs(p[0] - l[0]![0] - t * g) < Math.abs(e[0] - l[0]![0] - t * g) ? p : e)); return [x0 + t * w, a.y + Math.max(-w * 0.3, Math.min(w * 0.3, n[1] - a.y))]; });
  const ortaX = x0 + w / 2, medyan = (r: number[][]) => [0, 1, 2].map((k) => r.map((v) => v[k]!).sort((p, q) => p - q)[r.length >> 1] ?? 0), alt: number[][] = []; for (let i = 6; i < ADET - 6; i++) for (let j = 5; j < 12; j++) { const r = renk(ust[i]![0], ust[i]![1] + j); if (r.length) alt.push(r); }
  const gaga = a.acik || a.biyik ? null : gagaBul(ham, ortaX, yer), ten = gaga ? [...gaga] : a.acik ? [...tenBul(ham, a.x, a.y, 62)] : medyan(alt), koyu = l.length && !a.kil ? medyan(l.map((p) => renk(...p)).filter((r) => r.length).sort((p, q) => p[0]! + p[1]! + p[2]! - q[0]! - q[1]! - q[2]!).slice(0, Math.max(3, l.length >> 2))) : [];
  const kalem = a.kil ? 2.2 : Math.min(4, Math.max(2.4, w * 0.055)), kavis = (t: number) => Math.sin(Math.PI * t) ** 0.6, [bas, son] = [ust[0]![1], ust[ADET - 1]![1]], kiris = (t: number) => bas + (son - bas) * t;
  // Ağız sınıra gelmeden durur. Gagada ve altı çok dar olan çenede alt yarı ağızla birlikte iner
  const bakis = a.acik ? { ...ham, data: Uint8ClampedArray.from(d) } : ham; for (const p of a.acik ?? []) for (let k = 0; k < 3; k++) bakis.data[p * 4 + k] = ten[k]!;
  const sinir = sinirBul(bakis, ust, w, ten); let sigan = Infinity; for (let i = 4; i < ADET - 4; i++) { const t = i / (ADET - 1), y = ust[i]![1]; sigan = Math.min(sigan, (sinir[i]! - kalem / 2 - 2 - (a.biyik ? a.y : Math.max(y, kiris(t)))) / kavis(t)); }
  const dudak = Math.min(9, w * 0.11), enAz = Math.max(tepeyeKadar(ham, merkez, yer) * EN_AZ_BOY, w * EN_AZ_EN), enCok = Math.min(w * 0.6, 14 + w * 0.27, gaga ? Infinity : Math.max(sigan, enAz)), iner = !!gaga || (!a.kil && enCok > sigan + 3), boya = a.kil ? `rgb(${ten.map((v) => Math.round(v * 0.12)).join()})` : koyu.length && Math.max(...koyu) < 110 ? `rgb(${koyu.join()})` : MUREKKEP, tenRengi = `rgb(${ten.join()})`;
  const yol = (p: N[], q?: N[]) => { const y = new Path2D(); p.forEach((n, i) => { if (i) y.lineTo(...n); else y.moveTo(...n); }); if (q) { for (const n of [...q].reverse()) y.lineTo(...n); y.closePath(); } return y; };
  // Resimde açık duran ağız ten rengiyle kapatılır; ağzı artık program açar
  let kapak: Path2D | null = null; const kapat = (c: CanvasRenderingContext2D, l: number[]) => { if (!kapak) { kapak = new Path2D(); for (const p of l) kapak.rect((p % en) - 1, ((p / en) | 0) - 1, 3, 3); } c.fillStyle = tenRengi; c.fill(kapak); };
  return (c, acik) => {
    c.save(); c.lineCap = c.lineJoin = 'round'; c.lineWidth = kalem; c.strokeStyle = boya; if (a.acik) kapat(c, a.acik);
    if (acik < 0.06) { if (!l.length || a.acik) c.stroke(yol(ust)); c.restore(); return; }
    const g = Math.min(1, (acik - 0.06) / 0.94), H = enCok * g, in_: N[] = ust.map(([x, y], i) => { const t = i / (ADET - 1); return [x, Math.max(y, a.biyik ? a.y + H * kavis(t) : y + (kiris(t) - y) * g + H * kavis(t))]; });
    // Bıyık yerinde ve önde kalır
    if (a.biyik) { const k = new Path2D(); k.moveTo(ust[0]![0] - 8, ust[0]![1] + 60); for (const n of ust) k.lineTo(...n); k.lineTo(ust[ADET - 1]![0] + 8, ust[ADET - 1]![1] + 60); k.closePath(); c.clip(k); }
    if (iner && H + dudak > sigan) { const k = dudak * Math.min(1, g * 3), alt: N[] = in_.map(([x, y], i) => [x, y + k * kavis(i / (ADET - 1))]); c.fillStyle = tenRengi; c.fill(yol(in_, alt)); c.stroke(yol(alt)); }
    const ic = yol(ust, in_); c.fillStyle = '#4c1b1d'; c.fill(ic); c.save(); c.clip(ic); if (a.acik && H > 7) { c.fillStyle = '#f4efe2'; c.fill(yol(ust, ust.map(([x, y], i) => [x, y + 2 + Math.min(9, H * 0.34) * kavis(i / (ADET - 1))]))); } if (H > w * 0.16) { c.fillStyle = '#b9574c'; c.beginPath(); c.ellipse(ortaX, in_[ADET >> 1]![1] + H * 0.1, w * 0.27, H * 0.42, 0, 0, Math.PI * 2); c.fill(); } c.restore(); c.stroke(ic); c.restore();
  };
}
/** Ağız bu kadar konuşur gibi oynadıktan sonra "Devam" gelir (ms). */
export const DENEME = 2500;
/** Denemede ağız dokunuştan hemen sonra hece hece konuşur; iki söz arasında kısa bir ara verir. t: dokunuştan beri geçen süre (ms). */
export const denemeAgzi = (t: number): number => { const an = Math.max(0, t) % (DENEME + 700), hece = Math.floor(an / 230); return an >= DENEME ? 0 : Math.sin(((an % 230) / 230) * Math.PI) * [0.8, 0.45, 1, 0.6, 0.35][hece % 5]!; };
