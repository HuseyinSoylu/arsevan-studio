/** "Karakterim" listesi: karakter videodan ayrı saklanır, eski videoların kendi dosyaları yerinde kalır. */
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { DOGAL } from '../src/kukla/tur.ts';
import { siradakiAdim } from '../src/ajan/sirada.ts';
import { Karakterler } from '../sunucu/karakter.ts';
import { Taslaklar } from '../sunucu/taslak.ts';

/** Üretimde kayıt diske inene kadar beklenir; testte beklenmez, yoksa süre bilgisayarın yüküne bağlı kalır. */
vi.mock('node:fs/promises', async (asil) => { const m = await asil<typeof import('node:fs/promises')>(), writeFile = (y: string, v: string | Buffer, o?: object | string) => m.writeFile(y, v, o && typeof o === 'object' ? { ...o, flush: false } : (o as undefined)); return { ...m, writeFile }; });
let kok = '', t: Taslaklar, k: Karakterler, an = 0; const png = (x: string) => Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from(x)]), KAYIT = '{ "surum": 1, "bas": { "x": 320 } }';
beforeEach(async () => { kok = await mkdtemp(join(tmpdir(), 'arsevan-karakter-')); an = Date.UTC(2026, 11, 29, 8); t = new Taslaklar(kok, () => (an += 1000)); k = new Karakterler(kok, t, join(kok, 'klasor')); }); afterEach(() => rm(kok, { recursive: true, force: true }));
const DOSYALAR = { 'boy-yan.png': 'kukla-boy.png', 'parca-1.png': 'kukla-1.png', 'parca-4.png': 'kukla-4.png', 'kukla.json': 'kukla-kayit.json' };
/** Kuklalı karakteri olan bir video. */
async function kuklali(ad: string, icerik = 'gövde') { const p = await t.yarat(); await t.dosyaYaz(p.id, 'kukla-boy.png', png('boy')); await t.dosyaYaz(p.id, 'kukla-1.png', png(icerik)); await t.dosyaYaz(p.id, 'kukla-4.png', png('kol')); await t.dosyaYaz(p.id, 'kukla-kayit.json', Buffer.from(KAYIT)); return t.yaz(p.id, { ...p, karakter: { ...p.karakter, ad }, cizim: { tur: 'kukla', dosyalar: DOSYALAR } }); }

