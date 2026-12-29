/** Çekimin ve karakter setinin alanları taslak kaydedilip açılınca silinmez. */
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { bosCekim, type CekimAyari } from '../src/cekim/tur.ts';
import { cekimCoz, cizimCoz, icerikIzi, kahramanSec, projeCoz } from '../src/ortak.ts';
import { Taslaklar } from '../sunucu/taslak.ts';

let kok = ''; beforeEach(async () => { kok = await mkdtemp(join(tmpdir(), 'ars-kayit-')); }); afterEach(() => rm(kok, { recursive: true, force: true }));
const CIZIM = { tur: 'set' as const, en: 1024, boy: 1536, resimler: [{ ad: 'kapali', tur: 'kapali' as const, dosya: 'set-kapali.png' }, { ad: 'a', tur: 'agiz' as const, dosya: 'set-a.png' }, { ad: 'goz', tur: 'goz' as const, dosya: 'set-goz.png' }, { ad: 'saskin', tur: 'poz' as const, dosya: 'set-saskin.png' }, { ad: 'saskin', tur: 'ifade' as const, dosya: 'set-yuz-saskin.png' }, { ad: 'gulen', tur: 'ifade' as const, dosya: 'set-yuz-gulen.png' }] };
const CEKIMLER: CekimAyari[] = [
  { ...bosCekim('Kapıyı çaldım'), resim: 'kapi.png', ikinci: { resim: 'kapi-2.png', nasil: 'vur' } }, { ...bosCekim('Yürüdüm'), resim: 'yol.png', ikinci: { resim: 'yol-2.png', nasil: 'gitgel' }, isaret: 'unlem' },
  { ...bosCekim('Lamba söndü'), resim: 'lamba.png', vurgu: 'söndü', ikinci: { resim: 'lamba-2.png', nasil: 'degis' } }, { ...bosCekim('Kim o'), poz: 'saskin', isaret: 'soru' }, { ...bosCekim('Güldüm'), ifade: 'gulen' },
];

