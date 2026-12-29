/** Yeşil zeminli 2x2 kağıttan dört ayrı çizim keser. Hangi çizimin hangi gözde olduğunu ağırlık merkezi söyler; göz çizgisini biraz taşan çizim yarım kalmaz. */
import { zeminSil } from '../ice-al/zeminSil.ts';
import { type Ham, kumeler, type Kutu } from '../kukla/parca.ts';

/** Göz başına çizimin sınırı ve o göze giren kümeler; boş gözde null. Sıra: sol üst, sağ üst, sol alt, sağ alt. */
export function gozlereAyir(h: Ham): { etiket: Uint16Array; gozler: ({ kutu: Kutu; nolar: Set<number> } | null)[] } {
  const { etiket, l } = kumeler(h, h.en * h.boy * 0.0002), n = l.length ? Math.max(...l.map((x) => x.no)) + 1 : 1, sx = new Float64Array(n), sy = new Float64Array(n);
  for (let p = 0; p < etiket.length; p++) { const e = etiket[p]!; if (e < n) { sx[e]! += p % h.en; sy[e]! += (p / h.en) | 0; } }
  const gozler: ({ kutu: Kutu; nolar: Set<number>; sayi: number } | null)[] = [null, null, null, null];
  for (const x of l) {
    const i = (sx[x.no]! / x.sayi > h.en / 2 ? 1 : 0) + (sy[x.no]! / x.sayi > h.boy / 2 ? 2 : 0), g = gozler[i]; if (!g) { gozler[i] = { kutu: x.kutu, nolar: new Set([x.no]), sayi: x.sayi }; continue; }
    const a = g.kutu, b = x.kutu, X = Math.min(a.x, b.x), Y = Math.min(a.y, b.y); g.kutu = { x: X, y: Y, en: Math.max(a.x + a.en, b.x + b.en) - X, boy: Math.max(a.y + a.boy, b.y + b.boy) - Y }; g.nolar.add(x.no); g.sayi += x.sayi;
  }
  return { etiket, gozler: gozler.map((g) => (g && g.sayi >= h.en * h.boy * 0.003 ? { kutu: g.kutu, nolar: g.nolar } : null)) };
}
const PAY = 2;
/** Kağıdın dört çizimi, kenarındaki yarı saydam piksellerle. Boş göz null döner. */
export function kagitKes(r: ImageBitmap): (HTMLCanvasElement | null)[] {
  const t = document.createElement('canvas'); t.width = r.width; t.height = r.height; const c = t.getContext('2d', { willReadFrequently: true })!; c.drawImage(r, 0, 0); const h: Ham = { data: c.getImageData(0, 0, t.width, t.height).data, en: t.width, boy: t.height }; zeminSil(h); const { etiket, gozler } = gozlereAyir(h);
  return gozler.map((g) => {
    if (!g) return null; const { kutu: k, nolar } = g, y = document.createElement('canvas'); y.width = k.en + 2 * PAY; y.height = k.boy + 2 * PAY; const v = new ImageData(y.width, y.height);
    for (let j = 0; j < y.height; j++) for (let i = 0; i < y.width; i++) { const X = k.x - PAY + i, Y = k.y - PAY + j; if (X < 0 || Y < 0 || X >= h.en || Y >= h.boy) continue; const p = Y * h.en + X, e = etiket[p]!; if (e && !nolar.has(e)) continue; const a = (j * y.width + i) * 4; for (let m = 0; m < 4; m++) v.data[a + m] = h.data[p * 4 + m]!; }
    y.getContext('2d')!.putImageData(v, 0, 0); return y;
  });
}
