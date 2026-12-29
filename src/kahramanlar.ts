/**
 * İlk ekrandaki hazır kahramanların listesi. kahramanlar/<ad>/ klasörüne konan her resim, kod değişmeden karta dönüşür.
 * Klasörün biçimi kahramanlar/README.md dosyasındadır; "Kendi kahramanım" yolunun taslağa yazdığı alanlarla aynıdır.
 */
import { ArsHata } from './hatalar.ts';
import { resimHazirla } from './ice-al/png.ts';
import { type KarakterSeti, setKur, setSakla } from './cekim/ac.ts';
import { SEKILLER, type SetResmi } from './cekim/tur.ts';
import { BOS_PARCA, manifestKur } from './ice-al/katman.ts';
import { saydamTuval } from './ice-al/png.ts';
import { tekOyuncu } from './ice-al/tekResim.ts';
import { type Agiz, cekimliMi, type Cizim, cizimCoz, KUKLA_GEREKLI, nesne, POZ_ADI, type Proje, type Sahne } from './ortak.ts';
import { kuklaKur, tamKukla } from './kukla/isciyle.ts';
import type { Kukla } from './kukla/tur.ts';
import { createRig, type Oyuncu } from './rig/index.ts';

export interface Kahraman { kim: string; ad: string; agiz: Agiz | null; kur: () => Promise<Oyuncu> }
const tarifler = import.meta.glob<unknown>('../kahramanlar/*/kahraman.json', { import: 'default', eager: true }), resimler = import.meta.glob<string>('../kahramanlar/*/resim.{png,jpg,webp}', { query: '?url', import: 'default', eager: true });
/** Set klasöründeki resmin işi, uzantısız adından. Boy, yürüyüş ve kukla parçaları ağız veya poz değildir; onlarda null döner. */
export function setTuru(ham: string): Pick<SetResmi, 'ad' | 'tur'> | null {
  const ifade = ham.startsWith('yuz-'), ad = ifade ? ham.slice(4) : ham; if (!POZ_ADI.test(ad) || /^(boy|yuru-\d+|parca-\d+)$/.test(ad)) return null;
  return { ad, tur: ifade ? 'ifade' : ad === 'kapali' || ad === 'goz' ? ad : (SEKILLER as readonly string[]).includes(ad) ? 'agiz' : 'poz' };
}
/** kahramanlar/<ad>/set klasöründeki çizimler. Dosyanın adı ağzın veya pozun adıdır; kapali her zaman vardır. */
const setler = new Map<string, (Pick<SetResmi, 'ad' | 'tur'> & { adres: string })[]>(); for (const [yol, adres] of Object.entries(import.meta.glob<string>('../kahramanlar/*/set/*.{png,jpg,webp}', { query: '?url', import: 'default', eager: true }))) { const p = yol.split('/'), kim = p[p.length - 3]!, x = setTuru(p.at(-1)!.replace(/\.[a-z]+$/, '')); if (!x) continue; const l = setler.get(kim) ?? []; l.push({ ...x, adres }); setler.set(kim, l); }
for (const [kim, l] of setler) if (!l.some((x) => x.tur === 'kapali')) { console.error(`kahramanlar/${kim}/set: kapali resmi eksik.`); setler.delete(kim); }
/** kahramanlar/<ad>/kukla klasöründeki kağıtların adresleri. Kağıt PNG veya WebP olur; kukla onu hep .png adıyla arar. */
const kuklalar = new Map<string, Map<string, string>>(); for (const [yol, adres] of Object.entries(import.meta.glob<string>('../kahramanlar/*/kukla/*.{png,webp}', { query: '?url', import: 'default', eager: true }))) { const p = yol.split('/'), kim = p[p.length - 3]!, l = kuklalar.get(kim) ?? new Map<string, string>(); l.set(p.at(-1)!.replace(/\.[a-z]+$/, '.png'), adres); kuklalar.set(kim, l); }
const kuklaKaydi = (kim: string) => `../kahramanlar/${kim}/kukla/kukla.json`, kuklaKayitlari = import.meta.glob<unknown>('../kahramanlar/*/kukla/kukla.json', { import: 'default', eager: true });
for (const [kim, l] of kuklalar) { const eksik = KUKLA_GEREKLI.filter((ad) => !(ad === 'kukla.json' ? kuklaKayitlari[kuklaKaydi(kim)] : l.has(ad))); if (eksik.length) { console.error(`kahramanlar/${kim}/kukla: ${eksik.join(', ')} eksik.`); kuklalar.delete(kim); } }
/** Çizim parça kağıtlarından mı kurulur? Kullanıcının kuklası veya kağıtları olan hazır kahraman. */
export const kuklaMi = (c: Cizim): boolean => c.tur === 'kukla' || (c.tur === 'hazir' && kuklalar.has(c.kim));
/** Çizimin setindeki pozların adları; karakterin seti yoksa boş döner. */
export const setPozlari = (c: Cizim): string[] | null => { const l = c.tur === 'set' ? c.resimler : kuklaMi(c) ? [] : c.tur === 'hazir' ? setler.get(c.kim) : null; return l ? l.filter((x) => x.tur === 'poz').map((x) => x.ad) : null; };
/** Video çekim çekim mi kurulur? Çekim listesi veya çizilmiş set varsa öyledir. Hazır kahramanda kişi cümleye kendi resmini koyduysa resmi gösteren yol kalır. */
export const cekimleKurulur = (p: Pick<Proje, 'cekimler' | 'cizim'>, sahneler: readonly Pick<Sahne, 'duzen'>[], pozlar = setPozlari(p.cizim)): boolean => cekimliMi(p) || (!!pozlar && !sahneler.some((s) => s.duzen.some((x) => x.resim || x.sahne)));
/** Setten kurulan karakter: iskeleti boştur, çizim kodu yalnız sete bakar. */
const bosIskelet = async (): Promise<Oyuncu> => ({ acik: await createRig(manifestKur([]), async (y) => { if (y !== BOS_PARCA) throw new Error(y); return saydamTuval(); }), kapali: null, yuz: 330 });
export const setOyuncu = async (set: KarakterSeti): Promise<Oyuncu> => ({ ...(await bosIskelet()), set });
/** Parça kağıtlarından kurulan karakter; onu sahne çizer (cekim/sahne-ciz.ts). */
export const kuklaOyuncu = async (kukla: Kukla): Promise<Oyuncu> => ({ ...(await bosIskelet()), yuz: 170, kukla });
const indir = async (adres: string): Promise<ImageBitmap> => { const y = await fetch(adres); if (!y.ok) throw new ArsHata('ARS-105'); return createImageBitmap(await y.blob()); };
/** İş bir kez yapılır; hata olursa sonraki istekte yeniden denenir. */
const birKez = <T>(is: () => Promise<T>) => { let s: Promise<T> | null = null; return () => (s ??= is().catch((h: unknown) => { s = null; throw h; })); };
/** Köşesi saydam olan resmin arkası önceden silinmiştir, olduğu gibi kullanılır. Öbürleri kullanıcının resmiyle aynı yoldan geçer. */
async function resimAc(adres: string): Promise<ImageBitmap> {
  const y = await fetch(adres); if (!y.ok) throw new ArsHata('ARS-105'); const b = await y.blob(), r = await createImageBitmap(b), t = document.createElement('canvas'); t.width = t.height = 1; const c = t.getContext('2d')!; c.drawImage(r, 0, 0, 1, 1, 0, 0, 1, 1); return c.getImageData(0, 0, 1, 1).data[3]! < 8 ? r : createImageBitmap((await resimHazirla(b, 1600, true)).blob);
}
const acilanKuklalar = new Map<string, () => Promise<Kukla | null>>();
/** Hazır kahramanın kuklası; kağıtları yoksa null. Bir kez kurulur. */
export const hazirKukla = async (kim: string): Promise<Kukla | null> => tamKukla(await ilkKukla(kim));
function ilkKukla(kim: string): Promise<Kukla | null> {
  const l = kuklalar.get(kim); if (!l) return Promise.resolve(null); let s = acilanKuklalar.get(kim);
  if (!s) acilanKuklalar.set(kim, (s = birKez(() => kuklaKur(async (ad) => { if (ad === 'kukla.json') { const k = kuklaKayitlari[kuklaKaydi(kim)]; return k ? new Blob([JSON.stringify(k)]) : null; } const a = l.get(ad); if (!a) return null; const y = await fetch(a); if (!y.ok) throw new ArsHata('ARS-105'); return y.blob(); })))); return s();
}
function klasorden([yol, ham]: [string, unknown]): (Kahraman & { sira: number })[] {
  const klasor = yol.slice(0, yol.lastIndexOf('/')), kim = klasor.slice(klasor.lastIndexOf('/') + 1), adres = ['png', 'jpg', 'webp'].map((u) => resimler[`${klasor}/resim.${u}`]).find(Boolean), { ad, sira } = nesne(ham); if ((!adres && !setler.has(kim) && !kuklalar.has(kim)) || typeof ad !== 'string' || !ad.trim()) { console.error(`kahramanlar/${kim}: resim veya ad eksik.`); return []; }
  if (kuklalar.has(kim)) return [{ kim, ad, sira: typeof sira === 'number' ? sira : 99, agiz: null, kur: birKez(async () => { const kukla = await ilkKukla(kim); if (!kukla) throw new Error(`kahramanlar/${kim}: kukla kurulamadı.`); return kuklaOyuncu(kukla); }) }];
  const cizimler = setler.get(kim); if (cizimler) { const set = () => setSakla(`hazir/${kim}`, () => setKur(cizimler.map((x) => ({ ad: x.ad, tur: x.tur, ac: () => indir(x.adres) })))); return [{ kim, ad, sira: typeof sira === 'number' ? sira : 99, agiz: null, kur: birKez(async () => { const s = await set(), k = s.pozlar.get('kapali')!; return { ...(await tekOyuncu(k.resim, { tur: 'tek', dosya: 'kapali.png', ad: '', oteki: '', silik: true, en: s.en, boy: s.boy, agiz: { x: s.agiz[0] / s.en, y: s.agiz[1] / s.boy, en: Math.min(0.4, (k.agiz?.[2] ?? 0.08 * s.en) / s.en) } })).oyuncu, set: s }; }) }]; }
  const tarif = (en: number, boy: number) => { const c = cizimCoz({ ...nesne(ham), tur: 'tek', dosya: 'resim.png', en, boy }); if (c.tur !== 'tek') throw new Error(`kahramanlar/${kim}: noktalar okunamadı.`); return c; }, resim = birKez(() => resimAc(adres!));
  return [{ kim, ad, sira: typeof sira === 'number' ? sira : 99, agiz: tarif(1000, 1000).agiz, kur: birKez(async () => { const r = await resim(); return (await tekOyuncu(r, tarif(r.width, r.height))).oyuncu; }) }];
}
/** İlk sıradaki baştan seçilidir. */
export const KAHRAMANLAR: Kahraman[] = Object.entries(tarifler).flatMap(klasorden).sort((a, b) => a.sira - b.sira);
export const kahramanBul = (kim: string): Kahraman => KAHRAMANLAR.find((k) => k.kim === kim) ?? KAHRAMANLAR[0]!;
export const hazirOyuncu = (kim: string): Promise<Oyuncu> => kahramanBul(kim).kur();

/** Eski sürümlerin çizilmiş kahramanları. Taslaklarda adları kalmış olabilir. */
const ESKILER: Record<string, string> = { lamba: 'Pırpır', kaktus: 'Diken', kedi: 'Duman' };
/** Taslağın hazır kahramanı artık yoksa ilk kahramana geçirir. Döner: kullanıcıya söylenecek söz veya boş. Kullanıcının verdiği ad kalır. */
export function eskiKahraman(p: Proje): string {
  const c = p.cizim; if (c.tur !== 'hazir' || KAHRAMANLAR.some((k) => k.kim === c.kim)) return ''; const yeni = KAHRAMANLAR[0]!, eski = ESKILER[c.kim]; p.cizim = { tur: 'hazir', kim: yeni.kim }; if (!p.karakter.ad.trim() || p.karakter.ad === eski) p.karakter.ad = yeni.ad;
  return `${eski ?? 'Bu videonun karakteri'} artık programda yok, yerine ${yeni.ad} geldi. Kayıtların duruyor. "Kim konuşsun?" ekranından başkasını seçebilirsin.`;
}
