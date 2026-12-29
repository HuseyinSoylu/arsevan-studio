/** Çekimlerin resimlerini açar: set ile konuşan sahnelerin ağız yamaları, sahneler, arka resimler. Dosya bir kez açılır; önizleme, kare ve video aynı sonucu kullanır. */
import type { Kutu } from '../kurgu/altyazi.ts';
import { pngAc } from '../ice-al/png.ts';
import type { Cizim } from '../ortak.ts';
import { arkaBul } from './plan.ts';
import { type HazirPoz, type HazirSahne, type Resim, type SetGirdisi, setKurSahne, yamaKoy } from './set.ts';
import type { SetIstegi, SetYaniti } from './setIsci.ts';
import { type CekimPlani, SEKILLER, type Sekil, type SetResmi } from './tur.ts';

export type Oku = (ad: string) => Promise<Blob>;
export type Sorun = { ad: string; neden: string };
/** tam: ağız zemine taşıyor, resim karakterin bu ağızla bütün hâlidir ve ana resmin yerine çizilir. */
export interface Yamali { resim: CanvasImageSource; x: number; y: number; tam?: boolean }
export interface YamaliResim { resim: CanvasImageSource; en: number; boy: number; yamalar: Partial<Record<Sekil, Yamali>>; /** iki gözün kapalı hâli; çizilmediyse veya bu poza oturmadıysa boş */ goz?: Yamali | null; /** aynı sahnenin ikinci çizimi: yalnız değişen yeri başkadır. yer: değişen yerin kutusu */ ikinci?: { resim: YamaliResim; yer: Kutu } | null; /** bütün ağızları kapsayan kutu; ağız çizilmediyse boş */ agiz: Kutu | null; /** Başın kapalı resme göre yeri: bu resimdeki nokta = kapalıdaki nokta * oran + (dx, dy) */ kay: readonly [dx: number, dy: number, oran: number] }
export interface KarakterSeti { en: number; boy: number; /** 'kapali' ve pozlar */ pozlar: Map<string, YamaliResim>; /** kapalı resimde: başın tepesi, ağzın ortası, dolu yerin kutusu */ tepe: number; agiz: readonly [number, number]; kutu: Kutu; /** pozdaki el ve kol yerleri */ eller: Map<string, Kutu[]>; /** alt ve yan kenarda kesilmeden biten resim */ sorunlar: Sorun[] }
export interface CekimHazir { set: KarakterSeti | null; /** çekimin sırasıyla */ sahneler: Map<number, YamaliResim>; arkalar: Map<number, YamaliResim>; sorunlar: Sorun[] }

const tuval = (en: number, boy: number) => { const t = document.createElement('canvas'); t.width = en; t.height = boy; return t; };
export const duzResim = (r: ImageBitmap | HTMLCanvasElement): YamaliResim => ({ resim: r, en: r.width, boy: r.height, yamalar: {}, agiz: null, kay: [0, 0, 1] });
function pikseller(r: ImageBitmap): Resim { const t = tuval(r.width, r.height), c = t.getContext('2d', { willReadFrequently: true })!; c.drawImage(r, 0, 0); return { en: r.width, boy: r.height, veri: c.getImageData(0, 0, r.width, r.height).data }; }
function tuvale(r: Resim): HTMLCanvasElement { const t = tuval(r.en, r.boy); t.getContext('2d')!.putImageData(new ImageData(r.veri as Uint8ClampedArray<ArrayBuffer>, r.en, r.boy), 0, 0); return t; }
const kutuYap = (a: HazirPoz['agiz']): Kutu | null => (a ? [a.x - a.en / 2, a.y - a.boy / 2, a.en, a.boy] : null);
const yamali = (p: HazirPoz, resim: CanvasImageSource = tuvale(p.resim)): YamaliResim => ({ resim, en: p.resim.en, boy: p.resim.boy, agiz: kutuYap(p.agiz), kay: [p.dx, p.dy, p.oran], goz: p.goz && { resim: tuvale(p.goz.resim), x: p.goz.x, y: p.goz.y }, yamalar: Object.fromEntries(p.yamalar.map((y) => [y.ad, y.maske ? { resim: tuvale(yamaKoy(p.resim, y)), x: 0, y: 0, tam: true } : { resim: tuvale(y.resim), x: y.x, y: y.y }])) });

