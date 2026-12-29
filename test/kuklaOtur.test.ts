/** Oturma: kalça oturağın üstüne iner, ayaklar yerinden oynamaz, sarkan eller uyluğun üstünde durur, yol hiçbir anda sıçramaz. */
import { describe, expect, it } from 'vitest';
import { iskelet } from '../src/kukla/ciz.ts';
import { oturakUygun, oturakX, oturmaTuru, otur } from '../src/kukla/otur.ts';
import { kuklaPozu } from '../src/kukla/poz.ts';
import type { Kukla, Poz } from '../src/kukla/tur.ts';
import { git, kemik } from '../src/kukla/uzuv.ts';

const resim = {} as CanvasImageSource, kol = { resim, en: 100, boy: 610, kok: [50, 50], orta: [50, 235], uc: [50, 410] } as const, bacak = { resim, en: 110, boy: 740, kok: [55, 50], orta: [55, 340], uc: [55, 630], topuk: -30, burun: 90, taban: 40 } as const;
/** kol: kolun uzaması, burun: yüzün önü. */
const kur = (uzama: number, burun: number): Kukla => { const u = { ...kol, orta: [50, 235 + uzama] as const, uc: [50, 410 + 2 * uzama] as const }; return { govde: { resim, on: null, en: 260, boy: 500, boyun: [130, 10], omuzYakin: [60, 70], omuzUzak: [190, 70], kalcaYakin: [110, 440], kalcaUzak: [150, 440] }, kollar: { rahat: u, sun: u }, uzakKollar: { rahat: u, sun: u }, yakinBacak: bacak, uzakBacak: bacak, baslar: new Map([['sakin', { resim, en: 512, boy: 512, boyun: [250, 480], cene: 400, ceneUcu: [60, -90], onu: [burun, -100], agizlar: {}, goz: null, kas: null }]]), basOlcek: 0.8, boy: 1400 } as unknown as Kukla; };
const KISILER = [['kısa burun', kur(0, 110)], ['uzun kol', kur(30, 110)]] as const, duran = (k: Kukla): Poz => ({ ...kuklaPozu(k, [{ ms: 0 }], null, 300), x: 0 });
const ortasi = (k: Kukla) => { const { enAz, enCok } = oturakUygun(k); return ((enAz + enCok) / 2) * k.boy; };

describe('otur', () => {
  it.each(KISILER)('%s: kalça oturağın üstünde, uyluk öne yatık, iki ayak yerinde', (_ad, k) => {
    const z = duran(k), { enAz, enCok } = oturakUygun(k); expect(enAz).toBeGreaterThan(0); expect(enCok).toBeGreaterThan(enAz + 0.1);
    for (const y of [enAz * k.boy, ortasi(k), enCok * k.boy]) {
      const p = otur(k, z, { y }), i = iskelet(k, p); expect([p.yakin, p.uzak]).toEqual([z.yakin, z.uzak]); expect(Math.abs(p.govde)).toBeLessThan(6);
      for (const b of [i.yakinBacak, i.uzakBacak]) { expect(-b.kok[1]).toBeGreaterThan(y); expect(-b.kok[1]).toBeLessThan(y + k.yakinBacak.en); expect(b.aci[0]).toBeGreaterThan(40); expect(Math.abs(b.aci[1])).toBeLessThan(50); }
    }
  });
  it.each(KISILER)('%s: sarkan eller uyluğun üstünde durur, içine girmez', (_ad, k) => {
    for (const y of [0, ortasi(k)]) { const i = iskelet(k, otur(k, duran(k), { y })); for (const [kol, bacagi] of [[i.yakinKol, i.yakinBacak], [i.uzakKol, i.uzakBacak]] as const) { const diz = git(bacagi.kok, bacagi.aci[0], kemik(k.yakinBacak)[0]), [x, el] = kol.el.yer, t = (x - bacagi.kok[0]) / (diz[0] - bacagi.kok[0]); expect(t).toBeGreaterThan(0.3); expect(t).toBeLessThan(1.1); expect(el).toBeLessThan(bacagi.kok[1] + (diz[1] - bacagi.kok[1]) * t); } }
  });
  it('oturuş ve kalkış yumuşaktır; ayaktayken poz hiç değişmez', () => {
    const k = KISILER[0][1], z = duran(k); expect(otur(k, z, { y: ortasi(k), w: 0 })).toBe(z);
    for (const y of [0, ortasi(k)]) { const an = (w: number) => { const p = otur(k, z, { y, w }); return [p.kalcaX / 10, p.kalcaY / 10, p.govde, p.yakinKol.omuz, p.yakinKol.dirsek, p.yakinKol.bilek, p.uzakKol.omuz, p.uzakKol.dirsek, p.uzakKol.bilek]; }; let once = an(0); /* 0,8 saniyelik oturuşta bir kare */ for (let w = 0.05; w <= 1.0001; w += 0.05) { const s = an(w); s.forEach((a, n) => expect(Math.abs(a - once[n]!), `y ${y}, w ${w}, eklem ${n}`).toBeLessThan(18)); once = s; } }
  });
  it('konuşurken kalkan el otururken de kalkar', () => {
    const k = KISILER[0][1], z = { ...kuklaPozu(k, [{ ms: 0 }, { ms: 200, eylem: 'goster' }], null, 1400), x: 0 }, p = otur(k, z, { y: ortasi(k) }); const el = (q: Poz) => { const { el: e, kok } = iskelet(k, q).yakinKol; return e.yer[1] - kok[1]; }; expect(Math.abs(el(p) - el(z))).toBeLessThan(0.05 * k.boy);
  });
  it('oturak karakterin arkasındadır; alçakta yere oturulur, yüksekte oturulmaz', () => {
    const k = KISILER[0][1], { enAz, enCok } = oturakUygun(k); for (const en of [150, 420, 900]) expect(oturakX(k, { y: ortasi(k), en })).toBeLessThan(0);
    expect(oturmaTuru(k, 0)).toBe('yer'); expect(oturmaTuru(k, (enAz - 0.01) * k.boy)).toBe('yer'); expect(oturmaTuru(k, ortasi(k))).toBe('oturak'); expect(oturmaTuru(k, enCok * k.boy)).toBe('oturak'); expect(oturmaTuru(k, (enCok + 0.02) * k.boy)).toBe('yuksek');
    expect(otur(k, duran(k)).yerde).toBe(1); expect(otur(k, duran(k), { y: ortasi(k) }).yerde).toBe(0);
  });
});
