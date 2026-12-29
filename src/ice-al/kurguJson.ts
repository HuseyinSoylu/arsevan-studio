/** Sohbetten gelen kurguyu okur ve cümlelere koyar. Bilinmeyen değeri program kendi seçer; okunamayan cevap var olan kurguya dokunmaz. */
import { ArsHata } from '../hatalar.ts';
import { type Duzen, duzenCoz, nesne, type Proje, SINIR } from '../ortak.ts';
import { duzenAl, type FilmCumlesi } from '../kurgu/plan.ts';
import { jsonBul, kacisCoz, sorudanAyir, tabloOku, yalin } from './cevap.ts';
import { EN_COK } from './senaryoJson.ts';

/** Bir videoda sohbetin isteyebileceği görsel sayısı. */
export const EN_COK_GORSEL = 3;
export interface CumleKurgusu { /** filmdeki sırası, 0'dan başlar */ no: number; duzen: Pick<Duzen, 'kadraj' | 'hareket' | 'gecis' | 'efekt' | 'vurgu' | 'yer' | 'tarif'> }
const KURGU_ALANI: Record<string, string> = { kamera: 'kamera', hareket: 'hareket', gecis: 'gecis', vurgu: 'vurgu', efekt: 'efekt', gorsel: 'gorsel', yer: 'yer' }, ETIKET = /(?<![a-z])(kamera|hareket|gecis|vurgu|efekt|gorsel|yer)\**\s*[:=]\s*/g;
const YOK = /^(?:yok|hayir|bos|null|none|gerek yok|-|–|—)?[.\s]*$/;
/** Düz yazılmış satırı alanlarına ayırır: "Kamera: yakın | Hareket: selam". */
function satirAlanlari(x: string): Record<string, string> {
  const y = yalin(x), l = [...y.matchAll(ETIKET)], o: Record<string, string> = {}; l.forEach((e, i) => { o[KURGU_ALANI[e[1]!]!] ??= x.slice(e.index + e[0].length, l[i + 1]?.index).replace(/^[\s*"“”]+|[\s*"“”|;,•–—-]+$/g, ''); }); return o;
}
/** Cümle cümle yazılmış kurgu. Tabloda her satır, düz yazıda "1." ile başlayan her parça bir cümledir. */
function yazidan(m: string): Record<string, unknown>[] {
  const t = tabloOku(m), l: { no: number; alan: Record<string, string> }[] = []; if (t) { const [bas, ...satirlar] = t, alan = bas!.map((x) => KURGU_ALANI[yalin(x).trim()] ?? ''); satirlar.forEach((s, i) => l.push({ no: Number(/\d+/.exec(s[0] ?? '')?.[0] ?? i + 1), alan: Object.fromEntries(s.map((x, j) => [alan[j]!, x]).filter(([a]) => a)) as Record<string, string> })); }
  else { const p = m.split(/^[^\p{L}\p{N}\n]*(?:cümle\s*)?(\d{1,3})\s*[*.):–—-]+/gimu); for (let i = 1; i < p.length; i += 2) l.push({ no: Number(p[i]), alan: satirAlanlari(p[i + 1]!.replace(/\n/g, ' | ')) }); }
  return l.filter((x) => Object.keys(x.alan).length).map(({ no, alan }) => { const g = alan.gorsel ?? '', yer = /\s*\((yan|tam)[^)]*\)\s*\.?$/iu.exec(g), kelime = (x: string | undefined) => (/[a-z]+/.exec(yalin(x ?? '')) ?? [''])[0]; return { no, kamera: kelime(alan.kamera), hareket: kelime(alan.hareket), gecis: kelime(alan.gecis), efekt: kelime(alan.efekt), vurgu: YOK.test(yalin(alan.vurgu ?? '')) ? '' : alan.vurgu, gorsel: YOK.test(yalin(g)) ? null : { tarif: g.slice(0, yer?.index), yer: (yer?.[1] ?? kelime(alan.yer)).toLowerCase() === 'tam' ? 'tam' : 'yan' } }; });
}
/** Yarım kalan JSON'da tamam olan cümleler. */
const tamOlanlar = (m: string): unknown[] => (m.match(/\{[^{}]*(?:\{[^{}]*\}[^{}]*)?\}/g) ?? []).map(jsonBul).filter((x) => 'no' in nesne(x));
/** adet: videodaki cümle sayısı. Cevapta olmayan cümlenin kurgusu değişmez. */
export function kurguOku(metin: string, adet: number): CumleKurgusu[] {
  if (new TextEncoder().encode(metin).length > EN_COK) throw new ArsHata('ARS-403'); const m = sorudanAyir(metin), v = jsonBul(m), temiz = kacisCoz(m), kodda = Array.isArray(v) ? v : Object.values(nesne(v)).find((x) => Array.isArray(x)) as unknown[] | undefined, liste = kodda ?? [...tamOlanlar(temiz), ...yazidan(temiz)];
  if (!liste.length) throw new ArsHata(v === undefined ? 'ARS-401' : 'ARS-402'); const l = new Map<number, CumleKurgusu>(); let gorsel = 0;
  for (const h of liste.slice(0, 1000)) {
    const x = nesne(h), no = Number(x.no) - 1; if (!Number.isInteger(no) || no < 0 || no >= adet || l.has(no)) continue; const g = nesne(x.gorsel), tarif = typeof g.tarif === 'string' ? g.tarif.trim().slice(0, SINIR.metin) : '', konur = !!tarif && gorsel < EN_COK_GORSEL; if (konur) gorsel++;
    const { kadraj, hareket, gecis, efekt, vurgu, yer } = duzenCoz({ kadraj: x.kamera, hareket: x.hareket, gecis: x.gecis, efekt: x.efekt, vurgu: x.vurgu, yer: g.yer }); l.set(no, { no, duzen: { kadraj, hareket, gecis, efekt, vurgu, yer, tarif: konur ? tarif : '' } });
  }
  if (!l.size) throw new ArsHata('ARS-402'); return [...l.values()];
}
/** Kurguyu cümlelere yazar. Kullanıcının koyduğu görsel yerinde kalır. sahneler: filmdeki sahneler, sesi olmayanlar dışında. */
export function kurguKoy(sahneler: Proje['sahneler'], cumleler: readonly FilmCumlesi[], l: readonly CumleKurgusu[]) { for (const { no, duzen } of l) { const c = cumleler[no]!, d = duzenAl(sahneler[c.sahne]!, c); Object.assign(d, duzen, d.resim || d.sahne ? { tarif: '', yer: d.yer } : {}); } }
