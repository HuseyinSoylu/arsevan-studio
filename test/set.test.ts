import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { agizPlani, harfler, type Kelime, SEKILLER } from '../src/cekim/agiz.ts';
import { type Cizim, type Resim, setHazirla, yamaKoy } from '../src/cekim/set.ts';
import { agizDizisi, agizSec } from '../src/cekim/ciz.ts';
import { rasgele } from '../src/sahne/zaman.ts';
import { pngOku } from './setPng.ts';
import { oynat, piksel, type Secenek, yuz as yuzCiz } from './setYuz.ts';

const ad = (p: Uint8Array) => [...p].map((x) => SEKILLER[x]!), kosu = (p: Uint8Array) => { const r: { s: number; n: number }[] = []; for (const s of p) { const son = r.at(-1); if (son?.s === s) son.n++; else r.push({ s, n: 1 }); } return r; };
/** Kelimeler sürerken gür, arada sessiz */
const guc = (l: Kelime[]) => (ms: number) => (l.some((k) => ms >= k.bas && ms < k.son) ? 0.3 : 0);
const cizim = (a: string, tur: 'agiz' | 'poz', resim: Resim): Cizim => ({ ad: a, tur, resim });
const cizilen = new Map<string, Resim>();
/** Aynı yüz bir kez çizilir, testler paylaşır. Kimse girdiyi değiştirmez; aşağıda ayrıca denetlenir. */
const yuz = (s: Secenek = {}): Resim => { const ad = JSON.stringify(s); if (!cizilen.has(ad)) cizilen.set(ad, yuzCiz(s)); return cizilen.get(ad)!; };
/** Resmin yarı boyu: dört noktanın ortalaması. Gerçek çizimlerde aynı ölçüm dörtte bir işle yapılır. */
const yarim = ({ en, boy, veri }: Resim): Resim => { const e = en >> 1, b = boy >> 1, v = new Uint8ClampedArray(e * b * 4); for (let y = 0; y < b; y++) for (let x = 0; x < e; x++) for (let k = 0, p = (y * e + x) * 4, q = (2 * y * en + 2 * x) * 4; k < 4; k++) v[p + k] = (veri[q + k]! + veri[q + 4 + k]! + veri[q + en * 4 + k]! + veri[q + en * 4 + 4 + k]! + 2) >> 2; return { en: e, boy: b, veri: v }; };

