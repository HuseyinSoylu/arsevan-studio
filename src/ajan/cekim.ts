/** Karakter klasörünü ve kurgu dosyasındaki çekim listesini okur. Dosya açmaz: yalnız yazılanı denetler, yanlışı ne yapılacağıyla söyler. */
import { bosCekim, type CekimAyari, type CekimPlani, ISARETLER, KAMERALAR, NASILLAR, type PlanliCekim, SEKILLER, type SetResmi } from '../cekim/tur.ts';
import { ikinciAni, ikinciMi, yalin } from '../cekim/plan.ts';
import { bosMalzeme, type SahneMalzemesi } from '../cekim/sahne-tur.ts';
import { EFEKTLER, EN_COK_CEKIM, EN_COK_IFADE, EN_COK_POZ, GECISLER, nesne } from '../ortak.ts';
import { adYap, BOS, dur, ESYA_BOYU, sec, tani } from './alan.ts';
import { ilkHal, malzemeYollari, SAHNE_ALANI, sahneOku } from './sahne.ts';

const sn = (ms: number) => (ms / 1000).toFixed(1).replace('.', ',');
/** Taslaktaki dosyanın adı, içeriğinin iziyle biter: aynı resim ikinci kez saklanmaz. */
export const saklanan = (yol: string, iz: string): string => `${adYap(yol) || 'resim'}-${iz.slice(0, 12)}.png`;
/** Saklanan dosyanın kişinin bildiği adı. */
export const bilinenAd = (dosya: string): string => dosya.replace(/-[0-9a-f]{12}\.png$/, '');

export interface SetDosyasi extends Omit<SetResmi, 'dosya'> { yol: string }
/** Klasörde durup konuşan karaktere girmeyen dosyalar: tam boy çizimler ve kuklanın parça kağıtları. */
const BASKA_IS = /^(boy|boy-yan|yuru-\d+|parca-\d+|aday-\d+|sablon|(bas|govde|kol)-sablon)$/;
/** Çizimin klasördeki adı: ifadeler "yuz-" ile başlar. */
export const cizimAdi = ({ ad, tur }: Pick<SetResmi, 'ad' | 'tur'>): string => (tur === 'ifade' ? `yuz-${ad}` : ad);
/** Klasördeki resimleri kapalı ağız, öbür ağızlar, kapalı göz, pozlar ve yüz ifadeleri diye ayırır. Resim olmayan dosyayı ve başka işin çizimini atlar. */
export function setOku(yollar: readonly string[]): SetDosyasi[] {
  const l: SetDosyasi[] = [], gorulen = new Map<string, string>();
  for (const yol of yollar) {
    const ad = adYap(yol); if (!ad || !/\.(png|jpe?g|webp)$/i.test(yol) || BASKA_IS.test(ad)) continue; const once = gorulen.get(ad); if (once) dur(`"${ad}" için iki resim var: ${once} ve ${yol}. Birinin adını değiştir.`); gorulen.set(ad, yol); const ifade = /^yuz-(.+)$/.exec(ad)?.[1]; if (ifade) { l.push({ ad: ifade, yol, tur: 'ifade' }); continue; }
    const sekil = (SEKILLER as readonly string[]).indexOf(ad); l.push({ ad, yol, tur: sekil === 0 ? 'kapali' : sekil > 0 ? 'agiz' : ad === 'goz' ? 'goz' : 'poz' });
  }
  if (!gorulen.has('kapali')) dur('Klasörde kapali.png yok. Karakterin belden yukarı, önden ve ağzı kapalı resmini bu adla koy.');
  if (!l.some((x) => x.tur === 'agiz')) dur('Klasörde ağız resmi yok, karakter konuşamaz. kapali.png referansıyla en az a.png çiz: aynı resim, yalnız ağız "a" derken açık.');
  if (l.filter((x) => x.tur === 'poz').length > EN_COK_POZ) dur(`Bir karakterde en çok ${EN_COK_POZ} poz olabilir.`);
  if (l.filter((x) => x.tur === 'ifade').length > EN_COK_IFADE) dur(`Bir karakterde en çok ${EN_COK_IFADE} yüz ifadesi olabilir.`);
  const sira = (x: SetDosyasi) => (x.tur === 'kapali' || x.tur === 'agiz' ? (SEKILLER as readonly string[]).indexOf(x.ad) : SEKILLER.length + ['goz', 'poz', 'ifade'].indexOf(x.tur)); return l.sort((a, b) => sira(a) - sira(b) || a.ad.localeCompare(b.ad));
}
/** Tutmayan çizimi adıyla ve ne yapılacağıyla yazar. referans: çizimin tutması gereken resim. */
export function cizimSorunu(ad: string, neden: string, referans = 'kapali.png', poz = false): string {
  const n = neden.trim().replace(/[.\s]+$/, ''); if (`${ad}.png` === referans) return `${ad}.png: ${n}. Bu resmi yeniden çiz, öbür resimleri de ondan yeniden çiz.`;
  return `${ad}.png: ${n}. ${referans} referansıyla yeniden çiz, yalnız ${poz ? 'kollar' : ad === 'goz' ? 'gözler' : ad.startsWith('yuz-') ? 'yüz ifadesi' : 'ağız'} değişsin.`;
}

