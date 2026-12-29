/** Parçalı kukla: eklemde kenar kesilmez, her kolda doğru el durur, kol kağıdının bozuk gözü yalnız kendi elini düşürür. */
import { describe, expect, it } from 'vitest';
import { eliGotur, iskelet, kavrananYer } from '../src/kukla/ciz.ts';
import { kolSinirla, uzakEl, yakinEl } from '../src/kukla/el.ts';
import { type Ham, kagitOku, kolKagidiOku } from '../src/kukla/parca.ts';
import { kuklaPozu } from '../src/kukla/poz.ts';
import { tut, uzakTutar, yerdenAl } from '../src/kukla/tutus.ts';
import { DUYGULAR, EYLEMLER, type Kukla, type Nokta, type Poz, TUTUSLAR, type Uzuv } from '../src/kukla/tur.ts';
import { DIRSEK, uzuvCiz } from '../src/kukla/uzuv.ts';

const resim = {} as CanvasImageSource;
/** Eğik çizilmiş düz kenarlı uzuv: ekseni aşağı indikçe sola kayar. */
const egik: Uzuv = { resim, en: 120, boy: 600, kok: [68, 50], orta: [60, 270], uc: [52, 480] };
const kenar = (y: number) => { const x = y <= 270 ? 68 - (8 * (y - 50)) / 220 : 60 - (8 * (Math.min(y, 480) - 270)) / 210, yari = 48 - y * 0.03; return [x - yari, x + yari] as const; };
type M = [number, number, number, number, number, number];
const carp = (m: M, n: M): M => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
interface Dilim { ust: number; alt: number; sol: number; sag: number; yer: (x: number, y: number) => Nokta; yon: Nokta }
/** Çizim çağrılarını toplar; kenarın ekrandaki yeri bunlardan hesaplanır. */
function kaydet(olcek: number, ciz: (c: CanvasRenderingContext2D) => void): Dilim[] {
  let m: M = [olcek, 0, 0, olcek, 0, 0]; const yigin: M[] = [], l: Dilim[] = [];
  ciz({ save: () => void yigin.push(m), restore: () => void (m = yigin.pop()!), getTransform: () => ({ a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5] }), transform: (...n: M) => void (m = carp(m, n)), drawImage: (_r: unknown, sx: number, sy: number, sw: number, sh: number, x: number, y: number, w: number, h: number) => { const n = m, b = Math.hypot(n[2], n[3]); l.push({ ust: sy, alt: sy + sh, sol: sx, sag: sx + sw, yon: [n[2] / b, n[3] / b], yer: (px, py) => { const X = x + ((px - sx) * w) / sw, Y = y + ((py - sy) * h) / sh; return [n[0] * X + n[2] * Y + n[4], n[1] * X + n[3] * Y + n[5]]; } }); } } as unknown as CanvasRenderingContext2D); return l;
}
describe('eklem', () => {
  const DIZ = { yaricap: [0.5, 0.16], sivri: 0 } as const;
  it.each([['dirsek', DIRSEK], ['diz', DIZ]] as const)('%s: 1920 piksel boyunda kenar kesintisiz', (_ad, bicim) => {
    for (const aci of [0, 3, 8, 20, 60, -20, -60]) for (const ayna of [false, true]) for (const yan of [0, 1] as const) {
      const l = kaydet(1920 / 1400, (c) => uzuvCiz(c, egik, [0, 0], [4, 4 + aci, 4 + aci], ayna, bicim)).filter((d) => { const x = kenar(d.ust)[yan]; return x >= d.sol && x <= d.sag; }); expect(l.length).toBeGreaterThan(4);
      for (const [i, d] of l.slice(1).entries()) {
        const o = l[i]!, x = kenar(d.ust)[yan], a = o.yer(x, d.ust), b = d.yer(x, d.ust), fark: Nokta = [b[0] - a[0], b[1] - a[1]], son = o.yer(x, o.alt), tasma = (son[0] - a[0]) * o.yon[0] + (son[1] - a[1]) * o.yon[1];
        expect(Math.abs(fark[0] * o.yon[1] - fark[1] * o.yon[0]), `${aci} derece, ${d.ust}. satır`).toBeLessThan(1); expect(fark[0] * o.yon[0] + fark[1] * o.yon[1], `${aci} derece, ${d.ust}. satırda boşluk`).toBeLessThan(tasma + 0.5);
      }
    }
  });
  it.each([0.15, 0.25, 0.4, 0.6, 1])('boyun %f katı çizilince de dilimler ekranda bir buçuk piksel üst üste biner', (kat) => {
    for (const aci of [0, 5, 15, 60]) { const l = kaydet((1920 / 1400) * kat, (c) => uzuvCiz(c, egik, [0, 0], [4, 4 + aci, 4 + aci], false, DIZ)); for (const [i, d] of l.slice(1).entries()) { const o = l[i]!, x = 60, a = d.yer(x, d.ust), son = o.yer(x, o.alt); expect((son[0] - a[0]) * o.yon[0] + (son[1] - a[1]) * o.yon[1], `${aci} derece, ${d.ust}. satır`).toBeGreaterThan(1.5); } }
  });
});

