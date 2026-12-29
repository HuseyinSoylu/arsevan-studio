/** Karakterin kaynak ayrıntısıyla çizilmesi: yoğunluk ve kenar. */
import { describe, expect, it } from 'vitest';
import { kenarYumusat, yogunlukBul } from '../src/ice-al/keskin.ts';
import { omurgaCiz } from '../src/sahne/omurga.ts';

describe('yoğunluk', () => {
  it('büyük resim en çok 1536 pikselle, küçük resim kendi pikseliyle çizilir', () => { expect(yogunlukBul(1450, 900 / 1450)).toBeCloseTo(1450 / 900); expect(yogunlukBul(3000, 900 / 3000)).toBeCloseTo(1536 / 900); expect(yogunlukBul(600, 900 / 600)).toBe(1); expect(yogunlukBul(930, 900 / 930)).toBe(1); });
});
it('kenar bir kademe yumuşar; içerisi, tek piksellik tel ve renk değişmez', () => {
  const en = 12, d = new Uint8ClampedArray(en * en * 4); const dol = (x: number, y: number) => d.set([10, 20, 30, 255], (y * en + x) * 4); for (let y = 0; y < en; y++) { dol(1, y); for (let x = 5; x < 10; x++) dol(x, y); } kenarYumusat(d, en, en); const A = (x: number) => d[(6 * en + x) * 4 + 3]!;
  expect(A(1)).toBe(255); expect(A(5)).toBeGreaterThan(150); expect(A(5)).toBeLessThan(220); expect(A(6)).toBe(255); expect(A(4)).toBe(0); expect([...d.subarray((6 * en + 5) * 4, (6 * en + 5) * 4 + 3)]).toEqual([10, 20, 30]);
});
it('omurga: ayrıntılı katman ekranda aynı yere çizilir', () => {
  const ciz = (q: number) => { const l: number[] = []; let x = 0, y = 0; const c = { save() {}, restore() {}, rotate() {}, scale() {}, translate(a: number, b: number) { x = a; y = b; }, drawImage(_k: unknown, _x: number, sy: number, _w: number, _h: number, dx: number, dy: number, dw: number) { l.push(x + dx, x + dx + dw, y, y + dy, sy / q); } }; omurgaCiz(c as unknown as CanvasRenderingContext2D, { width: 1120 * q, height: 1120 * q } as HTMLCanvasElement, 60, 60, q, { x: 500, boyun: [200, 280], bel: [450, 600] }, { egim: 1.5, yuk: 6, bas: -3, basY: 3 }); return l; };
  const bir = ciz(1), iki = ciz(2); expect(iki[0]).toBeCloseTo(bir[0]!); expect(iki[1]).toBeCloseTo(bir[1]!); expect(iki[2]).toBeCloseTo(bir[2]!, 0); expect(iki.at(-1)).toBeCloseTo(bir.at(-1)!); expect(iki.at(-2)).toBeCloseTo(bir.at(-2)!, 0);
});
