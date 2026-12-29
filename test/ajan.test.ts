import { readFileSync } from 'node:fs';
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ayarOku, type OzelSahne } from '../src/kurgu/ozel.ts';
import { bosDuzen, bosSahne, duzenCoz, HZ } from '../src/ortak.ts';
import { filmKur } from '../src/sahne/film.ts';
import { zarfCikar } from '../src/ses/zarf.ts';
import { kalanSozu } from '../src/uretim/kalan.ts';
import { Ajan } from '../sunucu/ajan.ts';
import { klasorde } from '../sunucu/klasor.ts';
import { sahneAdlari, sahneKodu, sahneSorunu } from '../sunucu/sahne.ts';

let kok: string; beforeEach(async () => { kok = await mkdtemp(join(tmpdir(), 'arsevan-ajan-')); }); afterEach(async () => { await rm(kok, { recursive: true, force: true }); });
const sahne = (govde: string) => `export function ciz(c, { t }) { ${govde} }`;

describe('özel sahne dosyası', () => {
  it('iki örnek ve belgedeki örnek kurallara uyar', () => { for (const ad of ['fis', 'bildirim']) expect(sahneSorunu(ad, readFileSync(`sahneler/${ad}.js`, 'utf8'))).toBe(''); expect(sahneSorunu('belge', readFileSync('sahneler/OKU.md', 'utf8').split('```js')[1]!.split('```')[0]!)).toBe(''); });
  it('her karede değişen veya dışarı çıkan kodu nedeniyle geri çevirir', () => { for (const [govde, soz] of [['Math.random();', 'Math.random'], ['Date.now();', 'Date'], ['fetch("x");', 'fetch'], ['document.title;', 'document'], ['eval("1");', 'eval'], ['[].constructor.constructor("1");', 'Function'], ['import("./a.js");', 'import']]) expect(sahneSorunu('a', sahne(govde!))).toContain(soz); });
  it('yorumdaki, yazıdaki ve özellik adındaki sözü yasak saymaz', () => { expect(sahneSorunu('a', sahne('/* Date */ const x = { location: 1 }; c.fillText("window", x.location, t); // fetch\n'))).toBe(''); });
  it('yazım hatasını ve eksik ciz işlevini dosya adıyla söyler', () => { expect(sahneSorunu('a', sahne('const = 3;'))).toContain('sahneler/a.js dosyasında yazım hatası'); expect(sahneSorunu('a', 'export const ayarlar = {};')).toContain('export function ciz'); });
  it('olmayan ad ve klasör dışını gösteren ad kod vermez', async () => { await writeFile(join(kok, 'a.js'), sahne('')); await writeFile(join(kok, 'Büyük Ad.js'), ''); expect(await sahneAdlari(kok)).toEqual(['a']); expect(await sahneKodu(kok, 'a')).toContain('export function ciz'); expect(await sahneKodu(kok, 'yok')).toMatch(/^throw new Error/); expect(await sahneKodu(kok, '../a')).toMatch(/^throw new Error/); });
  it('kurgudaki ayar sahnenin ayarının üstüne gelir, bozuk ayar sahneyi durdurmaz', () => { const o = { ad: 'a', ayarlar: { x: 1, y: 2 }, ciz: () => undefined, hata: '' } satisfies OzelSahne; expect(ayarOku(o, '{"y":3}')).toEqual({ x: 1, y: 3 }); expect(ayarOku(o, '{bozuk')).toEqual({ x: 1, y: 2 }); });
});
describe('özel sahne kurguda', () => {
  const pcm = Float32Array.from({ length: HZ * 6 }, (_, i) => { const s = i / HZ; return s % 3 < 2.4 ? 0.4 * Math.sin(2 * Math.PI * 200 * s) * (0.6 + 0.4 * Math.sin(2 * Math.PI * 4 * s)) : 0; }), ses = { pcm, zarf: zarfCikar(pcm, HZ) }, kur = (var_: boolean, ikinci = '') => filmKur([{ sahne: { ...bosSahne(), anlati: 'Bu ilk cümle burada. Bu da ikinci cümle burada.', duzen: [{ ...bosDuzen(0, ''), sahne: 'fis', yer: 'tam' }, { ...bosDuzen(1, ''), sahne: ikinci, yer: 'tam' }] }, ses, resim: null, ozeller: new Map<string, OzelSahne>(var_ ? [['fis', { ad: 'fis', ayarlar: {}, ciz: () => undefined, hata: '' }]] : []) }], 24, { stil: 'sakin', muzik: '', muzikAdi: '' }).kurgu!;
  it('dosyası olan sahne ekrana girer, olmayan sahne kurguyu bozmaz', () => { expect(kur(true).cekimler.some((x) => x.gorsel?.ozel?.ad === 'fis')).toBe(true); expect(kur(false).cekimler.every((x) => !x.gorsel)).toBe(true); });
  it('art arda iki cümlede aynı sahne baştan başlamaz', () => { expect(kur(true, 'fis').cekimler.filter((x) => x.gorsel?.ozel).length).toBe(1); });
  it('kayıtta sahne adı süzülür', () => { expect(duzenCoz({ sahne: 'fis' }).sahne).toBe('fis'); for (const sahne of ['../fis', 'Fis', 3]) expect(duzenCoz({ sahne }).sahne).toBe(''); });
});
describe('klasör sınırı', () => {
  it('klasörün dışına çıkan yolu ve kısayolu vermez', async () => { const ic = join(kok, 'ic'), dis = join(kok, 'dis'); await mkdir(ic); await mkdir(dis); await writeFile(join(dis, 'gizli.txt'), 'x'); await symlink(dis, join(ic, 'kisayol'), 'junction'); expect(klasorde('dosyalar/a.png', ic)).toBe(join(ic, 'dosyalar', 'a.png')); for (const y of ['../dis/gizli.txt', join(dis, 'gizli.txt'), 'kisayol/gizli.txt', '..', '.']) expect(klasorde(y, ic)).toBe(''); });
});
it('kalan süre düz sözle yazılır, bilinmiyorsa boştur', () => { expect([null, undefined, 0, 7, 22, 130].map(kalanSozu)).toEqual(['', '', '', 'Yaklaşık 7 saniye kaldı', 'Yaklaşık 20 saniye kaldı', 'Yaklaşık 2 dakika kaldı']); });
it('üst üste yollanan iki komuttan ikincisi, birincinin açtığı videoda çalışır', async () => {
  const isler = join(kok, 'isler'), a = new Ajan(1, isler), sayfa = () => a.iste(new AbortController().signal), ilkSoru = sayfa(); await mkdir(isler); const yeni = a.al('1', { komut: 'yeni' }), karakter = a.al('2', { komut: 'karakter' }), ilk = (await ilkSoru)!; expect([ilk.komut, ilk.taslak]).toEqual(['yeni', '']);
  await a.sonuc({ id: ilk.id, s: { tamam: true, metin: 'açıldı', taslak: '0123456789abcdef' } }); const ikinci = (await sayfa())!; expect([ikinci.komut, ikinci.taslak]).toEqual(['karakter', '0123456789abcdef']); await a.sonuc({ id: ikinci.id, s: { tamam: true, metin: 'tamam' } }); expect([(await yeni).metin, (await karakter).metin]).toEqual(['açıldı', 'tamam']);
});