const kol = { resim, en: 100, boy: 610, kok: [50, 50], orta: [50, 270], uc: [50, 480] } as const, bacak = { ...kol, topuk: -30, burun: 90, taban: 40 }, bas = { resim, en: 512, boy: 512, boyun: [250, 480], cene: 400, ceneUcu: [60, -90], onu: [150, -140], agizlar: {}, goz: null, kas: null };
const kukla = { govde: { resim, on: null, en: 260, boy: 500, boyun: [130, 10], omuzYakin: [70, 60], omuzUzak: [190, 60], kalcaYakin: [110, 470], kalcaUzak: [150, 470] }, kollar: { rahat: kol, kavra: { ...kol, on: 110 } }, uzakKollar: { rahat: kol }, yakinBacak: bacak, uzakBacak: bacak, baslar: new Map([['sakin', bas]]), basOlcek: 0.8, boy: 1400 } as unknown as Kukla;
const sinirda = ({ yakinKol: { omuz, dirsek } }: Poz) => { const [o, d] = kolSinirla(omuz, dirsek); expect(omuz).toBeCloseTo(o, 6); expect(dirsek).toBeCloseTo(d, 6); };
describe('eller', () => {
  it('yanlış yönde istenen elin yerine doğrusu geçer', () => {
    expect(yakinEl('acik', 90)).toEqual({ el: 'rahat', ayna: false }); expect(yakinEl('acik', 160).el).toBe('acik'); expect(yakinEl('sun', 0).el).toBe('rahat'); expect(yakinEl('sun', -80)).toEqual({ el: 'sun', ayna: true });
    expect(uzakEl('rahat', 10).el).toBe('rahat'); expect(uzakEl('rahat', 95).el).toBe('acik'); expect(uzakEl('rahat', -80)).toEqual({ el: 'sirt', ayna: true });
  });
  it('eşya her eylemde ve duyguda yakın eldedir, uzak el serbest kalır', () => {
    for (const eylem of EYLEMLER) for (const duygu of DUYGULAR) { const rol = [{ ms: 0, eylem: 'tut' as const }, { ms: 1500, eylem, duygu, x: 0 }]; for (const ms of [1400, 1900, 2600, 3300]) { const z = kuklaPozu(kukla, rol, null, ms); expect(z.elde).toBe('yakin'); expect(z.yakinKol.el).toBe('kavra'); expect(z.yakinKol.omuz + z.yakinKol.dirsek).toBeGreaterThan(55); } }
    expect(kuklaPozu(kukla, [{ ms: 0, eylem: 'tut' }, { ms: 1500, elde: false, eylem: 'dur' }], null, 2600).elde).toBeNull();
  });
  it('uzanan el yakındaki noktaya varır; kol hiçbir hedefte doğal sınırını aşmaz', () => {
    const z = kuklaPozu(kukla, [{ ms: 0, eylem: 'dur' }], null, 500), omuz = iskelet(kukla, z).yakinKol.kok, yakin: Nokta = [omuz[0] + 260, omuz[1] + 170], a = iskelet(kukla, eliGotur(kukla, z, yakin)).yakinKol; expect(a.el.yer[0]).toBeCloseTo(yakin[0], 0); expect(a.el.yer[1]).toBeCloseTo(yakin[1], 0);
    for (const uzak of [[560, -100], [900, 0], [3000, -800], [200, 2000], [120, -260], [-300, -50], [60, 40]] as const) sinirda(eliGotur(kukla, z, [omuz[0] + uzak[0], omuz[1] + uzak[1]]));
  });
  it('eşyanın ön kenarı kalınlığı ne olursa olsun parmakların kıvrıldığı yere gelir', () => { for (const en of [20, 64, 120]) expect(kavrananYer({ yer: [0, 0], aci: 90, bilek: [100, 0], on: 110 }, en)[0] + en / 2).toBeCloseTo(210, 5); });
});

