/** Tek sahnenin karesini çizer. Önizleme, küçük örnekler ve video aynı işlevi kullanır; sonuç yalnız zamana ve sahneye bağlıdır. */
import { AYAK, BOY, EN, HZ, type Fps, type Proje, type Sahne } from '../ortak.ts';
import { drawRig, type Keskin, type Oyuncu, type Pose, YEREL } from '../rig/index.ts';
import type { Kelime } from '../kurgu/cumle.ts';
import { type Zarf, zarfCikar } from '../ses/zarf.ts';
import { type Iskelet, omurgaCiz } from './omurga.ts';
import type { Bolum } from './jest.ts';
import { type Bolge, Kontur, type KonturTuru } from './kontur.ts';
import { gozKapali, pozKur, UC } from './poz.ts';
import { karakterCiz } from '../cekim/ciz.ts';
import { kuklaCiz } from '../kukla/ciz.ts';
import { kuklaPozu } from '../kukla/poz.ts';
import type { Kukla, Poz, Rol } from '../kukla/tur.ts';
import { acikOku } from '../ses/zarf.ts';
import { kis } from './zaman.ts';
import { ayakYeri, zeminCiz } from './zemin.ts';

export interface SahneSesi { pcm: Float32Array; zarf: Zarf; /** yazıya dökülen kelimeler; varsa altyazı zamanı bunlardan gelir */ kelimeler?: readonly Kelime[] }
export const sesHazirla = (pcm: Float32Array): SahneSesi => ({ pcm, zarf: zarfCikar(pcm, HZ) });
export const SESSIZ: SahneSesi = { pcm: new Float32Array(0), zarf: { acik: new Float32Array(0), vuruslar: [] } };
/** İskeleti ölçülmemiş (kodla veya katmanla çizilen) karakterde boyun ve bel yüzün yerinden tahmin edilir. */
const iskelet = (o: Oyuncu): Iskelet => o.iskelet ?? { x: YEREL / 2, boyun: [o.yuz + 90, o.yuz + 170], bel: [o.yuz + 290, o.yuz + 400] };

/** Çekim listesi olmayan yerde (boş sahne, küçük örnek, cümleye konan resim) kuklanın duruşu. Ayakta nefes alır, konuşurken anlatır; ağzı sesin gücünden seçilir. */
const BEKLER: Rol = [{ ms: 0, eylem: 'dur' }], ANLATIR: Rol = [{ ms: 0, eylem: 'dur' }, { ms: 400, eylem: 'anlat' }];
function kuklaDurusu(k: Kukla, ms: number, anlatir: boolean, agiz: number): Poz {
  const { agizlar } = k.baslar.get('sakin'), sekil = agiz < 0.08 ? 'kapali' : agiz < 0.28 && 'az' in agizlar ? 'az' : agiz < 0.55 && 'e' in agizlar ? 'e' : 'a'; return { ...kuklaPozu(k, anlatir ? ANLATIR : BEKLER, null, ms % 600_000), sekil, konus: sekil !== 'kapali' };
}

/** Sesten önceki ve sonraki pay (ms). */
export const ONCE = 200, SONRA = 350;
/** Sahnenin kare sayısı. Ses bitmeden sahne bitmez. */
export const sahneKaresi = (pcm: Float32Array, fps: Fps) => Math.ceil((((pcm.length / HZ) * 1000 + ONCE + SONRA) * fps) / 1000);

