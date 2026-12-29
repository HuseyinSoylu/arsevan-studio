/** Çekim planı: söz eşleme, kesme yeri, poz, kadraj, altyazı ve efekt. */
import { describe, expect, it } from 'vitest';
import { arkaBul, BAKIS, cekimPlani, EN_KISA, sozEsle, yalin } from '../src/cekim/plan.ts';
import { bosCekim, type CekimAyari, type Soz } from '../src/cekim/tur.ts';
import { EN_COK_EFEKT } from '../src/kurgu/plan.ts';
import { rasgele } from '../src/sahne/zaman.ts';
import { temizeCevir } from '../src/ses/harita.ts';

const POZLAR = ['anlat', 'saskin', 'telefon', 'isaret'], cekim = (soz: string, ek: Partial<CekimAyari> = {}): CekimAyari => ({ ...bosCekim(soz), ...ek });
/** Her söz 300 ms sürer; nokta, soru ve ünlemden sonra `ara` kadar susulur. */
const konus = (metin: string, ara = 500, sure = 300): Soz[] => { let t = 200; return metin.split(' ').map((soz) => { const s = { soz, bas: t, son: t + sure }; t = s.son + (/[.!?…]$/.test(soz) ? ara : 0); return s; }); };
const plan = (sozler: Soz[], ayarlar: CekimAyari[] = [], ek: { pozlar?: string[]; sure?: number; stil?: Parameters<typeof cekimPlani>[4] } = {}) => cekimPlani(sozler, ayarlar, ek.pozlar ?? POZLAR, ek.sure ?? (sozler.at(-1)?.son ?? 0) + 200, ek.stil ?? 'komik');
const bulunan = (sozler: Soz[], ...istenen: string[]) => sozEsle(sozler, istenen.map((s) => cekim(s))).araliklar.map((a) => a && sozler.slice(...a).map((s) => s.soz).join(' '));

/** film-1'in sesinde duyulan sözler, ham kaydın zamanıyla. */
const HARITA = [[0, 0, 1610], [2160, 1610, 2530], [5310, 4140, 1690], [7560, 5830, 1860], [10030, 7690, 1890], [12510, 9580, 2240], [15360, 11820, 1680]] as [number, number, number][];
const FILM: Soz[] = ([['Sabah', 120, 490], ['kargocu', 490, 850], ['aradı.', 850, 1220], ['Kapıdayım', 2340, 2790], ['dedi,', 2790, 3160], ['ben', 3480, 3710], ['evde', 3710, 3950], ['yoktum.', 3950, 4370], ['Komşuya', 5490, 5950], ['bırakın', 5950, 6270], ['dedim.', 6270, 6600], ['Hangi', 7740, 8070], ['komşuya', 8070, 8470], ['diye', 8470, 8670], ['sordu.', 8670, 9100], ['Üst', 10210, 10410], ['kattaki', 10410, 10890], ['teyzeye', 10890, 11310], ['dedim.', 11310, 11600], ['Akşam', 12690, 13110], ['teyzenin', 13110, 13570], ['kapısını', 13570, 13990], ['çaldım.', 13990, 14430], ['Paket', 15540, 15810], ['bende', 15810, 16190], ['değil', 16190, 16390], ['dedi.', 16390, 16740]] as [string, number, number][]).map(([soz, bas, son]) => ({ soz, bas: temizeCevir(HARITA, bas), son: temizeCevir(HARITA, son) }));
/** Görev tarifindeki örnek liste. */
const LISTE = [cekim('Sabah kargocu aradı', { resim: 's1.png', kamera: 'yaklas', odak: [66, 52], vurgu: 'kargocu' }), cekim('Kapıdayım dedi', { resim: 's2.png', agizlar: { a: 's2-a.png', e: 's2-e.png' } }), cekim('ben evde yoktum', { poz: 'saskin', arka: 'dukkan.png' }), cekim('Paket bende değil dedi', { resim: 's6.png', sonra: { odak: [72, 74], kamera: 'atla' } })];