describe('omuz ve el sallama', () => {
  it('geniş etek omzu aşağı ve yana taşımaz', () => {
    const omuz = (etek: number) => { const EN = 1024, h: Ham = { data: new Uint8ClampedArray(EN * EN * 4), en: EN, boy: EN }, kutu = (x: number, y: number, en: number, boy: number) => { for (let j = y; j < y + boy; j++) for (let i = x; i < x + en; i++) h.data[(j * EN + i) * 4 + 3] = 255; }; kutu(170, 30, 60, 60); kutu(90, 90, 220, 260); kutu(200 - etek / 2, 350, etek, 170); kutu(114, 560, 100, 400); kutu(447, 560, 100, 400); const o = kagitOku(h, 90); if (Array.isArray(o)) throw new Error(o.join()); return [o.olcu.govde.omuzYakin, o.olcu.govde.omuzUzak]; };
    const [y, u] = omuz(220), [ey, eu] = omuz(360); expect(ey![1]).toBeCloseTo(y![1], 0); expect(eu![1]).toBeCloseTo(u![1], 0); expect(Math.abs(ey![0] - y![0])).toBeLessThan(6); expect(Math.abs(eu![0] - u![0])).toBeLessThan(6);
  });
  it('sallanan el uzun burnun önünde kalır, kısa burunda duruş değişmez', () => {
    const burunlu = (x: number): Kukla => ({ ...kukla, uzakKollar: { rahat: kol, acik: kol }, baslar: new Map([['sakin', { ...bas, onu: [x, -140] }]]) }) as unknown as Kukla, aci = (k: Kukla, ms: number) => kuklaPozu(k, [{ ms: 0, eylem: 'elSalla' }], null, ms).uzakKol, k = burunlu(330);
    for (let ms = 900; ms < 2300; ms += 70) { const z = kuklaPozu(k, [{ ms: 0, eylem: 'elSalla' }], null, ms), i = iskelet(k, z); expect(i.uzakKol.el.yer[0] - i.boyun[0], `${ms} ms`).toBeGreaterThan(330 * k.basOlcek); }
    expect(aci(burunlu(80), 1200)).toEqual(aci(burunlu(20), 1200));
  });
});

describe('tutuşlar', () => {
  const duran = kuklaPozu(kukla, [{ ms: 0 }], null, 0), ESYA = { en: 70, ustu: 150 };
  it('üst kol gövdenin yanından iner, eşyayı ön kol kaldırır', () => {
    const ACI = { belde: [0, 10, 80, 100], gogus: [5, 15, 105, 120], goster: [20, 45, 80, 120], uzat: [45, 65, 25, 40] } as const;
    for (const t of TUTUSLAR) { const z = tut(kukla, duran, t, { esya: ESYA }), { omuz, dirsek, el } = z.yakinKol, [a, b, c, d] = ACI[t]; expect(omuz, t).toBeGreaterThanOrEqual(a); expect(omuz, t).toBeLessThanOrEqual(b); expect(dirsek, t).toBeGreaterThanOrEqual(c); expect(dirsek, t).toBeLessThanOrEqual(d); expect(el).toBe('kavra'); sinirda(z); expect(Math.abs(iskelet(kukla, z).yakinKol.el.aci - 100)).toBeLessThan(20); }
  });
  it('gösterilen eşya yüzün önüne gelmez', () => { for (const onu of [[150, -140], [330, -60]] as const) { const k = { ...kukla, baslar: new Map([['sakin', { ...bas, onu }]]) } as unknown as Kukla, i = iskelet(k, tut(k, duran, 'goster', { esya: ESYA })), [x, y] = kavrananYer(i.yakinKol.el, ESYA.en); expect(x - ESYA.en / 2 > i.boyun[0] + onu[0] * 0.8 || y - ESYA.ustu > i.boyun[1] + onu[1] * 0.8, `${onu}`).toBe(true); } });
  it('bir tutuştan öbürüne geçerken dirsek savrulmaz, kol sınırda kalır', () => { const rol = TUTUSLAR.map((tutus, i) => ({ ms: i * 900, eylem: 'tut' as const, tutus })); let once = kuklaPozu(kukla, rol, null, 1000).yakinKol; for (let ms = 1010; ms < 3600; ms += 10) { const z = kuklaPozu(kukla, rol, null, ms), k = z.yakinKol; expect(Math.abs(k.omuz - once.omuz) + Math.abs(k.dirsek - once.dirsek), `${ms}`).toBeLessThan(14); expect(k.omuz).toBeLessThan(72); expect(k.dirsek).toBeGreaterThan(18); once = k; } });
  it('yerdeki eşyaya gövde ve diz iner, el yere yaklaşır', () => { const z = yerdenAl(kukla, duran, [300, -160]); sinirda(z); expect(z.govde).toBeGreaterThan(20); expect(z.kalcaY).toBeGreaterThan(80); expect(iskelet(kukla, z).yakinKol.el.yer[1]).toBeGreaterThan(-230); expect(yerdenAl(kukla, duran, [300, -160], 0)).toEqual(duran); });
  it('uzak el yalnız avucu yukarı bakan çizimi varsa eşya taşır', () => { expect(uzakTutar(kukla)).toBe(false); expect(uzakTutar({ ...kukla, uzakKollar: { rahat: kol, sun: kol } } as unknown as Kukla)).toBe(false); const k = { ...kukla, uzakKollar: { rahat: kol, sun: { ...kol, tasir: true } } } as unknown as Kukla; expect(uzakTutar(k)).toBe(true); const z = tut(k, duran, 'belde', { el: 'uzak' }); expect(z.uzakKol.el).toBe('sun'); expect(iskelet(k, z).uzakKol.el.aci).toBeCloseTo(90, 5); expect(z.yakinKol).toEqual(duran.yakinKol); });
});