/** olcek: karakterin 1000 birimlik alanının büyütmesi. yuzY: yüzün ekrandaki yeri; yoksa karakter yere basar. kafa: başın kare boyuna oranının sınırları; küçük kafalı uzun karakterin yüzü de seçilir. */
const KADRAJ: Record<Sahne['kadraj'], { olcek: number; yuzY?: number; kafa?: readonly [number, number] }> = { uzak: { olcek: 0.95 }, orta: { olcek: 1.45, yuzY: 455, kafa: [0.16, 0.19] }, yakin: { olcek: 1.85, yuzY: 520, kafa: [0.205, 0.235] } };
/** Vurgu çekiminde başın kare boyuna oranı. */
const YUZE = 0.27;
/** Boydan karede karakterin boyu karenin en az bu kadarıdır; kenardan taşacaksa daha küçük kalır. */
const EN_AZ_BOY = 0.6;
/** Boydan karede başın boyu en çok bu kadar olur; iri başlı karakterde yakın kareye yer kalır. */
const UZAK_BAS = 0.28;
/** Ayağın karede duracağı yer. */
const altYeri = (t: Proje['tarz'], resimMi: boolean, o?: Oyuncu) => (o?.kesik ? BOY + 24 : ayakYeri(t, resimMi));
/** Ayağı karede görünen karakterin en çok büyüyebileceği sınır: başının eni ve boyu, kareye oranla. */
type Sinir = readonly [en: number, boy: number];
const SINIR: Record<Sahne['kadraj'], Sinir> = { uzak: [1, 1], orta: [0.86, 0.42], yakin: [1, 0.5] };
const kafaya = (o: Oyuncu, olcek: number, kafa?: readonly [number, number]) => { if (!kafa) return olcek; const b = kafaKutusu(o)[3] / BOY; return Math.min(2.7, Math.max(kafa[0] / b, Math.min(kafa[1] / b, olcek))); };
const PAY = 60, TAM = YEREL + 2 * PAY;
function yerlesim(t: Proje['tarz'], kadraj: Sahne['kadraj'], resimMi: boolean, yuz: number, o?: Oyuncu, yuze = false): KarakterYeri {
  const { olcek: ol, yuzY, kafa } = KADRAJ[kadraj], yer = altYeri(t, resimMi, o), b = o && basis(o); let olcek = o ? kafaya(o, ol, yuze ? [YUZE, YUZE] : kafa) : ol; if (kadraj === 'yakin' && o) olcek = Math.max(olcek, 1.07 * yerlesim(t, 'orta', resimMi, yuz, o).olcek);   // ayağı yere değsin diye büyüyen karakterde yakın kare ortadan küçük kalmaz
  if (yuzY === undefined && o && b) olcek = Math.max(Math.min(olcek, (UZAK_BAS * BOY) / kafaKutusu(o)[3]), Math.min((EN_AZ_BOY * BOY) / (b.ayak - b.ust), (EN - 28) / b.en));
  const k = { olcek, yer, x: EN / 2 - (YEREL / 2) * olcek, y: yuzY === undefined ? yer - (b?.ayak ?? AYAK) * olcek : yuzY - yuz * olcek }; if (o && yuzY !== undefined) bastir(k, o, yer, SINIR[kadraj]); return k;
}
/** Kısa veya iri başlı karakterin ayağı yakın karede de görünür. O zaman karakter yere değene kadar büyür, yetmezse aşağı iner; havada durmaz. */
function bastir(k: KarakterYeri, o: Oyuncu, alt: number, [en, boy]: Sinir) {
  const b = basis(o), yuzY = k.y + o.yuz * k.olcek, orta = k.x + (YEREL / 2) * k.olcek; if (k.y + b.ayak * k.olcek >= alt) return; const kafa = kafaKutusu(o);
  k.olcek = Math.max(k.olcek, Math.min((alt - yuzY) / Math.max(1, b.ayak - o.yuz), (en * EN) / kafa[2], (boy * BOY) / kafa[3])); k.x = orta - (YEREL / 2) * k.olcek; k.y = Math.max(yuzY - o.yuz * k.olcek, alt - b.ayak * k.olcek);
}
/** Karede görsel varken karakterin yeri: yanda kâğıda yer açar, ekranı kaplayan resimde alt köşeye iner. */
const GORSELLI = { yan: { olcek: 1.12, x: 118, yuzY: 742, kafa: [0.124, 0.147] }, tam: { olcek: 0.82, x: 170, yuzY: 868, kafa: [0.091, 0.108] } } as const;
export type KarakterYeri = { olcek: number; yer: number; x: number; y: number };
/** Çizilecek çekim. yuze: vurgu için yüze çok yaklaşır, eller görünmez. */
export type CekimBicimi = Pick<Sahne, 'kadraj' | 'hareket'> & { yuze?: boolean };
/** Karakterin 1000 birimlik alanının ekrandaki yeri. El kareden taşmaz. */
export function karakterYeri(t: Proje['tarz'], s: CekimBicimi, resimMi: boolean, o: Oyuncu, g?: KurguAni | null): KarakterYeri {
  if (g?.gorsel) { const { olcek: ol, x, yuzY, kafa } = GORSELLI[g.gorsel.yer], olcek = kafaya(o, ol, kafa), k = { olcek, yer: BOY + 200, x: 0, y: yuzY - o.yuz * olcek }, [sol, sag] = s.hareket === 'bekle' ? [0, 0] : uzanim(o, s.hareket), orta = Math.min(EN - 14 - sag * olcek, Math.max(14 + sol * olcek, EN / 2 - g.gorsel.yon * x)); k.x = orta - (YEREL / 2) * olcek; bastir(k, o, g.gorsel.yer === 'tam' ? BOY + 20 : altYeri(t, resimMi, o), [0.5, 0.3]); return k; }
  const k = yerlesim(t, s.kadraj, resimMi, o.yuz, o, s.yuze); if (s.kadraj === 'uzak') return k; const yuzde = (x: KarakterYeri) => { if (o.yuzX !== undefined) x.x = EN / 2 - o.yuzX * x.olcek; return x; }; if (s.yuze) return yuzde(k); const y = { ...k }, [sol, sag] = s.hareket === 'bekle' ? [0, 0] : uzanim(o, s.hareket), [a, b] = eller(o); if (sol || sag) elSigsin(k, [sol, sag], o.yuz); elSigsin(y, [Math.max(sol, a), Math.max(sag, b)], o.yuz); const son = y.olcek >= k.olcek * EN_COK_KUCUK ? y : k; son.y = Math.max(son.y, k.yer - basis(o).ayak * son.olcek); return yuzde(son);
}
/** Boydan kadrajda ekrandaki noktanın karakterin 1000 birimlik alanındaki yeri. */
export function alandaki(t: Proje['tarz'], x: number, y: number): [number, number] { const k = yerlesim(t, 'uzak', !!t.resim, 0); return [(x - k.x) / k.olcek, (y - k.y) / k.olcek]; }