describe('ağız planı', () => {
  const l: Kelime[] = [{ soz: 'Sabah', bas: 200, son: 600 }, { soz: 'kargocu', bas: 600, son: 1100 }, { soz: 'yoktum.', bas: 1500, son: 1950 }], p = agizPlani(l, guc(l), 2500, 24);
  it('uzunluk film karesi kadardır, sessizde kapalıdır', () => { expect(p.length).toBe(60); expect([...p.slice(0, 4), ...p.slice(29, 35), ...p.slice(48)].every((x) => x === 0)).toBe(true); });
  it('harfe göre açılır, b ve m kapanır', () => { const s = ad(p.slice(5, 14)); expect(s).toContain('a'); expect(s.slice(2, -2)).toContain('kapali'); expect(ad(p.slice(36, 48))).toContain('o'); });
  it('bir şekil en az 2 kare kalır, yalnız kapanış tek kare olur', () => { for (const fps of [24, 30, 60]) { const r = kosu(agizPlani(l, guc(l), 2500, fps)); expect(r.filter((x) => x.s !== 0 && x.n < 2)).toEqual([]); } });
  it('60 karede de ağız 60 ms\'den hızlı değişmez', () => expect(Math.min(...kosu(agizPlani(l, guc(l), 2500, 60)).map((x) => x.n))).toBeGreaterThanOrEqual(2));
  it('ses konuşma düzeyindeyken art arda en çok iki kare kapalı kalır', () => {
    let no = 1; const r = () => rasgele(no++), S = ['hımm', 'babam', 'mmm', 'Mümtaz', 'pembe', 'bir', 'size', 'döndüm.', 'çöl', 'su', 'Hörgüç', 'termos'];
    for (let t = 0; t < 25; t++) for (const fps of [24, 30, 60]) { let bas = 200; const k = Array.from({ length: 6 }, (): Kelime => { const x = { soz: S[Math.floor(r() * S.length)]!, bas, son: bas + 180 + 500 * r() }; bas = x.son + (r() < 0.3 ? 400 : 0); return x; }), g = guc(k), sure = bas + 300, q = ad(agizPlani(k, g, sure, fps)), kat = Math.max(1, Math.round(fps / 27)), gur = (i: number) => [0.1, 0.5, 0.9].every((u) => g(((i + u) * 1000) / fps) > 0);
      for (const l of [{ a: 1, e: 1, o: 1, f: 1, az: 1 }, { a: 1, e: 1 }, { a: 1 }]) { let n = 0, en = 0; agizDizisi(l, q, 2 * kat).forEach((s, i) => { n = s === 'kapali' && gur(i) ? n + 1 : 0; en = Math.max(en, n); }); expect(en, `deneme ${t}, ${fps} kare, ${Object.keys(l)}`).toBeLessThanOrEqual(2 * kat); } }
  });
  it('sesin ölçeği planı değiştirmez', () => expect(agizPlani(l, (ms) => guc(l)(ms) * 0.02, 2500, 24)).toEqual(p));
  it('çizilmemiş ağız en yakın açık ağıza düşer, kapalıya düşmez', () => { for (const l of [{ a: 1 }, { e: 1 }, { a: 1, e: 1 }, { o: 1 }]) for (const s of SEKILLER) expect(agizSec(l, s) === 'kapali', `${Object.keys(l)}: ${s}`).toBe(s === 'kapali'); expect(agizSec({ a: 1, e: 1, az: 1 }, 'o')).toBe('e'); });
  it('kelime yoksa ses gücünden kapalı, az ve a çıkar', () => { const h = (ms: number) => (ms > 300 && ms < 2000 ? 0.2 + 0.1 * Math.sin(ms / 60) : 0), s = new Set(ad(agizPlani([], h, 2500, 24))); expect([...s].sort()).toEqual(['a', 'az', 'kapali']); });
  it('sessiz kayıt, boş süre ve bozuk zaman hata vermez', () => { expect([...agizPlani(l, () => 0, 1000, 24)].every((x) => x === 0)).toBe(true); expect(agizPlani([], () => 1, 0, 24).length).toBe(0); const b: Kelime[] = [{ soz: 'Afyonkarahisarlılaştıramadıklarımızdan', bas: 100, son: 160 }, { soz: '...', bas: 200, son: 300 }, { soz: 'ters', bas: 900, son: 800 }]; expect(agizPlani(b, () => 0.2, 1000, 24).length).toBe(24); });
  it('rakam okunuşuyla, büyük I ve şapkalı harf doğru okunur', () => { expect(harfler('15').join('')).toBe('onbeş'); expect(harfler('2.500').join('')).toBe('ikibinbeşyüz'); expect(harfler('IŞIK').join('')).toBe('ışık'); expect(harfler('%20,').join('')).toBe('yüzdeyirmi'); expect(harfler('kâğıt').join('')).toBe('kağıt'); });
  // İşlemci süresi ölçülür: başka program çalışırken geçen süre uzar, harcanan işlemci uzamaz
  it('bir dakikalık konuşmada hızlıdır', () => { const u = Array.from({ length: 150 }, (_, i): Kelime => ({ soz: 'kelimeler', bas: i * 400, son: i * 400 + 380 })), t = process.cpuUsage(); agizPlani(u, guc(u), 60_000, 24); const { user, system } = process.cpuUsage(t); expect((user + system) / 1000).toBeLessThan(1500); });
});