/** Karakter göz kırpacak mı? Kırpacaksa ve her pozda gözü yerine oturduysa söz yoktur. tutmadi: çizim var ama kapalı resme uymadı. */
export function gozYaz(cizildi: boolean, tutmadi: boolean, oturmayan: readonly string[]): string[] {
  if (tutmadi) return ['Karakter göz kırpmaz, goz.png kullanılamadı.']; if (!cizildi) return ['Karakter göz kırpmaz, klasörde goz.png yok. kapali.png referansıyla çiz, yalnız gözler kapalı olsun.'];
  return oturmayan.length ? [`Şu pozlarda göz kırpmaz, başı kapali.png ile aynı yerde değil: ${oturmayan.join(', ')}. Kırpsın istersen o pozu yeniden çiz, yalnız kollar değişsin.`] : [];
}

/** Filmde uymayan çizim: sahnenin ağzıysa kendi sahnesine, karakterin çizimiyse kapalı resme göre yeniden çizilir. */
export function filmSorunu({ ad, neden }: { ad: string; neden: string }, cekimler: readonly CekimAyari[], pozlar: readonly string[], malzeme: SahneMalzemesi = bosMalzeme()): string {
  const dosya = ad.endsWith('.png') ? ad : `${ad}.png`; if (malzemeYollari(malzeme).includes(dosya)) return `${bilinenAd(dosya)}.png: ${neden.trim().replace(/[.\s]+$/, '')}. Yalnız bu resmi yeniden çiz.`; const sahne = cekimler.find((x) => Object.values(x.agizlar).includes(dosya)); if (sahne) return cizimSorunu(bilinenAd(dosya), neden, `${bilinenAd(sahne.resim)}.png`);
  const ilk = cekimler.find((x) => x.ikinci?.resim === dosya); if (ilk) return `${bilinenAd(dosya)}.png: ${neden.trim().replace(/[.\s]+$/, '')}. ${bilinenAd(ilk.resim)}.png referansıyla yeniden çiz, yalnız hareket eden yer değişsin.`;
  if (cekimler.some((x) => x.resim === dosya || x.arka === dosya)) return `${bilinenAd(dosya)}.png: ${neden.trim().replace(/[.\s]+$/, '')}. Bu resmi yeniden çiz.`; const kisa = bilinenAd(dosya).replace(/\.png$/, ''); return cizimSorunu(kisa, neden, 'kapali.png', pozlar.includes(kisa));
}

