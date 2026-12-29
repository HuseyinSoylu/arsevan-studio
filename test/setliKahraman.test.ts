/** Hazır kahramanın çizilmiş seti varken filmin hangi yoldan kurulduğu. Pakette setli kahraman yoktur; set burada varsayılır. */
import { expect, it, vi } from 'vitest';
import { cizimUyarisi } from '../src/cekim/uyari.ts';
import { cekimleKurulur, setTuru } from '../src/kahramanlar.ts';
import { bosSahne, duzenCoz, HZ, projeCoz } from '../src/ortak.ts';
import { sesHazirla } from '../src/sahne/ciz.ts';
import { filmKur } from '../src/sahne/film.ts';

vi.mock('../src/kahramanlar.ts', async (al) => ({ ...(await al<typeof import('../src/kahramanlar.ts')>()), setPozlari: () => ['saskin'] }));
const PCM = Float32Array.from({ length: HZ * 4 }, (_, i) => (i > HZ * 0.3 && i < HZ * 3.6 ? 0.3 * Math.sin(i / 40) : 0)), P = projeCoz({ surum: 2, cizim: { tur: 'hazir', kim: 'riza' }, kurgu: { stil: 'komik' } }, 'a'.repeat(16)), resim = { width: 400, height: 300 } as unknown as CanvasImageSource;
const film = (resimli: boolean) => { const sahne = { ...bosSahne(), anlati: 'Sabah kargocu aradı.', duzen: resimli ? [duzenCoz({ sira: 0, metin: 'Sabah kargocu aradı.', resim: 'gorsel-1.png' })] : [] }; return { sahne, f: filmKur([{ sahne, ses: sesHazirla(PCM), resim: null, gorseller: new Map([['gorsel-1.png', resim]]) }], 24, P.kurgu, null, P) }; };
it('kişi resim koymadıysa film çekimlerle, koyduysa resmi gösteren yolla kurulur', () => { const a = film(false).f, b = film(true).f; expect(a.cekim).not.toBeNull(); expect(b.cekim).toBeNull(); expect(b.kurgu!.cekimler.some((x) => x.gorsel?.resim === 'gorsel-1.png')).toBe(true); });
it('set klasöründe boy, yürüyüş ve kukla parçaları poz sayılmaz', () => {
  for (const ad of ['boy', 'yuru-1', 'yuru-12', 'parca-1', 'parca-2']) expect(setTuru(ad)).toBeNull(); expect(['kapali', 'a', 'goz', 'yuz-gulen', 'saskin'].map((x) => setTuru(x)?.tur)).toEqual(['kapali', 'agiz', 'goz', 'ifade', 'poz']);
});
it('çekim listesi varsa eski görsel yolu değiştirmez; listesiz ve setsiz kahraman eski yoldadır', () => { const { sahne } = film(true); expect(cekimleKurulur({ ...P, cekimler: projeCoz({ surum: 2, cekimler: [{ soz: 'Sabah' }] }, 'a'.repeat(16)).cekimler }, [sahne], null)).toBe(true); expect(cekimleKurulur(P, [bosSahne()], null)).toBe(false); expect(cekimleKurulur(P, [bosSahne()], [])).toBe(true); });
it('açılmayan resim, hangi sözde olduğu ve yerine ne göründüğüyle tek cümlede söylenir', () => {
  const p = projeCoz({ surum: 2, cekimler: [{ soz: 'Kapıdayım dedi', resim: 's2.png', agizlar: { a: 's2-a.png' } }, { soz: 'ben yoktum', arka: 'dukkan.png' }] }, 'a'.repeat(16)); expect(cizimUyarisi([], p)).toBe(''); expect(cizimUyarisi([{ ad: 's2.png', neden: 'Dosya açılamadı.' }], p)).toBe('"Kapıdayım dedi" sözünün resmi açılmadı, yerine karakterin göründü.');
  expect(cizimUyarisi([{ ad: 's2-a.png', neden: 'Ağız bulunamadı.' }, { ad: 'dukkan.png', neden: 'Dosya açılamadı.' }], p)).toBe('"Kapıdayım dedi" sözünün bir ağız resmi uymadı, ağız öbürleriyle oynadı. 1 resim daha kullanılamadı.'); expect(cizimUyarisi([{ ad: 'saskin', neden: 'Başı tutmadı.' }], p)).toBe('Karakterinin "saskin" pozu uymadı, yerine düz duruşu göründü.'); expect(cizimUyarisi([{ ad: 'az', neden: 'Dosya açılamadı.' }], p)).toBe('Karakterinin "az" ağzı açılmadı, yerine en yakın ağız göründü.');
});