describe('çizim seti', () => {
  const kapali = yuz(), agizlar = [cizim('a', 'agiz', yuz({ agiz: 'a' })), cizim('e', 'agiz', yuz({ agiz: 'e' }))];
  it.each([['yeşil', [2, 250, 3]], ['mavi', [10, 20, 240]], ['pembe', [250, 5, 245]]] as const)('%s zemini siler, kenarda renk bırakmaz', (_, z) => {
    const s = setHazirla(yuz({ zemin: [...z] }), []), r = s.pozlar[0]!.resim; expect(s.zemin!.every((v, k) => Math.abs(v - z[k]!) < 4)).toBe(true); expect(piksel(r, 3, 3)[3]).toBe(0); expect(piksel(r, 160, 140)[3]).toBe(255);
    const c = z.map((v) => v > 128), izli = (p: number[]) => Math.min(...p.slice(0, 3).filter((_, k) => c[k])) - Math.max(...p.slice(0, 3).filter((_, k) => !c[k]));
    // Yüzün kenarı: karakterde bu renkler yok, kalan her fark zemin izidir
    let iz = 0; for (let y = 40; y < 200; y++) for (let x = 60; x < 260; x++) { const p = piksel(r, x, y); if (p[3]! > 30 && izli(p) > 12) iz++; } expect(iz).toBe(0);
  });
  it('ağzı bulur, yama ağız dışını değiştirmez', () => {
    const s = setHazirla(kapali, agizlar), k = s.pozlar[0]!; expect(s.sorunlar).toEqual([]); expect(k.yamalar.map((y) => y.ad)).toEqual(['a', 'e']); expect(Math.abs(k.agiz!.x - 160)).toBeLessThan(6); expect(Math.abs(k.agiz!.y - 172)).toBeLessThan(8);
    const r = yamaKoy(k.resim, k.yamalar[0]!); expect(piksel(r, 160, 165)[0]).toBeLessThan(80); for (const [x, y] of [[128, 118], [192, 98], [160, 60], [160, 330]] as const) expect(piksel(r, x, y)).toEqual(piksel(k.resim, x, y));
  });
  it('kaymış ağız resmini yerine oturtur', () => { const s = setHazirla(kapali, [cizim('a', 'agiz', oynat(yuz({ agiz: 'a' }), 9, -6)), agizlar[1]!]), d = setHazirla(kapali, agizlar); expect(s.sorunlar).toEqual([]); const a = yamaKoy(s.pozlar[0]!.resim, s.pozlar[0]!.yamalar[0]!), b = yamaKoy(d.pozlar[0]!.resim, d.pozlar[0]!.yamalar[0]!); let f = 0; for (let y = 150; y < 195; y++) for (let x = 130; x < 190; x++) f += Math.abs(piksel(a, x, y)[0]! - piksel(b, x, y)[0]!); expect(f / 2700).toBeLessThan(6); });
  it('kolu değişmiş, kaymış ve büyümüş pozda ağız yerini bulur', () => {
    const s = setHazirla(kapali, [...agizlar, cizim('anlat', 'poz', oynat(yuz({ kol: true }), 12, 8, 1.06))]), p = s.pozlar[1]!; expect(s.sorunlar).toEqual([]); expect(p.oran).toBeCloseTo(1.06, 1);
    expect(Math.abs(p.agiz!.x - (160 + 12))).toBeLessThan(6); expect(Math.abs(p.agiz!.y - (240 + 8 - 68 * 1.06))).toBeLessThan(8); expect(p.yamalar.length).toBe(2); const r = yamaKoy(p.resim, p.yamalar[0]!); expect(piksel(r, 172, 175)[0]).toBeLessThan(90);
  });
  it('dönmüş başı, kapanmış ağzı, başka yüzü ve değişmemiş ağzı söyler', () => {
    const s = setHazirla(kapali, [...agizlar, cizim('o', 'agiz', oynat(yuz({ agiz: 'a' }), 0, 0, 1, 9)), cizim('f', 'agiz', kapali), cizim('dusun', 'poz', yuz({ el: true })), cizim('egik', 'poz', oynat(kapali, 0, 0, 1, 12))]);
    expect(s.sorunlar.map((x) => x.ad).sort()).toEqual(['dusun', 'egik', 'f', 'o']); expect(s.sorunlar.every((x) => x.neden.length > 10)).toBe(true); expect(s.pozlar.map((p) => p.ad)).toEqual(['kapali']); expect(s.pozlar[0]!.yamalar.map((y) => y.ad)).toEqual(['a', 'e']);
  });
  it('düz olmayan zemini söyler, resmi silmeden verir', () => { const s = setHazirla(yuz({ zemin: [235, 232, 228] }), []); expect(s.sorunlar[0]!.ad).toBe('kapali'); expect(s.zemin).toBeNull(); expect(piksel(s.pozlar[0]!.resim, 3, 3)[3]).toBe(255); });
  it('sahnede zemin silinmez, yalnız ağız yamanır', () => { const s = setHazirla(kapali, agizlar, 'yok'); expect(s.zemin).toBeNull(); expect(s.sorunlar).toEqual([]); expect(s.pozlar[0]!.resim).toBe(kapali); expect(s.pozlar[0]!.yamalar.length).toBe(2); });
  it('kapalıdan ayırt edilmeyen ağız kullanılmaz, nedeni söylenir', () => { const s = setHazirla(kapali, [...agizlar, cizim('az', 'agiz', yuz({ agiz: 'ince' })), cizim('anlat', 'poz', yuz({ kol: true }))]); expect(s.sorunlar.map((x) => x.ad)).toEqual(['az']); expect(s.pozlar.map((p) => p.yamalar.map((y) => y.ad).join())).toEqual(['a,e', 'a,e']); });
  it('girdi resimlerini değiştirmez', () => { const k = yuz(), once = Buffer.from(k.veri); setHazirla(k, agizlar); expect(once.equals(Buffer.from(k.veri.buffer))).toBe(true); });
});

