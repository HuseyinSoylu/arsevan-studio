import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ayniYaz, bilinenAd, bulunamayanYaz, cekimAnlari, cekimleriOku, cekimNotu, cizimAdi, cizimSorunu, degisenler, dusenYaz, filmSorunu, gozYaz, planOzeti, planYaz, saklanan, setOku, yollar, yollariDegis } from '../src/ajan/cekim.ts';
import { malzemeOku } from '../src/ajan/sahne.ts';
import { cekimPlani, ikinciMi } from '../src/cekim/plan.ts';
import { bosCekim, type CekimPlani, type PlanliCekim } from '../src/cekim/tur.ts';
import { cekimCoz, cizimCoz, DOSYA_ADI } from '../src/ortak.ts';
import { kurguSorunu, setYollari } from '../sunucu/komut.ts';

const IZ = '0123456789abcdef'.repeat(4), cekim = (x: Partial<PlanliCekim>): PlanliCekim => ({ bas: 0, son: 2000, tur: 'sahne', ayar: bosCekim(''), poz: '', pozAni: 0, kadraj: 'orta', sozler: [], sozBit: 1500, ...x });
const plan = (cekimler: PlanliCekim[], bulunamayan: CekimPlani['bulunamayan'] = []): CekimPlani => ({ cekimler, yazilar: [], efektler: [], bulunamayan });

describe('görüntüsü değişmeyen çekim', () => {
  const m = malzemeOku({ mekanlar: { ev: 'd/ev.png' }, esyalar: { kutucuk: { kagit: 'd/esya.png', sira: 1, boy: 'kucuk' }, dolap: { kagit: 'd/esya.png', sira: 2, boy: 'dev' } } }), oku = (l: object[]) => cekimleriOku(l, [], [], m), eski = oku([{ soz: 'Kapıma bir kutu gelmiş' }, { soz: 'Açtım', olanlar: [{ esya: 'kutucuk', nasil: 'cikar' }] }]);
  it('kaydedilip okunan liste değişmiş sayılmaz; ayarı değişen çekim eski yeriyle bulunur', () => { expect(degisenler((JSON.parse(JSON.stringify(eski)) as unknown[]).flatMap((x) => cekimCoz(x) ?? []), eski)).toEqual([]); const yeni = oku([{ soz: 'Önce sustum' }, { soz: 'Kapıma bir kutu gelmiş' }, { soz: 'Açtım', kadraj: 'yakin', olanlar: [{ esya: 'kutucuk', nasil: 'cikar' }] }]); expect(degisenler(eski, yeni).filter(([i]) => i === 2)).toEqual([[2, 1]]); });
  it('nedenini ve işe yarayacak ayarı söyler', () => {
    const [, y] = oku([{ soz: 'Kapıma bir kutu gelmiş' }, { soz: 'Açtım', kadraj: 'yakin', olanlar: [{ esya: 'kutucuk', nasil: 'cikar' }] }]); expect(ayniYaz(3, eski[1]!, y!, m)).toBe('3. çekimin görüntüsü değişmedi ("Açtım"), şu an zaten en yakın görüntüde. Eşyayı büyütmek için kurgu dosyasındaki "esyalar" içinde "kutucuk" için "boy": "orta" yaz.');
    expect(ayniYaz(1, eski[0]!, { ...eski[0]!, bak: 'dolap' }, m)).toBe('1. çekimin görüntüsü değişmedi ("Kapıma bir kutu gelmiş"). Yazdığın "bak" burada bir şey değiştirmiyor, başka bir ayar dene.');
  });
});

