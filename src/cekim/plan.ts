/** Çekim planı: hangi görüntü hangi sözde gelir, poz ne zaman değişir, altyazı ve efekt nereye düşer. Saf hesaptır; aynı söz ve ayar hep aynı planı verir. */
import type { Kurgu } from '../ortak.ts';
import { sade, type Yazi, yaziBol } from '../kurgu/altyazi.ts';
import { rasgele } from '../sahne/zaman.ts';
import { GECIS_MS } from '../kurgu/gecis.ts';
import { efektSec, GECIS_SESI, type SiraliEfekt } from '../kurgu/plan.ts';
import { bosCekim, type CekimAyari, type CekimPlani, type PlanliCekim, type Soz } from './tur.ts';

type Stil = Kurgu['stil'];
/** Bir çekimin en kısa süresi ve filmin sonundaki sessiz bakış (ms). */
export const EN_KISA = 700, /** son sözden sonra karakterin hareketini bitirip sustuğu süre; kısa olunca video yarıda kesilmiş gibi durur */ BAKIS = 1800;
/** Yüz ifadesi, söz bittikten sonra çekimin en az bu kadarı kaldıysa görünür (ms). */
const IFADE_YERI = 350;
/** KARE: bir sinema karesi (ms). KES: kesme sözün başından bu kadar önce gelir; yeni görüntü sözden 2-3 kare önce görünür. */
const KARE = 1000 / 24, KES = 140;
/** uzun: aynı görüntünün değişmeden durabildiği süre. hedef: programın açtığı çekim bundan kısaysa yanındakiyle birleşir. */
const HUY: Record<Stil, { uzun: number; hedef: number }> = { yok: { uzun: 3000, hedef: 1800 }, sakin: { uzun: 3000, hedef: 1800 }, komik: { uzun: 3000, hedef: 1100 }, hizli: { uzun: 2200, hedef: 800 } };

// ---- Söz eşleme

const BIRLER = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'], ONLAR = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];
function sayiYaz(n: number): string {
  const uc = (x: number) => (x >= 200 ? BIRLER[Math.floor(x / 100)]! : '') + (x >= 100 ? 'yüz' : '') + ONLAR[Math.floor((x % 100) / 10)]! + BIRLER[x % 10]!;
  const milyon = Math.floor(n / 1e6), bin = Math.floor((n % 1e6) / 1000);
  return n ? (milyon ? `${uc(milyon)}milyon` : '') + (bin ? `${bin > 1 ? uc(bin) : ''}bin` : '') + uc(n % 1000) : 'sıfır';
}
/** Sözün karşılaştırılan hâli: küçük harf, noktasız Türkçe harf, boşluk ve noktalama yok, rakam yazıyla. */
export const yalin = (m: string): string => m.toLocaleLowerCase('tr').replace(/%\s*(\d+)|(\d+)\s*%/g, 'yüzde$1$2').replace(/(\d)\.(?=\d{3}(?!\d))/g, '$1').replace(/\d{1,9}/g, (d) => sayiYaz(Number(d))).normalize('NFD').replace(/ı/g, 'i').replace(/[^\p{L}]/gu, '');

