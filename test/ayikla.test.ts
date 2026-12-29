import { describe, expect, it } from 'vitest';
import { duzenle, hamaCevir, kaydir, kes, sozKes, supheBul, tekrarBul } from '../src/ses/ayikla.ts';

const oku = (m: string) => m.split(' ').map((kelime, i) => ({ kelime, basMs: i * 400, bitMs: i * 400 + 350 })), metinler = (duyulan: string, senaryo = '') => tekrarBul(oku(duyulan), senaryo).map((x) => x.metin), suphe = (duyulan: string, senaryo = '') => supheBul(oku(duyulan), senaryo).map((x) => [x.ilk.metin, x.sonra.metin]);

describe('takılma ayıklama', () => {
  it('iki kez söylenen cümlenin ilkini keser', () => { expect(metinler('Bugün erken kalktım. Kahvemi yaptım ve oturdum. Kahvemi yaptım ve oturdum. Sonra telefon çaldı.', 'Bugün erken kalktım. Kahvemi yaptım ve oturdum. Sonra telefon çaldı.')).toEqual(['Kahvemi yaptım ve oturdum.']); });
  it('yarım kalan başlangıcı keser', () => { expect(metinler('Bugün size bir Bugün size bir şey anlatacağım', 'Bugün size bir şey anlatacağım.')).toEqual(['Bugün size bir']); });
  it('arasına söz giren tekrarı kesmez, sorar; araya düşünme sesi girdiyse keser', () => { const m = 'Faturayı açtım ve pardon Faturayı açtım ve güldüm'; expect(metinler(m, 'Faturayı açtım ve güldüm.')).toEqual([]); expect(suphe(m, 'Faturayı açtım ve güldüm.')).toEqual([['Faturayı açtım ve', 'Faturayı açtım ve']]); expect(metinler('Faturayı açtım ııı faturayı açtım ve güldüm')).toEqual(['Faturayı açtım ııı']); });
  it('benzer kurulu gerçek cümleyi kesmez, yalnız içindeki takılmayı keser', () => { const m = 'İlk hafta üç kere gittim. İkinci hafta. İkinci hafta bir kere gittim, onda da duş aldım.'; expect(metinler(m)).toEqual(['İkinci hafta.']); expect(suphe('İlk hafta üç kere gittim. İkinci hafta bir kere gittim, onda da duş aldım.')).toEqual([['hafta üç kere gittim.', 'hafta bir kere gittim,']]); });
  it('sayısı farklı cümleyi tekrar saymaz', () => { for (const m of ['Birinci gün aradım. İkinci gün aradım.', 'Beş dakika bekledim. Altı dakika bekledim.', '3 ürün aldım. 4 ürün aldım.', 'Yirmi lira verdim. Yirmibeş lira verdim.']) expect(metinler(m), m).toEqual([]); });
  it('pekiştirmeye dokunmaz, yarıda kesilen sözü tamamlanmışıyla eşler', () => { expect(metinler('Kapı yavaş yavaş açıldı')).toEqual([]); expect(metinler('Bugün size anlata bugün size anlatacağım')).toEqual(['Bugün size anlata']); });
  it('bir sözü farklı olan yakın benzerliği kesmez', () => { for (const m of ['Ben geldim sen geldin', 'Kapıyı açtım pencereyi açtım', 'Sabah kahve içtim akşam kahve içtim']) expect(metinler(m), m).toEqual([]); });
  it('cümlenin başındaki takılmayı en kısa hâliyle keser', () => { expect(metinler('Dün pazara gittim. Tezgâhtaki çocuk bana Tezgâhtaki çocuk bana iki kilo da domates verdi.')).toEqual(['Tezgâhtaki çocuk bana']); });
  it('yazıya farklı dökülen tekrarı da bulur', () => { expect(metinler('Kahvemi yaptım oturdum Kahvemi yaptın oturdum sustum')).toEqual(['Kahvemi yaptım oturdum']); });
  it('üç kez söylenende yalnız sonuncu kalır', () => { expect(metinler('Ben gittim Ben gittim Ben gittim eve', 'Ben gittim eve')).toEqual(['Ben gittim', 'Ben gittim']); });
  it('senaryoda yazılı tekrara ve pekiştirmeye dokunmaz', () => { expect(metinler('Olmaz dedi. Olmaz dedi. Yavaş yavaş çıktı', 'Olmaz dedi. Olmaz dedi. Yavaş yavaş çıktı.')).toEqual([]); });
  it('senaryoda benzer başlayan iki cümleyi tekrar saymaz', () => { const m = 'Bir de kahve aldım. Bir de kahve içtim.'; expect(metinler(m, m)).toEqual([]); });
  it('düşünme sesini keser, senaryoda yazan sözü kesmez', () => { expect(metinler('Sonra ııı eve gittim', 'Sonra eve gittim')).toEqual(['ııı']); expect(metinler('Sonra ııı eve gittim', 'Sonra ııı eve gittim')).toEqual([]); });
});
describe('kesme', () => {
  it('aralıkları birleştirir ve sese sığdırır', () => { expect(duzenle([{ basMs: 500, bitMs: 900 }, { basMs: 800, bitMs: 1200 }, { basMs: -50, bitMs: 100 }, { basMs: 5000, bitMs: 6000 }], 2000)).toEqual([[0, 100], [500, 1200]]); });
  it('kesilen süre kadar kısalır, birleşme yeri sıfırdan geçer', () => { const c = kes(new Float32Array(48_000).fill(0.5), 48_000, [[250, 500]]); expect(c.length).toBe(36_000); expect(Math.abs(c[11_999]!)).toBeLessThan(0.01); expect(c[0]).toBe(0.5); });
  it('kalan kelimeler sola kayar, kesilen düşer', () => { expect(kaydir(oku('a b c'), [[400, 800]]).map((x) => [x.kelime, x.basMs])).toEqual([['a', 0], ['c', 400]]); });
});
describe('kesilen söz yazıdan da çıkar', () => {
  const duy = (m: string) => m.split(' ').map((soz, i) => ({ soz, bas: i * 400, son: i * 400 + 400 })), IKI = 'Eve gittim. Kapıyı açtım. Kapıyı açtım. Oturdum.';
  it('duyulan yazıda tekrar bir kez kalır, sonraki sözler sola kayar', () => { const y = sozKes(duy(IKI), IKI, [[800, 1600]]); expect(y.yazi).toBe('Eve gittim. Kapıyı açtım. Oturdum.'); expect(y.duyulan.at(-1)).toEqual({ soz: 'Oturdum.', bas: 1600, son: 2000 }); });
  it('senaryoda bir kez yazılan cümle seste iki kez söylenince silinmez', () => { const s = 'Eve gittim. Kapıyı açtım. Oturdum.'; expect(sozKes(duy(IKI), s, [[800, 1600]]).yazi).toBe(s); });
  it('elle kesilen yer düzeltilmiş yazıdan da çıkar', () => { expect(sozKes(duy('Bes dakika baktim sonra kalktim.'), 'Beş dakika baktım, sonra kalktım.', [[0, 800]]).yazi).toBe('baktım, sonra kalktım.'); });
  it('temiz sesteki an ham kayda döner, duraktaki an dışarı taşmaz', () => { const h: [number, number, number][] = [[200, 0, 1000], [3000, 1000, 500]]; expect([0, 900, 1200, 9000].map((ms) => hamaCevir(h, ms))).toEqual([200, 1100, 3200, 3500]); expect(hamaCevir([], 700)).toBe(700); });
});