describe('karakter klasörü', () => {
  it('ağızları ve pozları dosya adından ayırır, ağızları sırasıyla verir', () => { expect(setOku(['d/Şaşkın bakış.png', 'd/o.png', 'd/A.PNG', 'd/kapali.png', 'd/anlat.jpg']).map((x) => [x.ad, x.tur])).toEqual([['kapali', 'kapali'], ['a', 'agiz'], ['o', 'agiz'], ['anlat', 'poz'], ['saskin-bakis', 'poz']]); });
  it('kapalı gözü poz saymaz', () => { expect(setOku(['d/anlat.png', 'd/Göz.png', 'd/a.png', 'd/kapali.png']).map((x) => [x.ad, x.tur])).toEqual([['kapali', 'kapali'], ['a', 'agiz'], ['goz', 'goz'], ['anlat', 'poz']]); expect(cizimSorunu('goz', 'baş kaymış')).toContain('yalnız gözler değişsin'); });
  it('göz kırpmayacak karakteri nedeniyle söyler', () => { expect(gozYaz(true, false, [])).toEqual([]); expect(gozYaz(false, false, [])[0]).toContain('goz.png yok'); expect(gozYaz(false, true, [])[0]).toContain('goz.png kullanılamadı'); expect(gozYaz(true, false, ['termos'])[0]).toContain('Şu pozlarda göz kırpmaz, başı kapali.png ile aynı yerde değil: termos.'); });
  it('ifadeyi aynı adlı pozdan ayırır, tam boy çizimleri ve kukla dosyalarını konuşan karaktere almaz', () => {
    const l = setOku([...['kapali', 'a', 'saskin', 'yuz-saskin', 'yuz-Gülen', 'boy', 'yuru-1', 'yuru-4', 'parca-1', 'parca-2', 'goz'].map((x) => `d/${x}.png`), 'd/kukla.json', 'd/tarif.txt']); expect(l.map((x) => [x.ad, x.tur])).toEqual([['kapali', 'kapali'], ['a', 'agiz'], ['goz', 'goz'], ['saskin', 'poz'], ['gulen', 'ifade'], ['saskin', 'ifade']]); expect(l.map(cizimAdi)).toContain('yuz-saskin');
    expect(cizimSorunu('yuz-gulen', 'baş kaymış')).toBe('yuz-gulen.png: baş kaymış. kapali.png referansıyla yeniden çiz, yalnız yüz ifadesi değişsin.'); expect(cizimCoz({ tur: 'set', en: 1024, boy: 1536, resimler: l.map(({ ad, tur, yol }) => ({ ad, tur, dosya: saklanan(yol, IZ) })) })).toMatchObject({ resimler: l.map(({ ad, tur }) => ({ ad, tur })) });
  });
  it('eksik olan resmin adını ve nasıl çizileceğini söyler', () => { expect(() => setOku(['d/a.png'])).toThrow('kapali.png yok'); expect(() => setOku(['d/kapali.png', 'd/anlat.png'])).toThrow('en az a.png çiz'); expect(() => setOku(['d/kapali.png', 'd/a.png', 'd/a.webp'])).toThrow('d/a.png ve d/a.webp'); });
  it('uymayan çizimi adıyla ve hangi resme göre çizileceğiyle yazar', () => {
    expect(cizimSorunu('a', 'baş kaymış')).toBe('a.png: baş kaymış. kapali.png referansıyla yeniden çiz, yalnız ağız değişsin.'); expect(cizimSorunu('anlat', 'baş kaymış.', 'kapali.png', true)).toContain('yalnız kollar değişsin'); expect(cizimSorunu('kapali', 'zemin düz değil')).toContain('öbür resimleri de ondan');
    const l = [{ ...bosCekim('x'), resim: saklanan('d/sahne-2.png', IZ), agizlar: { a: saklanan('d/sahne-2-a.png', IZ) }, ikinci: { resim: saklanan('d/sahne-2-iki.png', IZ), nasil: 'vur' as const } }]; expect(filmSorunu({ ad: l[0]!.ikinci.resim, neden: 'arka plan da değişmiş.' }, l, [])).toBe('sahne-2-iki.png: arka plan da değişmiş. sahne-2.png referansıyla yeniden çiz, yalnız hareket eden yer değişsin.'); expect(filmSorunu({ ad: 'goz', neden: 'n' }, l, [])).toBe('goz.png: n. kapali.png referansıyla yeniden çiz, yalnız gözler değişsin.'); expect(filmSorunu({ ad: l[0]!.agizlar.a!, neden: 'ağızdan başka yer de değişmiş' }, l, [])).toBe('sahne-2-a.png: ağızdan başka yer de değişmiş. sahne-2.png referansıyla yeniden çiz, yalnız ağız değişsin.'); expect(filmSorunu({ ad: l[0]!.resim, neden: 'Dosya açılamadı.' }, l, [])).toBe('sahne-2.png: Dosya açılamadı. Bu resmi yeniden çiz.'); expect(filmSorunu({ ad: 'saskin', neden: 'n' }, l, ['saskin'])).toContain('yalnız kollar');
  });
  it('saklanan ad taslağın kabul ettiği addır ve geri okunur', () => { for (const yol of ['dosyalar/İlk Sahne (1).png', `d/${'uzun-'.repeat(20)}.png`, 'd/???.png']) expect(saklanan(yol, IZ)).toMatch(DOSYA_ADI); expect(bilinenAd(saklanan('dosyalar/İlk Sahne.png', IZ))).toBe('ilk-sahne'); });
  it('klasörü bulur, yalnız resimleri alır, dışarıdaki klasörü vermez', async () => {
    const kok = await mkdtemp(join(tmpdir(), 'arsevan-set-')); try {
      const k = join(kok, 'ic', 'dosyalar', 'kemal'), ic = join(kok, 'ic'); await mkdir(join(k, 'eski'), { recursive: true }); await mkdir(join(kok, 'dis')); await mkdir(join(ic, 'dosyalar', 'bos')); for (const y of [join(k, 'kapali.png'), join(k, 'a.PNG'), join(k, 'not.txt'), join(k, 'eski', 'e.png'), join(kok, 'dis', 'a.png')]) await writeFile(y, 'x');
      expect(setYollari('dosyalar/kemal', ic)).toEqual(['dosyalar/kemal/a.PNG', 'dosyalar/kemal/kapali.png']); expect(setYollari('kemal', ic)).toHaveLength(2); for (const y of ['../dis', join(kok, 'dis'), 'yok', '']) expect(() => setYollari(y, ic)).toThrow('Klasör bulunamadı'); expect(() => setYollari('bos', ic)).toThrow('resim yok');
      expect(kurguSorunu({ arka: 'dosyalar/kemal/a.PNG', cekimler: [{ resim: 'yok', agizlar: { a: 'dosyalar/kemal/kapali.png' } }] }, ic)).toBe(''); const s = kurguSorunu({ cumleler: [{ gorsel: 'dosyalar/g.png' }], cekimler: [{ resim: 'dosyalar/s.png', ikinci: { resim: 'dosyalar/s-2.png', nasil: 'vur' }, arka: '../dis/a.png', agizlar: { a: 'dosyalar/s-a.png' } }] }, ic); expect(s).toContain('dışında: ../dis/a.png'); expect(s).toContain('yok: dosyalar/g.png, dosyalar/s.png, dosyalar/s-2.png, dosyalar/s-a.png');
    } finally { await rm(kok, { recursive: true, force: true }); }
  });
});

