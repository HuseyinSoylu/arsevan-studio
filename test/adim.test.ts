/** "Sıradaki adım": klasördeki çizimler doğru sayılır, ekrandaki sözlerde teknik ad görünmez. */
import { mkdir, mkdtemp, rm, stat, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ADIMLAR, type AdimDurumu, adimSozu } from '../src/adim.ts';
import { CIZIMLER, DENETIM_DOSYASI, ILKLER } from '../src/ajan/sirada.ts';
import { Adimlar } from '../sunucu/adim.ts';
import { Taslaklar } from '../sunucu/taslak.ts';
import type { SonVideo } from '../sunucu/video.ts';

/** Kodla çizilen karakterin kağıtları. */
const KAGITLAR = CIZIMLER.slice(ILKLER.length);
let kok = '', hafiza: Record<string, unknown> = {}, t: Taslaklar, a: Adimlar, simdi = 0, haber = 0, son: SonVideo | null = null; const T0 = Date.UTC(2026, 11, 29, 9);
beforeEach(async () => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }); kok = await mkdtemp(join(tmpdir(), 'arsevan-adim-')); simdi = T0; haber = 0; son = null; hafiza = {}; t = new Taslaklar(kok, () => simdi); a = new Adimlar({ taslaklar: t, video: { sonVideo: async () => son }, haber: () => { haber++; }, kok, saat: () => simdi, hafiza: async () => hafiza }); });
afterEach(async () => { a.kapat(); vi.useRealTimers(); await rm(kok, { recursive: true, force: true }); });
/** Dosyayı yazar; yazıldığı an sahte saatten alınır. */
const koy = async (ad: string, icerik: string, an = simdi) => { const y = join(kok, 'dosyalar', 'cem', ad); await mkdir(join(y, '..'), { recursive: true }); await writeFile(y, icerik); await utimes(y, an / 1000, an / 1000); return stat(y); };
/** Adı konmuş, çizimleri sürmekte olan karakter. */
const suren = async () => { const p = await t.yarat(); return t.yaz(p.id, { ...p, kendi: { ad: 'Cem', cizim: null } }); };

it('çizimler geldikçe sayılır; yazılması süren dosya boyu ikinci bakışta aynı kalınca sayılır', async () => {
  expect(await a.al('')).toMatchObject({ adim: 'karakter', gelen: 0 }); const { id } = await suren(); expect(await a.al(id)).toMatchObject({ adim: 'cizim', kimde: 'yardimci', gelen: 0, toplam: KAGITLAR.length });
  await koy(KAGITLAR[0]!, 'tamam', T0 - 60_000); await koy(KAGITLAR[1]!, 'yar'); expect((await a.al(id)).gelen).toBe(1); const once = haber; vi.advanceTimersByTime(400); expect(haber).toBeGreaterThan(once);
  await koy(KAGITLAR[1]!, 'yarım değil'); expect((await a.al(id)).gelen).toBe(1); expect(await a.al(id)).toMatchObject({ gelen: 2, bakiliyor: true, bozuk: [] });
});
it('komutun bozuk dediği çizim görünür; aynı dosya yeniden çizilince eski sonuç geçersizdir', async () => {
  const { id } = await suren(), ad = KAGITLAR[0]!, s = await koy(ad, 'bozuk', T0 - 60_000); await koy(DENETIM_DOSYASI, JSON.stringify({ surum: 1, cizimler: { [ad]: { boyut: s.size, an: Math.round(s.mtimeMs), neden: 'Ağzı açık.', ayrinti: '' } }, kollarGovdede: false }), T0 - 50_000);
  expect((await a.al(id)).bozuk).toEqual([{ cizim: ad, neden: 'Ağzı açık.' }]); await koy(ad, 'yenisi daha uzun', T0 - 40_000); expect(await a.al(id)).toMatchObject({ bozuk: [], gelen: 1, bakiliyor: true });
});

