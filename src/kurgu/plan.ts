/** Filmin kurgusu: hangi cümle ne zaman, hangi kadrajda, hangi geçişle gelir. Saf hesaptır; aynı ses, metin ve seçim hep aynı kurguyu verir. */
import { bosDuzen, type Duzen, type Efekt, GECISLER, type Kurgu, type Sahne, STILLER } from '../ortak.ts';
import { type Bolum, type Obek, obekBul } from '../sahne/jest.ts';
import { rasgele } from '../sahne/zaman.ts';
import type { Zarf } from '../ses/zarf.ts';
import { sade, type Yazi, yaziBol } from './altyazi.ts';
import { type Cumle, type Kelime, zamanla } from './cumle.ts';

type Kadraj = Sahne['kadraj']; type Gecis = keyof typeof GECISLER; export type Stil = keyof typeof STILLER;
export interface PlanSahnesi { sahne: Sahne; zarf: Zarf; kelimeler?: readonly Kelime[] | null; /** sahnenin sesinin filmdeki başı ve sahnenin filmdeki aralığı (ms) */ sesBas: number; bas: number; son: number; /** açılabilen görseller */ resimVar: (ad: string) => boolean; /** açılabilen özel sahneler */ ozelVar?: (ad: string) => boolean }
/** Zamanlar filmin başındandır. kes: bu cümleden önceki kesme anı. */
export interface FilmCumlesi extends Cumle { sahne: number; /** bölümdeki sırası */ no: number; kes: number; duzen: Duzen | null; kadraj: Kadraj; gecis: Gecis; hareket: Sahne['hareket']; /** renkli yazılan söz ve kelimelerinin cümledeki yeri */ vurgu: string; vurguYeri: readonly [number, number] | null }
export interface Gorsel { resim: string; yer: Duzen['yer']; /** görselin durduğu yan */ yon: -1 | 1; /** özel sahne; doluysa resmin yerine o çizilir */ ozel?: { ad: string; ayar: string } }
export interface Cekim extends Obek { sahne: number; kadraj: Kadraj; hareket: Sahne['hareket']; gecis: Gecis; gorsel: Gorsel | null; /** vurgu çekimi: kamera yüze kesilir, eller iner */ yuze: boolean; /** bu anda kamera yüze atılır; yoksa -1 */ atil: number }
export interface FilmKurgusu { stil: Stil; cumleler: FilmCumlesi[]; cekimler: Cekim[]; yazilar: Yazi[]; efektler: { ms: number; ad: Exclude<Efekt, 'yok'> }[]; /** her sahnenin jest bölümleri, sahnenin kendi ses zamanında */ bolumler: Bolum[][] }

/** enAz: iki kesme arası en kısa süre. hedef: kameranın değişmek istediği süre. uzun: bundan uzun cümle içindeki susmadan bölünür. */
const HUY: Record<Stil, { enAz: number; hedef: number; uzun: number; agirlik: Record<Kadraj, number>; gecis: Gecis }> = {
  sakin: { enAz: 3000, hedef: 4600, uzun: 7000, agirlik: { uzak: 0.35, orta: 0.6, yakin: 0.4 }, gecis: 'kagit' },
  hizli: { enAz: 1500, hedef: 2500, uzun: 3600, agirlik: { uzak: 0.2, orta: 0.5, yakin: 0.7 }, gecis: 'kay' },
  komik: { enAz: 2000, hedef: 3400, uzun: 5000, agirlik: { uzak: 0.5, orta: 0.35, yakin: 0.75 }, gecis: 'murekkep' },
};
export const GECIS_SESI: Record<Gecis, Exclude<Efekt, 'yok'> | null> = { kesme: null, kagit: 'sayfa', murekkep: 'firca', kay: 'ruzgar' };
/** Yer kalmazsa önceliği küçük olan efekt atılır. */
export type SiraliEfekt = FilmKurgusu['efektler'][number] & { oncelik: number };
/** Bir dakikadaki efekt sayısının üst sınırı. */
export const EN_COK_EFEKT = 3;