describe('çekim listesi', () => {
  it('yazılan her alanı taşır, yazılmayanı programa bırakır', () => {
    expect(cekimleriOku([{ soz: ' Kapıdayım dedi ', resim: 'd/s.png', agizlar: { a: 'd/s-a.png' }, kamera: 'yaklas', odak: '66 52', vurgu: 'Kapıdayım', efekt: 'zil', gecis: 'kagit', sonra: { odak: [72, 74] }, ikinci: { resim: 'd/s-2.png', nasil: 'vur' } }, { soz: 'ben yoktum', poz: 'Şaşkın', arka: 'd/ev.png', isaret: 'soru' }, { soz: 'neyse' }], ['saskin'])).toEqual([
      { ...bosCekim('Kapıdayım dedi'), resim: 'd/s.png', agizlar: { a: 'd/s-a.png' }, kamera: 'yaklas', odak: [66, 52], vurgu: 'Kapıdayım', efekt: 'zil', gecis: 'kagit', sonra: { kamera: 'atla', odak: [72, 74] }, ikinci: { resim: 'd/s-2.png', nasil: 'vur' } }, { ...bosCekim('ben yoktum'), poz: 'saskin', arka: 'd/ev.png', isaret: 'soru' }, bosCekim('neyse')]);
  });
  it.each([
    [{ resim: 'd/s.png' }, '1. çekimde "soz" yok'], [{ soz: 'x', kamera: 'yakin' }, '"kamera" için "yakin" olmaz'], [{ soz: 'x', gorsel: 'd/s.png' }, '"gorsel" diye bir alan yok'], [{ soz: 'x', odak: [120, 3] }, '"odak" için resmin yüzdesiyle'],
    [{ soz: 'x', resim: 'd/s.png', poz: 'saskin' }, 'birlikte olmaz'], [{ soz: 'x', poz: 'kızgın' }, 'Var olanlar: saskin'], [{ soz: 'x', agizlar: { a: 'd/a.png' } }, 'yalnız "resim" ile'], [{ soz: 'x', resim: 'd/s.png', agizlar: { kapali: 'd/a.png' } }, '"kapali" diye bir alan yok'], [{ soz: 'x', sonra: { kamera: 'don' } }, '"sonra" içinde "kamera"'],
    [{ soz: 'x', ikinci: { resim: 'd/s-2.png', nasil: 'vur' } }, '"ikinci" yalnız "resim" ile'], [{ soz: 'x', resim: 'd/s.png', ikinci: { resim: 'd/s-2.png' } }, '"nasil" yok'], [{ soz: 'x', resim: 'd/s.png', ikinci: 'd/s-2.png' }, '"resim" yok'], [{ soz: 'x', resim: 'd/s.png', ikinci: { resim: 'd/s-2.png', nasil: 'salla' } }, 'vur, gitgel, degis'], [{ soz: 'x', resim: 'd/s.png', ikinci: { resim: 'd/s.png', nasil: 'vur' } }, 'birinci resim'], [{ soz: 'x', isaret: 'kalp' }, 'soru, unlem'],
  ])('yanlış alanı çekimiyle ve doğrusuyla söyler: %j', (x, soz) => { expect(() => cekimleriOku([x], ['saskin'])).toThrow(soz); });
  it('ifade yalnız karakterin çekiminde ve çizilmişse kabul edilir', () => {
    expect(cekimleriOku([{ soz: 'x', ifade: 'yuz-Gülen', arka: 'd/ev.png' }], [], ['gulen'])).toEqual([{ ...bosCekim('x'), ifade: 'gulen', arka: 'd/ev.png' }]); expect(() => cekimleriOku([{ soz: 'x', ifade: 'kizgin' }], [], ['gulen'])).toThrow('Var olanlar: gulen. kapali.png referansıyla çiz, aynı klasöre yuz-kizgin.png'); for (const y of [{ poz: 'saskin' }, { resim: 'd/s.png' }]) expect(() => cekimleriOku([{ soz: 'x', ifade: 'gulen', ...y }], ['saskin'], ['gulen'])).toThrow('birlikte olmaz');
    const x = cekim({ tur: 'karakter', ayar: { ...bosCekim('x'), ifade: 'gulen' }, ifadeAni: 1500 }); expect(cekimAnlari(x)).toEqual([{ ms: 750, not: '' }, { ms: 1700, not: 'ifade' }]); expect(planYaz(plan([x]))[0]).toContain('sonda gulen ifadesi'); expect(planYaz(plan([{ ...x, ifadeAni: null }]))[0]).toContain('görünmez, sözden sonra yer yok');
  });
  it('pozu olmayan karakterde poz istenirse ne yapılacağını söyler', () => { expect(() => cekimleriOku([{ soz: 'x', poz: 'saskin' }], [])).toThrow('çizilmiş pozu yok'); });
  it('dosya yolları taslaktaki adlarla değişince taslak onları kabul eder', () => {
    const l = cekimleriOku([{ soz: 'x', resim: 'd/s.png', agizlar: { a: 'd/s-a.png', e: 'd/s.png' }, ikinci: { resim: 'd/s-2.png', nasil: 'gitgel' } }, { soz: 'y', arka: 'd/ev.png', isaret: 'unlem' }], []); expect(yollar(l)).toEqual(['d/s.png', 'd/s-2.png', 'd/s-a.png', 'd/ev.png']); const y = yollariDegis(l, (a) => saklanan(a, IZ)); expect(y.map(cekimCoz)).toEqual(y);
    expect(cizimCoz({ tur: 'set', en: 1024, boy: 1536, resimler: setOku(['d/kapali.png', 'd/a.png', 'd/Şaşkın.png']).map(({ ad, tur, yol }) => ({ ad, tur, dosya: saklanan(yol, IZ) })) })).toMatchObject({ tur: 'set', resimler: [{ ad: 'kapali' }, { ad: 'a' }, { ad: 'saskin' }] });
  });
});

