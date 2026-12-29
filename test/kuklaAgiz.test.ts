/** Konuşan ağız kağıttan alınır: yalnız değişen yer oynar, açılmayan ağız kabul edilmez. */
import { describe, expect, it } from 'vitest';
import { agizAcildi, agizUstu, agziKoy, degisenYer } from '../src/kukla/agiz.ts';

const EN = 120, yer = (x: number, y: number) => (y * EN + x) * 4, ayni = (p: number) => p;
type Kutu = readonly [x0: number, y0: number, x1: number, y1: number, renk: readonly [number, number, number]];
/** Boş zemine sırayla konan dolu kutular. */
const ciz = (...l: Kutu[]) => { const d = new Uint8ClampedArray(EN * EN * 4); for (const [x0, y0, x1, y1, r] of l) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) d.set([...r, 255], yer(x, y)); return d; };
const TEN = [200, 150, 110] as const, SAKAL = [60, 45, 40] as const, AGIZ = [150, 20, 30] as const, BAS: Kutu = [20, 10, 100, 80, TEN], sakal = (alt: number): Kutu => [30, 60, 90, alt, SAKAL];
const kapali = ciz(BAS, sakal(90)), acik = ciz(BAS, sakal(98), [45, 66, 75, 80, AGIZ]);

describe('kağıttaki ağız', () => {
  it('ağız ve sarkan sakal kağıttan gelir, başın gerisi bir piksel bile oynamaz', () => {
    const son = agziKoy(kapali, acik, degisenYer(acik, kapali, EN)); expect([...son.slice(yer(60, 72), yer(60, 72) + 4)]).toEqual([...AGIZ, 255]); expect([...son.slice(yer(60, 95), yer(60, 95) + 4)]).toEqual([...SAKAL, 255]);
    expect(son.slice(0, yer(0, 55))).toEqual(kapali.slice(0, yer(0, 55)));
  });
  it('bütün ağızlarda aynı duran göz ağza karışmaz', () => {
    const goz: Kutu = [40, 20, 60, 30, [250, 250, 250]], a = ciz(BAS, goz, sakal(98), [45, 66, 75, 80, AGIZ]), az = ciz(BAS, goz, sakal(92), [45, 66, 75, 70, AGIZ]), ust = agizUstu([a, az], EN); expect(ust).toBeGreaterThan(30); expect(ust).toBeLessThan(66); expect(Math.max(...degisenYer(a, kapali, EN, ust).slice(0, 50 * EN))).toBe(0);
  });
  it('yalnız sakalı oynayan yüz açık ağız sayılmaz', () => {
    expect(agizAcildi(kapali, acik, acik, EN, ayni).acik).toBe(true); expect(agizAcildi(kapali, ciz(BAS, sakal(98)), acik, EN, ayni).acik).toBe(false); expect(agizAcildi(kapali, kapali, kapali, EN, ayni).acik).toBe(false);
  });
  it('kağıtta birkaç piksel kaymış ince çizgi sağlam ağzı eletmez', () => {
    const cizgi = (x: number): Kutu => [x, 12, x + 3, 58, SAKAL], k = ciz(BAS, cizgi(24), sakal(90)); expect(agizAcildi(k, ciz(BAS, cizgi(24), sakal(90), [45, 66, 75, 80, AGIZ]), ciz(BAS, cizgi(28), sakal(90), [45, 66, 75, 80, AGIZ]), EN, ayni).acik).toBe(true);
  });
});