describe('söz eşleme', () => {
  it('büyük küçük harf, noktalama, Türkçe harf ve rakam farkı önemsizdir', () => {
    expect(yalin('KAPIDAYIM, dedi!')).toBe(yalin('kapıda yım DEDİ')); expect(yalin('Şu ığüöç İ')).toBe('suiguoci'); expect(yalin("15 dakika, 3'te")).toBe(yalin('on beş dakika üçte')); expect(yalin('1.250 lira')).toBe(yalin('bin iki yüz elli lira')); expect(yalin('%50')).toBe(yalin('yüzde elli')); expect(yalin('2026')).toBe(yalin('iki bin yirmi altı'));
    expect(bulunan(FILM, 'SABAH KARGOCU ARADI', 'kapida yim dedi', 'Ben, evde yoktum!')).toEqual(['Sabah kargocu aradı.', 'Kapıdayım dedi,', 'ben evde yoktum.']);
  });
  it('bölünen, birleşen ve biraz yanlış duyulan sözü bulur', () => { expect(bulunan(konus('Sabah kapıda yım dedi. 3 saat bekledim.'), 'Kapıdayım dedi', 'üç saat')).toEqual(['kapıda yım dedi.', '3 saat']); expect(bulunan(konus('Paket ben de değil dedim. Sonra gitti.'), 'Paket bende değil dedi')).toEqual(['Paket ben de değil dedim.']); });
  it('sıra önemlidir; aynı söz iki kez geçerse listedeki sırasıyla eşlenir', () => { const s = konus('Tamam dedi. Bekle dedi. Tamam dedi. Bitti.'); expect(sozEsle(s, ['Tamam dedi', 'Tamam dedi', 'Bitti'].map((x) => cekim(x))).araliklar).toEqual([[0, 2], [4, 6], [6, 7]]); expect(sozEsle(s, ['Bekle dedi', 'Tamam dedi'].map((x) => cekim(x))).araliklar).toEqual([[2, 4], [4, 6]]); });
  it('bulunamayan sözü ve en yakın gerçek sözü bildirir, öbür sözler yerinde kalır', () => { const e = sozEsle(FILM, ['Sabah kargocu aradı', 'kapıda bekliyorum dedi', 'Paket bende değil dedi'].map((x) => cekim(x))); expect(e.araliklar).toEqual([[0, 3], null, [23, 27]]); expect(e.bulunamayan).toEqual([{ soz: 'kapıda bekliyorum dedi', yakin: 'Kapıdayım dedi' }]); });
  it('sırası yanlış sözde yakın söz kendisidir; boş konuşmada boş döner', () => { expect(sozEsle(FILM, ['Paket bende değil dedi', 'Kapıdayım dedi'].map((x) => cekim(x))).bulunamayan).toEqual([{ soz: 'Kapıdayım dedi', yakin: 'Kapıdayım dedi' }]); expect(sozEsle([], [cekim('Selam')])).toEqual({ araliklar: [null], bulunamayan: [{ soz: 'Selam', yakin: '' }] }); });
});