export interface An { ses: SahneSesi; /** sahnenin sesi içindeki zaman; ses başlamadan eksi olur */ sesMs: number; sureMs: number; /** filmin veya önizlemenin başından beri geçen zaman */ tamMs: number; resim: CanvasImageSource | null; /** kayıt sırasında mikrofondan gelen ağız açıklığı */ agiz?: number | undefined; kurgu?: KurguAni | null }
/** Kurgulu karenin kamerası ve görseli. */
export interface KurguAni { bolumler: readonly Bolum[]; /** karakterin yüzüne göre büyütme */ yakin: number; gorsel: { yer: 'yan' | 'tam'; yon: -1 | 1; /** görsele dönme payı, 0-1 */ bakis: number; ciz: (c: CanvasRenderingContext2D) => void } | null }
/** Kuklanın 1000 birimlik alandaki boyu. */
const KUKLA_BOYU = 900;
const YAKINLAS = 1.035, KENAR = EN / 2 - 14, KAY = 90;
const uzanimlar = new WeakMap<Oyuncu, Map<string, readonly [number, number]>>();
/** Kalkan kol karakterin ortasından sola ve sağa kaç birim uzanıyor? Yalnız duruş değişince beliren yer ölçülür, gövde sayılmaz. */
function uzanim(o: Oyuncu, hareket: keyof typeof UC): readonly [number, number] {
  let m = uzanimlar.get(o); if (!m) uzanimlar.set(o, (m = new Map())); const eski = m.get(hareket); if (eski) return eski; const N = 150, z = N / TAM, c = tuval(N, N, true);
  const alfa = ([armR, elbowR, armL, elbowL]: readonly [number, number, number, number]) => { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, N, N); c.setTransform(z, 0, 0, z, PAY * z, PAY * z); const poz: Pose = { timeMs: 0, mouth: 0, browL: 0, browR: 0, armL, armR, elbowL, elbowR }; drawRig(c, o.acik, poz); o.ustune?.(c, poz); return c.getImageData(0, 0, N, N).data; }, dur = alfa([8, 6, 8, 6]); let sol = 0, sag = 0;
  for (const u of UC[hareket]) alfa(u).forEach((v, i) => { if (i % 4 === 3 && v > 90 && dur[i]! < 40) { const x = (((i >> 2) % N) + 0.5) / z - PAY - YEREL / 2; sol = Math.max(sol, -x); sag = Math.max(sag, x); } }); const y = [sol, sag] as const; m.set(hareket, y); return y;
}
const kafalar = new WeakMap<Oyuncu, readonly [number, number, number, number]>(); let olcTuvali: CanvasRenderingContext2D | null = null;
/** Karakterin 1000 birimlik alanında dolu piksellerin kutusu. uyar: pikselin sayılıp sayılmayacağı. */
function kutula(o: Oyuncu, poz: Pose, uyar: (i: number, d: Uint8ClampedArray) => boolean, N = 150): [number, number, number, number] | null {
  const z = N / TAM, c = N === 150 ? (olcTuvali ??= tuval(N, N, true)) : tuval(N, N, true); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, N, N); c.setTransform(z, 0, 0, z, PAY * z, PAY * z); drawRig(c, o.acik, poz); o.ustune?.(c, poz); const d = c.getImageData(0, 0, N, N).data; let a = N, b = N, e = -1, f = -1; for (let i = 0; i < N * N; i++) if (uyar(i, d)) { const x = i % N, y = (i / N) | 0; if (x < a) a = x; if (x > e) e = x; if (y < b) b = y; if (y > f) f = y; } return e < 0 ? null : [a / z - PAY, b / z - PAY, (e + 1 - a) / z, (f + 1 - b) / z];
}
const DURGUN: Pose = { timeMs: 0, mouth: 0, browL: 0, browR: 0, armL: 8, armR: 8, elbowL: 6, elbowR: 6 };
/** Karakterin 1000 birimlik alanda dolu yeri: tepesi, eni, ayağının altı ve yere değen bölümün ortası ile eni. */
interface Basis { ust: number; ayak: number; en: number; x: number; taban: number }
const basislar = new WeakMap<Oyuncu, Basis>();
/** Ayak, resmin alt kenarından değil dolu piksellerden bulunur. */
export function basis(o: Oyuncu): Basis {
  let b = basislar.get(o); if (b) return b; const N = 560, z = N / TAM, dolu = (i: number, d: Uint8ClampedArray) => d[i * 4 + 3]! > 128, k = o.kukla ? null : kutula(o, DURGUN, dolu, N); if (!k) b = { ust: AYAK - KUKLA_BOYU, ayak: AYAK, en: 400, x: YEREL / 2, taban: 300 };
  else { const ayak = k[1] + k[3], t = kutula(o, DURGUN, (i, d) => dolu(i, d) && (((i / N) | 0) + 0.5) / z - PAY > ayak - 0.05 * k[3], N) ?? k; b = { ust: k[1], ayak, en: k[2], x: t[0] + t[2] / 2, taban: t[2] }; } basislar.set(o, b); return b;
}
/** Ayağın altındaki yumuşak gölge. Karakterden önce çizilir; ayak karede görünmüyorsa gölge de karenin dışında kalır. */
function golgele(c: CanvasRenderingContext2D, k: KarakterYeri, b: Basis) {
  const r = 0.62 * Math.max(b.taban, 0.12 * (b.ayak - b.ust)) * k.olcek, y = k.y + b.ayak * k.olcek; if (y - r * 0.2 > BOY) return; c.save(); c.translate(k.x + b.x * k.olcek, y - 0.03 * r); c.scale(r, r * 0.17); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); for (const [u, a] of [[0, 0.5], [0.55, 0.36], [0.82, 0.14], [1, 0]] as const) g.addColorStop(u, `rgba(30,22,28,${a})`); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore();
}
/** Başın kutusu, karakterin 1000 birimlik alanında. */
export function kafaKutusu(o: Oyuncu): readonly [number, number, number, number] { let k = kafalar.get(o); if (!k) { const alt = iskelet(o).boyun[0], N = 150, z = N / TAM; kafalar.set(o, (k = kutula(o, DURGUN, (i, d) => (((i / N) | 0) + 0.5) / z - PAY < alt && d[i * 4 + 3]! > 90) ?? [350, o.yuz - 150, 300, 260])); } return k; }
/** Verilen duruşta ellerin kutuları. El, bilek döndürülünce yeri değişen parçadır. */
export function elKutulari(o: Oyuncu, poz: Pose): [number, number, number, number][] {
  const l: [number, number, number, number][] = []; let ilk: Uint8ClampedArray | null = null; kutula(o, { ...poz, mouth: 0, browL: 0, browR: 0 }, (i, d) => { if (!i) ilk = d; return false; }); for (const y of ['handR', 'handL'] as const) { const k = kutula(o, { ...poz, mouth: 0, browL: 0, browR: 0, [y]: (poz[y] ?? 0) + 40 }, (i, d) => ilk![i * 4 + 3]! > 90 && Math.abs(ilk![i * 4 + 3]! - d[i * 4 + 3]!) + Math.abs(ilk![i * 4]! - d[i * 4]!) + Math.abs(ilk![i * 4 + 1]! - d[i * 4 + 1]!) > 70); if (k) l.push(k); } return l;
}
/** Karakterin alanından karede görünen bölüm. Gövde eğilince kenardan içeri girecek yer için pay bırakır. */
function gorunen(k: KarakterYeri): Bolge { const PAYI = 70, bas = (u: number) => Math.max(-PAY, (-PAYI - u) / k.olcek), son = (u: number, en: number) => Math.min(YEREL + PAY, (en + PAYI - u) / k.olcek), x = bas(k.x), y = bas(k.y); return { x, y, en: Math.max(1, son(k.x, EN) - x), boy: Math.max(1, son(k.y, BOY) - y) }; }
export class Cizer {
  private a = tuval(TAM, TAM); private b = tuval(TAM, TAM); private kontur = new Kontur(); /** son karenin karakterini 1000 birimlik alanda çizer */ private govde: (c: CanvasRenderingContext2D) => void = () => undefined;
  /** Son çizilen karakterin katmanı: bir birime düşen piksel ve alanın ilk noktasının katmandaki yeri. */
  private katman = { yogunluk: 1, x: PAY, y: PAY };
  ciz(c: CanvasRenderingContext2D, p: Pick<Proje, 'tarz' | 'mizac'>, s: CekimBicimi, o: Oyuncu, { ses, sesMs, sureMs, tamMs, resim, agiz, kurgu }: An): void {
    // Seti olan karakter burada yalnız önizlenir: kapalı pozda durur, ağzı sesin gücüne göre çizilmiş ağızlardan seçilir. Görselli kurguda aynı çizimden kurulan tek resim kullanılır
    if (o.set && !kurgu) { const a = agiz ?? acikOku(ses.zarf, sesMs); c.clearRect(0, 0, EN, BOY); if (resim) kapla(c, resim); else zeminCiz(c, p.tarz); karakterCiz(c, o.set, null, { ms: tamMs, bas: 0, son: 1e9, poz: '', pozAni: 0, kadraj: s.kadraj === 'yakin' ? 'yakin' : 'orta', kamera: 'sabit', sekil: a < 0.08 ? 'kapali' : a < 0.28 ? 'az' : a < 0.55 ? 'e' : 'a' }); renkVer(c, p.tarz.renk); return; }
    const g = kurgu?.gorsel, k = karakterYeri(p.tarz, s, !!resim, o, kurgu), t = kis((sesMs + ONCE) / Math.max(1, sureMs + ONCE + SONRA)), yakinlas = kurgu ? kurgu.yakin : 1 + (YAKINLAS - 1) * t, odak = kurgu ? k.y + o.yuz * k.olcek : BOY * 0.45;
    c.save(); c.clearRect(0, 0, EN, BOY); c.translate(EN / 2, odak); c.scale(yakinlas, yakinlas); c.translate(-EN / 2, -odak);
    if (g?.yer === 'tam') g.ciz(c); else { if (resim) kapla(c, resim); else zeminCiz(c, p.tarz); g?.ciz(c); }
    if (g?.yer !== 'tam' && !o.kesik) golgele(c, k, basis(o));
    if (o.kukla) { const { kukla } = o; c.translate(k.x, k.y); c.scale(k.olcek, k.olcek); kuklaCiz(c, kukla, kuklaDurusu(kukla, tamMs, s.hareket !== 'bekle', agiz ?? acikOku(ses.zarf, sesMs)), { x: YEREL / 2, y: AYAK, olcek: KUKLA_BOYU / kukla.boy }); c.restore(); renkVer(c, p.tarz.renk); return; }
    const poz = pozKur(sesMs, tamMs, sureMs, ses.zarf, s.hareket, p.mizac, o.beden, kurgu?.bolumler); if (g) { poz.govde.bas += 5 * g.yon * g.bakis; poz.govde.egim += 1.1 * g.yon * g.bakis; poz.browL = Math.max(poz.browL, 0.45 * g.bakis); poz.browR = Math.max(poz.browR, 0.45 * g.bakis); } if (agiz !== undefined) poz.mouth = kis(agiz); this.karakter(o, poz, (c.getTransform().a / yakinlas) * k.olcek);
    if (p.tarz.cizgi !== 'ince') this.cevrele(poz, p.tarz.cizgi, gorunen(k), k.olcek, yakinlas); this.b.drawImage(this.a.canvas, 0, 0);
    c.translate(k.x, k.y); c.scale(k.olcek, k.olcek); const { yogunluk, x, y } = this.katman; c.imageSmoothingQuality = (c.getTransform().a / yakinlas) > 1.2 * yogunluk ? 'high' : 'low';   // küçültmede fark görünmez, ekran kartı olmayan bilgisayarda kare iki kat hızlı çıkar
    omurgaCiz(c, this.b.canvas, x, y, yogunluk, iskelet(o), poz.govde); c.restore(); renkVer(c, p.tarz.renk);
  }
  /** Karakteri a'ya çizer, b'yi boşaltır. gereken: karede bir birime düşen piksel. 1'den çoksa kaynak resmin ayrıntısı kullanılır; azsa fark görünmez. */
  private karakter(o: Oyuncu, poz: Pose, gereken: number) {
    const kapali = !!o.kapali && gozKapali(poz.timeMs), keskin: Keskin | null = gereken > 1 && !kapali ? (o.keskin ?? null) : null, q = keskin?.yogunluk ?? 1, N = Math.ceil(TAM * q) + (keskin ? 1 : 0), yer = (n: number) => Math.round((PAY + n) * q) - n * q, tx = keskin ? yer(keskin.x) : PAY, ty = keskin ? yer(keskin.y) : PAY; this.katman = { yogunluk: q, x: tx / q, y: ty / q };
    const { a, b } = this; for (const x of [a, b]) { if (x.canvas.width !== N) x.canvas.width = x.canvas.height = N; x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, N, N); }
    this.govde = (c) => { drawRig(c, kapali ? o.kapali! : (keskin ?? o).acik, poz); (keskin ?? o).ustune?.(c, poz); }; a.save(); a.setTransform(q, 0, 0, q, tx, ty); this.govde(a); a.restore();
  }
  /** Seçilen çizgiyi b'ye, karakterin altına çizer. Hazır çizimler kendi mürekkebini taşır; bu onun dışına eklenir. */
  private cevrele(poz: Pose, tur: KonturTuru, yer: Bolge, olcek: number, yakinlas: number) {
    const { yogunluk: q, x, y } = this.katman, { b } = this; b.save(); b.setTransform(q, 0, 0, q, x * q, y * q); this.kontur.ciz(b, this.govde, yer, olcek, yakinlas, tur, poz.timeMs); b.restore();
  }
}
/** Yakın çekimde kalkan el kareden taşmasın: karakter önce yana kayar, yetmezse biraz küçülür. Yüzün yüksekliği değişmez. */
/** Yanda duran eller kareden yarım taşıyorsa karakter en çok bu kadar küçülür. Kolu çok açık çizimde yüzün büyüklüğü korunur. */
const EN_COK_KUCUK = 0.86, durgunlar = new WeakMap<Oyuncu, readonly [number, number]>();
/** Yanda duran ellerin karakterin ortasından sola ve sağa uzaklığı. */
function eller(o: Oyuncu): readonly [number, number] { let y = durgunlar.get(o); if (!y) { const l = elKutulari(o, DURGUN), sol = Math.max(0, ...l.map((k) => YEREL / 2 - k[0])), sag = Math.max(0, ...l.map((k) => k[0] + k[2] - YEREL / 2)), en = Math.max(sol, sag); durgunlar.set(o, (y = [en, en])); } return y; }
function elSigsin(k: { olcek: number; x: number; y: number }, [sol, sag]: readonly [number, number], yuz: number) {
  const yuzY = k.y + yuz * k.olcek, ol = Math.min(k.olcek, (2 * KENAR) / (sol + sag || 1) / YAKINLAS, (KENAR + KAY) / (Math.max(sol, sag) || 1) / YAKINLAS), tas = (u: number) => Math.max(0, u * ol * YAKINLAS - KENAR); k.olcek = ol; k.x = EN / 2 - (YEREL / 2) * ol + tas(sol) - tas(sag); k.y = yuzY - yuz * ol;
}
/** olcum: pikseli okunacak tuval. İşlemcide çizilir; ekran kartında ölçüm, tuvalin kaçıncı okunuşu olduğuna göre değişebilir ve kareyi çizen işçiler ayrı yer bulur. */
function tuval(en: number, boy: number, olcum = false): CanvasRenderingContext2D { const t = document.createElement('canvas'); t.width = en; t.height = boy; return t.getContext('2d', olcum ? { willReadFrequently: true } : undefined)!; }
/** Resmi oranını bozmadan bütün kareyi kaplayacak biçimde çizer. */
function kapla(c: CanvasRenderingContext2D, r: CanvasImageSource) { const { width: w, height: h } = r as HTMLCanvasElement, z = Math.max(EN / w, BOY / h); c.drawImage(r, (EN - w * z) / 2, (BOY - h * z) / 2, w * z, h * z); }
/** Bütün kareye uygulanan renk: karakter motorundan bağımsızdır. */
export function renkVer(c: CanvasRenderingContext2D, renk: Proje['tarz']['renk']) {
  if (renk === 'canli') return; c.save(); const boya = (islem: GlobalCompositeOperation, r: string, guc = 1) => { c.globalCompositeOperation = islem; c.globalAlpha = guc; c.fillStyle = r; c.fillRect(0, 0, EN, BOY); };
  if (renk === 'pastel') { boya('saturation', '#808080', 0.35); boya('screen', '#6b6276', 0.75); } else if (renk === 'mavi') { boya('color', '#2352a0'); boya('screen', '#16356b', 0.8); } else boya('saturation', '#808080');
  c.restore();
}
