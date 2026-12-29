import { expect, it } from 'vitest';
import { durusFarki, durusSorunu } from '../src/ajan/durus.ts';
import type { Ham } from '../src/kukla/parca.ts';

const EN = 120, BOY = 300, KESIM = 90;
type Parca = [x: number, y: number, en: number, boy: number, renk: readonly [number, number, number]];
const TEN = [90, 80, 100] as const, GOZ = [250, 250, 245] as const, KAZAK = [210, 150, 50] as const, PANTOLON = [70, 80, 120] as const;
/** Üst üste çizilen kutular; sonraki öncekini örter. */
const ciz = (l: Parca[]): Ham => { const data = new Uint8ClampedArray(EN * BOY * 4); for (const [x, y, en, boy, renk] of l) for (let j = y; j < y + boy; j++) for (let i = x; i < x + en; i++) data.set([...renk, 255], (j * EN + i) * 4); return { data, en: EN, boy: BOY }; };
const bas = (dy = 0): Parca[] => [[40, 20 + dy, 40, 80, TEN], [50, 40 + dy, 8, 8, GOZ], [66, 40 + dy, 8, 8, GOZ]], govde: Parca[] = [[25, 90, 70, 100, KAZAK], [35, 190, 50, 100, PANTOLON]], yan = ciz([...bas(), ...govde]);

it('sağlam kukla geçer: baş biraz aşağı otursa da yüzü görünür', () => {
  const f = durusFarki(yan, ciz([...govde, ...bas(12)]), KESIM); expect(f.eksik).toBeLessThan(0.05); expect(f.kayma).toBeCloseTo(12 / 270, 2); expect(durusSorunu(f, true)).toBe('');
});
it('baş gövdenin arkasında kalınca karakter konmaz ve hangi değerin değişeceği söylenir', () => {
  const f = durusFarki(yan, ciz([...bas(45), ...govde]), KESIM); expect(f.kayma).toBeGreaterThan(0.1); expect(f.boy).toBeLessThan(0.9); expect(durusSorunu(f, true)).toMatch(/arkasında kaldı.*oran\.boyun/); expect(durusSorunu(f, false)).not.toContain('oran.');
});
it('baş yerinde olsa da yüzün önü kapalıysa karakter konmaz', () => {
  const f = durusFarki(yan, ciz([...bas(), ...govde, [30, 60, 60, 40, KAZAK]]), KESIM); expect(f.eksik).toBeGreaterThan(0.2); expect(durusSorunu(f, true)).toMatch(/görünmüyor/);
});
it('boş çizim yerinde sayılmaz', () => { expect(durusFarki(yan, ciz([]), KESIM).eksik).toBe(1); });