it('eski videodaki karakter bir kez listeye girer, sesi kaydedilmemiş video hazır karakteri getirmez, video değişmez', async () => {
  const p = await kuklali('Cem'); await t.yarat(); const once = await readFile(join(kok, 'taslaklar', p.id, 'proje.json'), 'utf8'), [c, ...fazla] = await k.liste(); expect(fazla).toEqual([]); expect(c).toMatchObject({ ad: 'Cem', kukla: true, klasor: '', taslaklar: [p.id], ayar: DOGAL }); expect((await new Karakterler(kok, t).liste()).map((x) => x.id)).toEqual([c!.id]);
  expect(await readFile(join(kok, 'taslaklar', p.id, 'proje.json'), 'utf8')).toBe(once); expect(await readFile(await k.dosya(c!.id, 'kukla.json'), 'utf8')).toBe(KAYIT);
});
it('verilen ad ve kaydırıcılar karakterde kalır; onunla açılan yeni video çizimleri, kukla kaydını, adı ve kaydırıcıları alır', async () => {
  await kuklali('Cem'); const { id } = (await k.liste())[0]!, ayar = { hiz: 80, canlilik: 20, elHareketi: 0, basHareketi: 100 }; await k.degistir(id, { ad: 'Hörgüç', ayar }); const v = await k.video(id); expect(v).toMatchObject({ karakter: { ad: 'Hörgüç', ayar }, cizim: { tur: 'kukla', dosyalar: DOSYALAR } });
  expect((await readdir(join(kok, 'taslaklar', v.id))).sort()).toEqual(['kukla-1.png', 'kukla-4.png', 'kukla-boy.png', 'kukla-kayit.json', 'proje.json']); const l = await k.liste(); expect(l).toHaveLength(1); expect(l[0]).toMatchObject({ ad: 'Hörgüç', ayar }); expect(l[0]!.taslaklar).toHaveLength(2);
  const acik = await t.yarat(), kondu = await k.koy(id, acik.id); expect(kondu).toEqual({ ad: 'Hörgüç', ayar, klasor: '', cizim: v.cizim }); expect((await readdir(join(kok, 'taslaklar', acik.id))).filter((x) => x.startsWith('kukla'))).toHaveLength(4);
});
it('aynı klasörün yeni çizimi aynı karakterdir; klasörde sonradan çizilen parçalar görülür, klasör silinse de karakter durur', async () => {
  const klasor = join(kok, 'klasor', 'dosyalar', 'cem'); await mkdir(klasor, { recursive: true }); const p = await t.yarat(), set = (d: string) => ({ tur: 'set', resimler: [{ ad: 'kapali', tur: 'kapali', dosya: d }], en: 100, boy: 150 }), koy = async (ad: string, d: string) => { await t.dosyaYaz(p.id, d, png(d)); await t.yaz(p.id, { ...p, karakter: { ...p.karakter, ad }, cizim: set(d) }); await k.setten(p.id, 'dosyalar/cem'); };
  await koy('Cem', 'set-1.png'); const [bir] = await k.liste(); expect(bir).toMatchObject({ ad: 'Cem', kukla: false, klasor: 'dosyalar/cem' }); await koy('Cem', 'set-2.png'); const iki = await k.liste(); expect(iki.map((x) => x.id)).toEqual([bir!.id]); expect(iki[0]!.cizim).toMatchObject({ resimler: [{ dosya: 'set-2.png' }] });
  for (const [ad, b] of [['boy-yan.png', png('b')], ['parca-1.png', png('p')], ['kukla.json', Buffer.from(KAYIT)]] as const) await writeFile(join(klasor, ad), b); expect((await k.liste())[0]!.kukla).toBe(true); await rm(klasor, { recursive: true }); expect((await k.liste())[0]!.kukla).toBe(true); await k.degistir(bir!.id, { ad: 'Hörgüç' }); expect((await k.video(bir!.id)).karakter).toMatchObject({ ad: 'Hörgüç', klasor: 'dosyalar/cem' });
});
it('bozuk veya büyük kukla kaydı, başka adlı json ve klasör dışı ad kabul edilmez', async () => {
  const p = await t.yarat(); await expect(t.dosyaYaz(p.id, 'kukla-kayit.json', Buffer.from('{bozuk'))).rejects.toMatchObject({ kod: 'ARS-204' }); await expect(t.dosyaYaz(p.id, 'kukla-kayit.json', Buffer.from(JSON.stringify({ x: 'x'.repeat(20_000) })))).rejects.toMatchObject({ kod: 'ARS-203' }); await expect(async () => t.dosyaYaz(p.id, 'proje.json', Buffer.from('{}'))).rejects.toMatchObject({ kod: 'ARS-204' });
  await kuklali('Cem'); const { id } = (await k.liste())[0]!; for (const ad of ['karakter.json', '../izler.json']) await expect(k.dosya(id, ad)).rejects.toMatchObject({ kod: 'ARS-204' }); await expect(k.dosya('../x', 'kukla.json')).rejects.toMatchObject({ kod: 'ARS-201' });
});

it('kayıtlı karakterle açılan ikinci videoda kağıtlar bayt bayt aynıdır ve sıradaki iş senaryodur', async () => {
  const p = await kuklali('Cem'); await k.setten(p.id, 'dosyalar/cem'); const [c] = await k.liste(), v = await k.video(c!.id); expect(v.id).not.toBe(p.id); expect(v.karakter).toMatchObject({ ad: 'Cem', klasor: 'dosyalar/cem' });
  for (const d of Object.values(DOSYALAR)) expect((await readFile(join(kok, 'taslaklar', v.id, d))).equals(await readFile(join(kok, 'taslaklar', p.id, d))), d).toBe(true); expect(siradakiAdim(v, [], null, { kukla: true })).toMatchObject({ adim: 'hikaye', kimde: 'yardimci' }); expect(siradakiAdim(await t.yarat(), [], null)).toMatchObject({ adim: 'karakter' });
});