describe('çekimlerin yazısı', () => {
  it('kayıtta olmayan sözle sırası yanlış sözü ayrı ayrı söyler', () => { const m = bulunamayanYaz(plan([], [{ soz: 'Sabah kargocu geldi', yakin: 'Sabah kargocu aradı' }, { soz: 'Kapıdayım, dedi.', yakin: 'kapıdayım dedi' }])).join('\n'); expect(m).toContain('"Sabah kargocu geldi": bu söz kayıtta yok, en yakını: "Sabah kargocu aradı".'); expect(m).toContain('"Kapıdayım, dedi.": bu söz kayıtta var ama listede sırası yanlış'); expect(bulunamayanYaz(plan([]))).toEqual([]); });
  it('kısa olduğu için düşen çekimi söyler, bulunamayanı ikinci kez yazmaz', () => { const [a, b, c] = [bosCekim('Tamam'), bosCekim('dedim ona'), bosCekim('uçak')]; expect(dusenYaz(plan([cekim({ ayar: b! })], [{ soz: 'uçak', yakin: '' }]), [a!, b!, c!])).toEqual(['Şu söz çok kısa, sahnesi gösterilmedi: "Tamam". Komşu sözle birleştir.']); });
  it('bölünen çekimi ve sondaki sessiz bakışı hata gibi göstermez', () => { const ayar = { ...bosCekim('Sabah'), resim: saklanan('d/sahne-1.png', IZ) }, p = plan([cekim({ ayar, sozler: [{ soz: 'Sabah', bas: 0, son: 300 }] }), cekim({ ayar, bas: 2000, son: 4000, sozler: [{ soz: 'aradı', bas: 2000, son: 2300 }] }), cekim({ tur: 'karakter', bas: 4000, son: 5000, poz: 'saskin' })]); expect(p.cekimler.map((_, i) => cekimNotu(p, i))).toEqual(['', 'devamı', 'son bakış']); expect(planYaz(p)).toEqual(['1. 0,0-2,0 sn, sahne sahne-1: Sabah', '2. 2,0-4,0 sn, sahne sahne-1 (devamı): aradı', '3. 4,0-5,0 sn, karakter belden yukarı, poz saskin (son bakış)']); });
  it('sahnesi olmayan videoda uyarır', () => { expect(planOzeti(plan([cekim({ son: 3000 }), cekim({ tur: 'karakter', bas: 3000, son: 4000 })]))).toBe('2 çekim: 1 sahne, 1 karakter. Sürenin yüzde 75 kadarı sahnede geçiyor.'); expect(planOzeti(plan([cekim({ tur: 'karakter' })]))).toContain('Hiç sahne yok'); });
  it('kontrol karesi poz oturduktan sonra ve çekimin içinde alınır', () => { expect(cekimAnlari(cekim({ tur: 'karakter', poz: 'saskin', pozAni: 1200 }))).toEqual([{ ms: 1450, not: '' }]); expect(cekimAnlari(cekim({ ayar: { ...bosCekim('x'), sonra: { kamera: 'atla', odak: null } } }))).toEqual([{ ms: 750, not: '' }, { ms: 1920, not: 'söz bitince' }]); });
  it.each<[string, Partial<PlanliCekim>, [number, string][]]>([
    ['vur: el çekim başında iki kez değer', { ikinciAnlari: [300, 420, 600, 720] }, [[340, 'ikinci çizim'], [750, '']]], ['gitgel: ortada ikinci varsa birinci çizim başka andan alınır', { ikinciAnlari: [200, 400, 600, 800] }, [[240, 'ikinci çizim'], [440, '']]],
    ['degis: birinci önce, ikinci sonra', { ikinciAnlari: [1000] }, [[750, ''], [1040, 'ikinci çizim']]], ['degis erken olursa birinci ondan önce alınır', { ikinciAnlari: [400] }, [[320, ''], [440, 'ikinci çizim']]], ['bölünen sahnenin yalnız ikinciyi gösteren parçası tek karedir', { bas: 1000, ikinciAnlari: [400] }, [[1040, 'ikinci çizim']]],
  ])('ikinci çizim de kontrol karesine girer. %s', (_, x, beklenen) => { const l = cekimAnlari(cekim(x)); expect(l.map((a) => [a.ms, a.not])).toEqual(beklenen); for (const a of l) expect(ikinciMi(cekim(x), a.ms)).toBe(a.not === 'ikinci çizim'); });
  it('gerçek planda her çekimin yazısı ve kareleri vardır', () => { const w = 'Sabah kargocu aradı. Kapıdayım dedi. Ben evde yoktum.'.split(' ').map((soz, i) => ({ soz, bas: 200 + i * 500, son: 600 + i * 500 })), l = cekimleriOku([{ soz: 'sabah kargocu aradı', resim: 'd/s.png' }, { soz: 'ben evde yoktum', poz: 'saskin' }, { soz: 'uçak kalktı' }], ['saskin']), p = cekimPlani(w, l, ['saskin'], 5200, 'sakin'); expect(p.bulunamayan.map((x) => x.soz)).toEqual(['uçak kalktı']); expect(dusenYaz(p, l)).toEqual([]); expect(planYaz(p).join('\n')).toContain('Sabah kargocu aradı.'); for (const c of p.cekimler) for (const a of cekimAnlari(c)) expect(a.ms > c.bas && a.ms < c.son).toBe(true); });
});

