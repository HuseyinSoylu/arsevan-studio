/** Tek resimden konuşan karakter kurar: ağzı program çizer, kollar resimdeki gibi durur. Kolları oynayan karakter için pozları çizilmiş set gerekir. */
import { AYAK, type Cizim } from '../ortak.ts';
import { createRig, type Keskin, type Oyuncu, type Rig, YEREL } from '../rig/index.ts';
import type { PartManifest, Vec2 } from '../rig/paket/index.ts';
import type { Beden } from '../sahne/jest.ts';
import type { Iskelet } from '../sahne/omurga.ts';
import { type Agiz, agizBul } from './agizBul.ts';
import { agizKur } from './agizCiz.ts';
import { kenarYumusat, yogunlukBul } from './keskin.ts';
import { govdeBul, type Ham } from './zeminSil.ts';

type Tek = Extract<Cizim, { tur: 'tek' }>;
export type Nokta = [number, number];
export interface TekSonuc { oyuncu: Oyuncu; /** resimdeki 0-1 noktayla 1000 birimlik alan arasında geçiş */ alana: (n: Nokta) => Nokta; resme: (n: Nokta) => Nokta; /** alandaki noktanın yakınındaki ağız: yeri ve önerilen eni */ agizBul: (n: Nokta) => Agiz; /** karakterin 1000 birimlik alandaki yeri */ kutu: { x: number; y: number; en: number; boy: number }; /** 1000 birimlik alana yerleştirilmiş resim */ resim: HTMLCanvasElement; /** noktanın yakınında karakter var mı */ ustunde: (n: Nokta, yakin?: number) => boolean }

const tuval = (en: number, boy = en) => { const t = document.createElement('canvas'); t.width = en; t.height = boy; return [t, t.getContext('2d', { willReadFrequently: true })!] as const; };
/** Boyun ve bel sorulmaz: ağzın altındaki en dar satır boyundur. */
function iskeletBul({ data: d, en, boy }: Ham, agizY: number): Iskelet {
  const satir = (y: number) => { let n = 0, t = 0; for (let x = 0; x < en; x++) if (d[(y * en + x) * 4 + 3]! > 40) { n++; t += x; } return [n, n ? t / n : en / 2] as const; }, H = AYAK - agizY; let dar = 1e9, y0 = agizY + H * 0.1; for (let y = Math.round(agizY + H * 0.05); y < Math.min(boy, agizY + H * 0.3); y++) { const [n] = satir(y); if (n && n < dar) { dar = n; y0 = y; } }
  const omuz = y0 + H * 0.06, ust = agizY + (omuz - agizY) * 0.38, bel = omuz + (AYAK - omuz) * 0.38; return { x: satir(Math.round(ust))[1], boyun: [ust, omuz], bel: [bel - H * 0.09, bel + H * 0.07] };
}

/** Ağzı gösterilmemiş karakterde ağzın yaklaşık yüksekliği. Boyun, üst yarıda iki yanı da kendinden geniş olan satırdır; boynu seçilmeyen karakterde baş gövdenin üst bölümü sayılır. */
function agizTahmin({ data: d, en }: Ham, ust: number, boy: number): number {
  const n = Array.from({ length: Math.round(0.8 * boy) }, (_, i) => { let t = 0; for (let x = 0; x < en; x++) if (d[((Math.round(ust) + i) * en + x) * 4 + 3]! > 40) t++; return t; }); let boyun = 0, puan = 1.15, once = 0;
  for (let i = 0; i < 0.6 * boy; i++) { const s = Math.max(...n.slice(i, i + Math.round(0.2 * boy))); if (i > 0.08 * boy && n[i]) { const p = Math.min(once, s) / n[i]!; if (p > puan) { puan = p; boyun = i; } } once = Math.max(once, n[i]!); } return ust + (boyun ? 0.72 * boyun : 0.14 * boy);
}

/** Kollar resimde sabittir; jest planı bu karakterde hiçbir kolu oynatmaz. */
const KOLSUZ: Beden = { R: false, L: false, yasak: [], iki: null, cene: {} };
type AgizCizer = (c: CanvasRenderingContext2D, acik: number) => void;
/** 1000 birimde bulunan yeri ve ağzı kaynak resmin piksellerine uygular. Yer ve hareket aynıdır, yalnız çizgi keskinleşir. */
function keskinKur(o: HTMLCanvasElement, z: Tek, olcek: number, [kx, ky]: Nokta, acik: Rig, agiz: AgizCizer | null, q: number): Keskin {
  // Katman, resmin pikseli katmanın pikseline tam otursun diye alandan en çok bir piksel kaydırılarak başlar
  const px = Math.floor(kx * q), py = Math.floor(ky * q), x0 = kx - px / q, y0 = ky - py / q, N = Math.ceil(YEREL * q), s = olcek * q, [asil, c] = tuval(N); c.imageSmoothingQuality = 'high'; if (Math.abs(s - 1) < 1e-6) c.drawImage(o, px, py); else c.drawImage(o, px, py, z.en * s, z.boy * s); const tum = c.getImageData(0, 0, N, N); kenarYumusat(tum.data, N, N); c.putImageData(tum, 0, 0);
  return { yogunluk: q, x: x0, y: y0, acik: { ...acik, parts: acik.parts.map((p) => (p.id === 'body' ? { ...p, image: asil, width: N / q, height: N / q, position: [x0, y0] } : p)) }, ...(agiz && { ustune: (y, p) => agiz(y, p.mouth) }) };
}

