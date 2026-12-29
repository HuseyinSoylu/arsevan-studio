/** Çekimli filmin kamerası ve ağız seçimi: resmin dışı görünmez, büyütme sınırı aşılmaz, saklanan yer söz bitmeden açılmaz. */
import { describe, expect, it } from 'vitest';
import { agizDizisi, agizSec, EN_COK_BUYUME, sahneBakisi } from '../src/cekim/ciz.ts';
import { bosCekim, type CekimAyari, KAMERALAR, type PlanliCekim, SEKILLER } from '../src/cekim/tur.ts';
import type { Kutu } from '../src/kurgu/altyazi.ts';
import { bosSahne, BOY, EN, HZ, projeCoz } from '../src/ortak.ts';
import { ONCE, sesHazirla } from '../src/sahne/ciz.ts';
import { filmKur } from '../src/sahne/film.ts';
import { rasgele } from '../src/sahne/zaman.ts';

const R = { en: 1024, boy: 1536, agiz: null as Kutu | null }, Z0 = Math.max(EN / R.en, BOY / R.boy), cekim = (ayar: Partial<CekimAyari>, ek: Partial<PlanliCekim> = {}): PlanliCekim => ({ bas: 1000, son: 3400, tur: 'sahne', ayar: { ...bosCekim('söz'), resim: 'a.png', ...ayar }, poz: '', pozAni: 1000, kadraj: 'orta', sozler: [], sozBit: 2800, ...ek });
const anlar = (x: PlanliCekim) => Array.from({ length: 58 }, (_, i) => x.bas + (i * 1000) / 24).filter((t) => t < x.son);
describe('sahne kamerası', () => {
  it('hiçbir kamera resmin dışını göstermez ve resmi yüzde 160tan çok büyütmez', () => {
    for (const kamera of KAMERALAR) for (const kadraj of ['orta', 'yakin'] as const) for (const odak of [null, [2, 3], [98, 97], [50, 50]] as const) for (const atlar of [false, true]) {
      const x = cekim({ kamera, odak: odak && [...odak], sonra: atlar ? { kamera: 'atla', odak: [95, 5] } : null }, { kadraj }); for (const t of anlar(x)) { const b = sahneBakisi(x, R, t); expect(b.z).toBeLessThanOrEqual(Z0 * EN_COK_BUYUME + 1e-9); expect(b.x - EN / 2 / b.z).toBeGreaterThanOrEqual(-1e-6); expect(b.x + EN / 2 / b.z).toBeLessThanOrEqual(R.en + 1e-6); expect(b.y - BOY / 2 / b.z).toBeGreaterThanOrEqual(-1e-6); expect(b.y + BOY / 2 / b.z).toBeLessThanOrEqual(R.boy + 1e-6); }
    }
  });
  it('sahne hiç donmaz: sabit kamerada bile görüntü yavaşça değişir', () => { for (const kamera of KAMERALAR) { const x = cekim({ kamera }, { son: 4000, sozBit: 4000 }), a = sahneBakisi(x, R, 1000), b = sahneBakisi(x, R, 3990); expect(Math.hypot((b.x - a.x) * a.z, (b.y - a.y) * a.z) + Math.abs(b.z / a.z - 1) * 500, kamera).toBeGreaterThan(8); } });
  it('sonra: söz bitene kadar saklanan yer karenin dışındadır, bitince üç karede gelir', () => {
    const x = cekim({ sonra: { kamera: 'atla', odak: [80, 53] } }), r = { ...R, agiz: [470, 500, 70, 40] as Kutu }, yer = (t: number) => { const b = sahneBakisi(x, r, t); return (0.8 * r.en - b.x) * b.z + EN / 2; };
    for (const t of anlar(x)) if (t < 2800) expect(yer(t)).toBeGreaterThan(EN); expect(yer(2800 + 4 * (1000 / 24))).toBeLessThan(EN * 0.9);
  });
  it('odak kareden taşmaz', () => { for (const odak of [[66, 52], [20, 40], [82, 57]] as [number, number][]) { const x = cekim({ kamera: 'yaklas', odak }); for (const t of anlar(x)) { const b = sahneBakisi(x, R, t), X = ((odak[0] / 100) * R.en - b.x) * b.z + EN / 2, Y = ((odak[1] / 100) * R.boy - b.y) * b.z + BOY / 2; expect(X).toBeGreaterThan(60); expect(X).toBeLessThan(EN - 60); expect(Y).toBeGreaterThan(200); expect(Y).toBeLessThan(BOY * 0.75); } } });
});
describe('ağız seçimi', () => {
  it('çizilmemiş ağzın yerine en yakın açık ağız gelir', () => { expect(agizSec({ a: 1, e: 2, o: 3, f: 4, az: 5 }, 'f')).toBe('f'); expect(agizSec({ a: 1, az: 5 }, 'f')).toBe('az'); expect(agizSec({ e: 2 }, 'az')).toBe('e'); expect(agizSec({}, 'a')).toBe('kapali'); expect(agizSec({ a: 1 }, 'e')).toBe('a'); expect(agizSec({ a: 1, e: 1 }, 'o')).toBe('e'); expect(agizSec({ a: 1 }, 'kapali')).toBe('kapali'); });
  it('"az" çizilmemiş sahnede her ağız en az iki kare kalır, uzunluk değişmez', () => {
    const l = ['kapali', 'e', 'az', 'e', 'e', 'a', 'kapali', 'a', 'a', 'a', 'az', 'f', 'o', 'o', 'kapali', 'kapali', 'e'] as const, c = agizDizisi({ a: 1, e: 1 }, l); expect(c.length).toBe(l.length); const kosu: number[] = []; c.forEach((s, i) => { if (i && c[i - 1] === s) kosu[kosu.length - 1]!++; else kosu.push(1); }); expect(Math.min(...kosu)).toBeGreaterThanOrEqual(2); expect(new Set(c)).toEqual(new Set(['kapali', 'a', 'e']));
    for (let t = 0; t < 200; t++) { const r = Array.from({ length: 30 }, (_, i) => SEKILLER[Math.floor(rasgele(t * 31 + i) * 6)]!), d = agizDizisi({ e: 1 }, r); expect(d.length).toBe(30); expect(d.every((s, i) => s === d[i - 1] || s === d[i + 1]), `deneme ${t}`).toBe(true); }
  });
  it('"az" çizildiyse plan aynen kalır', () => { const l = ['kapali', 'e', 'az', 'kapali', 'a'] as const; expect(agizDizisi({ a: 1, e: 1, az: 1 }, l)).toEqual(l); });
});
describe('çekimli film', () => {
  const PCM = Float32Array.from({ length: HZ * 5 }, (_, i) => { const s = i / HZ; return s > 0.3 && s < 4.6 && !(s > 2.1 && s < 2.7) ? 0.3 * Math.sin(2 * Math.PI * 190 * s) * (0.6 + 0.4 * Math.sin(2 * Math.PI * 4 * s)) : 0; }), PROJE = projeCoz({ surum: 2, cizim: { tur: 'set', en: 1024, boy: 1536, resimler: [{ ad: 'kapali', tur: 'kapali', dosya: 'kapali.png' }, { ad: 'saskin', tur: 'poz', dosya: 'saskin.png' }] }, cekimler: [{ soz: 'Sabah kargocu aradı', resim: 's1.png' }, { soz: 'ben evde yoktum', poz: 'saskin' }] }, 'a'.repeat(16));
  const film = (anlati: string, cekimler = PROJE.cekimler) => filmKur([{ sahne: { ...bosSahne(), anlati }, ses: sesHazirla(PCM), resim: null }], 24, PROJE.kurgu, null, { cizim: PROJE.cizim, cekimler });
  it('kayıt yazıya dökülmediyse yazılan metin sese oturur: çekimler yerleşir, altyazı çıkar', () => { const { cekim } = film('Sabah kargocu aradı. Ben evde yoktum.'); expect(cekim!.bulunamayan).toEqual([]); expect(cekim!.cekimler.map((x) => x.tur)).toContain('sahne'); expect(cekim!.cekimler.some((x) => x.poz === 'saskin')).toBe(true); expect(cekim!.yazilar.map((y) => y.satirlar.join(' ')).join(' ')).toBe('Sabah kargocu aradı Ben evde yoktum'); });
  it('hazır karakter yazıya dökülmemiş kayıtta da konuşur: ses varken ağzı açılır, sessizlikte konuşmaz; yazılı bölümle yan yana da', () => {
    const kur = (...anlatilar: string[]) => filmKur(anlatilar.map((anlati) => ({ sahne: { ...bosSahne(), anlati }, ses: sesHazirla(PCM), resim: null })), 24, PROJE.kurgu, null, { cizim: { tur: 'hazir', kim: 'sevket' }, cekimler: [] }), METIN = 'Sabah kargocu aradı. Ben evde yoktum.';
    /** Konuşulan aralıkta ağzı açık olan karelerin payı */ const acik = (f: ReturnType<typeof filmKur>, a: number, b: number) => { let n = 0, t = 0; for (let k = Math.ceil(a * 24); k < b * 24; k++, t++) if (f.agiz![k] && f.sahne!.plan.parcalar.some(([x, y]) => (k * 1000) / 24 >= x - 1 && (k * 1000) / 24 < y)) n++; return n / t; };
    for (const [f, yer] of [[kur(''), 0], [kur(METIN, ''), 1], [kur('', METIN), 0]] as const) {
      const bas = f.ilk[yer]! / 24 + 0.2; expect(acik(f, bas + 0.4, bas + 2)).toBeGreaterThan(0.6); expect(acik(f, bas + 2.9, bas + 4.4)).toBeGreaterThan(0.6); expect(acik(f, bas + 2.3, bas + 2.6)).toBe(0);
      const { parcalar, vurgular } = f.sahne!.plan; expect(vurgular.length).toBeGreaterThan(0); for (const l of [parcalar.map((x) => x[0]), vurgular]) expect(l).toEqual([...l].sort((x, y) => x - y));
    }
  });
  it('metin de yoksa film karakterle çıkar, ağız ses gücünden oynar', () => { const f = film('', []), { cekim, agiz } = f; expect(cekim!.cekimler.every((x) => x.tur === 'karakter')).toBe(true); expect(cekim!.yazilar).toEqual([]); expect(f.kareler).toBeGreaterThanOrEqual(120); expect(cekim!.cekimler.at(-1)!.son).toBeGreaterThanOrEqual(5000); const acik = (a: number, b: number) => [...agiz!.slice(Math.round(a * 24), Math.round(b * 24))].filter(Boolean).length / Math.round((b - a) * 24); expect(acik(0.9, 2.1)).toBeGreaterThan(0.4); expect(acik(2.15 + ONCE / 1000, 2.65 + ONCE / 1000)).toBe(0); });
});
