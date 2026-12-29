import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bosSahne } from '../src/ortak.ts';
import { filmKur, type FilmSahnesi, sahneNo } from '../src/sahne/film.ts';
import { BAKIS } from '../src/cekim/plan.ts';
import { sahneKaresi, type SahneSesi, sesHazirla, SONRA } from '../src/sahne/ciz.ts';
import { gozKapali, nefes, pozKur } from '../src/sahne/poz.ts';
import { acikOku, zarfCikar } from '../src/ses/zarf.ts';
import { tekKanal, wavYaz } from '../src/ses/wav.ts';

const HZ = 48_000, sn = (s: number, f: (i: number) => number) => Float32Array.from({ length: s * HZ }, (_, i) => f(i)), ton = (i: number, g = 0.4) => g * Math.sin((2 * Math.PI * 180 * i) / HZ) * (0.6 + 0.4 * Math.sin((2 * Math.PI * 540 * i) / HZ)), hece = (g: number) => sn(2, (i) => (Math.floor(i / 9600) % 2 ? 0 : ton(i, g)));
describe('ağız', () => {
  it('seste açılır, susunca kapanır', () => { const z = zarfCikar(sn(2, (i) => (i > HZ / 2 && i < HZ ? ton(i) : 0)), HZ); expect(acikOku(z, 750)).toBeGreaterThan(0.3); expect(acikOku(z, 300)).toBe(0); expect(acikOku(z, 1500)).toBeLessThan(0.02); expect(acikOku(z, 9000)).toBe(0); });
  it('kısık kayıtta da aynı oranda açılır', () => { const tepe = (g: number) => Math.max(...zarfCikar(hece(g), HZ).acik); expect(Math.abs(tepe(0.5) - tepe(0.05))).toBeLessThan(0.15); });
  it('sessiz dosyada hiç oynamaz', () => expect(Math.max(...zarfCikar(sn(1, () => 0), HZ).acik)).toBe(0));
  it('örnek seslerde hece hece oynar', () => { for (const n of [1, 2, 3]) { const b = readFileSync(`ornek/ornek-${n}.wav`), v = new Int16Array(b.buffer.slice(b.byteOffset + 44, b.byteOffset + b.length)), z = zarfCikar(Float32Array.from(v, (x) => x / 32768), 24_000); expect(z.vuruslar.length).toBeGreaterThan(5); } });
});
describe('poz', () => { it('sözleşmenin sınırında kalır', () => { for (const g of [0.02, 0.9]) { const s = sesHazirla(hece(g)); for (const h of ['anlat', 'selam', 'dusun', 'bekle'] as const) for (const m of ['sakin', 'dogal', 'coskulu'] as const) for (let t = -200; t < 2300; t += 41) { const p = pozKur(t, t + 200, 2000, s.zarf, h, m); for (const v of [p.mouth, p.browL, p.browR]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); } expect(p.timeMs).toBeGreaterThanOrEqual(0); for (const v of [p.elbowL, p.elbowR]) { expect(v).toBeGreaterThanOrEqual(-170); expect(v).toBeLessThanOrEqual(150); } for (const v of [p.armL, p.armR]) { expect(v).toBeGreaterThanOrEqual(-45); expect(v).toBeLessThanOrEqual(170); } const { govde, ...sayilar } = p; expect([...Object.values(sayilar), ...Object.values(govde)].every(Number.isFinite)).toBe(true); } } }); });
describe('film', () => {
  const kur = (l: SahneSesi[], fps: 24 | 30) => filmKur(l.map((ses): FilmSahnesi => ({ sahne: bosSahne(), ses, resim: null })), fps);
  const a = sesHazirla(hece(0.4)), b = sesHazirla(sn(1, ton)), c = sesHazirla(sn(1.5, ton));
  it.each([24, 30] as const)('%i karede ses ve görüntü aynı uzunluktadır', (fps) => { const f = kur([a, b, c], fps); expect(f.pcm.length / HZ).toBeCloseTo(f.kareler / fps, 6); expect(sahneNo(f, 0)).toBe(0); expect(sahneNo(f, f.ilk[1]!)).toBe(1); expect(sahneNo(f, f.kareler - 1)).toBe(2); });
  it('tek sahnenin sesi değişince öbür sahnelerin sesi ve uzunluğu aynı kalır', () => { const x = kur([a, b, c], 24), y = kur([a, sesHazirla(sn(3, ton)), c], 24), dilim = (f: typeof x, i: number) => Buffer.from(f.pcm.slice((f.ilk[i]! / 24) * HZ, ((f.ilk[i]! + sahneKaresi((i ? c : a).pcm, 24)) / 24) * HZ).buffer); for (const i of [0, 2]) { expect(dilim(x, i).length).toBeGreaterThan(HZ); expect(dilim(y, i).equals(dilim(x, i))).toBe(true); } expect(y.kareler - y.ilk[2]! - sahneKaresi(c.pcm, 24)).toBe(Math.ceil(((BAKIS - SONRA) * 24) / 1000)); });
});
it('göz kırpma ve nefes aynı anda aynı sonucu verir; gözler çoğu zaman açıktır', () => { const l = Array.from({ length: 1500 }, (_, i) => gozKapali(i * 40)); expect(l).toEqual(Array.from({ length: 1500 }, (_, i) => gozKapali(i * 40))); const kapali = l.filter(Boolean).length; expect(kapali).toBeGreaterThan(20); expect(kapali).toBeLessThan(90); expect(nefes(1234)).toBe(nefes(1234)); });
describe('WAV', () => { it('48 kHz tek kanal yazar', () => { const w = wavYaz(sn(0.1, ton), HZ), d = new DataView(w.buffer); expect(w.length).toBe(44 + 9600); expect(d.getUint32(24, true)).toBe(HZ); expect(d.getUint16(22, true)).toBe(1); }); it('iki kanalın ortalamasını alır', () => expect([...tekKanal([Float32Array.of(1, 0), Float32Array.of(0, 0.5)])]).toEqual([0.5, 0.25])); });
