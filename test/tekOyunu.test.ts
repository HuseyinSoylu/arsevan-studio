/** "Karakterim": tek resimden kurulan karakter bedeniyle oynar; adımı yarıda kalmaz, hareketi kendisi biter. */
import { expect, it } from 'vitest';
import { TEK_SURESI, type TekEylemi, TekOyunu } from '../src/ekranlar/tekOyunu.ts';

it.each([40, 700, 1500, 2900])('%i ms basılı tutulan yürüyüş sallanarak ilerler, bırakılınca adımını bitirip düz durur', (sure) => {
  const o = new TekOyunu(1); o.yuru(1, 1000); const once = o.poz(1000 + sure), son = o.birak(1000 + sure); expect(o.poz(1000 + sure).x).toBeCloseTo(once.x, 5); expect(son - 1000 - sure).toBeLessThan(1000); let x = 0, sal = 0;
  for (let ms = 1000; ms <= son + 200; ms += 16) { const p = o.poz(ms); expect(p.x).toBeGreaterThanOrEqual(x - 0.01); expect(p.x - x).toBeLessThan(12); x = p.x; sal = Math.max(sal, Math.abs(p.egim)); } expect(x).toBeGreaterThan(100); expect(sal).toBeGreaterThan(4); const d = o.poz(son + 400); expect(d.x).toBeCloseTo(x, 5); expect(Math.abs(d.egim) + d.zipla).toBeLessThan(0.01);
});
it('sola dönünce aynalanır; karşıya bakan resim hiç aynalanmaz', () => {
  for (const [bakis, sag, sol] of [[1, 1, -1], [-1, -1, 1], [0, 1, 1]] as const) { const o = new TekOyunu(bakis); o.yuru(1, 0); expect(o.poz(600).yon).toBeCloseTo(sag, 5); const n = o.birak(700); o.yuru(-1, n); expect(o.poz(n + 600).yon).toBeCloseTo(sol, 5); expect(o.poz(n + 600).x).toBeLessThan(o.poz(n).x); }
});
it.each(Object.keys(TEK_SURESI) as TekEylemi[])('%s görünür, kendisi biter, yürürken basılırsa yürüyüşün ardından başlar', (e) => {
  const iz = (o: TekOyunu, a: number, b: number) => { let n = 0; for (let ms = a; ms < b; ms += 20) { const p = o.poz(ms); n = Math.max(n, p.agiz, p.gulus, p.saskin, p.zipla / 190); } return n; }; const o = new TekOyunu(0); o.yap(e, 100); expect(iz(o, 100, 100 + TEK_SURESI[e])).toBeGreaterThan(0.6); expect(iz(o, 100 + TEK_SURESI[e], 9000)).toBe(0);
  const y = new TekOyunu(0); y.yuru(1, 0); y.yap(e, 500); const son = y.birak(500); expect(iz(y, 0, son)).toBeLessThan(0.2); expect(iz(y, son, son + TEK_SURESI[e])).toBeGreaterThan(0.6);
});