/** Kayıtlı ayarları cümlelerle eşler. Bir cümlenin yazısı değişse de ayarı yerinde kalır, öbürlerininki kaymaz. */
export function duzenEsle(cumleler: readonly { metin: string }[], duzen: readonly Duzen[]): (Duzen | null)[] {
  const c = cumleler.map((): Duzen | null => null), kalan = new Set(duzen), al = (uyar: (d: Duzen, i: number) => boolean) => { for (const d of [...kalan]) { const i = c.findIndex((x, n) => !x && uyar(d, n)); if (i >= 0) { c[i] = d; kalan.delete(d); } } };
  al((d, i) => d.sira === i && d.metin === cumleler[i]!.metin); al((d, i) => d.metin === cumleler[i]!.metin && d.metin !== ''); al((d, i) => d.sira === i); return c;
}
/** Cümlenin ayarı; yoksa açar. */
export function duzenAl(s: Sahne, c: Pick<FilmCumlesi, 'no' | 'metin' | 'duzen'>): Duzen { if (c.duzen && s.duzen.includes(c.duzen)) { c.duzen.sira = c.no; c.duzen.metin = c.metin; return c.duzen; } const d = bosDuzen(c.no, c.metin); s.duzen.push(d); return d; }

interface Birim { cumle: number; kes: number; /** cümlenin içinden bölünen parça */ ic: boolean; /** kesilen: kamera burada yüze kesilir. atilan: belden yukarı durur, vurguda yüze atılır */ vurgu?: 'kesilen' | 'atilan' | undefined }
/** Bir filmde en az kaç kadraj değişimi olsun? Hızlı kurguda 30 saniyede sekiz. */
const enAzDegisim = (stil: Stil, sure: number) => (stil === 'hizli' ? Math.max(3, Math.ceil((sure * 8) / 30_000)) : 3);
/** Cümle içinde kesilebilecek anlar. Hızlı kurguda susma yoksa altyazının değiştiği an da olur. */
function kesmeYerleri(c: FilmCumlesi, susmalar: Obek[], stil: Stil): Obek[] { const s = susmalar.filter((x) => x.bas > c.basMs && x.son < c.sonMs); return stil === 'sakin' ? s : [...s, ...yaziBol(c, Infinity).slice(1).map((y) => y.bas + 70).filter((ms) => !s.some((x) => ms > x.bas - 350 && ms < x.son + 350)).map((ms) => ({ bas: ms - 140, son: ms }))].sort((a, b) => a.bas - b.bas); }
/** Cümleyi kamera birimlerine böler. Son sözün ve ünlemin son öbeği vurgu çekimidir. */
function birimle(c: FilmCumlesi, cumle: number, son: boolean, susmalar: Obek[], stil: Stil, kat: number): Birim[] {
  const h = HUY[stil], yerler = kesmeYerleri(c, susmalar, stil), ic = icKesmeler(c, stil === 'hizli' ? yerler : susmalar, h.uzun * kat, Math.max(1200, h.enAz * kat)), l: Birim[] = [{ cumle, kes: c.kes, ic: false }, ...ic.map((kes) => ({ cumle, kes, ic: true }))]; if (stil === 'sakin' || !(son || /!["”’')]*$/.test(c.metin))) return l;
  if (stil === 'komik' && son) { l.at(-1)!.vurgu = 'atilan'; return l; } const a = yerler.findLast((x) => c.sonMs - x.son >= 600 && x.bas - c.basMs >= 800), kes = a && kesmeAni(a.bas, a.son); if (kes && kes > l.at(-1)!.kes + 700) l.push({ cumle, kes, ic: true }); l.at(-1)!.vurgu = 'kesilen'; return l;
}
/** Cümle içindeki susmalardan, cümleyi en az `enAz` uzunlukta parçalara bölen anlar. */
function icKesmeler(c: FilmCumlesi, susmalar: Obek[], uzun: number, enAz: number): number[] {
  const l: number[] = []; let bas = c.basMs; while (c.sonMs - bas > uzun) { const u = susmalar.filter((s) => s.bas - bas >= enAz && c.sonMs - s.son >= enAz * 0.7); if (!u.length) break; const hedef = bas + Math.max(enAz, Math.min(uzun * 0.6, (c.sonMs - bas) / 2)), s = u.reduce((a, b) => (Math.abs(b.bas - hedef) < Math.abs(a.bas - hedef) ? b : a)); l.push(kesmeAni(s.bas, s.son)); bas = s.son; } return l;
}
/** Susmanın içinde, sonraki sözden hemen önce. */
const kesmeAni = (son: number, bas: number) => Math.round(bas - Math.min(110, Math.max(0, bas - son) / 2));

/** Kullanıcının ayarına bakmadan her birimin kadrajını seçer. Döner: birim başına kadraj ve önceki birimden ayrılan yer sayısı. */
function kadrajSec(birimler: Birim[], cumleler: FilmCumlesi[], sahneler: PlanSahnesi[], stil: Stil, kat: number): { l: Kadraj[]; degisim: number } {
  const h = HUY[stil], l: Kadraj[] = []; let sonKesme = 0, /** aynı kadrajda kalan cümle sayısı */ ayni = 1, /** art arda değişen cümle sınırı */ ardarda = 0, degisim = 0;
  birimler.forEach((b, i) => {
    const c = cumleler[b.cumle]!, o = birimler[i - 1], taban = sahneler[c.sahne]!.sahne.kadraj; if (!o) { l.push(taban); return; }
    const once = l[i - 1]!, gecen = b.kes - sonKesme, yeni = cumleler[o.cumle]!.sahne !== c.sahne, selam = c.sahne === cumleler[0]!.sahne && !yeni && sahneler[c.sahne]!.sahne.hareket === 'selam' && sonKesme <= sahneler[c.sahne]!.bas && gecen < 3000;   // el sallama yarıda kesilmez
    if (b.vurgu && !selam && gecen >= 700) { const k = b.vurgu === 'atilan' ? 'orta' : 'yakin'; l.push(k); if (k !== once) { sonKesme = b.kes; degisim++; ayni = 1; if (!b.ic) ardarda++; } return; }
    const degis = !selam && ((o.vurgu === 'kesilen' && gecen >= 700) || (b.ic ? gecen >= h.enAz * kat : ayni >= 2 || (yeni && gecen >= 1200) || (gecen >= h.hedef * kat && (ardarda < 2 || (stil === 'hizli' && gecen >= 3500))))); if (!b.ic) { ardarda = degis ? ardarda + 1 : 0; ayni = degis ? 1 : ayni + 1; } else if (degis) ayni = 1; if (!degis) { l.push(once); return; }
    const evvel = l.slice(0, i).findLast((k) => k !== once), puan = (k: Kadraj) => h.agirlik[k] + (k === evvel ? -0.45 : 0) + (yeni && k === taban ? 0.5 : 0) + (/[?!]["”’')]*$/.test(c.metin) && k === 'yakin' ? 0.5 : 0) - (k === 'yakin' && birimler[i + 1]?.vurgu === 'kesilen' ? 1 : 0) + 0.35 * rasgele(b.cumle * 71 + (b.ic ? 13 : 0) + k.length * 7 + i);
    l.push((['uzak', 'orta', 'yakin'] as const).filter((k) => k !== once).reduce((a, k) => (puan(k) > puan(a) ? k : a))); sonKesme = b.kes; degisim++;
  }); return { l, degisim };
}
export function kurguKur(sahneler: PlanSahnesi[], kurgu: Kurgu): FilmKurgusu | null {
  if (kurgu.stil === 'yok' || !sahneler.length) return null; const { stil } = kurgu, h = HUY[stil], cumleler: FilmCumlesi[] = [];
  sahneler.forEach((s, sahne) => { const l = zamanla(s.sahne.anlati, s.zarf, s.kelimeler), d = duzenEsle(l, s.sahne.duzen), t = s.sesBas; l.forEach((c, no) => { const once = l[no - 1]; cumleler.push({ metin: c.metin, basMs: c.basMs + t, sonMs: c.sonMs + t, kelimeler: c.kelimeler.map((k) => ({ ...k, basMs: k.basMs + t, bitMs: k.bitMs + t })), sahne, no, kes: once ? kesmeAni(once.sonMs, c.basMs) + t : s.bas, duzen: d[no] ?? null, kadraj: s.sahne.kadraj, gecis: 'kesme', hareket: s.sahne.hareket, vurgu: '', vurguYeri: null }); }); });
  if (!cumleler.length) return { stil, cumleler, cekimler: sahneler.map((s, sahne) => ({ bas: s.bas, son: s.son, sahne, kadraj: s.sahne.kadraj, hareket: s.sahne.hareket, gecis: 'kesme', gorsel: null, yuze: false, atil: -1 })), yazilar: [], efektler: [], bolumler: sahneler.map((s) => [{ bas: s.bas - s.sesBas, son: s.son - s.sesBas, hareket: s.sahne.hareket }]) };
  const susmalar = sahneler.map((s) => { const o = obekBul(s.zarf, 130); return o.slice(1).flatMap((x, i) => (x.bas - o[i]!.son >= 130 ? [{ bas: o[i]!.son + s.sesBas, son: x.bas + s.sesBas }] : [])); }), sure = sahneler.at(-1)!.son;
  let birimler: Birim[] = [], secilen: Kadraj[] = []; for (const kat of [1, 0.75, 0.55, 0.4]) { birimler = cumleler.flatMap((c, i) => birimle(c, i, cumleler[i + 1]?.sahne !== c.sahne, susmalar[c.sahne]!, stil, kat)); const r = kadrajSec(birimler, cumleler, sahneler, stil, kat); secilen = r.l; if (r.degisim >= enAzDegisim(stil, sure) || sure < 7000) break; }
  // Kullanıcının seçtikleri program seçtikten sonra konur; bu yüzden bir cümleyi değiştirmek öbürlerinin seçimini oynatmaz
  const cekimler: Cekim[] = [], efektler: SiraliEfekt[] = []; let gorselSayisi = 0;
  birimler.forEach((b, i) => {
    const c = cumleler[b.cumle]!, d = c.duzen, s = sahneler[c.sahne]!, son = cekimler.at(-1), yeni = !son || son.sahne !== c.sahne, ozel = d?.sahne && s.ozelVar?.(d.sahne) ? { ad: d.sahne, ayar: d.ayar } : null, gorselli = !!d && (!!ozel || (!!d.resim && s.resimVar(d.resim))), kadraj = d?.kadraj || (d?.vurgu && stil !== 'sakin' ? 'yakin' : secilen[i]!); if (b.ic && (gorselli || d?.kadraj)) return;
    if (!b.ic) { const ilk = yeni || cumleler[b.cumle - 1]?.sahne !== c.sahne; c.kadraj = kadraj; c.hareket = d?.hareket || (s.sahne.hareket === 'selam' && !ilk ? 'anlat' : s.sahne.hareket); c.gecis = !son ? 'kesme' : d?.gecis || (yeni && sahneler[son.sahne]!.sahne.resim !== s.sahne.resim ? h.gecis : 'kesme'); }
    const yuze = stil !== 'sakin' && kadraj === 'yakin' && !gorselli && !d?.hareket && !(yeni && !d?.kadraj) && (stil === 'hizli' || b.vurgu === 'kesilen' || !!d?.vurgu), hareket = yuze ? 'bekle' : b.ic && c.hareket === 'selam' ? 'anlat' : c.hareket, gecis = b.ic ? 'kesme' : c.gecis, bas = yeni ? s.bas : b.kes;
    if (ozel && son && !yeni && son.gorsel?.ozel?.ad === ozel.ad && son.gorsel.ozel.ayar === ozel.ayar && son.gorsel.yer === d!.yer) return;   // art arda aynı özel sahne baştan başlamaz
    if (son && !yeni && gecis === 'kesme' && !gorselli && !son.gorsel && son.kadraj === kadraj && (son.hareket === hareket || (son.hareket === 'selam' && hareket === 'anlat'))) return; if (son) son.son = bas;
    cekimler.push({ bas, son: s.son, sahne: c.sahne, kadraj, hareket, gecis, gorsel: gorselli ? { resim: d.resim, yer: d.yer, yon: gorselSayisi++ % 2 ? -1 : 1, ...(ozel ? { ozel } : {}) } : null, yuze, atil: -1 });
    if (gorselli && !d.efekt) efektler.push({ ms: c.kes + 60, ad: 'pat', oncelik: 2 }); const g = GECIS_SESI[gecis]; if (g && !d?.efekt) efektler.push({ ms: bas, ad: g, oncelik: d?.gecis ? 3 : 1 });
  });
  cumleler.forEach((c, i) => {
    const d = c.duzen, bitis = cumleler[i + 1]?.sahne === c.sahne ? cumleler[i + 1]!.kes : sahneler[c.sahne]!.son, yer = vurguBul(c, d?.vurgu ?? '', stil), vurgu = yer && c.kelimeler[yer[0]]!; c.vurguYeri = yer; c.vurgu = yer ? c.kelimeler.slice(...yer).map((x) => x.kelime).join(' ') : ''; if (d?.efekt && d.efekt !== 'yok') efektler.push({ ms: vurgu && d.vurgu ? vurgu.basMs : c.kes, ad: d.efekt, oncelik: 4 });
    // Komik: bölümün son sözünde veya ünlemde kamera yüze atılır
    const son = cumleler[i + 1]?.sahne !== c.sahne; if (stil !== 'komik' || !vurgu || elSecili(c) || !(son || /!["”’')]*$/.test(c.metin))) return; const x = cekimler.find((y) => vurgu.basMs >= y.bas && vurgu.basMs < y.son); if (!x || x.gorsel || x.yuze || x.kadraj === 'uzak' || x.atil >= 0 || bitis - vurgu.basMs < 350 || vurgu.basMs - x.bas < 700) return; x.atil = vurgu.basMs; if (!d?.efekt) efektler.push({ ms: vurgu.basMs, ad: son ? 'yay' : 'tik', oncelik: 1 });
  });
  const bolumler = sahneler.map((s, n): Bolum[] => { const l = cumleler.filter((c) => c.sahne === n); return cekimler.filter((x) => x.sahne === n).flatMap((x) => { const uc = [x.bas, ...l.map((c) => c.kes).filter((k) => k > x.bas + 1 && k < x.son - 1), ...(x.atil < 0 ? [] : [x.atil]), x.son].sort((a, b) => a - b); return uc.slice(1).map((son, i): Bolum => {
    const bas = uc[i]!, c = l.findLast((y) => y.kes <= bas + 1) ?? l[0]!, ic = bas > c.kes + 1, y = { bas: bas - s.sesBas, son: son - s.sesBas }; if (x.yuze || (x.atil >= 0 && bas >= x.atil)) return { ...y, hareket: 'bekle' };   // kamera yüze atılırken eller inmiştir
    return { ...y, hareket: ic && c.hareket === 'selam' ? 'anlat' : c.hareket, secili: !ic && elSecili(c) }; }); }); });
  return { stil, cumleler, cekimler, yazilar: cumleler.flatMap((c, i) => yaziBol(c, Math.min(cumleler[i + 1]?.basMs ?? Infinity, sahneler[c.sahne]!.son))), efektler: efektSec(efektler), bolumler };
}
/** Kişi bu cümlede el sallamayı veya düşünmeyi seçti. */
const elSecili = (c: FilmCumlesi) => c.duzen?.hareket === 'selam' || c.duzen?.hareket === 'dusun';
/** Vurgulanan kelimelerin cümledeki yeri [ilk, son sonrası]: istenen sözün hepsi, yoksa stile göre cümlenin son dolu kelimesi. Sakin kurguda kendiliğinden vurgu yoktur. */
function vurguBul(c: FilmCumlesi, istenen: string, stil: Stil): [number, number] | null {
  const k = c.kelimeler.map((x) => sade(x.kelime)), l = istenen.split(/\s+/).map(sade).filter(Boolean);
  for (let n = l.length; n > 0; n--) for (const uyar of [(a: string, b: string) => a === b, (a: string, b: string) => a.startsWith(b)]) { const i = k.findIndex((_, j) => l.slice(0, n).every((x, m) => uyar(k[j + m] ?? '', x))); if (i >= 0) return [i, i + n]; }
  if (stil === 'sakin') return null; const i = k.findLastIndex((x) => x.length > 3); return i < 0 ? null : [i, i + 1];
}
/** Hiçbir 60 saniyede üçten çok efekt olmaz. Önce kullanıcının istediği, sonra görselin ve geçişin sesi kalır. */
export function efektSec(l: readonly SiraliEfekt[]): FilmKurgusu['efektler'] {
  const c: FilmKurgusu['efektler'] = []; for (const e of [...l].sort((a, b) => b.oncelik - a.oncelik || a.ms - b.ms)) { const x = [...c, e].sort((a, b) => a.ms - b.ms); if (c.some((y) => Math.abs(y.ms - e.ms) < 500) || x.some((y, i) => (x[i + EN_COK_EFEKT]?.ms ?? Infinity) - y.ms < 60_000)) continue; c.push({ ms: e.ms, ad: e.ad }); } return c.sort((a, b) => a.ms - b.ms);
}