interface Aday { bas: number; son: number; /** 0 aynı, 1 hiç benzemiyor */ fark: number }
/** `bas` sözünden başlayıp istenen söze en çok benzeyen aralık. Sözler bitişik karşılaştırılır; "kapıda yım" ile "kapıdayım" aynıdır. */
function enIyi(istenen: string, sozler: readonly string[], bas: number, bitis = sozler.length): Aday {
  let satir = Array.from({ length: istenen.length + 1 }, (_, i) => i), boy = 0, en: Aday = { bas, son: bas + 1, fark: 1 };
  for (let i = bas; i < bitis && boy <= istenen.length * 1.5 + 6; i++) {
    for (const harf of sozler[i]!) { const y = [++boy]; for (let j = 1; j <= istenen.length; j++) y[j] = Math.min(satir[j]! + 1, y[j - 1]! + 1, satir[j - 1]! + (istenen[j - 1] === harf ? 0 : 1)); satir = y; }
    const fark = satir[istenen.length]! / Math.max(istenen.length, boy, 1); if (fark < en.fark) en = { bas, son: i + 1, fark };
  }
  return en;
}
const benzer = (istenen: string, a: Aday) => a.fark <= (istenen.length < 6 ? 0.2 : 0.3);
export interface Eslesme { /** her ayarın [ilk söz, son sözün sonrası] aralığı; bulunamadıysa null */ araliklar: ([number, number] | null)[]; bulunamayan: CekimPlani['bulunamayan'] }
/** Ayarların sözünü konuşmada sırayla bulur. En çok ayarı yerleştiren dizilişi seçer; eşitse önce söylenen söz alınır. */
export function sozEsle(sozler: readonly Soz[], ayarlar: readonly Pick<CekimAyari, 'soz'>[]): Eslesme {
  const w = sozler.map((s) => yalin(s.soz)), n = w.length, m = ayarlar.length, istenen = ayarlar.map((a) => yalin(a.soz));
  const adaylar = istenen.map((a) => w.map((x, i) => (a && x ? enIyi(a, w, i) : null)));
  // bedel[k][i]: k ve sonraki ayarları i ve sonraki sözlere yerleştirmenin en küçük bedeli. Bulunamayan söz 1'den pahalıdır, kısa olan önce bırakılır
  const bedel = Array.from({ length: m + 1 }, () => new Float64Array(n + 1)), secim = istenen.map(() => new Array<Aday | null>(n + 1).fill(null));
  for (let k = m - 1; k >= 0; k--) {
    let en = Infinity, aday: Aday | null = null;
    for (let i = n; i >= 0; i--) {
      const x = i < n ? adaylar[k]![i]! : null; if (x && benzer(istenen[k]!, x)) { const b = x.fark + bedel[k + 1]![x.son]!; if (b <= en) { en = b; aday = x; } }
      const atla = 1 + 0.01 * istenen[k]!.length + bedel[k + 1]![i]!; secim[k]![i] = en <= atla ? aday : null; bedel[k]![i] = Math.min(en, atla);
    }
  }
  const araliklar: Eslesme['araliklar'] = [], bulunamayan: Eslesme['bulunamayan'] = []; let yer = 0;
  ayarlar.forEach((a, k) => {
    const s = secim[k]![yer]; if (s) { araliklar.push([s.bas, s.son]); yer = s.son; return; }
    araliklar.push(null); const y = adaylar[k]!.reduce<Aday | null>((e, x) => (x && x.fark < (e?.fark ?? 1) ? x : e), null); bulunamayan.push({ soz: a.soz, yakin: y ? metin(sozler.slice(y.bas, y.son)).replace(/[.,;:!?…]+$/, '') : '' });
  });
  return { araliklar, bulunamayan };
}
const metin = (l: readonly Soz[]) => l.map((s) => s.soz).join(' ');

// ---- Sözün anlamı