describe('film-1 örneği', () => {
  const p = plan(FILM, LISTE, { sure: 13_500 });
  it('kesmeler elle kurulan filmin kesmelerine en çok iki kare uzaktır', () => { const film = [40, 67, 101, 140, 185, 229, 284, 331].map((k) => (k * 1000) / 24), bizim = p.cekimler.slice(1).map((c) => c.bas); expect(bizim).toHaveLength(film.length); film.forEach((t, i) => expect(Math.abs(t - bizim[i]!), `${i + 1}. kesme`).toBeLessThanOrEqual(84)); });
  it('şaşkın poz "yoktum" sözünde gelir, kamera "dedi" bitince atlar, sonda karakter sessizce bakar', () => { expect(p.cekimler[2]).toMatchObject({ tur: 'karakter', poz: 'saskin', pozAni: FILM[7]!.bas }); expect(p.cekimler[7]).toMatchObject({ tur: 'sahne', sozBit: FILM[26]!.son }); expect(p.cekimler[7]!.son - p.cekimler[7]!.sozBit).toBe(600); expect(p.cekimler[8]).toMatchObject({ tur: 'karakter', poz: '', sozler: [], kadraj: 'yakin' }); });
  it('son sözden sonra film en az iki saniye sürer, hikâye yarıda kesilmez', () => { for (const sonra of [null, { kamera: 'atla' as const, odak: null }]) { const s = konus('Kapıyı çaldım.'), c = plan(s, [cekim('Kapıyı çaldım', { resim: 'a.png', sonra })]).cekimler; expect(c.at(-1)!.son - s.at(-1)!.son).toBeGreaterThanOrEqual(2000); } });
  it('uzun satırın altında tek kelime kalmaz', () => { expect(p.yazilar.find((y) => y.satirlar[0]!.startsWith('Hangi'))!.satirlar).toEqual(['Hangi komşuya', 'diye sordu']); });
  it('altyazı film-1 gibi söze bölünür, vurgulu söz boyanır ve kesmeden önce kalkar', () => { expect(p.yazilar.map((y) => y.satirlar.join(' '))).toEqual(['Sabah kargocu aradı', 'Kapıdayım dedi', 'ben evde yoktum', 'Komşuya bırakın dedim', 'Hangi komşuya diye sordu', 'Üst kattaki teyzeye dedim', 'Akşam teyzenin kapısını çaldım', 'Paket bende değil dedi']); expect(p.yazilar.map((y) => y.satirlar.join(' ').split(' ').slice(...y.vurgu).join(' '))).toEqual(['kargocu', 'Kapıdayım', 'yoktum', 'bırakın', 'Hangi', 'teyzeye', 'çaldım', 'değil']); p.yazilar.forEach((y, i) => { const c = p.cekimler[i]!; expect(y.bas).toBeGreaterThanOrEqual(c.bas); expect(y.son).toBeLessThan(c.son); }); expect(p.yazilar.at(-1)!.son).toBeLessThanOrEqual(p.cekimler[7]!.sozBit); });
  it('listedeki ayar nesnesi aynen döner ve değişmez, listede olmayan söz boş ayar alır', () => { const once = JSON.stringify(LISTE); expect([0, 1, 2, 7].map((i) => LISTE.indexOf(p.cekimler[i]!.ayar))).toEqual([0, 1, 2, 3]); expect(p.cekimler[3]!.ayar).toEqual(bosCekim('Komşuya bırakın dedim.')); expect(JSON.stringify(LISTE)).toBe(once); });
  it('arkası yazılmayan karakter çekimi öbür karakter çekiminin arkasını alır', () => { expect([2, 3, 8].map((i) => arkaBul(p.cekimler, i))).toEqual(['dukkan.png', 'dukkan.png', 'dukkan.png']); expect(arkaBul(p.cekimler.map((c) => ({ ...c, ayar: bosCekim('') })), 3)).toBe(''); });
});

describe('poz ve kadraj', () => {
  const pozlar = (metin: string, l = POZLAR) => plan(konus(metin), [], { pozlar: l }).cekimler.slice(0, -1).map((c) => c.poz);
  it('poz anlama göre seçilir', () => { expect(pozlar('Bu paketi kim aldı acaba?')).toEqual(['saskin']); expect(pozlar('Sonra telefonum uzun uzun çaldı.')).toEqual(['telefon']); expect(pozlar('Kutu işte orada duruyor.')).toEqual(['isaret']); expect(pozlar('Dükkânı erkenden açıp çay koydum.')).toEqual(['anlat']); });
  it('yalnız eldeki pozlar kullanılır', () => { expect(pozlar('Bu paketi kim aldı acaba? Telefon çaldı hemen açtım.', [])).toEqual(['', '']); expect(pozlar('Bu paketi kim aldı acaba?', ['anlat'])).toEqual(['anlat']); expect(pozlar('Akşam ona çok kızgındım gerçekten.', ['kizgin'])).toEqual(['kizgin']); const c = plan(FILM, [cekim('ben evde yoktum', { poz: 'olmayan' })], { pozlar: ['anlat'] }).cekimler; for (const x of c) expect(['', 'anlat']).toContain(x.poz); });
  it('yakın ve orta kadraj dönüşümlü gelir, poz her sözde değişmez', () => { const c = plan(konus(Array.from({ length: 8 }, () => 'Sabah erkenden dükkânı açıp çay koydum.').join(' '))).cekimler.slice(0, -1); expect(c.length).toBeGreaterThanOrEqual(8); c.slice(1).forEach((x, i) => expect(x.kadraj).not.toBe(c[i]!.kadraj)); const degisen = c.filter((x, i) => i && x.poz !== c[i - 1]!.poz).length; expect(degisen).toBeGreaterThan(0); expect(degisen).toBeLessThanOrEqual(c.length / 2); });
  it('istenen poz vurgulu sözde gelir; telefon ve süren poz çekimin başından durur', () => { const s = konus('Sabah dükkânı erkenden açtım. Hemen bir çay koydum.'), k = (ek: Partial<CekimAyari>) => plan(s, [cekim('Sabah dükkânı erkenden açtım', ek)]).cekimler[0]!; expect(k({ poz: 'anlat', vurgu: 'dükkan' }).pozAni).toBe(s[1]!.bas); expect(k({ poz: 'telefon' }).pozAni).toBe(0); expect(k({ poz: 'durgun' })).toMatchObject({ poz: '', pozAni: 0 }); const iki = plan(s, [cekim('Sabah dükkânı erkenden açtım', { poz: 'anlat' }), cekim('Hemen bir çay koydum', { poz: 'anlat' })]).cekimler; expect(iki[0]!.pozAni).toBeGreaterThan(0); expect(iki[1]!.pozAni).toBe(iki[1]!.bas); });
});