export async function tekOyuncu(resim: CanvasImageSource, z: Tek): Promise<TekSonuc> {
  const [o, oc] = tuval(z.en, z.boy); oc.drawImage(resim, 0, 0); const v = oc.getImageData(0, 0, z.en, z.boy), g = govdeBul({ data: v.data, en: z.en, boy: z.boy }), k = g?.kutu ?? { x: 0, y: 0, en: z.en, boy: z.boy }; if (g?.silindi) oc.putImageData(v, 0, 0);
  // Resmin dolu bölgesi alana sığdırılır, karakter yere basar
  const olcek = Math.min(900 / k.boy, 730 / k.en), kx = YEREL / 2 - (k.x + k.en / 2) * olcek, ky = AYAK - (k.y + k.boy) * olcek, alana = (n: Nokta): Nokta => [n[0] * z.en * olcek + kx, n[1] * z.boy * olcek + ky], resme = (n: Nokta): Nokta => [(n[0] - kx) / olcek / z.en, (n[1] - ky) / olcek / z.boy];
  const [asil, gc] = tuval(YEREL); gc.imageSmoothingQuality = 'high'; gc.drawImage(o, kx, ky, z.en * olcek, z.boy * olcek); const ham = { data: gc.getImageData(0, 0, YEREL, YEREL).data, en: YEREL, boy: YEREL };
  const cizimler = new Map<string, HTMLCanvasElement>(), [bos] = tuval(2), parca = (id: string, parent: string | null, t: HTMLCanvasElement, p: Vec2, pivot: Vec2 = p): PartManifest => { cizimler.set(`${id}.png`, t); return { id, parent, src: `${id}.png`, pivot, position: p }; };
  const ay = z.agiz ? alana([z.agiz.x, z.agiz.y]) : ([0, 0] as Nokta), agiz = z.agiz ? agizKur(ham, ay[0], ay[1], Math.max(14, z.agiz.en * z.en * olcek)) : null, agizY = z.agiz ? ay[1] : agizTahmin(ham, AYAK - k.boy * olcek, k.boy * olcek), iskelet = iskeletBul(ham, agizY);
  /* yarım boy çizim: dolu bölge resmin alt kenarında geniş bir kesikle biter */ let kesikEn = 0; if (k.y + k.boy >= z.boy - 1) for (let x = k.x; x < k.x + k.en; x++) if (v.data[((z.boy - 2) * z.en + x) * 4 + 3]! > 40) kesikEn++; const parts = [parca('body', null, asil, [0, 0]), parca('head', 'body', bos, [0, 0]), ...['mouth', 'browR', 'browL'].map((id) => parca(id, 'head', bos, [0, 0])), ...['R', 'L'].flatMap((s) => [parca(`upperArm${s}`, 'body', bos, [0, 0]), parca(`forearm${s}`, `upperArm${s}`, bos, [0, 0])])];
  const acik = await createRig({ version: 1, parts }, async (a) => cizimler.get(a)!), oyuncu: Oyuncu = { acik, kapali: null, iskelet, beden: KOLSUZ, ...(kesikEn > 0.3 * k.en && { kesik: true }), ...(z.agiz && { yuzX: ay[0] }), yuz: agizY - k.boy * olcek * 0.06, ...(agiz && { ustune: (c, p) => agiz(c, p.mouth) }) }, yogunluk = yogunlukBul(Math.max(k.en, k.boy), olcek);
  if (yogunluk > 1) oyuncu.keskin = keskinKur(o, z, olcek, [kx, ky], acik, agiz, yogunluk);
  return { oyuncu, alana, resme, agizBul: (n) => agizBul(ham, n[0], n[1]), kutu: { x: YEREL / 2 - (k.en * olcek) / 2, y: AYAK - k.boy * olcek, en: k.en * olcek, boy: k.boy * olcek }, resim: asil, ustunde: ([x, y], yakin = 0) => { for (let j = -yakin; j <= yakin; j += 4) for (let i = -yakin; i <= yakin; i += 4) { const X = Math.round(x + i), Y = Math.round(y + j); if (X >= 0 && Y >= 0 && X < YEREL && Y < YEREL && ham.data[(Y * YEREL + X) * 4 + 3]! > 40) return true; } return false; } };
}