/** Kişinin kendi yüklediği tek resim. ad: kişinin dosyasının adı, klasörde öyle bir dosya yoktur. */
const TEK = { tur: 'tek' as const, dosya: 'cizim-1.png', ad: 'resim.png', en: 100, boy: 150, agiz: { x: 0.5, y: 0.3, en: 0.1 }, oteki: 'cizim-2.png', silik: true };
async function tekli(ad: string, dosyalar: string[], cizim: object = TEK) { const p = await t.yarat(); for (const d of dosyalar) await t.dosyaYaz(p.id, d, png(ad + d)); return t.yaz(p.id, { ...p, karakter: { ...p.karakter, ad }, cizim }); }
const taslakta = (id: string) => readdir(join(kok, 'taslaklar', id)).then((l) => l.filter((x) => x.startsWith('cizim')).sort());
it('kişinin resminin adı dosya sayılmaz; "resim.png" adlı resimle kurulan eski ve yeni karakter listeye girer', async () => {
  await tekli('Pamuk', ['cizim-1.png', 'cizim-2.png']); await tekli('Fındık', ['cizim-1.png', 'cizim-2.png'], { ...TEK, ad: 'sincap.png' }); const l = await k.liste(); expect(l.map((x) => x.ad)).toEqual(['Fındık', 'Pamuk']); expect(l[1]!.cizim).toEqual(TEK);
});
it('"resim.png" adlı resimle kurulan karakter yeni videoya ve açık videoya konur', async () => {
  await tekli('Pamuk', ['cizim-1.png', 'cizim-2.png']); const [c] = await k.liste(), v = await k.video(c!.id); expect(v.cizim).toEqual(TEK); expect(await taslakta(v.id)).toEqual(['cizim-1.png', 'cizim-2.png']); const acik = await t.yarat(); expect((await k.koy(c!.id, acik.id)).cizim).toEqual(TEK); expect(await taslakta(acik.id)).toEqual(['cizim-1.png', 'cizim-2.png']);
});
it('parçalı çizimde de kişinin dosyasının adı dosya sayılmaz', async () => {
  const parcali = await tekli('Parçalı', ['cizim-1.png', 'cizim-2.png', 'cizim-3.png'], { tur: 'katman', katmanlar: ['body', 'head', 'mouth'].map((parca, i) => ({ parca, dosya: `cizim-${i + 1}.png`, ad: `${parca.toLowerCase()}.png`, en: 100, boy: 150, x: 0.5, y: 0.5 })) }); expect((await k.liste())[0]).toMatchObject({ ad: 'Parçalı', taslaklar: [parcali.id] });
});
it('yedek resmi eksik olan karakter listeye girer; asıl çizimi eksik olan atlanır, günlüğe bir kez yazılır, öbürleri durur', async () => {
  const gunluk = vi.spyOn(console, 'error').mockImplementation(() => undefined); try {
    await tekli('Pamuk', ['cizim-1.png']); const bos = await tekli('Boş', ['cizim-2.png']), l = await k.liste(); await k.liste(); expect(l.map((x) => x.ad)).toEqual(['Pamuk']); expect(l[0]!.cizim).toEqual({ ...TEK, oteki: '' });
    expect(gunluk.mock.calls).toEqual([[`Character skipped, draft ${bos.id}: missing cizim-1.png`]]); const v = await k.video(l[0]!.id); expect(await taslakta(v.id)).toEqual(['cizim-1.png']); expect(await k.liste()).toHaveLength(1);
  } finally { gunluk.mockRestore(); }
});
it('kişinin sesini kaydettiği videodaki hazır karakter bir kez listeye girer, dosyası kopyalanmaz; yeni video aynı karakterle, aynı adla açılır', async () => {
  const ses = { dosya: 'ses-1.wav', ad: 'kayıt', sureMs: 900 }, hazir = async (kim: string, ad: string, sesli = true) => { const p = await t.yarat(); return t.yaz(p.id, { ...p, karakter: { ...p.karakter, ad, klasor: 'dosyalar/eski' }, cizim: { tur: 'hazir', kim }, sahneler: [{ ...(p.sahneler[0] ?? {}), ses: sesli ? ses : null }] }); };
  const bir = await hazir('sevket', 'Boncuk'); await hazir('eski-kahraman', 'Duman'); const [b, ...fazla] = await k.liste(); expect(fazla).toEqual([]); expect(b).toMatchObject({ ad: 'Boncuk', kukla: true, klasor: '', cizim: { tur: 'hazir', kim: 'sevket' }, taslaklar: [bir.id] }); expect(await readdir(join(kok, 'karakterler', b!.id))).toEqual(['karakter.json']);
  const iki = await hazir('sevket', 'Tarçın'), sessiz = await hazir('sevket', 'Şevket', false); expect(await k.liste()).toMatchObject([{ id: b!.id, ad: 'Tarçın', taslaklar: [bir.id, iki.id, sessiz.id] }]); await k.degistir(b!.id, { ad: 'Paşa' }); await hazir('sevket', 'Başka'); expect((await k.liste())[0]!.ad).toBe('Paşa');
  expect(await k.video(b!.id)).toMatchObject({ karakter: { ad: 'Paşa', klasor: '' }, cizim: { tur: 'hazir', kim: 'sevket' } }); await hazir('deve', 'Hörgüç'); expect((await k.liste()).map((x) => x.ad).sort()).toEqual(['Hörgüç', 'Paşa']);
});