describe('çekim süresi', () => {
  it('listedeki sözün kenarında kalan kelime ayrı çekim açmaz', () => { const c = plan(FILM, [cekim('kargocu aradı', { resim: 'a.png' }), cekim('Paket bende değil', { resim: 'b.png' })]).cekimler; expect(c[0]).toMatchObject({ bas: 0, tur: 'sahne' }); expect(c.at(-2)!.sozler.map((s) => s.soz).join(' ')).toBe('Paket bende değil dedi.'); });
  it('çok kısa söz komşusundan söz alır, ikisi de 0,7 saniyeyi geçer', () => { const s = konus('Geldi ve kapıyı sertçe çaldı sonra gitti.', 0, 260), c = plan(s, [cekim('Geldi', { resim: 'a.png' }), cekim('ve kapıyı sertçe çaldı sonra gitti', { resim: 'b.png' })]).cekimler; expect(c.map((x) => x.ayar.resim)).toEqual(['a.png', 'b.png', '']); for (const x of c) expect(x.son - x.bas).toBeGreaterThanOrEqual(EN_KISA); });
  it('üç saniyeden uzun sahne aynı ayarla bölünür, kadraj değişir, "sonra" yalnız son parçada başlar', () => { const s = konus('Akşam olunca elimde boş torbayla teyzenin kapısına kadar çıkıp zili çaldım.'), a = cekim('Akşam olunca elimde boş torbayla teyzenin kapısına kadar çıkıp zili çaldım', { resim: 'a.png', sonra: { kamera: 'atla', odak: null } }), c = plan(s, [a]).cekimler.slice(0, -1); expect(c.length).toBeGreaterThanOrEqual(2); c.forEach((x, i) => { expect(x.ayar).toBe(a); if (i) expect(x.kadraj).not.toBe(c[i - 1]!.kadraj); expect(x.sozBit).toBe(i < c.length - 1 ? x.son : s.at(-1)!.son); }); });
  it('söz duyulmadıysa da görüntü durmaz ve film sessiz bakışla biter', () => { const p = plan([], [cekim('Selam', { resim: 'a.png' })], { sure: 9000 }); expect(p.bulunamayan).toEqual([{ soz: 'Selam', yakin: '' }]); expect(p.yazilar).toEqual([]); expect(p.cekimler.at(-1)).toMatchObject({ bas: 9000 - BAKIS, son: 9000 }); for (const c of p.cekimler) expect(c.son - c.bas).toBeLessThanOrEqual(3000); });
  it('rastgele konuşma ve listelerde kurallar bozulmaz', () => {
    let n = 1; const r = () => rasgele(n++), KELIME = ['Sabah', 'kargocu', 'aradı.', 'kapıya', 'telefon', 'nerede?', 'bir', 'çay', 'işte', 'dedi.', 'komşu,', 'gitti!', 'erkenden', 'paketi'];
    for (let deneme = 0; deneme < 100; deneme++) {
      let t = 3000 * r() * r(); const sozler: Soz[] = Array.from({ length: 1 + Math.floor(40 * r()) }, () => { const bas = Math.round(t), son = Math.round(bas + 90 + 700 * r()), soz = KELIME[Math.floor(r() * KELIME.length)]!; t = son + (r() < 0.25 ? 5000 * r() * r() : 0); return { soz, bas, son }; }), ayarlar: CekimAyari[] = [];
      for (let i = 0; i < sozler.length;) { const u = 1 + Math.floor(6 * r()); if (r() < 0.5) ayarlar.push(cekim(sozler.slice(i, i + u).map((s) => s.soz).join(' '), { resim: r() < 0.6 ? `r${i}.png` : '', poz: r() < 0.3 ? 'saskin' : '', efekt: r() < 0.4 ? 'zil' : '', sonra: r() < 0.2 ? { kamera: 'atla', odak: null } : null })); i += u; }
      const stil = (['yok', 'sakin', 'hizli', 'komik'] as const)[deneme % 4]!, p = plan(sozler, ayarlar, { stil }), c = p.cekimler, ad = `deneme ${deneme}`;
      expect(c[0]!.bas, ad).toBe(0); expect(c.at(-1)!.son - c.at(-1)!.bas, ad).toBe(BAKIS); expect(c.at(-1)!.son, ad).toBeGreaterThanOrEqual(sozler.at(-1)!.son); expect(c.flatMap((x) => x.sozler), ad).toEqual(sozler); expect(p.bulunamayan, ad).toEqual([]);
      // Binlerce karşılaştırma: kural düz koşulla bakılır, her deneme tek listeyle doğrulanır. Ayrı ayrı expect çağırmak testi saniyelerce uzatır
      const bozuk: string[] = [], bak = (tamam: boolean, kural: string) => { if (!tamam) bozuk.push(kural); };
      c.forEach((x, i) => {
        const uc = [x.bas, x.pozAni, ...(x.ayar.sonra && x.sozBit < x.son ? [x.sozBit] : []), x.son].sort((a, b) => a - b), no = `${i}. çekim`;
        bak(!i || x.bas === c[i - 1]!.son, `${no}: öncekinin bittiği yerde başlamıyor`); bak(x.son - x.bas >= EN_KISA, `${no}: çok kısa`); bak(['', ...POZLAR].includes(x.poz), `${no}: poz ${x.poz}`); bak(x.pozAni >= x.bas && x.pozAni < x.son, `${no}: poz çekimin dışında`); bak(Math.max(...uc.slice(1).map((y, k) => y - uc[k]!)) <= 3000, `${no}: 3 saniye değişmiyor`);
        bak(!i || !sozler.some((s, k) => x.bas > s.bas && x.bas < s.son && !((sozler[k + 1]?.bas ?? Infinity) - x.bas <= 140)), `${no}: kesme sözün içinde`);
      });
      p.yazilar.forEach((y, i) => bak(y.son > y.bas && (!i || y.bas >= p.yazilar[i - 1]!.son), `${i}. yazı`)); bak(stil !== 'yok' || !p.yazilar.length, 'istenmeyen yazı'); p.efektler.forEach((e, i) => bak((p.efektler[i + EN_COK_EFEKT]?.ms ?? Infinity) - e.ms >= 60_000, `${i}. efekt sık`)); expect(bozuk, ad).toEqual([]);
    }
  });
});

it('efekt sözden önceki boşlukta, kamera işi varsa söz bitince çalar; "yok" denince çalmaz', () => {
  const e = (ek: Partial<CekimAyari>, stil?: 'sakin') => plan(FILM, [cekim('Üst kattaki teyzeye dedim', ek)], { ...(stil ? { stil } : {}) }).efektler, sonra = { kamera: 'atla', odak: null } as const;
  expect(e({ efekt: 'zil' })).toEqual([{ ms: 7730, ad: 'zil' }]); expect(e({ efekt: 'zil', sonra })).toEqual([{ ms: FILM[18]!.son, ad: 'zil' }]); expect(e({ efekt: 'pat', vurgu: 'teyzeye' })).toEqual([{ ms: FILM[17]!.bas, ad: 'pat' }]); expect(e({ sonra })).toEqual([{ ms: FILM[18]!.son, ad: 'ruzgar' }]); expect(e({ gecis: 'kagit' }, 'sakin')).toEqual([{ ms: 7730, ad: 'sayfa' }]); expect(e({ efekt: 'yok', gecis: 'kagit', sonra })).toEqual([]);
});
