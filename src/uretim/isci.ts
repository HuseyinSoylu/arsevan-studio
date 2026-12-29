/** Filmin istenen karelerini sayfadan ayrı çizer, sırası gelince sıkıştırmadan sunucuya yollar. Sekme gizlenince de aynı hızda sürer. */
import { islemcideCiz } from './ortam.ts';
import { mekanlariAc } from '../cizim/index.ts';
import { type OzelSahne, ozelAc } from '../kurgu/ozel.ts';
import { BOY, EN, type Proje } from '../ortak.ts';
import type { Oyuncu } from '../rig/index.ts';
import { Cizer } from '../sahne/ciz.ts';
import { type Film, filmCiz, filmHazirla } from '../sahne/film.ts';
import { i420Yaz, type Olcek, type Olcu, olcuKur } from './kare.ts';
import { oyuncuAc } from './oyuncuAc.ts';
import { type YaziTipi, yaziTipleriniAc } from './yaziTipi.ts';

/** islemcide: ekran kartı kullanılmaz. dosyalar: taslağın dosyalarının adresi. ozeller: filmdeki özel sahnelerin adları; işlev kopyalanamaz, işçi dosyayı kendisi açar. goster: paketin ilk karesi ekrana da istenir. yolla: ilk karesi verilen hazır paketin sırası geldi. */
export type Istek = { tur: 'kur'; olcek: Olcek; film: Film; proje: Proje; dosyalar: string; islemcide: boolean; yazilar: YaziTipi[]; ozeller: string[] } | { tur: 'ciz'; ilk: number; adet: number; goster: boolean } | { tur: 'yolla'; ilk: number; adres: string; basliklar: Record<string, string> };
export type Yanit = { tur: 'paket'; ilk: number; resim: ImageBitmap | null; /** çizerken duran özel sahneler ve nedenleri */ bozuk: [ad: string, neden: string][] } | /** durum: sunucunun yanıtı; ulaşılamadıysa 0 */ { tur: 'gitti'; ilk: number; durum: number; govde: string } | { tur: 'hata'; ileti: string };

const yaz = (y: Yanit, devret: Transferable[] = []) => (postMessage as (y: Yanit, d: Transferable[]) => void)(y, devret);
/** Kareyi okur ve verilen yere I420 yazar. Dönen iş, okuma bitince biter; bu sırada sıradaki kare çizilebilir. */
type Oku = (yer: Uint8Array, bas: number) => Promise<void>;
interface Is { olcu: Olcu; film: Film; proje: Proje; oyuncu: Oyuncu; cizer: Cizer; c: CanvasRenderingContext2D; oku: Oku; ozeller: OzelSahne[] }
let is: Is | null = null;
/** Çizilmiş, sırasını bekleyen paketler. */
const hazir = new Map<number, Uint8Array<ArrayBuffer>>();

