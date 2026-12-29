/** Özel sahne: "sahneler" klasöründeki tek dosya. Bir cümle boyunca görselin yerine çizilir. Yalnız tuvali, zamanı ve cümlenin kelimelerini alır; aynı an hep aynı kareyi verir. */
import { Kalem, RENK } from '../cizim/paket/index.ts';
import { BOY, EN, nesne } from '../ortak.ts';
import { ara, kis, rasgele, yumusak } from '../sahne/zaman.ts';
import { YAZI_TIPI } from './altyazi.ts';

type Ctx = CanvasRenderingContext2D;
export interface YaziSecenegi { renk?: string; kontur?: string; /** en çok bu genişlik; uzun yazı küçülür */ en?: number; hiza?: 'left' | 'center' | 'right' }
export interface SahneBilgisi {
  /** sahne başlayalı geçen süre ve sahnenin süresi, saniye */ t: number; sure: number; en: number; boy: number;
  /** karakterin ve altyazının girmediği alan */ serbest: { x: number; y: number; en: number; boy: number };
  /** ekranı kaplayan sahnede karakterin durduğu alt köşe; yanında duran sahnede boştur */ karakter: 'sol' | 'sag' | '';
  /** ekranı kaplayan sahnede altyazının durduğu şerit; altyazı yoksa null */ altyazi: { ust: number; alt: number } | null;
  /** söylenen kelimeler, sahnenin zamanıyla (saniye) */ kelimeler: { kelime: string; bas: number; son: number }[];
  ayar: Record<string, unknown>; kalem: typeof Kalem; renk: typeof RENK; yazi: (metin: unknown, x: number, y: number, boy: number, s?: YaziSecenegi) => void;
  kis: typeof kis; ara: typeof ara; yumusak: typeof yumusak; rasgele: typeof rasgele;
}
export interface OzelSahne { ad: string; ayarlar: Record<string, unknown>; ciz: (c: Ctx, b: SahneBilgisi) => void; /** çizerken çıkan ilk hata */ hata: string }
export const SAHNE_ADI = /^[a-z0-9-]{1,40}$/;

/** Dosyayı yeniden okur; ajan sahneyi değiştirince sonraki açılışta yenisi gelir. */
export async function ozelAc(ad: string): Promise<OzelSahne> {
  const adres = `/api/sahne/${ad}.js?v=${Date.now()}`, m = (await import(/* @vite-ignore */ adres)) as { ciz?: unknown; ayarlar?: unknown }; if (typeof m.ciz !== 'function') throw new Error(`sahneler/${ad}.js dosyasında "export function ciz" yok.`); return { ad, ayarlar: nesne(m.ayarlar), ciz: m.ciz as OzelSahne['ciz'], hata: '' };
}
/** Cümlenin yazılı ayarı sahnenin kendi ayarının üstüne gelir. */
export const ayarOku = (o: OzelSahne, ayar: string): Record<string, unknown> => { let a: unknown; try { a = JSON.parse(ayar || '{}'); } catch { a = {}; } return { ...o.ayarlar, ...nesne(a) }; };

const OLCU = { tam: { en: EN, boy: BOY, serbest: { x: 50, y: 110, en: 620, boy: 560 } }, yan: { en: 860, boy: 780, serbest: { x: 40, y: 40, en: 780, boy: 700 } } } as const;
const tuvaller = new Map<keyof typeof OLCU, HTMLCanvasElement>();
/** Sahnenin çizildiği tuval. Oranı yalnız yerleşime bağlıdır; bütün ekranı kaplayan sahne videonun ölçüsünde çizilir. */
export function ozelTuval(yer: keyof typeof OLCU): HTMLCanvasElement { let t = tuvaller.get(yer); if (!t) { t = document.createElement('canvas'); t.width = OLCU[yer].en; t.height = OLCU[yer].boy; tuvaller.set(yer, t); } return t; }
function yaziYaz(c: Ctx, metin: unknown, x: number, y: number, boy: number, s: YaziSecenegi = {}) {
  const m = String(metin ?? ''); if (!m) return; c.save(); c.font = `800 ${boy}px ${YAZI_TIPI}`; c.textAlign = s.hiza ?? 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.translate(x, y); const en = c.measureText(m).width; if (s.en && en > s.en) c.scale(s.en / en, s.en / en); if (s.kontur) { c.lineWidth = boy * 0.24; c.strokeStyle = s.kontur; c.strokeText(m, 0, 0); } c.fillStyle = s.renk ?? RENK.murekkep; c.fillText(m, 0, 0); c.restore();
}
/** Bir anın karesini çizer. Sahnenin hatası videoyu durdurmaz; hata saklanır, yazan kişiye söylenir. ms: sahne başlayalı. olcek: videonun 720x1280 birime göre büyütmesi; sahne dosyası bunu görmez. */
export function ozelCiz(o: OzelSahne, yer: keyof typeof OLCU, ayar: Record<string, unknown>, ms: number, sureMs: number, kelimeler: SahneBilgisi['kelimeler'], karakter: SahneBilgisi['karakter'] = '', altyazi: SahneBilgisi['altyazi'] = null, olcek = 1): HTMLCanvasElement {
  const t = ozelTuval(yer), c = t.getContext('2d')!, { en, boy, serbest } = OLCU[yer], z = yer === 'tam' ? Math.max(1, olcek) : 1, W = Math.round(en * z); if (t.width !== W) { t.width = W; t.height = Math.round(boy * z); } c.reset(); c.scale(z, z); c.fillStyle = '#f3dfc0'; c.fillRect(0, 0, en, boy);
  try { c.save(); o.ciz(c, { t: Math.max(0, ms) / 1000, sure: sureMs / 1000, en, boy, serbest: { ...serbest }, karakter, altyazi, kelimeler, ayar, kalem: Kalem, renk: RENK, yazi: (m, x, y, b, s) => yaziYaz(c, m, x, y, b, s), kis, ara, yumusak, rasgele }); } catch (h) { if (!o.hata) { o.hata = (h as Error).message; console.error(`sahneler/${o.ad}.js: ${o.hata}`); } } return t;
}
