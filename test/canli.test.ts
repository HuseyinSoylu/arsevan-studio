/** Tek canlı sekme: açık sekme varken yenisi açılmaz, kişi yazarken komutların değişikliği yazısını silmez. */
import { EventEmitter } from 'node:events';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import type { ServerResponse } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { birlestir, yerlestir } from '../src/birlestir.ts';
import { Canli } from '../sunucu/canli.ts';

const sekmeAc = vi.hoisted(() => vi.fn()); vi.mock('../acilis/tarayici.mjs', () => ({ edgeOnce: () => [], sayfaAc: sekmeAc })); const { Ajan } = await import('../sunucu/ajan.ts');
let kok = '', iz = ''; beforeEach(async () => { kok = await mkdtemp(join(tmpdir(), 'arsevan-canli-')); iz = join(kok, 'acik-sekme'); sekmeAc.mockReset(); vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] }); });
afterEach(async () => { vi.useRealTimers(); await rm(kok, { recursive: true, force: true }); });
/** Sayfanın bağlantısı: giden haberleri toplar, kapat() sekmeyi kapatır. */
function sekme(c: Canli, ad: string) { const haber: { tur: string; onde: boolean; taslak?: string }[] = [], y = Object.assign(new EventEmitter(), { writeHead: () => undefined, write: (m: string) => { const v = /^data: (.*)\n/.exec(m)?.[1]; if (v) haber.push(JSON.parse(v) as (typeof haber)[number]); return true; }, end: () => undefined }); c.baglan(ad, y as unknown as ServerResponse); return { haber, kapat: () => { y.emit('close'); } }; }
const sonuc = async (s: Promise<boolean>) => { let v: boolean | null = null; void s.then((x) => { v = x; }); await vi.advanceTimersByTimeAsync(0); return () => v; };

it('açık sekme varken "ac" yeni sekme açmaz, sekme istenen videoya geçer; sekme kapandıysa yenisi açılır', async () => {
  await mkdir(join(kok, 'isler')); const c = new Canli(iz), a = new Ajan(1, join(kok, 'isler'), c), x = sekme(c, 'birinci'), ac = async (id: string) => { const cevap = a.al(id, { komut: 'ac', ek: ['ses'] }), is = (await a.iste(new AbortController().signal))!; const bitis = a.sonuc({ id: is.id, s: { tamam: true, metin: 'oldu', taslak: 'taslak0000001', ac: true } }); return { cevap, bitis }; };
  const bir = await ac('1'); await bir.bitis; expect(sekmeAc).not.toHaveBeenCalled(); expect(x.haber.at(-1)).toMatchObject({ tur: 'ac', taslak: 'taslak0000001', onde: true }); expect((await bir.cevap).metin).toContain('yeni sekme açılmadı');
  x.kapat(); await vi.advanceTimersByTimeAsync(5000); const iki = await ac('2'); await iki.bitis; expect(sekmeAc).toHaveBeenCalledExactlyOnceWith('http://127.0.0.1:1/#taslak0000001');
});
it('yapay zekâ komut yazınca bütün sekmeler öğrenir, komutun anı saklanır', () => {
  const c = new Canli(iz), l = ['bir', 'iki'].map((ad) => sekme(c, ad)), a = new Ajan(1, join(kok, 'isler'), c, () => 7000); expect(a.komutAn).toBe(0); void a.al('1', { komut: 'sirada' }); expect(l.map((x) => x.haber.at(-1)!.tur)).toEqual(['ajan', 'ajan']); expect(a.komutAn).toBe(7000);
});
it('yenilenen veya uykudan dönen sekme beklenir; dönmezse 5 saniye sonra yok sayılır', async () => {
  const c = new Canli(iz); sekme(c, 'birinci').kapat(); const donen = await sonuc(c.acikMi()); expect(donen()).toBeNull(); const y = sekme(c, 'yenilenen'); await vi.advanceTimersByTimeAsync(0); expect(donen()).toBe(true);
  y.kapat(); const donmeyen = await sonuc(c.acikMi()); await vi.advanceTimersByTimeAsync(4999); expect(donmeyen()).toBeNull(); await vi.advanceTimersByTimeAsync(1); expect(donmeyen()).toBe(false);
});
it('tarayıcı açılırken gelen ikinci istek ikinci sekme açmaz', async () => { const c = new Canli(iz); expect(await c.acikMi(true)).toBe(false); const iki = await sonuc(c.acikMi(true)); expect(iki()).toBeNull(); sekme(c, 'gelen'); await vi.advanceTimersByTimeAsync(0); expect(iki()).toBe(true); });
it('program sekme açıkken kapandıysa sonraki açılış o sekmeyi bekler; sekme önce kapandıysa beklemez', async () => {
  const eski = new Canli(iz), x = sekme(eski, 'birinci'); expect(existsSync(iz)).toBe(true); const bekleyen = await sonuc(new Canli(iz).acikMi()); expect(bekleyen()).toBeNull(); await vi.advanceTimersByTimeAsync(5000); expect(bekleyen()).toBe(false);
  x.kapat(); expect(existsSync(iz)).toBe(false); expect((await sonuc(new Canli(iz).acikMi()))()).toBe(false);
});
it('birden çok sekmede yalnız en son açılan başka videoya geçer; dördüncü sekme gelince en eskisi bırakılır', () => {
  const c = new Canli(iz), l = ['bir', 'iki', 'uc'].map((ad) => sekme(c, ad)); c.yolla({ tur: 'degisti', taslak: 't', guncel: 'g' }); expect(l.map((x) => x.haber.at(-1)!.onde)).toEqual([false, false, true]); sekme(c, 'dort'); expect(l[0]!.haber.at(-1)!.tur).toBe('birak'); expect(l[1]!.haber.at(-1)!.tur).toBe('degisti');
});
it('iki taraf aynı anda değiştirince kişinin yazdığı kalır, komutun değiştirdiği gelir', () => {
  const temel = { ad: 'Cem', sahneler: [{ anlati: 'bir', ses: null }, { anlati: 'iki', ses: null }] }, benim = { ad: 'Cem', sahneler: [{ anlati: 'bir', ses: null }, { anlati: 'iki, kişi yazıyor', ses: null }] }, onun = { ad: 'Deve', sahneler: [{ anlati: 'bir', ses: 'a.wav' }, { anlati: 'komutun ikisi', ses: null }, { anlati: 'üç', ses: null }] };
  const y = birlestir(temel, benim, onun); expect(y).toEqual({ ad: 'Deve', sahneler: [{ anlati: 'bir', ses: 'a.wav' }, { anlati: 'iki, kişi yazıyor', ses: null }, { anlati: 'üç', ses: null }] });
  expect(birlestir(temel, benim, { ad: 'Cem', sahneler: [{ anlati: 'yeni', ses: null }] })).toEqual({ ad: 'Cem', sahneler: [{ anlati: 'yeni', ses: null }, { anlati: 'iki, kişi yazıyor', ses: null }] });
  // Ekrandaki alanın tuttuğu bölüm aynı nesne olarak kalır
  const alan = benim.sahneler[1]; yerlestir(benim, y as Record<string, unknown>); expect(benim).toEqual(y); expect(benim.sahneler[1]).toBe(alan);
});
it('komutların çalışma klasörü yoksa sekme sorusu yine yanıtlanır', async () => { await writeFile(join(kok, 'dosya'), ''); const c = new Canli(join(kok, 'dosya', 'acik-sekme')); sekme(c, 'birinci'); expect(await c.acikMi()).toBe(true); });
