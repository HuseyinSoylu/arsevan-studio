import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { bosSahne, HZ, projeCoz, type Ses } from '../src/ortak.ts';
import { sesHazirla } from '../src/sahne/ciz.ts';
import { temizeCevir } from '../src/ses/harita.ts';
import { sahneKelimeleri } from '../src/ses/kelime.ts';
import { wavOku, wavYaz } from '../src/ses/wav.ts';
import { acikOku } from '../src/ses/zarf.ts';
import { hizaKaymasi } from '../sunucu/ses/cozumle.ts';
import { dB, rmsler } from '../sunucu/ses/dsp.ts';
import { duraklariKisalt, konusmaYerleri } from '../sunucu/ses/durak.ts';
import { isligiYumusat } from '../sunucu/ses/islik.ts';
import { type Temiz, temizle, suzOlc } from '../sunucu/ses/temizle.ts';
import { yukseklikOlc } from '../sunucu/ses/yukseklik.ts';
import { HEDEF_LUFS } from '../sunucu/ses/zincir.ts';

/** Programın kendi örnek sesi, 48 kHz. */
const ORNEK = (() => { const b = readFileSync('ornek/ornek-1.wav'), v = new Int16Array(b.buffer.slice(b.byteOffset + 44, b.byteOffset + b.length)); return Float32Array.from({ length: v.length * 2 }, (_, i) => ((v[i >> 1]! + v[Math.min(v.length - 1, (i + 1) >> 1)]!) / 65536) * 0.5); })();
const MS = HZ / 1000, ORNEK_MS = Math.round(ORNEK.length / MS), sessiz = (ms: number) => new Float32Array(ms * MS), birlestir = (...l: Float32Array[]) => { const c = new Float32Array(l.reduce((t, x) => t + x.length, 0)); let i = 0; for (const x of l) { c.set(x, i); i += x.length; } return c; };
/** Örnek ses, noktanın sessizliğiyle biter (ms). */
const NOKTA = 300;
/** 1 sn boşluk, konuşma, 2 sn durak, konuşma, 1,5 sn boşluk */
const DURAKLI = birlestir(sessiz(1000), ORNEK, sessiz(2000), ORNEK, sessiz(1500)), IKINCI = 1000 + ORNEK_MS + 2000;
/** Kodla eklenen 50 Hz uğultu ve hışırtı; tohumu sabittir. */
function kirlet(x: Float32Array): Float32Array { let t = 42; const zar = () => { t = (Math.imul(t, 1664525) + 1013904223) | 0; return (t >>> 0) / 2 ** 31 - 1; }; return Float32Array.from(x, (v, i) => v + 0.009 * zar() + 0.008 * Math.sin((2 * Math.PI * 50 * i) / HZ) + 0.004 * Math.sin((2 * Math.PI * 100 * i) / HZ)); }
const duzey = (x: Float32Array, a: number, b: number) => dB(rmsler(x.subarray(Math.round(a * MS), Math.round(b * MS)), Math.round((b - a) * MS))[0]!);