/** İşlemcideki tuval şerit şerit okunur: her karede 8 MB'lık yeni bellek açılmaz. */
const SERIT = 64;
const seritle = (c: CanvasRenderingContext2D, { en, boy }: Olcu): Oku => async (yer, bas) => { for (let y = 0; y < boy; y += SERIT) i420Yaz(c.getImageData(0, y, en, Math.min(SERIT, boy - y)).data, en, boy, yer, bas, y); };
/** Ekran kartındaki kare beklemeden kopyalanır. Kartın bağlantısı koparsa tuvaller boşalır; o an iş bırakılır, video yarım resimle bitmez. */
function karttan(c: CanvasRenderingContext2D, tuval: HTMLCanvasElement, { en, boy }: Olcu): Oku {
  let koptu = false; tuval.addEventListener('contextlost', () => { koptu = true; }); const yerler: Uint8ClampedArray<ArrayBuffer>[] = [];
  return async (yer, bas) => {
    const k = new VideoFrame(tuval, { timestamp: 0 }), p = yerler.pop() ?? new Uint8ClampedArray(en * boy * 4); try { const [d] = await k.copyTo(p, { format: 'RGBX' } as VideoFrameCopyToOptions); if (d?.stride !== en * 4 || k.visibleRect?.height !== boy) throw new Error('Karenin biçimi beklenen gibi değil.'); } finally { k.close(); }
    if (koptu || c.isContextLost()) throw new Error('Ekran kartının bağlantısı koptu.'); i420Yaz(p, en, boy, yer, bas); yerler.push(p);
  };
}
async function kur(i: Extract<Istek, { tur: 'kur' }>): Promise<void> {
  islemcideCiz(i.islemcide); const olcu = olcuKur(i.olcek), tuval = document.createElement('canvas'); tuval.width = olcu.en; tuval.height = olcu.boy; const c = tuval.getContext('2d')!; c.scale(olcu.olcek, olcu.olcek);
  const dosya = async (ad: string) => { const y = await fetch(i.dosyalar + ad); if (!y.ok) throw new Error(`${ad} okunamadı.`); return y.blob(); }, [{ oyuncu }, ozeller] = await Promise.all([oyuncuAc(i.proje.cizim, dosya), Promise.all(i.ozeller.map(ozelAc)), mekanlariAc(), yaziTipleriniAc(i.yazilar)]);
  const l = new Map(ozeller.map((x) => [x.ad, x])); is = { olcu, film: await filmHazirla({ ...i.film, sahneler: i.film.sahneler.map((x) => ({ ...x, ozeller: l })) }, i.proje, dosya), ozeller, proje: i.proje, oyuncu, cizer: new Cizer(), c, oku: i.islemcide ? seritle(c, olcu) : karttan(c, tuval, olcu) };
}
async function ciz({ ilk, adet, goster }: Extract<Istek, { tur: 'ciz' }>): Promise<void> {
  if (!is) throw new Error('Film gelmedi.'); const { olcu, film, proje, oyuncu, cizer, c, oku } = is, kareler = new Uint8Array(adet * olcu.bayt); let resim: ImageBitmap | null = null, onceki = Promise.resolve();
  for (let k = 0; k < adet; k++) { filmCiz(c, cizer, film, ilk + k, proje, oyuncu); const bu = oku(kareler, k * olcu.bayt); bu.catch(() => undefined); if (!k && goster) resim = await createImageBitmap(c.canvas, { resizeWidth: EN, resizeHeight: BOY }); await onceki; onceki = bu; }
  await onceki; hazir.set(ilk, kareler); yaz({ tur: 'paket', ilk, resim, bozuk: is.ozeller.flatMap((x) => (x.hata ? [[x.ad, x.hata] as [string, string]] : [])) }, resim ? [resim] : []);
}
/**
 * Paket buradan gider: Blob, dizi olarak yollamaktan hızlıdır. Blob'un belleğini tarayıcı ancak çöp toplayınca bırakır.
 * Her pakette yeni yer açmak çöp toplamayı sıklaştırır; yer yeniden kullanılsaydı giden kareler iş sonuna kadar bellekte birikirdi.
 */
async function yolla({ ilk, adres, basliklar }: Extract<Istek, { tur: 'yolla' }>): Promise<void> {
  const k = hazir.get(ilk)!; hazir.delete(ilk); const b = new Blob([k]); let durum = 0, govde = '';
  try { const y = await fetch(adres, { method: 'POST', headers: basliklar, body: b }); durum = y.status; govde = await y.text(); } catch { /* sunucuya ulaşılamadı */ } yaz({ tur: 'gitti', ilk, durum, govde });
}
let sira = Promise.resolve(); onmessage = ({ data }: MessageEvent<Istek>) => { if (data.tur === 'yolla') { void yolla(data); return; } sira = sira.then(() => (data.tur === 'kur' ? kur(data) : ciz(data))).catch((h: unknown) => yaz({ tur: 'hata', ileti: h instanceof Error ? h.message : String(h) })); };