const ALAN = ['soz', 'resim', 'agizlar', 'poz', 'arka', 'kamera', 'odak', 'vurgu', 'efekt', 'gecis', 'sonra', 'ikinci', 'isaret', 'ifade', ...SAHNE_ALANI] as const;
function odak(yer: string, v: unknown): [number, number] | null {
  if (BOS.has(v)) return null; const l: unknown[] = Array.isArray(v) ? v : typeof v === 'string' ? v.split(/[\s,;]+/).filter(Boolean).map(Number) : []; if (l.length !== 2 || !l.every((n) => typeof n === 'number' && n >= 0 && n <= 100)) return dur(`${yer} "odak" için resmin yüzdesiyle iki sayı yaz: önce yatay, sonra dikey. Örnek: [66, 52].`); return [l[0] as number, l[1] as number];
}
/** Kuklalı karakterde gerekmeyen alanlar ve yerlerine yazılan. */
const KUKLADA: Record<string, string> = { poz: 'Karakter kendisi oynar. Yerine yaz: "olanlar": [ { "kim": "ben", "yap": "omuzSilk" } ]', ifade: 'Yerine yaz: "olanlar": [ { "kim": "ben", "duygu": "gulumse" } ]', isaret: 'Yerine yaz: "olanlar": [ { "kim": "ben", "duygu": "saskin" } ]', arka: 'Arkadaki yer "mekanlar" içinde tanımlanır, çekimde "mekan" ile yazılır.', kamera: 'Kameranın uzaklığını "kadraj", baktığı kişiyi veya eşyayı "bak" söyler.', odak: 'Kameranın baktığı kişiyi veya eşyayı "bak" söyler.', sonra: 'Kameranın uzaklığını "kadraj" söyler. Sonraki söz için ayrı çekim yaz.' };
/** Kurgu dosyasındaki "cekimler" alanını okur. Dönen listede resim, ağız ve arka alanları hâlâ kişinin klasöründeki yoldur. pozlar, ifadeler: karakterin çizilmiş pozları ve yüz ifadeleri; çizilmiş karakter yoksa boş. malzeme: karakter kuklaysa sahnenin mekânları, eşyaları ve yan karakterleri; kukla değilse null. */
export function cekimleriOku(v: unknown, pozlar: readonly string[], ifadeler: readonly string[] = [], malzeme: SahneMalzemesi | null = null): CekimAyari[] {
  if (!Array.isArray(v)) return dur('"cekimler" bir liste olmalı: "cekimler": [ { "soz": "...", "resim": "..." } ]'); if (v.length > EN_COK_CEKIM) dur(`En çok ${EN_COK_CEKIM} çekim olabilir, listede ${v.length} tane var.`); const hal = ilkHal(v);
  return v.map((h, i): CekimAyari => {
    const x = nesne(h), soz = typeof x.soz === 'string' ? x.soz.trim() : ''; if (!soz) return dur(`${i + 1}. çekimde "soz" yok. Çekimin başladığı sözü, konuşmada geçtiği gibi yaz.`); const yer = `${i + 1}. çekimde ("${soz.slice(0, 40)}")`; tani(x, ALAN, yer);
    const sahne = SAHNE_ALANI.find((a) => !BOS.has(x[a])); if (!malzeme && sahne) dur(`${yer} "${sahne}" kullanılamaz, bu karakterin parça kağıtları yok. CIZIM.md dosyasındaki kağıtları çiz, karakterin klasörüne koy, sonra: karakter --set <klasör>`);
    if (malzeme) { const eski = Object.keys(KUKLADA).find((a) => !BOS.has(x[a]) && (BOS.has(x.resim) || !['kamera', 'odak', 'sonra'].includes(a))); if (eski) dur(`${yer} "${eski}" bu karakterde kullanılmaz. ${KUKLADA[eski]}`); const gizli = (['olanlar', 'kadraj', 'bak', 'soyleyen'] as const).find((a) => !BOS.has(x[a])); if (!BOS.has(x.resim) && gizli) dur(`${yer} "resim" bütün kareyi kaplar, "${gizli}" görünmez. Olanı göstermek istersen "resim" alanını kaldır.`); }
    const yol = (ad: string, d: unknown): string => (BOS.has(d) ? '' : typeof d === 'string' ? d.trim() : dur(`${yer} "${ad}" bir dosya adı olmalı.`)), resim = yol('resim', x.resim), arka = yol('arka', x.arka), poz = BOS.has(x.poz) ? '' : adYap(String(x.poz)), ifade = BOS.has(x.ifade) ? '' : adYap(String(x.ifade)).replace(/^yuz-/, ''), agizlar: CekimAyari['agizlar'] = {};
    if (resim && (poz || arka)) dur(`${yer} "resim" ile "${poz ? 'poz' : 'arka'}" birlikte olmaz. "resim" bütün sahnedir. Karakteri yakından göstermek istersen "resim" alanını kaldır.`);
    if (ifade && (poz || resim)) dur(`${yer} "ifade" ile "${poz ? 'poz' : 'resim'}" birlikte olmaz. "ifade", söz bitince karakterin sessiz bakışıdır.`);
    if (ifade && !ifadeler.includes(ifade)) dur(`${yer} "${String(x.ifade)}" ifadesi yok.${ifadeler.length ? ` Var olanlar: ${ifadeler.join(', ')}.` : ''} kapali.png referansıyla çiz, aynı klasöre yuz-${ifade}.png adıyla koy, sonra: karakter --set <klasör>`);
    if (poz && !pozlar.includes(poz)) dur(pozlar.length ? `${yer} "${String(x.poz)}" pozu yok. Var olanlar: ${pozlar.join(', ')}. Yeni pozu kapali.png referansıyla çiz, aynı klasöre ${poz}.png adıyla koy, sonra: karakter --set <klasör>` : `${yer} "poz" kullanılamaz, bu karakterin çizilmiş pozu yok. Pozları çiz, karakterin klasörüne koy, sonra: karakter --set <klasör>`);
    if (!BOS.has(x.agizlar)) { const a = nesne(x.agizlar); tani(a, SEKILLER.filter((k) => k !== 'kapali'), `${yer} "agizlar" içinde`); if (!resim) dur(`${yer} "agizlar" yalnız "resim" ile birlikte yazılır. Karakterin kendi ağızları klasöründen gelir.`); for (const k of SEKILLER) if (k !== 'kapali') { const d = yol(`agizlar.${k}`, a[k]); if (d) agizlar[k] = d; } }
    let ikinci: CekimAyari['ikinci'] = null; if (!BOS.has(x.ikinci)) {
      const n = nesne(x.ikinci), ni = `${yer} "ikinci" içinde`; tani(n, ['resim', 'nasil'], ni); if (!resim) dur(`${yer} "ikinci" yalnız "resim" ile birlikte yazılır: aynı sahnenin ikinci çizimidir.`); const r = yol('ikinci.resim', n.resim), nasil = sec(ni, 'nasil', n.nasil, NASILLAR);
      if (!r || !nasil) return dur(`${ni} "${r ? 'nasil' : 'resim'}" yok. Örnek: "ikinci": { "resim": "dosyalar/kapi-2.png", "nasil": "vur" }. "nasil": ${NASILLAR.join(', ')}.`); if (r === resim) dur(`${ni} birinci resim yazıyor. ${resim} referansıyla ikinci çizimi yap, yalnız hareket eden yer değişsin.`); ikinci = { resim: r, nasil };
    }
    let sonra: CekimAyari['sonra'] = null; if (!BOS.has(x.sonra)) { const s = nesne(x.sonra), so = `${yer} "sonra" içinde`; tani(s, ['kamera', 'odak'], so); const k = sec(so, 'kamera', s.kamera, KAMERALAR), o = odak(so, s.odak); if (k || o) sonra = { kamera: k || 'atla', odak: o }; }
    return { ...bosCekim(soz), resim, agizlar, poz, arka, kamera: sec(yer, 'kamera', x.kamera, KAMERALAR), odak: odak(yer, x.odak), vurgu: typeof x.vurgu === 'string' ? x.vurgu.trim().slice(0, 60) : '', efekt: sec(yer, 'efekt', x.efekt, EFEKTLER), gecis: sec(yer, 'gecis', x.gecis, Object.keys(GECISLER) as (keyof typeof GECISLER)[]), sonra, ikinci, isaret: sec(yer, 'isaret', x.isaret, ISARETLER), ifade, ...(malzeme ? sahneOku(x, yer, soz, malzeme, hal) : {}) };
  });
}
/** Listedeki dosya yolları, tekrarsız. */
export const yollar = (l: readonly CekimAyari[]): string[] => [...new Set(l.flatMap((x) => [x.resim, x.ikinci?.resim ?? '', x.arka, ...Object.values(x.agizlar)]).filter(Boolean))];
/** Listedeki bütün dosya yollarını değiştirir. */
export const yollariDegis = (l: readonly CekimAyari[], yeni: (yol: string) => string): CekimAyari[] => l.map((x) => ({ ...x, resim: x.resim && yeni(x.resim), arka: x.arka && yeni(x.arka), ikinci: x.ikinci && { ...x.ikinci, resim: yeni(x.ikinci.resim) }, agizlar: Object.fromEntries(Object.entries(x.agizlar).map(([k, y]) => [k, yeni(y)])) }));