let isci: Worker | null = null, sonNo = 0; const bekleyen = new Map<number, { al: (s: HazirSahne) => void; kir: (h: Error) => void }>();
/** Yama hesabı bir saniyeyi bulur. Sayfada ayrı işçide yapılır; video işçisi sayfayı zaten bekletmez, orada yerinde yapılır. Verilen resimler devredilir, sonra kullanılmaz. */
function hesapla(g: SetGirdisi): Promise<HazirSahne> {
  if (typeof window === 'undefined' || typeof Worker === 'undefined') return Promise.resolve(setKurSahne(g));
  if (!isci) { const w = new Worker(new URL('./setIsci.ts', import.meta.url), { type: 'module' }); isci = w; w.onmessage = ({ data }: MessageEvent<SetYaniti>) => { const b = bekleyen.get(data.no); bekleyen.delete(data.no); if ('set' in data) b?.al(data.set); else b?.kir(new Error(data.hata)); }; w.onerror = (e) => { e.preventDefault(); isci = null; w.terminate(); for (const b of bekleyen.values()) b.kir(new Error(`Çizim işçisi durdu: ${e.message}`)); bekleyen.clear(); }; }
  const w = isci; return new Promise((al, kir) => { const no = ++sonNo, i: SetIstegi = { no, ...g }; bekleyen.set(no, { al, kir }); w.postMessage(i, [g.kapali, ...g.cizimler.map((x) => x.resim), ...(g.ikinci ? [g.ikinci] : [])].map((r) => r.veri.buffer as ArrayBuffer)); });
}
/** El ve kol: ağzın çevresindeki ten renginin baştan uzakta çok bulunduğu kareler. Altyazı bunlardan kaçar. */
function elBul({ en, boy, veri: d }: Resim, ten: readonly [number, number, number] | null, bas: Kutu): Kutu[] {
  if (!ten) return []; const G = 32, l: Kutu[] = []; for (let y = 0; y < boy; y += G) for (let x = 0; x < en; x += G) {
    if (x + G > bas[0] && x < bas[0] + bas[2] && y + G > bas[1] && y < bas[1] + bas[3]) continue; let n = 0, t = 0; for (let j = y; j < Math.min(boy, y + G); j += 4) for (let i = x; i < Math.min(en, x + G); i += 4) { const p = (j * en + i) * 4; t++; if (d[p + 3]! > 200 && Math.abs(d[p]! - ten[0]) + Math.abs(d[p + 1]! - ten[1]) + Math.abs(d[p + 2]! - ten[2]) < 54) n++; } if (n > t * 0.4) l.push([x, y, G, G]);
  } return l;
}
/** Ağız kutusunun yanlarındaki açık renklerin ortancası. */
function tenBul({ en, boy, veri: d }: Resim, a: Kutu): readonly [number, number, number] | null {
  const l: [number, number, number][] = []; for (let y = Math.max(0, a[1] - a[3] * 0.5); y < Math.min(boy, a[1] + a[3] * 1.2); y += 3) for (let x = Math.max(0, a[0] - a[2] * 0.6); x < Math.min(en, a[0] + a[2] * 1.6); x += 3) { const p = (Math.round(y) * en + Math.round(x)) * 4; if (d[p + 3]! > 250 && d[p]! + d[p + 1]! + d[p + 2]! > 330) l.push([d[p]!, d[p + 1]!, d[p + 2]!]); }
  const orta = (k: 0 | 1 | 2) => l.map((r) => r[k]).sort((p, q) => p - q)[l.length >> 1]!; return l.length > 40 ? [orta(0), orta(1), orta(2)] : null;
}
/** Yüz ifadesinin setteki adı; aynı adlı pozdan ayrılır. */
export const ifadeAdi = (ad: string) => `yuz-${ad}`;
/** Çizimlerden konuşan karakteri kurar. Açılamayan ve uymayan çizim listeden çıkar, nedeni sorunlara yazılır. */
export async function setKur(resimler: readonly (Pick<SetResmi, 'ad' | 'tur'> & { ac: () => Promise<ImageBitmap> })[]): Promise<KarakterSeti> {
  const sorunlar: Sorun[] = [], acik = await Promise.all(resimler.map((x) => (x.tur === 'ifade' ? { ...x, ad: ifadeAdi(x.ad) } : x)).map(async (x) => { try { return { ad: x.ad, tur: x.tur, resim: pikseller(await x.ac()) }; } catch (h) { if (x.tur === 'kapali') throw h; sorunlar.push({ ad: x.ad, neden: 'Dosya açılamadı.' }); return null; } })), kapali = acik.find((x) => x?.tur === 'kapali');
  if (!kapali) throw new Error('Sette kapalı ağızlı resim yok.'); const h = await hesapla({ kapali: kapali.resim, cizimler: acik.flatMap((x) => (x && x.tur !== 'kapali' ? [{ ad: x.ad, tur: x.tur, resim: x.resim }] : [])) }), ilk = h.pozlar[0]!, { dolu: k } = ilk;
  const agiz = ilk.agiz ? ([ilk.agiz.x, ilk.agiz.y] as const) : ([k.x + k.en / 2, k.y + Math.min(k.boy * 0.27, k.en * 0.42)] as const), H = agiz[1] - k.y, ten = tenBul(ilk.resim, kutuYap(ilk.agiz) ?? [agiz[0] - H * 0.3, agiz[1] - H * 0.2, H * 0.6, H * 0.4]);
  return { en: ilk.resim.en, boy: ilk.resim.boy, tepe: k.y, agiz, kutu: [k.x, k.y, k.en, k.boy], pozlar: new Map(h.pozlar.map((p) => [p.ad, yamali(p)])), eller: new Map(h.pozlar.map((p) => { const m = agiz[0] * p.oran + p.dx; return [p.ad, elBul(p.resim, ten, [m - H * 0.75, k.y - 40, H * 1.5, H * 1.6 + 40])]; })), sorunlar: [...sorunlar, ...h.sorunlar] };
}
const setler = new Map<string, Promise<KarakterSeti>>();
/** Son açılan iki set bellekte kalır. */
export function setSakla(iz: string, kur: () => Promise<KarakterSeti>): Promise<KarakterSeti> { let s = setler.get(iz); if (!s) { s = kur(); setler.set(iz, s); s.catch(() => setler.delete(iz)); for (const k of setler.keys()) if (setler.size > 2) setler.delete(k); } return s; }
/** Dosyanın içeriğinin izi. Aynı adla yeni resim konursa eski yamalar kullanılmaz. */
export const izi = async (l: readonly Blob[]) => (await Promise.all(l.map(async (b) => [...new Uint8Array(await crypto.subtle.digest('SHA-1', await b.arrayBuffer()))].map((x) => x.toString(16)).join('')))).join('/');
export async function setAc(c: Extract<Cizim, { tur: 'set' }>, oku: Oku): Promise<KarakterSeti> {
  const l = await Promise.all(c.resimler.map(async (x) => ({ ad: x.ad, tur: x.tur, dosya: await oku(x.dosya).catch((h: unknown) => { if (x.tur === 'kapali') throw h; return null; }) })));
  return setSakla(JSON.stringify([l.map((x) => [x.ad, x.tur]), await izi(l.map((x) => x.dosya ?? new Blob()))]), () => setKur(l.map((x) => ({ ad: x.ad, tur: x.tur, ac: async () => { if (!x.dosya) throw new Error('Dosya yok.'); return (await pngAc(x.dosya)).resim; } }))));
}

