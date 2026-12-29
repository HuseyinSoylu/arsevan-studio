/** Kahramanın arkasındaki hazır yerler: altı çizilmiş mekân ve kodla boyanan düz renk. */
import { ArsHata } from '../hatalar.ts';
import { doku, doldur, hat, type Nokta, RENK, sabit, tarama } from './paket/kalem.ts';
import col from './mekan/col.webp?url';
import dukkan from './mekan/dukkan.webp?url';
import gece from './mekan/gece.webp?url';
import oda from './mekan/oda.webp?url';
import sokak from './mekan/sokak.webp?url';
import studyo from './mekan/studyo.webp?url';

/** ayakY: kahramanın bastığı yer, karenin yüksekliğine oranla. sahneY: yürüyen kahraman biraz geride durur, altyazıya yer kalır. pus: ortaya düşen hafif ışık; koyu veya kalabalık yerde kahraman arkadan ayrılır. */
export const YERLER = { studyo: { ayakY: 0.875, sahneY: 0.79, resim: studyo }, oda: { ayakY: 0.925, sahneY: 0.89, resim: oda }, sokak: { ayakY: 0.9, sahneY: 0.76, resim: sokak, pus: [233, 232, 214, 0.34] }, gece: { ayakY: 0.865, sahneY: 0.815, resim: gece, pus: [150, 176, 205, 0.46] }, col: { ayakY: 0.86, sahneY: 0.7, resim: col }, dukkan: { ayakY: 0.86, sahneY: 0.7, resim: dukkan }, duz: { ayakY: 0.82, sahneY: 0.785, resim: '' } } as const;
export type Yer = keyof typeof YERLER;
type Pus = readonly [number, number, number, number];
const acik = new Map<Yer, HTMLCanvasElement>(); let suren: Promise<void> | null = null;
function puslu(r: ImageBitmap, pus: Pus | null): HTMLCanvasElement {
  const t = document.createElement('canvas'); t.width = r.width; t.height = r.height; const c = t.getContext('2d')!; c.drawImage(r, 0, 0); if (!pus) return t; const [k, y, m, guc] = pus, g = c.createRadialGradient(0, 0, 0, 0, 0, 1); for (const [d, a] of [[0, 1], [0.45, 0.82], [0.75, 0.32], [1, 0]] as const) g.addColorStop(d, `rgba(${k},${y},${m},${guc * a})`);
  c.translate(r.width / 2, r.height * 0.52); c.scale(r.width * 0.62, r.height * 0.5); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); return t;
}
/** Mekân resimlerini bir kez açar. Açılmadan video yapılmaz, yoksa kahramanın arkası boş kalır. */
export function mekanlariAc(): Promise<void> {
  return (suren ??= Promise.all((Object.keys(YERLER) as Yer[]).map(async (y) => { const { resim } = YERLER[y]; if (!resim || acik.has(y)) return; const c = await fetch(resim); if (!c.ok) throw new ArsHata('ARS-105'); acik.set(y, puslu(await createImageBitmap(await c.blob()), (YERLER[y] as { pus?: Pus }).pus ?? null)); })).then(() => undefined, (h: unknown) => { suren = null; console.error(h); throw new ArsHata('ARS-105'); }));
}
const E = 1080;
function duz(ctx: CanvasRenderingContext2D, en: number, boy: number, renk: string): void {
  const H = (boy / en) * E, A = H * YERLER.duz.ayakY; ctx.save(); ctx.scale(en / E, en / E);
  sabit(ctx, `yer-duz-${renk}`, E, H, (c) => {
    const p: Nokta[] = [[0, 0], [E, 0], [E, H], [0, H]]; doldur(c, p, renk); doku(c, p, 0.42, 6);
    c.globalAlpha = 0.13; doldur(c, [[0, A - 118], [280, A - 124], [560, A - 118], [820, A - 125], [E, A - 119], [E, H], [0, H]], RENK.murekkep); c.globalAlpha = 0.75; hat(c, [[-20, A - 119], [280, A - 125], [560, A - 119], [820, A - 126], [1100, A - 120]], 7); c.globalAlpha = 0.5;
    tarama(c, [60, A + 60], [210, A + 90], 5, 60, 8, 4); tarama(c, [820, A + 130], [960, A + 100], 5, 60, 4, 4);
  }); ctx.restore();
}
export function yerCiz(c: CanvasRenderingContext2D, yer: Yer, en: number, boy: number, renk: string): void {
  const r = acik.get(yer); if (!r) { duz(c, en, boy, yer === 'duz' ? renk : RENK.krem); return; }
  const z = Math.max(en / r.width, boy / r.height); c.save(); c.imageSmoothingQuality = 'high'; c.drawImage(r, (en - r.width * z) / 2, (boy - r.height * z) / 2, r.width * z, r.height * z); c.restore();
}