const bosMu = (v: unknown): boolean => v === undefined || v === null || v === '' || (Array.isArray(v) ? !v.length : typeof v === 'object' && Object.values(v).every(bosMu));
/** İki ayar aynı mı? Alan sırası ve boş alan fark sayılmaz. */
const ayni = (a: unknown, b: unknown): boolean => { if (bosMu(a) || bosMu(b)) return bosMu(a) && bosMu(b); if (typeof a !== 'object' || typeof b !== 'object') return a === b; const x = a as Record<string, unknown>, y = b as Record<string, unknown>; return [...new Set([...Object.keys(x), ...Object.keys(y)])].every((k) => ayni(x[k], y[k])); };
/** Değişen alanların adları. Saklanan resim, kişinin bildiği adıyla karşılaştırılır. */
function degisenAlanlar(a: CekimAyari, b: CekimAyari): string[] { const [x, y] = yollariDegis([a, b], (d) => adYap(bilinenAd(d))).map((v) => v as unknown as Record<string, unknown>), l = new Set([...Object.keys(x!), ...Object.keys(y!)]); return [...l].filter((k) => k !== 'soz' && !ayni(x![k], y![k])); }
/** Aynı sözle duran ama ayarı değişen çekimler: [yeni listedeki sıra, eski listedeki sıra]. */
export function degisenler(eski: readonly CekimAyari[], yeni: readonly CekimAyari[]): [number, number][] {
  return yeni.flatMap((x, i): [number, number][] => { const soz = yalin(x.soz), e = eski[i] && yalin(eski[i].soz) === soz ? i : eski.findIndex((o) => yalin(o.soz) === soz); return e >= 0 && degisenAlanlar(eski[e]!, x).length ? [[i, e]] : []; });
}
const KADRAJ_SOZU = { genis: 'zaten tam boy', orta: 'zaten belden yukarı', yakin: 'zaten en yakın görüntüde', '': 'zaten böyle' } as const;
/** Ayarı değiştiği hâlde görüntüsü aynı kalan çekim: neden ve ne yapılabileceği. */
export function ayniYaz(no: number, eski: CekimAyari, yeni: CekimAyari, m: SahneMalzemesi): string {
  const l = degisenAlanlar(eski, yeni), bas = `${no}. çekimin görüntüsü değişmedi ("${yeni.soz.slice(0, 40)}")`, adlar = [...new Set([yeni.bak, ...yeni.olanlar.flatMap((o) => [o.esya, o.bak])])].filter((a) => a in m.esyalar), boylar = Object.entries(ESYA_BOYU);
  const buyut = adlar.flatMap((a) => { const boy = m.esyalar[a]!.boy ?? ESYA_BOYU.orta, s = boylar.find(([, n]) => n > boy); return s ? [`"${a}" için "boy": "${s[0]}"`] : []; });
  if (!l.includes('kadraj')) return `${bas}. Yazdığın ${l.map((x) => `"${x}"`).join(', ')} burada bir şey değiştirmiyor, başka bir ayar dene.`;
  return `${bas}, şu an ${KADRAJ_SOZU[yeni.kadraj]}.${buyut.length ? ` Eşyayı büyütmek için kurgu dosyasındaki "esyalar" içinde ${buyut.join(' veya ')} yaz.` : yeni.kadraj === 'yakin' ? ' Kamera başka yere baksın istiyorsan "bak" yaz.' : ''}`;
}

