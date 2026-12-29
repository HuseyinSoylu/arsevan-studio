import { describe, expect, it } from 'vitest';
import { halkalar, yumusat } from '../src/sahne/kontur.ts';

const EN = 80, BOY = 60, alan = (dolu: (x: number, y: number) => boolean) => { const f = new Int32Array(EN * BOY); for (let y = 0; y < BOY; y++) for (let x = 0; x < EN; x++) if (dolu(x, y)) f[y * EN + x] = 255; yumusat(f, EN, BOY); return halkalar(f, EN, BOY); };
const kutu = (h: number[]) => { const x = h.filter((_, i) => i % 2 === 0), y = h.filter((_, i) => i % 2 === 1); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; }, govde = (x: number, y: number) => x >= 25 && x < 55 && y >= 15 && y < 45;
describe('karakterin çevre çizgisi', () => {
  it('gövdenin kenarı tek halkadır ve yerindedir', () => { const l = alan(govde); expect(l).toHaveLength(1); const [a, b, c, d] = kutu(l[0]!); for (const [v, x] of [[a, 24.5], [b, 14.5], [c, 54.5], [d, 44.5]]) expect(Math.abs(v! - x!)).toBeLessThan(0.8); });
  it('bıyık gibi ince parça çizginin dışında kalır, gövdenin halkası değişmez', () => { const l = alan((x, y) => govde(x, y) || ((y === 25 || y === 32) && x >= 8 && x < 72)); expect(l).toHaveLength(1); const [a, , c] = kutu(l[0]!); expect(a).toBeGreaterThan(22); expect(c).toBeLessThan(57); });
  it('kol ile gövdenin arası ayrı halkadır, boş alanda halka yoktur', () => { expect(alan((x, y) => govde(x, y) && !(x >= 34 && x < 46 && y >= 24 && y < 36))).toHaveLength(2); expect(alan(() => false)).toHaveLength(0); });
  it('halkalar kapalıdır: ardışık noktalar en çok bir göz uzaktır', () => { for (const h of alan((x, y) => Math.hypot(x - 40, y - 30) < 18)) for (let i = 0; i < h.length; i += 2) { const j = (i + 2) % h.length; expect(Math.hypot(h[j]! - h[i]!, h[j + 1]! - h[i + 1]!)).toBeLessThan(1.5); } });
});