/** Uydurma kol kağıdı: her gözde bir dikdörtgen kol ve altında daha geniş bir el. */
function kagit(kollar: Partial<Record<number, { x?: number; y?: number; olcek?: number; en?: number }>>, ek: readonly [number, number, number, number][] = []): Ham {
  const en = 512, boy = 768, data = new Uint8ClampedArray(en * boy * 4), doldur = (x: number, y: number, w: number, h: number) => { for (let j = Math.max(0, Math.round(y)); j < Math.min(boy, y + h); j++) for (let i = Math.max(0, Math.round(x)); i < Math.min(en, x + w); i++) data[(j * en + i) * 4 + 3] = 255; };
  for (let g = 0; g < 8; g++) { const k = kollar[g]; if (!k) continue; const o = k.olcek ?? 1, X = 64 + (g % 4) * 128 + (k.x ?? 0), Y = 25 + (g > 3 ? 384 : 0) + (k.y ?? 0), w = (k.en ?? 46) * o; doldur(X - w / 2, Y, w, 170 * o); doldur(X - 15 * o, Y + 165 * o, 30 * o, 80 * o); doldur(X - 22 * o, Y + 240 * o, 44 * o, 70 * o); } for (const e of ek) doldur(...e); return { data, en, boy };
}
const TAM = Object.fromEntries(Array.from({ length: 7 }, (_, i) => [i, {}])) as Parameters<typeof kagit>[0];
describe('kol kağıdı', () => {
  const adlar = (h: Ham) => { const k = kolKagidiOku(h)!; return [Object.keys(k.yakin).join(), Object.keys(k.uzak).join()]; }, HEPSI = ['rahat,sun,isaret,kavra', 'rahat,acik,sun'];
  it('kaymış, küçülmüş ve lekeli kağıt okunur, boş gözdeki çizim alınmaz', () => {
    expect(adlar(kagit(TAM))).toEqual(HEPSI); expect(adlar(kagit({ ...TAM, 7: {} }))).toEqual(HEPSI); expect(adlar(kagit(Object.fromEntries(Object.keys(TAM).map((g) => [g, { x: 18, y: -14, olcek: 0.85 }]))))).toEqual(HEPSI); expect(adlar(kagit(TAM, [[120, 60, 9, 9], [250, 500, 14, 6]]))).toEqual(HEPSI);
    const k = kolKagidiOku(kagit(TAM))!; expect(k.eksik).toEqual([]); for (const u of [...Object.values(k.yakin), ...Object.values(k.uzak)]) expect(u.uc[1] - u.kok[1]).toBeCloseTo(k.yakin.rahat!.uc[1] - k.yakin.rahat!.kok[1], -1);
  });
  it('bozuk göz yalnız kendi elini düşürür ve nedeni söylenir', () => {
    const { 3: _, ...uclu } = TAM; expect(kolKagidiOku(kagit(uclu))!.eksik).toEqual([{ yan: 'yakin', el: 'kavra', neden: 'bos' }]); expect(kolKagidiOku(kagit({ ...TAM, 5: { olcek: 0.4 } }))!.eksik).toEqual([{ yan: 'uzak', el: 'acik', neden: 'boy' }]);
    const yapisik = kolKagidiOku(kagit(TAM, [[60, 100, 140, 12]]))!; expect(yapisik.eksik.map((e) => e.el)).toContain('rahat'); expect(Object.keys(yapisik.uzak)).toHaveLength(3); expect(kolKagidiOku(kagit({}))).toBeNull();
  });
});
