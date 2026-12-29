import { describe, expect, it } from 'vitest';
import { hizaci, komsudan, TUTAN } from '../src/kukla/hiza.ts';

type Renk = readonly [number, number, number];
const YESIL: Renk = [0, 255, 0], KOYU: Renk = [40, 24, 20], PAY = 40, W = 512;
interface Yuz { goz?: number; agiz?: number; kulak?: number; baska?: boolean }
/** Uydurma baş: kulaklar, saç, yüz, göz, ağız ve boyun. Resimdeki nokta = baştaki nokta * oran + kayma. */
function ciz(en: number, { goz = 14, agiz = 5, kulak = 0, baska = false }: Yuz, dx = 0, dy = 0, oran = 1) {
  const data = new Uint8ClampedArray(en * en * 4), elips = (x: number, y: number, cx: number, cy: number, a: number, b: number) => ((x - cx) / a) ** 2 + ((y - cy) / b) ** 2;
  const renk = (x: number, y: number): Renk => {
    if (baska) { const e = elips(x, y, 300, 250, 130, 190); if (e < 0.92) return Math.floor(y / 26) % 2 ? [120, 130, 220] : [235, 235, 240]; return e < 1 ? KOYU : YESIL; }
    if (elips(x, y, 200, 210, goz, goz) < 1 || elips(x, y, 300, 210, goz, goz) < 1 || elips(x, y, 270, 320, 46, agiz) < 1) return KOYU;
    const sac = elips(x, y, 240, 110, 120, 62); if (sac < 1) return sac > 0.9 || (x + 2 * y) % 34 < 5 ? KOYU : [150, 74, 32];
    const yuz = elips(x, y, 250, 230, 130, 150); if (yuz < 1) return yuz > 0.95 ? KOYU : [236, 204, 150];
    for (const cx of [110, 392]) { const k = elips(x, y, cx, 150 + kulak, 34, 60); if (k < 1) return k > 0.85 ? KOYU : [220, 180, 130]; }
    if (x > 190 && x < 300 && y > 300 && y < 490) return x < 195 || x > 295 ? KOYU : [226, 190, 138];
    return YESIL;
  };
  for (let y = 0; y < en; y++) for (let x = 0; x < en; x++) data.set([...renk((x - dx) / oran, (y - dy) / oran), 255], (y * en + x) * 4); return { data, en, boy: en };
}
const otur = hizaci(ciz(W, {}), 478), EN = W + 2 * PAY, UZGUN: Yuz = { goz: 30, agiz: 34, kulak: 60 };
/** Baştaki uzak noktaların yerinden en çok ne kadar saptığı. */
const sapma = (dx: number, dy: number, oran: number, yuz: Yuz) => { const r = otur(ciz(EN, yuz, PAY + dx, PAY + dy, oran), PAY)!; expect(r.tutan).toBeGreaterThan(TUTAN); return Math.max(...[[90, 60], [410, 60], [200, 470]].map(([x, y]) => Math.hypot(x! * (r.oran - oran) + r.x - PAY - dx, y! * (r.oran - oran) + r.y - PAY - dy))); };

describe('kağıttaki yüzün başa oturması', () => {
  it('kaymış yüz yerine oturur; gözün, ağzın ve kulağın değişmesi yeri bozmaz', () => { for (const [dx, dy] of [[0, 0], [6, 0], [-3, 0], [0, -8], [24, 24], [-24, 11], [1, -24]] as const) expect(sapma(dx, dy, 1, UZGUN), `${dx} ${dy}`).toBeLessThan(1); });
  it('biraz büyük veya küçük çizilmiş yüz yerine oturur', () => { for (const [dx, dy, o] of [[-6, -2, 0.97], [4, -9, 1.03]] as const) expect(sapma(dx, dy, o, UZGUN), `${o}`).toBeLessThan(1.6); });
  it('başka bir baş geri çevrilir', () => { expect(otur(ciz(EN, { baska: true }, PAY, PAY), PAY)!.tutan).toBeLessThan(TUTAN); });
  it('komşu gözden taşan parça bulunur, başın kendisi kalır', () => { const h = ciz(EN, {}, PAY, PAY); expect(komsudan(h)).toEqual([]); for (let y = 0; y < 16; y++) for (let x = 200; x < 300; x++) h.data.set([...KOYU, 255], (y * EN + x) * 4); const l = komsudan(h); expect(l.length).toBeGreaterThan(60); expect(l.every(([x, y]) => y < 20 && x > 190 && x < 304)).toBe(true); });
});