const CUMLE_SONU = /[.!?…]+["”’')\]]*$/, ARA = /[,;:–]["”’')\]]*$/;
export const bitirir = (s: string) => CUMLE_SONU.test(s) && !/^\d+\.$/.test(s);
const SORU = /^(neden|niye|niçin|hangi(si|sine|sini)?|nasıl|kim(in|e|i|den)?|nere(de|ye|den|si)|kaç|acaba|m[ıiuü](s[ıiuü]n(ız|iz|uz|üz)?|y[ıiuü][mz]|yd[ıiuü]|d[ıiuü]r)?)$/;
const TELEFON = /^(telefon.*|aradı(m|n|k|lar)?|alo|mesaj.*|whatsapp.*)$/, ISARET = /^(şu(nu|na|nun|nlar|rada|raya)?|şöyle|bura(da|ya|sı)|ora(da|ya|sı)|işte|bak(ın|sana)?)$/;
/** Yükü taşımayan söz; altyazıda kendiliğinden boyanmaz. */
export const SONUK = /^(dedi(m|k|ler)?|söyledi(m|k|ler)?|sordu(m|k|lar)?|diye|için|gibi|kadar|sonra|önce|oldu|olan|vardı|bile)$/;
/** Sözün istediği poz ve onu isteyen kelimenin sırası; yalnız eldeki pozlar döner. */
function anlamBul(sozler: readonly Soz[], bas: number, son: number, pozlar: readonly string[]): { poz: string; no: number } | null {
  const bul = (ad: string) => pozlar.find((p) => yalin(p) === ad), ara = (r: RegExp) => { for (let i = bas; i < son; i++) if (r.test(sade(sozler[i]!.soz))) return i; return -1; };
  const saskin = bul('saskin'), telefon = bul('telefon'), isaret = bul('isaret'); let no: number;
  if (saskin && ((no = ara(SORU)) >= 0 || sozler.slice(bas, son).some((s) => /\?["”’')\]]*$/.test(s.soz)))) return { poz: saskin, no };
  if (telefon && (no = ara(TELEFON)) >= 0) return { poz: telefon, no };
  if (isaret && (no = ara(ISARET)) >= 0) return { poz: isaret, no };
  for (const p of pozlar) { const ad = yalin(p); if (ad.length < 4) continue; for (let i = bas; i < son; i++) if (yalin(sozler[i]!.soz).startsWith(ad)) return { poz: p, no: i }; } return null;   // "kizgin" pozu, içinde kızgın geçen sözde gelir
}
/** İstenen kelimenin [bas, son) sözlerinde söylenmeye başladığı an; bulunamazsa null. */
export function kelimeAni(sozler: readonly Soz[], bas: number, son: number, istenen: string): number | null { const v = yalin(istenen); if (!v) return null; const w = sozler.map((s) => yalin(s.soz)); let en: Aday | null = null; for (let i = bas; i < son; i++) { const x = enIyi(v, w, i, son); if (benzer(v, x) && x.fark < (en?.fark ?? 1)) en = x; } return en ? sozler[en.bas]!.bas : null; }
/** Altyazıda boyanan ve pozun geldiği söz: istenen söz, yoksa soru sözü, yoksa son dolu söz. */
function vurguSec(sozler: readonly Soz[], bas: number, son: number, istenen: string): { yer: [number, number]; istendi: boolean } | null {
  const v = yalin(istenen); if (v) { const w = sozler.map((s) => yalin(s.soz)); let en: Aday | null = null; for (let i = bas; i < son; i++) { const x = enIyi(v, w, i, son); if (benzer(v, x) && x.fark < (en?.fark ?? 1)) en = x; } if (en) return { yer: [en.bas, en.son], istendi: true }; }
  const l = sozler.slice(bas, son).map((s) => sade(s.soz)); let i = l.findIndex((x) => SORU.test(x)); if (i < 0) i = l.findLastIndex((x) => x.length > 3 && !SONUK.test(x)); if (i < 0) i = l.findLastIndex((x) => x.length > 3); return i < 0 ? null : { yer: [bas + i, bas + i + 1], istendi: false };
}

// ---- Plan

/** Bir görüntünün taşıdığı sözler [i, j). ayar yoksa görüntüyü program seçer. */
interface Parca { i: number; j: number; ayar: CekimAyari | null }
/** Bölünmüş parça; aynı parçanın dilimleri aynı görüntüyü başka kadrajla gösterir. */
interface Dilim { i: number; j: number; bas: number; son: number }

export function cekimPlani(sozler: Soz[], ayarlar: CekimAyari[], pozlar: string[], sureMs: number, stil: Stil): CekimPlani {
  const n = sozler.length, { uzun, hedef } = HUY[stil], { araliklar, bulunamayan } = sozEsle(sozler, ayarlar);
  const susma = (i: number) => Math.max(0, sozler[i]!.bas - sozler[i - 1]!.son);
  /** i. sözden önceki kesme. Sözler bitişikse önceki sözün sonunun üstüne biner. */
  const kes = (i: number) => (i <= 0 ? 0 : Math.round(Math.max(sozler[i]!.bas - KES, sozler[i - 1]!.bas + KARE)));
  /** i. sözden önce konuşmanın ne kadar ayrıldığı. */
  const ayrik = (i: number) => (i <= 0 || i >= n ? 2 : (bitirir(sozler[i - 1]!.soz) ? 1 : ARA.test(sozler[i - 1]!.soz) ? 0.4 : 0) + Math.min(1, susma(i) / 600));
  /** Sessiz bakıştan önceki son çekimin bittiği an. */
  const sonAn = (p: Parca) => Math.round(Math.max(kes(p.i) + EN_KISA, (sozler[n - 1]?.son ?? 0) + (p.ayar?.sonra ? 600 : 250), sureMs - BAKIS));
  const bitis = (p: Parca) => (p.j >= n ? sonAn(p) : kes(p.j)), boy = (p: Parca) => bitis(p) - kes(p.i);

  const parcalar: Parca[] = []; let yer = 0;
  araliklar.forEach((a, k) => { if (!a) return; parcalar.push(...kendiParcalari(yer, a[0]), { i: a[0], j: a[1], ayar: ayarlar[k]! }); yer = a[1]; });
  parcalar.push(...kendiParcalari(yer, n)); if (!parcalar.length) parcalar.push({ i: 0, j: 0, ayar: null });
  kucukleriKat(); kisalariUzat();

  /** Ayarlarda olmayan sözler: cümle cümle, kısa cümleler birlikte. */
  function kendiParcalari(bas: number, son: number): Parca[] {
    const l: Parca[] = []; for (let i = bas; i < son; i++) if (i === bas || bitirir(sozler[i - 1]!.soz) || susma(i) >= 450) l.push({ i, j: i + 1, ayar: null }); else l.at(-1)!.j = i + 1;
    while (l.length > 1) {
      const x = l.findIndex((p, k) => boy(p) < hedef && [l[k - 1], l[k + 1]].some((q) => q && boy(p) + boy(q) <= uzun)); if (x < 0) break;
      const p = l[x]!, sigar = (q?: Parca) => !!q && boy(p) + boy(q) <= uzun, geri = sigar(l[x - 1]) && (!sigar(l[x + 1]) || ayrik(p.i) <= ayrik(p.j)); if (geri) { l[x - 1]!.j = p.j; l.splice(x, 1); } else { l[x + 1]!.i = p.i; l.splice(x, 1); }
    }
    return l;
  }
  /** Listedeki sözün başında veya sonunda kalan birkaç kelime ayrı çekim olmaz, bağlı olduğu çekime girer. */
  function kucukleriKat() {
    for (let k = 0; k < parcalar.length; k++) {
      const p = parcalar[k]!, o = parcalar[k - 1], s = parcalar[k + 1]; if (p.ayar || (!o && !s)) continue;
      const tam = ayrik(p.i) >= 1 && ayrik(p.j) >= 1; if (boy(p) >= (tam ? EN_KISA : 1000)) continue;
      if (o && (!s || ayrik(p.i) <= ayrik(p.j))) o.j = p.j; else s!.i = p.i; parcalar.splice(k--, 1);
    }
  }
  /** En kısa süreden kısa kalan çekim komşusundan söz alır; komşuda yer yoksa birleşir. Birleşmede kişinin çekimi, ikisi de onunsa uzun olan kalır. */
  function kisalariUzat() {
    for (let k = 0; k < parcalar.length; k++) {
      const p = parcalar[k]!, o = parcalar[k - 1], s = parcalar[k + 1]; if (boy(p) >= EN_KISA || (!o && !s)) continue;
      let ileri = Infinity, geri = Infinity; if (s) for (let e = p.j + 1; e < s.j; e++) if (kes(e) - kes(p.i) >= EN_KISA) { if (bitis(s) - kes(e) >= EN_KISA) ileri = e; break; }
      if (o) for (let e = p.i - 1; e > o.i; e--) if (bitis(p) - kes(e) >= EN_KISA) { if (kes(e) - kes(o.i) >= EN_KISA) geri = e; break; }
      if (ileri < Infinity && (geri === Infinity || ileri - p.j <= p.i - geri)) { p.j = s!.i = ileri; continue; } if (geri < Infinity) { p.i = o!.j = geri; continue; }
      const q = !o ? s! : !s ? o : !o.ayar !== !s.ayar ? (o.ayar ? s : o) : ayrik(p.i) <= ayrik(p.j) ? o : s, kalan = !!p.ayar === !!q.ayar ? (boy(p) > boy(q) ? p : q) : p.ayar ? p : q;
      q.i = Math.min(p.i, q.i); q.j = Math.max(p.j, q.j); q.ayar = kalan.ayar; parcalar.splice(k, 1); k = Math.max(-1, k - 2);
    }
  }
  /** Poz çekimin içinde değişir; başına veya sonuna çok yakınsa kesmeyle birlikte gelir. */
  const pozGorunur = (d: Pick<Dilim, 'bas' | 'son'>, an: number) => an - d.bas >= 250 && d.son - an >= 450;
  /** Görüntünün hiç değişmediği en uzun süre `uzun`u aşıyorsa sözün ayrıldığı yerden, uzun susmada susmanın içinden böler. */
  function bol(d: Dilim, pozAni: number, kameraAni: number): Dilim[] {
    const uc = [d.bas, ...(pozGorunur(d, pozAni) ? [pozAni] : []), ...(kameraAni > d.bas && kameraAni < d.son ? [kameraAni] : []), d.son].sort((a, b) => a - b); if (Math.max(...uc.slice(1).map((t, i) => t - uc[i]!)) <= uzun) return [d];
    // Aday: k. sözden önceki [a, b] susmasında istenen t anı. Çok kısa parça kalacaksa an, susmanın içinde kaydırılır
    const l: { k: number; a: number; b: number; t: number; deger: number }[] = [], ilk = sozler[d.i], bos = d.j <= d.i, sozSonu = bos ? d.bas : sozler[d.j - 1]!.son;
    for (let k = d.i + 1; k < d.j; k++) { const a = sozler[k - 1]!.son, b = sozler[k]!.bas, t = kes(k); l.push({ k, a: Math.min(a, t), b, t, deger: ayrik(k) }); if (b - a > 800) l.push({ k, a, b, t: a + 300, deger: 0.5 }); }
    if (!bos && ilk!.bas - d.bas > 800) l.push({ k: d.i, a: d.bas, b: ilk!.bas, t: ilk!.bas - KES, deger: 1 });
    if (d.son - sozSonu > 800) l.push({ k: d.j, a: sozSonu, b: d.son, t: bos ? (d.bas + d.son) / 2 : sozSonu + 300, deger: 1 });
    for (const enAz of [1000, EN_KISA]) {
      const puan = (x: { t: number; deger: number }) => 0.6 * x.deger - (2 * Math.abs(x.t - (d.bas + d.son) / 2)) / (d.son - d.bas), uygun = l.flatMap((x) => { const t = Math.round(Math.max(d.bas + enAz, Math.min(d.son - enAz, x.t))); return t < x.a || t > x.b || d.son - t < enAz ? [] : [{ k: x.k, t, puan: puan({ t, deger: x.deger }) - Math.abs(t - x.t) / 1000 }]; });
      if (!uygun.length) continue; const x = uygun.reduce((a, b) => (b.puan > a.puan ? b : a)); return [...bol({ i: d.i, j: x.k, bas: d.bas, son: x.t }, pozAni, kameraAni), ...bol({ i: x.k, j: d.j, bas: x.t, son: d.son }, pozAni, kameraAni)];
    }
    return [d];
  }

  const cekimler: PlanliCekim[] = [], yazilar: Yazi[] = [], efektler: SiraliEfekt[] = []; let sonPoz = { ad: '', kac: Infinity }, sakinPoz = '', sonKadraj: PlanliCekim['kadraj'] = 'yakin'; const ikinciVurus = new Map<number, number>();
  const oteki = (k: PlanliCekim['kadraj']) => (k === 'orta' ? 'yakin' : 'orta'), anlat = pozlar.find((p) => yalin(p) === 'anlat') ?? '';
  /** Anlamı olmayan sözde poz iki çekim aynı kalır, sonra anlatma ile durgun yer değişir. Anlamlı poz da en çok iki çekim sürer. */
  const pozSec = (anlam: string) => { if (anlam && !(sonPoz.ad === anlam && sonPoz.kac >= 2)) return anlam; if (sonPoz.ad !== sakinPoz || sonPoz.kac >= 2) sakinPoz = sakinPoz ? '' : anlat; return sakinPoz; };
  parcalar.forEach((p, no) => {
    const { ayar } = p, sahne = !!ayar?.resim, bas = kes(p.i), son = bitis(p), sozBit = p.j > p.i ? Math.min(son, sozler[p.j - 1]!.son) : bas, vurgu = vurguSec(sozler, p.i, p.j, ayar?.vurgu ?? '');
    let poz = '', pozAni = bas;
    if (!sahne) {
      const anlam = anlamBul(sozler, p.i, p.j, pozlar), ad = yalin(ayar?.poz ?? ''), verilen = ad === 'kapali' || ad === 'durgun' ? '' : ad ? pozlar.find((x) => yalin(x) === ad) : undefined;
      poz = verilen ?? pozSec(anlam?.poz ?? ''); sonPoz = { ad: poz, kac: poz === sonPoz.ad ? sonPoz.kac + 1 : 1 };
      const once = cekimler.at(-1), suruyor = once?.tur === 'karakter' && once.poz === poz, kelime = vurgu?.istendi ? vurgu.yer[0] : anlam?.poz === poz && anlam.no >= 0 ? anlam.no : (vurgu?.yer[0] ?? -1), t = sozler[kelime]?.bas ?? bas;
      if (poz && !suruyor && (vurgu?.istendi || yalin(poz) !== 'telefon') && pozGorunur({ bas, son }, t)) pozAni = Math.round(t);   // telefon çekimin başından beri kulaktadır
    }
    const vurguAni = vurgu ? ([sozler[vurgu.yer[0]]!.bas, sozler[vurgu.yer[1] - 1]!.son] as const) : null, ikinciAnlari = sahne ? yerDegis(ayar, bas, son, sozBit, vurgu?.istendi ? vurguAni![0] : null) : [], isaretAni = ayar?.isaret ? (vurguAni?.[0] ?? bas + 200) : -1;
    const dilimler = bol({ i: p.i, j: p.j, bas, son }, pozAni, ayar?.sonra ? sozBit : -1), benzerSahne = sahne && cekimler.at(-1)?.ayar.resim === ayar.resim; let kadraj: PlanliCekim['kadraj'] = sahne ? (benzerSahne ? oteki(cekimler.at(-1)!.kadraj) : 'orta') : oteki(sonKadraj);
    dilimler.forEach((d, k) => {
      if (k) kadraj = oteki(kadraj); if (!sahne) sonKadraj = kadraj;
      const l = sozler.slice(d.i, d.j), gelmedi = pozAni - d.bas >= 250 && d.son - pozAni < 450, bitti = l.length ? Math.min(d.son, l.at(-1)!.son) : d.bas;
      cekimler.push({ bas: d.bas, son: d.son, tur: sahne ? 'sahne' : 'karakter', ayar: ayar ?? bosCekim(metin(l)), poz: gelmedi ? '' : poz, pozAni: pozGorunur(d, pozAni) ? pozAni : d.bas, kadraj, sozler: l, sozBit: ayar?.sonra && d.j < p.j ? d.son : bitti, vurguAni, ikinciAnlari, isaretAni: isaretAni >= d.bas && isaretAni < d.son ? Math.max(d.bas + 2 * KARE, Math.min(isaretAni, d.son - 17 * KARE)) : null, ifadeAni: !sahne && ayar?.ifade && d.j === p.j && p.j < n && d.son - bitti >= IFADE_YERI ? bitti + KARE : null });
      if (stil !== 'yok') yazilar.push(...yaziYap(d, vurgu && (vurgu.istendi || stil !== 'sakin') ? vurgu.yer : null, ayar?.sonra && d.j === p.j ? sozBit + 70 : d.son + 30));
    });
    const e = ayar?.efekt; if (e === 'yok' || !ayar) return;
    if (sahne && ayar.ikinci?.nasil === 'vur') { const ad = e || (stil === 'yok' ? '' : 'tik'), [t, , t2] = ikinciAnlari; if (ad) { efektler.push({ ms: t!, ad, oncelik: 4 }); if (ad === 'tik' || ad === 'pat') ikinciVurus.set(t!, t2!); } }   // ses, yumruğun değdiği karede
    else if (e) efektler.push({ ms: ayar.sonra ? sozBit : vurgu?.istendi && (e === 'tik' || e === 'pat') ? Math.round(sozler[vurgu.yer[0]]!.bas) : bas, ad: e, oncelik: 4 });   // uzun efekt kesmede, sözden önce başlar; kısa vuruş sözün üstünde çalar
    else if (stil !== 'yok') { const g = no && ayar.gecis ? GECIS_SESI[ayar.gecis] : null; if (g) efektler.push({ ms: bas, ad: g, oncelik: 3 }); if (ayar.sonra?.kamera === 'atla' && stil !== 'sakin') efektler.push({ ms: sozBit, ad: 'ruzgar', oncelik: 2 }); }
  });
  /** Dilimin altyazısı. Yazı kesmeden ve söz bitince yapılan kamera işinden önce kalkar, cümle sonunda bölünür. */
  function yaziYap(d: Dilim, vurgu: [number, number] | null, enGec: number): Yazi[] {
    const l: number[][] = []; for (let i = d.i; i < d.j; i++) { if (!sade(sozler[i]!.soz)) continue; const o = l.at(-1); if (o && !bitirir(sozler[o.at(-1)!]!.soz)) o.push(i); else l.push([i]); }
    return l.flatMap((c, k) => { const kelimeler = c.map((i) => ({ kelime: sozler[i]!.soz, basMs: sozler[i]!.bas, bitMs: sozler[i]!.son })), boyali = vurgu ? c.flatMap((i, m) => (i >= vurgu[0] && i < vurgu[1] ? [m] : [])) : [], sonraki = l[k + 1]; return yaziBol({ metin: '', basMs: kelimeler[0]!.basMs, sonMs: kelimeler.at(-1)!.bitMs, kelimeler, vurguYeri: boyali.length ? [boyali[0]!, boyali.at(-1)! + 1] : null }, sonraki ? sozler[sonraki[0]!]!.bas : enGec); }).map((y) => ({ ...y, bas: Math.max(y.bas, d.bas) }));
  }

  // Söz bitince karakter kameraya BAKIS kadar sessizce bakar
  const son = cekimler.at(-1)!, ifade = son.tur === 'karakter' ? son.ayar.ifade : ''; cekimler.push({ bas: son.son, son: son.son + BAKIS, tur: 'karakter', ayar: { ...bosCekim(''), ifade }, ifadeAni: ifade ? son.son : null, poz: '', pozAni: son.son, kadraj: son.tur === 'karakter' && son.kadraj === 'yakin' ? 'orta' : 'yakin', sozler: [], sozBit: son.son });
  return { cekimler, yazilar, efektler: efektSec(efektler).flatMap((e) => { const t = ikinciVurus.get(e.ms); return t ? [e, { ms: t, ad: e.ad }] : [e]; }), bulunamayan };
}
/** İki vuruşun arası ve yumruğun değdiği süre; yürüyüşte bir adımın süresi (sinema karesi). */
const VURUS = 6, DEGME = 3, ADIM = 7;
/** İki çizimin yer değiştirdiği anlar. vur: çekimin başında iki değme. gitgel: söz bitene kadar sırayla, sonda birinci çizim kalır. degis: vurgu sözünde, vurgu yoksa çekimin ortasında bir kez. */
function yerDegis({ ikinci, gecis }: CekimAyari, bas: number, son: number, sozBit: number, vurgu: number | null): number[] {
  if (!ikinci) return []; if (ikinci.nasil === 'degis') return [vurgu ?? (bas + son) / 2];
  // Değme ile sesi aynı karede olsun diye anlar sinema karesine oturur; geçişli çekimde vuruş geçişin sonunu bekler
  if (ikinci.nasil === 'vur') { const t = Math.ceil((bas + Math.min(GECIS_MS[gecis || 'kesme'], (son - bas) * 0.4)) / KARE) + 3; return [t, t + DEGME, t + VURUS, t + VURUS + DEGME].map((k) => k * KARE); }
  const n = Math.floor((sozBit - bas) / (ADIM * KARE)); return Array.from({ length: n - (n % 2) }, (_, i) => bas + (i + 1) * ADIM * KARE);
}
/** Gözün kapalı kaldığı süre (ms). */
export const KIRPMA = 3 * KARE;
/** Karakterin göz kırptığı anlar. Aynı plan hep aynı anları verir. 2,5-4,5 saniyede bir gelir; kesmenin hemen ardına, poz değişimine ve vurgulanan söze denk gelirse uygun ilk ana kayar. */
export function kirpmalar({ cekimler }: Pick<CekimPlani, 'cekimler'>): number[] {
  const l: number[] = [], bit = cekimler.at(-1)?.son ?? 0, tohum = cekimler.reduce((t, x) => (t * 31 + Math.round(x.bas) + x.sozler.length) % 1_000_003, 7);
  const uygun = (t: number) => { const x = cekimler.find((c) => t >= c.bas && t < c.son), son = t + KIRPMA, v = x?.vurguAni; return !!x && x.tur === 'karakter' && t >= x.bas + 10 * KARE && son <= x.son - 2 * KARE && !(v && son > v[0] - 2 * KARE && t < v[1]) && !(x.pozAni > x.bas + 1 && son > x.pozAni - 3 * KARE && t < x.pozAni + 5 * KARE); };
  for (let t = 900 + 1200 * rasgele(tohum); t < bit; t += KARE) if (uygun(t)) { l.push(t); t += 2500 + 2000 * rasgele(tohum + 17 * l.length) - KARE; } return l;
}
/** İkinci çizimin çekimde ilk göründüğü an (ms, filmin başından); hiç görünmüyorsa -1. */
export function ikinciAni(x: PlanliCekim): number { const l = x.ikinciAnlari ?? []; return l.filter((t) => t <= x.bas).length % 2 ? x.bas : (l.find((t) => t > x.bas && t < x.son) ?? -1); }
/** O anda ikinci çizim mi görünüyor? */
export const ikinciMi = (x: PlanliCekim, ms: number): boolean => (x.ikinciAnlari ?? []).filter((t) => ms >= t - 0.5).length % 2 === 1;
/** Karakter çekiminin arkasındaki resim: kendi ayarı, yoksa önceki, o da yoksa sonraki karakter çekimininki. Hiçbirinde yoksa boş. */
export function arkaBul(cekimler: readonly Pick<PlanliCekim, 'tur' | 'ayar'>[], no: number): string {
  const l = cekimler.map((c) => (c.tur === 'karakter' ? c.ayar.arka : '')); return l[no] || l.slice(0, no).findLast(Boolean) || l.slice(no + 1).find(Boolean) || '';
}