/** Çekim sürerken söylenen söz. */
export const cekimSozu = (x: PlanliCekim): string => x.sozler.map((s) => s.soz).join(' ');
/** Konuşmada yeri bulunamayan sözler; yoksa boş. En yakını sözün kendisiyse söz kayıtta vardır, listedeki sırası yanlıştır. */
export const bulunamayanYaz = (p: CekimPlani, anlar: CekimPlani['bulunamayan'] = []): string[] => (p.bulunamayan.length ? ['Bunlar videoya girmez, kurgu dosyasında düzelt:', ...p.bulunamayan.map((x) => { const { soz, yakin } = x; return anlar.includes(x) ? `  "an": "${soz}": kayıtta o sözde bu kelime duyulmadı. "kurgu" komutunun gösterdiği sözlerden birini yaz.` : yalin(soz) === yalin(yakin) ? `  "${soz}": bu söz kayıtta var ama listede sırası yanlış, yerini düzelt.` : `  "${soz}": bu söz kayıtta yok${yakin ? `, en yakını: "${yakin}"` : ''}.`; })] : []);
/** Kısa kaldığı için komşusuna yenilen çekimler; plan bunları ayrıca bildirmez. */
export const dusenYaz = (p: CekimPlani, ayarlar: readonly CekimAyari[]): string[] => ayarlar.filter((a) => !p.cekimler.some((x) => x.ayar === a) && !p.bulunamayan.some((x) => x.soz === a.soz)).map((a) => `Şu söz çok kısa, sahnesi gösterilmedi: "${a.soz}". Komşu sözle birleştir.`);
/** Programın böldüğü çekim "devamı", filmin sonundaki sözsüz çekim "son bakış" diye anılır. */
export function cekimNotu(p: CekimPlani, i: number): string { const x = p.cekimler[i]!, o = p.cekimler[i - 1]; return !x.sozler.length && i === p.cekimler.length - 1 ? 'son bakış' : o && (x.ayar === o.ayar || (!!x.ayar.soz && x.ayar.soz === o.ayar.soz && x.ayar.resim === o.ayar.resim && x.ayar.poz === o.ayar.poz)) ? 'devamı' : ''; }
/** Çekimleri zamanı, görüntüsü ve sözüyle sıralar. */
export const planYaz = (p: CekimPlani): string[] => p.cekimler.map((x, i) => { const not = cekimNotu(p, i), soz = cekimSozu(x); return `${i + 1}. ${sn(x.bas)}-${sn(x.son)} sn, ${x.tur === 'sahne' ? `sahne ${bilinenAd(x.ayar.resim)}${Object.keys(x.ayar.agizlar).length ? ', ağzı oynuyor' : ''}${x.ayar.ikinci ? `, ikinci çizim ${x.ayar.ikinci.nasil}` : ''}` : `karakter ${x.kadraj === 'yakin' ? 'yakından' : 'belden yukarı'}${x.poz && x.poz !== 'kapali' ? `, poz ${x.poz}` : ''}`}${x.ayar.isaret ? `, işaret ${x.ayar.isaret}` : ''}${x.ayar.ifade ? (typeof x.ifadeAni === 'number' ? `, sonda ${x.ayar.ifade} ifadesi` : `, ${x.ayar.ifade} ifadesi görünmez, sözden sonra yer yok`) : ''}${not ? ` (${not})` : ''}${soz ? `: ${soz}` : ''}`; });
/** Videoda ne var? Hikâyeyi yalnız karakterin anlattığı videoda ajan uyarılır. */
export function planOzeti(p: CekimPlani): string {
  const l = p.cekimler.filter((x) => x.tur === 'sahne'), sure = (y: readonly PlanliCekim[]) => y.reduce((t, x) => t + x.son - x.bas, 0), toplam = sure(p.cekimler);
  return `${p.cekimler.length} çekim: ${l.length} sahne, ${p.cekimler.length - l.length} karakter. Sürenin yüzde ${toplam ? Math.round((sure(l) * 100) / toplam) : 0} kadarı sahnede geçiyor.${l.length ? '' : ' Hiç sahne yok, karakter yalnız konuşuyor. Resim çizebiliyorsan olay anlatan sözlere sahne koy.'}`;
}
/** Çekimi gösteren anlar, sırayla: poz oturduktan sonra sözün ortası, ikinci çizimin geldiği an, söz bitince kameranın gittiği yer. İkinci çizimi olan sahnede ortadaki kare birinci çizimi gösterir; sahnenin bu parçasında birinci hiç görünmüyorsa tek kare kalır. */
export function cekimAnlari(x: PlanliCekim): { ms: number; not: '' | 'ikinci çizim' | 'ifade' | 'söz bitince' }[] {
  const ic = (ms: number) => Math.min(x.son - 40, Math.max(x.bas + 40, ms)), orta = (x.bas + Math.min(x.son, x.sozBit || x.son)) / 2, ms = ic(x.poz && x.pozAni > x.bas ? Math.max(orta, x.pozAni + 250) : orta), l: ReturnType<typeof cekimAnlari> = [], iki = ikinciAni(x);
  const ilk = iki < 0 ? ms : [ms, ...(x.ikinciAnlari ?? []).map((t) => t + 40), iki - 80].find((t) => t > x.bas && t < x.son - 40 && !ikinciMi(x, t)); if (ilk !== undefined) l.push({ ms: ilk, not: '' }); if (iki >= 0) l.push({ ms: ic(iki + 40), not: 'ikinci çizim' });
  if (typeof x.ifadeAni === 'number') l.push({ ms: ic(x.ifadeAni + 200), not: 'ifade' });
  if (x.ayar.sonra && x.son - x.sozBit > 250) l.push({ ms: ic(x.son - 80), not: 'söz bitince' }); return l.sort((a, b) => a.ms - b.ms);
}