it('README ve OKU.txt aynı hazır mesajı verir ve klasörden önce Codex adımını yazar', async () => {
  const [r, o] = (await Promise.all(['README.md', 'acilis/OKU.txt'].map((y) => readFile(y, 'utf8')))).map((x) => x.replaceAll('\r\n', '\n')), mesaj = r!.split('```\n').find((x) => x.startsWith('Bu klasördeki AGENTS.md'))!; expect(mesaj).toMatch(/nasıl biri olacağını sor, sonra üç taslak çiz[^]*göremiyorsan başka bir şey yapma[^]*Codex/); expect(o).toContain(mesaj);
  for (const x of [r!, o!]) { const codex = x.search(/menüden \**Codex/); expect(codex).toBeGreaterThan(-1); expect(x.indexOf("Ctrl+O'ya bas")).toBeGreaterThan(codex); }
});

it('AGENTS.md 12 KB sınırında kalır ve örnek kurgu dosyası komuttan geçer', async () => {
  expect((await stat('AGENTS.md')).size).toBeLessThanOrEqual(12_288); const m = await readFile('AGENTS.md', 'utf8'), j = JSON.parse(m.split('```json')[1]!.split('```')[0]!) as { cekimler: unknown }; expect(cekimleriOku(j.cekimler, [], [], malzemeOku(j))).toHaveLength(6); expect(JSON.stringify(j.cekimler)).toMatch(/genis[^]*yakin[^]*aksam[^]*saskin/); expect(m).toContain('Bu hikâyeyi kopyalama'); expect(m).toContain('CIZIM.md'); expect(m).not.toMatch(/--(sol|sag|tarif)\b|—/); expect(await readFile('CIZIM.md', 'utf8')).not.toContain('—');
});