/** Konuşan sahnede ağız çizimleri aynı resmin başka hâlidir; yalnız ağızları alınır. İkinci çizimden yalnız hareket eden yer alınır. Son açılan sahneler bellekte kalır, önizleme her değişiklikte yeniden hesaplamaz. */
const sahneBellek = new Map<string, Promise<{ r: YamaliResim; sorunlar: Sorun[] }>>(), EN_COK_SAHNE = 16;
async function sahneAc(dosya: string, agizlar: Partial<Record<Sekil, string>>, ikinci: string, oku: Oku, sorunlar: Sorun[]): Promise<YamaliResim> {
  const ana = await oku(dosya), l = (await Promise.all([...SEKILLER, 'ikinci' as const].map(async (ad) => { const d = ad === 'ikinci' ? ikinci : agizlar[ad]; if (!d) return []; try { return [{ ad, dosya: d, blob: await oku(d) }]; } catch { sorunlar.push({ ad: d, neden: 'Dosya açılamadı.' }); return []; } }))).flat(); if (!l.length) return duzResim((await pngAc(ana)).resim);
  const iz = JSON.stringify([l.map((x) => x.ad), await izi([ana, ...l.map((x) => x.blob)])]); let s = sahneBellek.get(iz); sahneBellek.delete(iz); s ??= sahneKur(ana, l); sahneBellek.set(iz, s); s.catch(() => sahneBellek.delete(iz)); for (const k of sahneBellek.keys()) if (sahneBellek.size > EN_COK_SAHNE) sahneBellek.delete(k);
  const { r, sorunlar: x } = await s; sorunlar.push(...x.map((y) => ({ ad: l.find((z) => z.ad === y.ad)?.dosya ?? dosya, neden: y.neden }))); return r;
}
async function sahneKur(ana: Blob, l: readonly { ad: Sekil | 'ikinci'; blob: Blob }[]): Promise<{ r: YamaliResim; sorunlar: Sorun[] }> {
  const resim = (await pngAc(ana)).resim, sorunlar: Sorun[] = [], acik = (await Promise.all(l.map(async ({ ad, blob }) => { try { return [{ ad, resim: pikseller((await pngAc(blob)).resim) }]; } catch { sorunlar.push({ ad, neden: 'Dosya açılamadı.' }); return []; } }))).flat();
  if (!acik.length) return { r: duzResim(resim), sorunlar }; const h = await hesapla({ kapali: pikseller(resim), cizimler: acik.flatMap((x) => (x.ad === 'ikinci' ? [] : [{ ad: x.ad, tur: 'agiz' as const, resim: x.resim }])), ikinci: acik.find((x) => x.ad === 'ikinci')?.resim ?? null }), { ikinci } = h;
  return { r: { ...yamali(h.pozlar[0]!, resim), ikinci: ikinci && { resim: yamali(ikinci.poz), yer: [ikinci.yer.x, ikinci.yer.y, ikinci.yer.en, ikinci.yer.boy] } }, sorunlar: [...sorunlar, ...h.sorunlar] };
}
/** Arka resim hafifçe bulanıktır; öndeki karakter ayrılır. */
function bulanik(r: ImageBitmap | HTMLCanvasElement): YamaliResim { const t = tuval(r.width, r.height), c = t.getContext('2d')!, b = Math.max(1, r.height / 700); c.filter = `blur(${b}px)`; c.drawImage(r, -2 * b, -2 * b, r.width + 4 * b, r.height + 4 * b); return duzResim(t); }
/** yedek: arka resmi hiç seçilmemiş karakter çekiminin arkası. Açılamayan resim filmi durdurmaz; çekim karaktere döner ve nedeni sorunlara yazılır. */
export async function cekimHazirla(plan: CekimPlani, cizim: Cizim, oku: Oku, yedek: ImageBitmap | HTMLCanvasElement | null = null): Promise<CekimHazir> {
  const sorunlar: Sorun[] = [], set = cizim.tur === 'set' ? await setAc(cizim, oku) : null, sahneler = new Map<number, YamaliResim>(), arkalar = new Map<number, YamaliResim>(), acilan = new Map<string, Promise<YamaliResim | null>>(), birKez = (iz: string, ad: string, is: () => Promise<YamaliResim>) => { let s = acilan.get(iz); if (!s) acilan.set(iz, (s = is().catch((h: unknown) => { console.error(h); sorunlar.push({ ad, neden: 'Dosya açılamadı.' }); return null; }))); return s; };
  const arka = yedek && bulanik(yedek); await Promise.all(plan.cekimler.map(async (x, no) => {
    const { resim, agizlar } = x.ayar, ikinci = x.ayar.ikinci?.resim ?? ''; if (x.tur === 'sahne') { const r = await birKez(JSON.stringify([resim, agizlar, ikinci]), resim, () => sahneAc(resim, agizlar, ikinci, oku, sorunlar)); if (r) { sahneler.set(no, r); return; } }
    const ad = arkaBul(plan.cekimler, no), r = ad ? await birKez(ad, ad, async () => bulanik((await pngAc(await oku(ad))).resim)) : null; if (r ?? arka) arkalar.set(no, (r ?? arka)!);
  })); return { set, sahneler, arkalar, sorunlar: [...(set?.sorunlar ?? []), ...sorunlar] };
}