/** Depoya girmeyen gerçek çizimler, deponun yanındaki klasörde; yoksa bu testler atlanır. */
const POZ = join(import.meta.dirname, '../../poz'), D = `${POZ}/deneme-1/`, P = `${POZ}/film-1/ara/agiz.json`;
describe.skipIf(!existsSync(`${D}agiz/yakin-kapali.png`))('gerçek çizimler (deneme-1)', () => {
  const al = (l: string[], yol: (k: string) => string, tur: 'agiz' | 'poz' = 'agiz') => l.map((k) => cizim(k, tur, yarim(pngOku(D + yol(k)))));
  it('beş ağız ve üç poz uyar', () => { const s = setHazirla(yarim(pngOku(`${D}agiz/yakin-kapali.png`)), [...al(['a', 'e', 'o', 'f', 'az'], (k) => `agiz/yakin-${k}.png`), ...al(['anlat', 'saskin', 'telefon'], (k) => `ek-1/yakin-${k}.png`, 'poz')]); expect(s.sorunlar).toEqual([]); expect(s.pozlar.map((p) => p.yamalar.length)).toEqual([5, 5, 5, 5]); for (const p of s.pozlar) { expect(Math.abs(p.agiz!.x - 260)).toBeLessThan(7.5); expect(Math.abs(p.agiz!.y - 196)).toBeLessThan(7.5); } }, 20_000);
  it.each([[2, 'sahne-a/sahne-2', 'ek-3/sahne-2', 'ae'], [4, 'sahne-b/sahne-4', 'ek-2/sahne-4', 'aeo'], [6, 'sahne-b/sahne-6', 'ek-3/sahne-6', 'ae']] as const)('sahne %i ağızları uyar', (_, k, y, l) => { const s = setHazirla(yarim(pngOku(`${D}${k}.png`)), al([...l], (a) => `${y}-${a}.png`), 'yok'); expect(s.sorunlar).toEqual([]); expect(s.pozlar[0]!.yamalar.length).toBe(l.length); }, 20_000);
  it('başka sahnenin ağzını kabul etmez', () => { const s = setHazirla(yarim(pngOku(`${D}sahne-b/sahne-4.png`)), al(['a', 'e'], (a) => `ek-2/sahne-4-${a}.png`).concat(al(['o'], () => 'ek-3/sahne-6-a.png')), 'yok'); expect(s.sorunlar.map((x) => x.ad)).toEqual(['o']); }, 20_000);
  it.skipIf(!existsSync(P))('ağız planı Python planıyla aynı yerde açılıp kapanır', () => {
    const p = JSON.parse(readFileSync(P, 'utf8')) as { kelime: Kelime[]; kare: string[] }, b = readFileSync(`${POZ}/film-1/girdi/ses.wav`), v = new Int16Array(b.buffer.slice(b.byteOffset + 44, b.byteOffset + 44 + 13.5 * 96_000));
    const rms = (ms: number) => { const o = Math.round(ms * 48); let k = 0, n = 0; for (let i = Math.max(0, o - 480); i < Math.min(v.length, o + 480); i++) { k += (v[i]! / 32768) ** 2; n++; } return Math.sqrt(k / Math.max(1, n)); };
    const q = ad(agizPlani(p.kelime, rms, 13_500, 24)); expect(q.filter((s, i) => [p.kare[i - 1], p.kare[i], p.kare[i + 1]].includes(s)).length / q.length).toBeGreaterThan(0.95);
  });
});