describe('çekim alanlarının kaydı', () => {
  it('ikinci resim, işaret, ifade ve gözleri kapalı çizim kaydedilip açılınca kalır', async () => {
    const t = new Taslaklar(kok), { id } = await t.yarat(); await t.yaz(id, { cizim: CIZIM, cekimler: CEKIMLER }); const p = await new Taslaklar(kok).ac(id);
    expect(p.cizim).toEqual(CIZIM); expect(p.cekimler).toEqual(CEKIMLER);
    await t.yaz(id, p); expect((await t.ac(id)).cekimler).toEqual(CEKIMLER);
  });
  it('karakterin hareket ayarı kaydedilip açılınca kalır, eksik veya bozuk değer 50 olur', async () => {
    const t = new Taslaklar(kok), { id } = await t.yarat(), ayar = { hiz: 80, canlilik: 0, elHareketi: 100, basHareketi: 35 }; expect((await t.ac(id)).karakter.ayar).toEqual({ hiz: 50, canlilik: 50, elHareketi: 50, basHareketi: 50 });
    await t.yaz(id, { karakter: { ad: 'Cem', ayar } }); const p = await new Taslaklar(kok).ac(id); expect(p.karakter.ayar).toEqual(ayar); await t.yaz(id, p); expect((await t.ac(id)).karakter.ayar).toEqual(ayar);
    await t.yaz(id, { karakter: { ayar: { hiz: '80', canlilik: 101, elHareketi: -1 } } }); expect((await t.ac(id)).karakter.ayar).toEqual({ hiz: 50, canlilik: 50, elHareketi: 50, basHareketi: 50 });
  });
  it('karakterin klasörü kaydedilip açılınca ve ad ya da çizim değişince kalır; başka yere çıkan yol boş olur', async () => {
    const t = new Taslaklar(kok), { id } = await t.yarat(); expect((await t.ac(id)).karakter.klasor).toBe(''); await t.yaz(id, { karakter: { ad: 'Cem', klasor: 'dosyalar/cem' } }); const p = await new Taslaklar(kok).ac(id); expect(p.karakter.klasor).toBe('dosyalar/cem'); const iz = icerikIzi(p);
    kahramanSec(p, CIZIM, 'Can'); expect(p.karakter).toMatchObject({ ad: 'Can', klasor: 'dosyalar/cem' }); p.karakter.klasor = 'dosyalar/can'; kahramanSec(p, { tur: 'hazir', kim: 'sevket' }, 'Cem'); p.karakter.klasor = ''; const q = await t.ac(id); q.karakter.klasor = ''; expect(icerikIzi(q)).toBe(iz);
    for (const klasor of ['cem', 'dosyalar/../cem', 'dosyalar/cem/alt', 'dosyalar\\cem', 'dosyalar/Cem', 'dosyalar/', '/dosyalar/cem', 'dosyalar/cem\n', 5, null]) expect(projeCoz({ karakter: { klasor } }, id).karakter.klasor).toBe('');
  });
  it('kuklalı karakter kaydedilip açılınca kalır; gerekli kağıdı eksik olan kukla sayılmaz, proje.json dosya adı olamaz', async () => {
    const kukla = { tur: 'kukla' as const, dosyalar: { 'boy-yan.png': 'kukla-boy.png', 'parca-1.png': 'kukla-1.png', 'parca-2.png': 'kukla-2.png', 'parca-3.png': 'kukla-3.png', 'parca-4.png': 'kukla-4.png', 'kukla.json': 'kukla-a1.json' } }, t = new Taslaklar(kok), { id } = await t.yarat();
    await t.yaz(id, { cizim: kukla }); expect((await new Taslaklar(kok).ac(id)).cizim).toEqual(kukla); const { 'parca-2.png': _, 'parca-3.png': __, 'parca-4.png': ___, ...az } = kukla.dosyalar; expect(cizimCoz({ tur: 'kukla', dosyalar: { ...az, 'baska.png': 'x.png' } })).toEqual({ tur: 'kukla', dosyalar: az });
    for (const [ad, deger] of [['parca-1.png', ''], ['kukla.json', 'proje.json'], ['boy-yan.png', '../a.png'], ['kukla.json', 'kukla-1.png']] as const) expect(cizimCoz({ tur: 'kukla', dosyalar: { ...kukla.dosyalar, [ad]: deger } }).tur).toBe('hazir'); expect(() => t.dosyaYolu(id, 'proje.json')).toThrow(); expect(t.dosyaYolu(id, 'kukla-a1.json')).toContain('kukla-a1.json');
  });
  it('pozla ifadenin adı aynı olabilir, aynı türde ikinci ad alınmaz', () => { const c = cizimCoz({ ...CIZIM, resimler: [...CIZIM.resimler, { ad: 'saskin', tur: 'ifade', dosya: 'b.png' }, { ad: 'saskin', tur: 'poz', dosya: 'c.png' }] }); expect(c).toEqual(CIZIM); });
  it('eksik veya bilinmeyen değer boş kalır', () => {
    for (const ikinci of [{ resim: 'a.png' }, { nasil: 'vur' }, { resim: 'a.png', nasil: 'dön' }, { resim: '../a.png', nasil: 'vur' }, 'a.png', null]) expect(cekimCoz({ soz: 'Söz', ikinci })!.ikinci).toBeNull();
    expect(cekimCoz({ soz: 'Söz', isaret: 'nokta' })!.isaret).toBe(''); for (const ifade of ['Gülen', '../a', 3]) expect(cekimCoz({ soz: 'Söz', ifade })!.ifade).toBe('');
  });
  it('gözleri kapalı çizimin adı yalnız goz olur ve poz sayılmaz', () => {
    const adlar = (resimler: unknown[]) => { const c = cizimCoz({ ...CIZIM, resimler: [CIZIM.resimler[0], ...resimler] }); return c.tur === 'set' ? c.resimler.map((x) => `${x.tur}:${x.ad}`) : []; };
    expect(adlar([{ ad: 'dusun', tur: 'goz', dosya: 'b.png' }])).toEqual(['kapali:kapali']); expect(adlar([{ ad: 'goz', tur: 'poz', dosya: 'b.png' }])).toEqual(['kapali:kapali']);
  });
});
