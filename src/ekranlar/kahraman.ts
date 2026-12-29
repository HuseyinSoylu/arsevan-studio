/** 1. ekran: hazır karakterlerden biri veya kullanıcının kendi karakteri. İlk kez gelen kişi önce iki yoldan birini seçer. */
import { api, type KarakterOzeti } from '../api.ts';
import { alan, dugme, h, kartlar } from '../dom.ts';
import { ArsHata } from '../hatalar.ts';
import { pngAc, resimHazirla, yuzResmi } from '../ice-al/png.ts';
import { kahramanBul, KAHRAMANLAR } from '../kahramanlar.ts';
import { NE_LAZIM } from '../neLazim.ts';
import { ornekAc } from '../ornek.ts';
import { type Cizim, PARCA_SIRASI, SINIR } from '../ortak.ts';
import { agizsiz, kendiAcik, kendiAc, kendiAyarla, kendiKahramanim } from './kendi.ts';
import { ikiYolEkrani, ikiYolMu, yardimciEkrani, yardimciMi, yolaDon } from './ikiYol.ts';
import { type Baglam, duyuru, geriSatiri, hataKutusu, type Panel } from './ortak.ts';
import { pencere } from './pencere.ts';

type Oku = (dosya: string) => Promise<Blob>;
/** Parçalı çizim: ağız dışındaki katmanlar üst üste konur. */
export async function parcaliResim({ katmanlar }: Extract<Cizim, { tur: 'katman' }>, oku: Oku): Promise<HTMLCanvasElement> {
  const l = katmanlar.filter((k) => k.parca !== 'mouth').sort((a, b) => PARCA_SIRASI.indexOf(a.parca) - PARCA_SIRASI.indexOf(b.parca)), t = document.createElement('canvas'); t.width = l[0]!.en; t.height = l[0]!.boy; const c = t.getContext('2d')!; for (const k of l) c.drawImage((await pngAc(await oku(k.dosya))).resim, 0, 0); return t;
}
/** Hazır kahramanların kart resimleri. Kağıtlar beklenmeden görünür; resmi olmayanın kartı boş kalır, yine seçilir. */
const KARTLAR = new Map(Object.entries(import.meta.glob<string>('../../kahramanlar/*/kart.{png,webp}', { query: '?url', import: 'default', eager: true })).map(([yol, adres]) => [yol.split('/').at(-2)!, adres]));
const hazirlar = new Map<string, HTMLCanvasElement>();
/** Kahramanın küçük resmi: yüzü ve omuzları. oku: kullanıcının resmini taslaktan getirir. Bir kez hazırlanan resim saklanır, ekran tazelenince kart boş görünmez. */
export function kahramanResmi(c: Cizim | null, oku: Oku): HTMLElement {
  const yer = h('span', { sinif: 'resim' }); if (!c) { yer.classList.add('arti'); return yer; }
  if (c.tur === 'hazir') { const adres = KARTLAR.get(kahramanBul(c.kim).kim); if (adres) yer.append(h('img', { src: adres, alt: '' })); return yer; }
  const koy = (x: HTMLCanvasElement) => { const k = h('canvas', { width: x.width, height: x.height, 'aria-hidden': 'true' }); k.getContext('2d')!.drawImage(x, 0, 0); yer.replaceChildren(k); }, iz = c.tur === 'tek' ? JSON.stringify([c.dosya, c.agiz]) : JSON.stringify(c), eski = hazirlar.get(iz); if (eski) { koy(eski); return yer; }
  const is = kucukResim(c, oku);
  is?.then((x) => { if (hazirlar.size > 60) hazirlar.clear(); hazirlar.set(iz, x); koy(x); }, () => yer.classList.add('arti')); return yer;
}
/** Çizimden yüz ve omuz resmi çıkarır; hazır kahramanda ve boş sette yoktur. */
function kucukResim(c: Cizim, oku: Oku): Promise<HTMLCanvasElement> | null {
  const kapali = c.tur === 'set' ? c.resimler.find((r) => r.tur === 'kapali')?.dosya : c.tur === 'kukla' ? c.dosyalar['boy-yan.png'] : undefined;
  return c.tur === 'tek' ? oku(c.dosya).then(pngAc).then((x) => yuzResmi(x.resim, c.agiz)) : c.tur === 'katman' ? parcaliResim(c, oku).then(async (t) => { const agiz = c.katmanlar.find((k) => k.parca === 'mouth'); return yuzResmi(await createImageBitmap(t), agiz ? { x: agiz.x, y: agiz.y, en: 0.1 } : null); }) : kapali ? /* setin zemini dosyada durur, kartta silinir */ oku(kapali).then((x) => resimHazirla(x, 1024, true)).then((x) => createImageBitmap(x.blob)).then((r) => yuzResmi(r, null)) : null;
}
/** Kişinin kendi karakterleri, son değişen önde; hazır karakterlerin kartı zaten burada durur. Kartı olanların sayısı bellidir, öbürleri "Karakterim"dedir. */
let kisiler: KarakterOzeti[] = []; const KISI_KARTI = 2, izi = (l: readonly KarakterOzeti[]) => JSON.stringify(l.map((k) => [k.id, k.ad, k.cizim]));
/** Listeyi tazeler; değiştiyse açık ilk ekranı yeniden çizer. */
export function kisileriAl(b: Baglam): void { api.karakterler().then((hepsi) => { const l = hepsi.filter((k) => k.cizim.tur !== 'hazir'), eski = izi(kisiler); kisiler = l; if (izi(l) !== eski && b.ekran === 0 && !kendiAcik()) b.tazele(); }, () => undefined /* liste gelmezse hazır kahramanlar yeter */); }
/** Kişinin karakterinin küçük resmi. Çizimin arkası silinirken sayfa takılmasın diye önce canlı karakter beklenir; çıkan resim tarayıcıda saklanır, sonraki açılışta hemen görünür. */
const kisiResimleri = new Map<string, Promise<string>>();
function kisiResmi(b: Baglam, k: KarakterOzeti): HTMLElement {
  const yer = h('span', { sinif: 'resim' }), anahtar = `arsevan-kart-${k.id}`, bas = `${k.guncel}|`, sakli = localStorage.getItem(anahtar) ?? '', koy = (src: string) => { yer.replaceChildren(h('img', { src, alt: '' })); }; if (sakli.startsWith(bas)) { koy(sakli.slice(bas.length)); return yer; }
  let is = kisiResimleri.get(bas + k.id); if (!is) { is = b.d.kurulus.then(() => kucukResim(k.cizim, (x) => api.karakterDosya(k.id, x))).then((x) => { if (!x) return ''; const t = document.createElement('canvas'), en = Math.min(300, x.width); t.width = en; t.height = Math.round((x.height * en) / x.width); const c = t.getContext('2d')!; c.imageSmoothingQuality = 'high'; c.drawImage(x, 0, 0, t.width, t.height); const src = t.toDataURL('image/webp', 0.9); try { localStorage.setItem(anahtar, bas + src); } catch { /* yer kalmadıysa resim her açılışta yeniden hazırlanır */ } return src; }); kisiResimleri.set(bas + k.id, is); }
  is.then((src) => { if (src) koy(src); }, () => undefined /* resmi açılmayan karakter adıyla seçilir */); return yer;
}
/** Kişinin karakterini açık videoya koyar; video daha kaydedilmediyse karakterin kendi yolu yeni bir video açar. */
async function kisiyiKoy(b: Baglam, id: string) {
  const { d } = b; b.o.dur(); await d.hemenKaydet(); if (!d.proje.id) { await b.ac(await api.karakterVideo(id), 0); return; } const x = await api.karakterKoy(id, d.proje.id), bitti = d.cizimKoy(x.cizim, x.ad); d.degistir((p) => { p.karakter.ayar = x.ayar; p.karakter.klasor = x.klasor; }); b.tazele(); await bitti; b.tazele();
}
let ffmpeg = true;
export function kahramanEkrani(b: Baglam): Panel {
  const neLazim = dugme('Neye ihtiyacım var?', () => pencere('Neye ihtiyacım var?', () => NE_LAZIM.map(([soru, cevap]) => h('div', {}, h('h3', {}, soru), h('p', {}, cevap)))), 'sade'), izle = () => void ornekIzle(b, () => b.ekran);
  if (yardimciMi(b)) return yardimciEkrani(b, kisiler.length > 0);
  if (ikiYolMu(b)) { const yer = (ornekYeri = duyuru()); if (ornekAciliyor) yer.yaz(ORNEK_SOZU); return ikiYolEkrani(b, { izle, bilgi: yer.yer }, neLazim, kisiler.length > 0); }
  if (kendiAcik()) { const { cizim } = b.d.proje; if (cizim.tur === 'tek') kahramanResmi(cizim, (x) => b.d.dosyaOku(x)); return kendiKahramanim(b); }   // kart, ayar bitince hazır olsun
  const { d, o } = b, bilgi = (ornekYeri = duyuru()), c = d.proje.cizim, hazirMi = c.tur === 'hazir', secili = hazirMi ? kahramanBul(c.kim).kim : null, kendiCizim = hazirMi ? d.proje.kendi?.cizim ?? null : c, oku = (x: string) => d.dosyaOku(x);
  if (ornekAciliyor) bilgi.yaz(ORNEK_SOZU);
  const isim = alan('Karakterinin adı', { deger: d.proje.karakter.ad, enCok: SINIR.ad, degisti: (v) => d.degistir((p) => { p.karakter.ad = v; }) });
  // Kullanıcı hazır kahramana kendi bulduğu adı verdiyse o ad kalır; kendi kahramanının adı ise onunla birlikte saklanır
  const sec = (kim: string) => { o.dur(); const { ad } = d.proje.karakter, kendiAdi = hazirMi && ad.trim() && !KAHRAMANLAR.some((k) => k.ad === ad); void d.cizimKoy({ tur: 'hazir', kim }, kendiAdi ? ad : kahramanBul(kim).ad); b.tazele(); };
  const kendi = h('button', { type: 'button', sinif: 'kart kendi', 'aria-pressed': secili ? undefined : 'true', onclick: () => { o.dur(); if (hazirMi && kendiCizim) { void d.cizimKoy(kendiCizim, d.proje.kendi!.ad).then(b.tazele); return; } if ((c.tur === 'set' || c.tur === 'kukla') && !d.cizimHatasi) return; if (hazirMi) kendiAc(); else kendiAyarla(b); b.tazele(); } }, kahramanResmi(kendiCizim, oku), h('span', {}, 'Kendi karakterim'));
  const kisi = kisiler.filter((k) => JSON.stringify(k.cizim) !== JSON.stringify(kendiCizim)).slice(0, KISI_KARTI).map((k) => h('button', { type: 'button', sinif: 'kart kisi', onclick: () => void kisiyiKoy(b, k.id).catch(bilgi.hata) }, kisiResmi(b, k), h('span', {}, k.ad)));
  kisileriAl(b); api.durum().then((y) => { if (y.ffmpeg !== ffmpeg) { ffmpeg = y.ffmpeg; b.tazele(); } }, () => undefined);
  return {
    govde: [h('p', {}, 'Bir karakter seç, konuş, videon hazır olsun.'), b.devam, bilgi.yer, geriSatiri(b), !ffmpeg && hataKutusu(new ArsHata('ARS-102')), d.cizimHatasi && hataKutusu(d.cizimHatasi), kartlar('Karakter', KAHRAMANLAR.map(({ kim, ad }) => ({ deger: kim, ad, resim: kahramanResmi({ tur: 'hazir', kim }, oku) })), secili, sec, kendiCizim ? [] : [kendi], kendiCizim ? [kendi, ...kisi] : kisi), h('div', { sinif: 'adSatiri' }, isim, !hazirMi && c.tur !== 'set' && c.tur !== 'kukla' && dugme('Resmi ve ağzı ayarla', () => { kendiAyarla(b); b.tazele(); }, 'sade'))], geri: () => { o.dur(); yolaDon(); b.tazele(); },
    ana: dugme('Devam', () => { if (!agizsiz(c)) { b.git(1); return; } o.dur(); kendiAyarla(b); b.tazele(); }, 'ana'),
  };
}
/** Örnek hikâyeyi telefonda oynatır; taslağa hiçbir şey yazmaz. İlk açılışı birkaç saniye sürer. Bu sırada ekran yeniden çizilebilir, durum yazısı o anki yerine yazılır.
 *  Kişi bu arada başka ekrana geçtiyse, kahramanı değiştirdiyse veya "Karakterim"i açtıysa örnek başlamaz. */
const ORNEK_SOZU = 'Örnek hazırlanıyor.';
let ornekAciliyor = false, ornekYeri: ReturnType<typeof duyuru> | null = null;
async function ornekIzle({ d, o, ekran }: Baglam, simdi: () => number) {
  if (ornekAciliyor) return; const { cizim } = d.proje; ornekAciliyor = true; ornekYeri?.yaz(ORNEK_SOZU);
  try { const { proje, sahneler, oyuncu, oku } = await ornekAc(); if (simdi() === ekran && d.proje.cizim === cizim && !document.querySelector('.sayfa:not([hidden])')) await o.film(sahneler, proje, oyuncu, proje.kurgu, null, oku); ornekYeri?.yaz(null); } catch (h) { ornekYeri?.hata(h); } finally { ornekAciliyor = false; }
}