describe('ses temizleme', () => {
  let gurultulu: Temiz, temiz: Temiz; const kirli = kirlet(DURAKLI); beforeAll(async () => { [gurultulu, temiz] = await Promise.all([temizle(kirli), temizle(DURAKLI)]); }, 20_000);
  it('uğultu ve hışırtı sessiz yerde en az 10 dB düşer', () => { const a = 1000 + ORNEK_MS - NOKTA + 245, b = a + 70, [ta, tb] = [a, b].map((t) => temizeCevir(gurultulu.harita, t)) as [number, number]; expect(tb - ta).toBeGreaterThan(50); expect(duzey(kirli, a, b) - duzey(gurultulu.ses, ta, tb)).toBeGreaterThan(10); });
  it('konuşma hedef yüksekliğe 1 LU yakındır', async () => { for (const t of [gurultulu, temiz]) { const y = await suzOlc(t.ses, 'anull'); expect(Math.abs(y.lufs - HEDEF_LUFS)).toBeLessThan(1); expect(y.tepe).toBeLessThan(-1); } });
  it('konuşma haritanın gösterdiği yerdedir, 10 ms kaymaz', () => { for (const [t, x] of [[temiz, DURAKLI], [gurultulu, kirli]] as const) for (const bas of [1000, IKINCI]) { const yer = temizeCevir(t.harita, bas), k = hizaKaymasi(x.slice(bas * MS, (bas + ORNEK_MS) * MS), t.ses.slice(Math.round(yer * MS), Math.round((yer + ORNEK_MS) * MS)), HZ); expect(Math.abs(k) / MS).toBeLessThan(10); } });
  it('baştaki ve sondaki boşluk atılır, uzun durak kısalır', () => { const sure = temiz.ses.length / MS; expect(sure).toBeLessThan(2 * ORNEK_MS + 1100); expect(sure).toBeGreaterThan(2 * ORNEK_MS - 2 * NOKTA + 700); expect(temizeCevir(temiz.harita, 1000)).toBeLessThan(200); });
  it('temiz kayıtta gürültü süzgeci ve uğultu kesme çalışmaz', () => { expect(temiz.suzgecler.join()).not.toMatch(/afftdn|f=50:/); expect(gurultulu.suzgecler.join()).toMatch(/afftdn/); });
  it('ham kaydın yüksekliği FFmpeg ölçümüyle aynıdır', async () => { for (const x of [DURAKLI, kirli, gurultulu.ses, birlestir(sessiz(3000), DURAKLI)]) { const a = yukseklikOlc(x, HZ), f = await suzOlc(x, 'anull'); expect(Math.abs(a.lufs - f.lufs)).toBeLessThan(0.2); expect(Math.abs(a.lra - f.lra)).toBeLessThan(0.25); expect(Math.abs(a.tepe - f.tepe)).toBeLessThan(1); } });
  it('programın yazdığı ses FFmpeg açılmadan okunur, başka biçim okunmaz', () => { const b = wavYaz(DURAKLI, HZ), y = wavOku(b, HZ)!; expect(y.length).toBe(DURAKLI.length); expect(Math.max(...y.subarray(48_000, 96_000).map((v, i) => Math.abs(v - DURAKLI[48_000 + i]!)))).toBeLessThan(1e-4); expect(wavOku(b, 44_100)).toBeNull(); expect(wavOku(b.subarray(0, 1000), HZ)).toBeNull(); });
  it('durdurulan temizleme biter', async () => { const d = new AbortController(), is = temizle(DURAKLI, d.signal); d.abort(); await expect(is).rejects.toThrow(); });
  it('sessiz kayıtta hata verir; çağıran ham sesle devam eder', async () => { await expect(temizle(sessiz(2000))).rejects.toThrow('konuşma bulunamadı'); });
  it('ağız temiz sesin üstünde, sözle birlikte açılır', () => { for (const bas of [1000, IKINCI]) { const { zarf } = sesHazirla(temiz.ses), yer = temizeCevir(temiz.harita, bas); let t = yer - 150; while (acikOku(zarf, t) < 0.1) t += 5; expect(Math.abs(t - yer)).toBeLessThan(2 * (1000 / 24)); } });
});
describe('duraklar', () => {
  it('kısık biten sözün sonu konuşma sayılır', () => { const x = birlestir(sessiz(500), Float32Array.from({ length: 800 * MS }, (_, i) => 0.3 * Math.sin((2 * Math.PI * 220 * i) / HZ) * (i < 400 * MS ? 1 : Math.exp(-(i - 400 * MS) / (90 * MS)))), sessiz(600)), [b] = konusmaYerleri(x, HZ); expect(b!.bas).toBeGreaterThan(470); expect(b!.bas).toBeLessThan(510); expect(b!.son).toBeGreaterThan(1200); });
  it('kısa durak olduğu gibi kalır', () => { const x = birlestir(ORNEK, sessiz(500), ORNEK), { harita } = duraklariKisalt(x, HZ, konusmaYerleri(x, HZ)); expect(harita).toHaveLength(1); });
  it('harita ham anı temize çevirir; kesilen duraktaki an ek yerine düşer', () => { const h: Ses['harita'] = [[500, 0, 1000], [3000, 1000, 800]]; expect([500, 1200, 2000, 3000, 3500, 9000].map((t) => temizeCevir(h, t))).toEqual([0, 700, 1000, 1000, 1500, 1800]); });
});
it('S sesi yumuşar, öbür sesler aynı kalır', () => { let t = 7; const zar = () => { t = (Math.imul(t, 1664525) + 1013904223) | 0; return (t >>> 0) / 2 ** 31 - 1; }; let o = 0; const x = Float32Array.from({ length: HZ }, (_, i) => { if (i < HZ / 2) return 0.14 * Math.sin((2 * Math.PI * 300 * i) / HZ); const z = zar(), y = 0.12 * (z - o); o = z; return y; }), y = isligiYumusat(x, HZ, -20); expect(duzey(y, 100, 400)).toBeCloseTo(duzey(x, 100, 400), 1); expect(duzey(x, 600, 900) - duzey(y, 600, 900)).toBeGreaterThan(4); });
describe('taslakta ses', () => {
  const ESKI = { dosya: 'ses-1.wav', ad: 'Mikrofon kaydı', sureMs: 4000, metin: '' }, id = 'a'.repeat(10);
  it('eski taslağın sesi yeni alanlar olmadan açılır', () => { expect(projeCoz({ surum: 2, sahneler: [{ ses: ESKI }] }, id).sahneler[0]!.ses).toEqual({ ...ESKI, temiz: false, oteki: null, harita: [], duyulan: [] }); });
  it('seçim, harita ve sözler kapanıp açılınca durur', () => { const ses: Ses = { ...ESKI, dosya: 'temiz-1.wav', sureMs: 1800, temiz: true, oteki: { dosya: 'ses-1.wav', sureMs: 4000 }, harita: [[500, 0, 1000], [3000, 1000, 800]], duyulan: [{ soz: 'Merhaba,', bas: 600, son: 1200 }, { soz: 'dünya.', bas: 3100, son: 3600 }] }, p = projeCoz({ sahneler: [{ ...bosSahne(), anlati: 'Merhaba, dünya.', sesten: true, ses }] }, id), y = projeCoz(JSON.parse(JSON.stringify(p)), id); expect(y).toEqual(p); expect(y.sahneler[0]!.ses).toEqual(ses); expect(sahneKelimeleri(y.sahneler[0]!)).toEqual([{ soz: 'Merhaba,', bas: 100, son: 700 }, { soz: 'dünya.', bas: 1100, son: 1600 }]); });
  it('ham ses seçilince sözler ham kaydın zamanıyla gelir', () => { const s = { ...bosSahne(), anlati: 'Merhaba', ses: { ...ESKI, temiz: false, oteki: { dosya: 'temiz-1.wav', sureMs: 1800 }, harita: [[500, 0, 1000]] as Ses['harita'], duyulan: [{ soz: 'Merhaba', bas: 600, son: 1200 }] } }; expect(sahneKelimeleri(s)).toEqual([{ soz: 'Merhaba', bas: 600, son: 1200 }]); });
  it('bozuk harita ve sözler atılır', () => { const s = projeCoz({ sahneler: [{ ses: { ...ESKI, oteki: { dosya: '../a.wav', sureMs: 3 }, temiz: true, harita: [[1, 2]], duyulan: [{ soz: 5, bas: 1 }, { soz: 'a', bas: 1e9, son: 0 }, 'x'] } }] }, id).sahneler[0]!.ses!; expect(s).toMatchObject({ temiz: false, oteki: null, harita: [] }); expect(s.duyulan.every((k) => k.bas <= 61_000 && k.son >= k.bas)).toBe(true); });
});