it('çizilen taslakların resmi yeni videoda görünür, eski videodan kalan resim görünmez', async () => {
  const y = join(kok, 'calisma', 'karakter-secenek.png'); await mkdir(join(y, '..')); await writeFile(y, 'resim'); await utimes(y, T0 / 1000, T0 / 1000); const { id } = await t.yarat(); vi.spyOn(t, 'dogum').mockResolvedValue(T0 + 1000);
  expect(await a.al(id)).not.toHaveProperty('secenek'); await utimes(y, T0 / 1000 + 5, T0 / 1000 + 5); expect(await a.al(id)).toMatchObject({ adim: 'karakter', secenek: T0 + 5000 }); expect(await a.al('')).not.toHaveProperty('secenek');
});
it('hazır kahramanın kağıdı yoksa videoyu program yapar; kağıdı varsa sahneleri yardımcı çizer', async () => {
  const p = await t.yarat(), ses = { dosya: 'kayit.wav', sureMs: 1000, duyulan: [] }, { id, sahneler } = await t.yaz(p.id, { ...p, sahneler: [{ ...p.sahneler[0]!, anlati: 'Merhaba.', ses: { ...p.sahneler[0]!.ses, ...ses } as never }] }); expect(sahneler[0]!.ses).toBeTruthy();
  expect(await a.al(id, false)).toMatchObject({ adim: 'ses', kimde: 'yardimci' }); hafiza = { ayikla: { taslak: id, sesler: sahneler[0]!.ses!.dosya } }; expect(await a.al(id, false)).toMatchObject({ adim: 'video' }); expect(await a.al(id, true)).toMatchObject({ adim: 'sahne' }); son = { iz: 'eski' } as never; expect(await a.al(id, true)).toMatchObject({ adim: 'video', kimde: 'yardimci' });
});

const D = (x: Partial<AdimDurumu>): AdimDurumu => ({ adim: 'cizim', kimde: 'yardimci', gelen: 0, toplam: 0, bozuk: [], yaz: '', ...x });
it('her adımda tek iş vardır: yardımcıda cümle, kişide düğme; teknik ad görünmez', () => {
  for (const adim of ADIMLAR) for (const kimde of ['kisi', 'yardimci'] as const) for (const ekran of [null, 0, 1, 2, 3]) {
    const s = adimSozu(D({ adim, kimde, gelen: 2, toplam: 5, bakiliyor: true }), ekran); expect(!!s.yaz && !!s.dugme).toBe(false); if (kimde === 'yardimci' && adim !== 'video') expect(s.yaz).toMatch(/^AGENTS\.md dosyasını oku[.,]/); expect(ekran !== null && s.dugme?.ekran === ekran).toBe(adim === 'karakter' && kimde === 'kisi' && ekran === 0);
    expect(`${s.baslik} ${s.soz} ${s.yaz.replace('AGENTS.md', '')}`).not.toMatch(/parca|kukla|json|png|—/i); expect(s.yaz.split(' ').length).toBeLessThanOrEqual(15);
  }
  const b = adimSozu(D({ bozuk: [...CIZIMLER].reverse().map((cizim) => ({ cizim, neden: `dosyalar/cem/${cizim}: sol kol eksik` })) })); expect(b.sorunlu).toBe(true); expect(b.baslik).toBe('Yüz ifadeleri yeniden çizilecek'); expect(b.yaz).toBe('AGENTS.md dosyasını oku. Karakterimin bozuk çizimlerini yeniden çiz.'); expect(`${b.baslik} ${b.soz} ${b.yaz.replace('AGENTS.md', '')}`).not.toMatch(/parca|kukla|json|png|bir çizimi/i);
});
it('bir bölümü kaydeden kişiye kalan bölümler söylenir', () => {
  const a: AdimDurumu = { adim: 'ses', kimde: 'kisi', gelen: 0, toplam: 0, bozuk: [], yaz: '' }; expect(adimSozu(a, 2, 2)).toMatchObject({ baslik: 'Sesini kaydet: 2 bölüm kaldı', soz: '', dugme: null }); expect(adimSozu(a, 3, 0)).toMatchObject({ baslik: 'Şimdi sesini kaydet', soz: 'Metnin hazır.' });
});
it('yapay zekâ çalışırken kutu onun işini söyler', () => {
  for (const [adim, baslik] of [['karakter', 'Karakterin çiziliyor'], ['cizim', 'Karakterin çiziliyor'], ['hikaye', 'Hikâyeni anlat'], ['ses', 'Sesin düzenleniyor'], ['sahne', 'Sahnelerin çiziliyor']] as const) { const s = adimSozu(D({ adim }), 0, 0, true); expect(s.baslik).toBe(baslik); expect(s.yaz).toMatch(/^AGENTS\.md/); }
  expect(adimSozu(D({ adim: 'karakter', secenek: 1 }), 0, 0, true).baslik).toBe('Üç çizimden birini seç'); expect(adimSozu(D({ adim: 'ses', kimde: 'kisi' }), 2, 0, true).baslik).toBe('Şimdi sesini kaydet');
});
it('resmi konmuş, ağzı gösterilmemiş karakterde kutu ağzı söyler', () => {
  const a = D({ adim: 'karakter', kimde: 'kisi' }); expect(adimSozu(a, 0, 0, false, true)).toMatchObject({ baslik: 'Karakterinin ağzını göster', soz: 'Resimde ağzına bir kez tıkla.', dugme: null }); expect(adimSozu(a, 1)).toMatchObject({ baslik: 'Karakterinin ağzını göster', dugme: { yazi: 'Ağzını göster', ekran: 0 } });
});
