/** Karakterin kağıtlarını denetler: yan duruş, gövde, kollar, ağızlar ve ifadeler. Bozuk olanı kişiye ve yardımcıya ayrı ayrı söyler, şablonları hazırlar. */
import { kagitKes } from '../cekim/kagit.ts';
import { BEN_BOY } from '../cekim/sahne-plan.ts';
import { zeminSil } from '../ice-al/zeminSil.ts';
import { kuklaYukle } from '../kukla/ac.ts';
import { golgeCiz, kuklaCiz } from '../kukla/ciz.ts';
import { AGIZ_SIRASI, DOSYALAR, IFADE_SIRASI, kayitCoz, KOL_KAGIDI, KOL_SIRASI, type KuklaKaydi } from '../kukla/kaynak.ts';
import { type Ham, kagitOku, type KolKagidi, kolKagidiOku } from '../kukla/parca.ts';
import { kuklaPozu } from '../kukla/poz.ts';
import { DUYGULAR, type Eylem, type Kukla, type Poz } from '../kukla/tur.ts';
import { BOY, EN, nesne } from '../ortak.ts';
import { adYap, dur, MEKAN_YERI } from './alan.ts';
import { basKes, basSablonu, BORU_YERI, govdeSablonu, kolSablonu, SABLONLAR, YESIL, zeminBul } from './sablon.ts';
import { DURUS_OLCEGI, type DurusFarki, durusFarki } from './durus.ts';
import { bosDenetim, type Denetim, DENETIM_DOSYASI, denetimCoz, type Dosya, ILKLER, KAGITLAR, RESIMLE } from './sirada.ts';

/** Mekâna yer yazılmazsa ayağın bastığı yükseklik. */
const bosMekanYeri = 66;
/** Kontrol resminin bir karesi. soz: o anda söylenen söz */
export interface PaftaKaresi { etiket: string; soz?: string; ciz: (c: CanvasRenderingContext2D) => void }
const YAN: string = DOSYALAR.referans;
/** Klasörde kukla kağıtlarından biri varsa karakter kuklayla kurulur. */
export const kagitVarMi = (yollar: readonly string[]): boolean => yollar.some((y) => [YAN, ...KAGITLAR].includes(`${adYap(y)}.png`));
const AGIZ_ADI: Record<(typeof AGIZ_SIRASI)[number], string> = { a: '"a" ağzı', e: '"e" ağzı', o: '"o" ağzı', f: '"f" ağzı', az: '"s" ağzı', goz: 'kapalı göz' };
const IFADE_ADI: Record<(typeof IFADE_SIRASI)[number], string> = { gulumse: 'gülümseme', kahkaha: 'kahkaha', saskin: 'şaşkın', kizgin: 'kızgın', uzgun: 'üzgün', utangac: 'utangaç' };
const GOZ_YERI = ['sol üst', 'sağ üst', 'sol alt', 'sağ alt'] as const, YERI = ['sol üst', 'sağ üst', 'sol orta', 'sağ orta', 'sol alt', 'sağ alt'] as const;
const KOL_NEDENI: Record<KolKagidi['eksik'][number]['neden'], string> = { bos: 'yok', boy: 'öbür kollardan çok kısa veya uzun', yapisik: 'yanındakine değiyor' };

const pikseller = (r: ImageBitmap): Ham => { const t = document.createElement('canvas'); t.width = r.width; t.height = r.height; const c = t.getContext('2d', { willReadFrequently: true })!; c.drawImage(r, 0, 0); return { data: c.getImageData(0, 0, t.width, t.height).data, en: t.width, boy: t.height }; };
const pngYap = (t: HTMLCanvasElement) => new Promise<Blob>((al, kir) => { t.toBlob((b) => (b ? al(b) : kir(new Error('Resim yazılamadı.'))), 'image/png'); }), jsonYap = (v: unknown) => new Blob([JSON.stringify(v, null, 1)], { type: 'application/json' });

export interface KagitSonucu {
  denetim: Denetim; /** gerekli kağıtlar tuttuysa dolu */ kukla: Kukla | null; /** bakılacak yerler; çizim kullanılır */ notlar: string[]; /** karakterin klasörüne yazılacak dosyalar */ yaz: [ad: string, icerik: Blob][]; /** kukla.json */ kayit: Blob | null; /** klasördeki resimler: adı ve yolu */ dosyalar: Map<string, string>;
}
/**
 * klasor: karakterin klasörü, dosyalar: içindeki dosyalar. oku: dosyayı getirir, yoksa null.
 * Baş, yan duruşun iziyle birlikte kesilir; yan duruş değişince yeniden kesilir.
 */
export async function kagitlariDenetle(klasor: string, dosyalar: readonly Dosya[], oku: (yol: string) => Promise<Blob | null>, izi: (b: Blob) => Promise<string>): Promise<KagitSonucu> {
  const adlar = new Map(dosyalar.filter((d) => /\.(png|jpe?g|webp)$/i.test(d.yol)).map((d) => [`${adYap(d.yol)}.png`, d])), d = bosDenetim(), s: KagitSonucu = { denetim: d, kukla: null, notlar: [], yaz: [], kayit: null, dosyalar: new Map([...adlar].map(([a, x]) => [a, x.yol])) }, var_ = (ad: string) => adlar.has(ad), al = async (ad: string) => (await oku(adlar.get(ad)!.yol))!;
  const jpg = [YAN, ...KAGITLAR].find((ad) => var_(ad) && !/\.png$/i.test(adlar.get(ad)!.yol)); if (jpg) dur(`${adlar.get(jpg)!.yol} PNG değil. Aynı resmi ${jpg} adıyla PNG olarak kaydet.`);
  /** Kağıdın sonucu. neden boşsa tuttu. */
  const yaz = (ad: string, neden = '', ayrinti = '') => { const x = adlar.get(ad); if (x) d.cizimler[ad] = { boyut: x.boyut, an: x.an, neden, ayrinti }; }, eskiDenetim = await oku(`${klasor}/${DENETIM_DOSYASI}`).then((b) => b?.text().then((t) => denetimCoz(JSON.parse(t))).catch(() => null)), resimle = var_(RESIMLE), bitir = () => { if (eskiDenetim?.kaynak) d.kaynak = eskiDenetim.kaynak; if (JSON.stringify(eskiDenetim) !== JSON.stringify(d)) s.yaz.push([DENETIM_DOSYASI, jsonYap(d)]); return s; };
  for (const ad of ILKLER) yaz(ad); if (!var_(YAN)) return bitir();
  const yanB = await al(YAN), yan = await createImageBitmap(yanB), iz = await izi(yanB), eskiB = await oku(`${klasor}/kukla.json`), eski = eskiB ? nesne(await eskiB.text().then(JSON.parse).catch(() => null)) : {}, kayitli = eski.iz === iz ? kayitCoz(eski) : null;
  if (yan.width > yan.height) { yaz(YAN, 'Resim yatay çıkmış, karakter küçük kalmış.', 'Resim yatay. 1024x1536 dikey olarak yeniden çiz.'); return bitir(); }
  let zemin = YESIL; if (kayitli) { zemin = zeminBul(pikseller(yan)) || YESIL; s.kayit = eskiB; if (resimle && !var_(SABLONLAR.bas)) s.yaz.push([SABLONLAR.bas, await pngYap(basSablonu(yan, kayitli.bas, zemin))]); }
  else {
    const k = basKes(yan); if (!k.zemin) { yaz(YAN, 'Arka planı düz yeşil olmamış, karakter zeminden ayrılamıyor.', 'Zemin düz parlak yeşil değil, arkası silinemedi. Zemini gölgesiz, düz parlak yeşil çiz.'); return bitir(); } zemin = k.zemin;
    if ('sorun' in k) { yaz(YAN, 'Boynu görünmüyor, başı gövdesinden ayrılamıyor.', 'Başın nerede bittiği belli değil. Boynu açıkça görünsün. Saç, sakal, atkı ve başörtüsü omuzlara değmesin.'); return bitir(); }
    if (!k.emin) s.notlar.push(`Baş ile omuz arası belirgin değil, başı tahminle kestim. Kontrol resminde çene veya boyun kesikse boynu daha açık çiz.`);
    s.kayit = jsonYap({ ...(k.kayit satisfies KuklaKaydi), iz }); s.yaz.push(['kukla.json', s.kayit]); if (resimle) s.yaz.push([SABLONLAR.bas, await pngYap(k.sablon)]);
  }
  yaz(YAN); if (resimle && !kayitli) s.yaz.push([SABLONLAR.govde, await pngYap(govdeSablonu(zemin))], [SABLONLAR.kol, await pngYap(await kolSablonu(zemin))]);

  const ac = async (ad: string) => { const h = pikseller(await createImageBitmap(await al(ad))); return zeminSil(h) ? h : null; }; let kol: KolKagidi | null = null;
  if (var_(KOL_KAGIDI)) { const h = await ac(KOL_KAGIDI); kol = h && kolKagidiOku(h); const sorun = kolSorunu(h, kol); if (sorun) { yaz(KOL_KAGIDI, 'Kolların bir kısmı tutmamış.', sorun); kol = null; } else yaz(KOL_KAGIDI); }
  if (!var_(DOSYALAR.govde)) return bitir(); const h = await ac(DOSYALAR.govde), cizdir = `${SABLONLAR.govde} ile aynı yerde üç ayrı parça olsun: gövde sol üstte, yakın bacak sol altta, öbür bacak onun sağında.`;
  if (!h) { yaz(DOSYALAR.govde, 'Arka planı düz yeşil olmamış, parçalar ayrılamıyor.', `Zemin düz tek renk değil. ${cizdir}`); return bitir(); }
  // Eski düzende kollar da bu kağıttadır; hepsi okunuyorsa ayrı kol kağıdı istenmez
  const eskiOku = var_(KOL_KAGIDI) ? null : kagitOku(h); d.kollarGovdede = !!eskiOku && !Array.isArray(eskiOku) && !!eskiOku.olcu.kollar.acik && !!eskiOku.olcu.kollar.isaret; const o = d.kollarGovdede ? eskiOku! : kagitOku(h, kol?.omuz || 1);
  if (Array.isArray(o)) { yaz(DOSYALAR.govde, 'Gövde ve bacaklar ayrı ayrı çizilmemiş.', `Bulunamayan parça: ${o.join(', ')}. ${cizdir}`); return bitir(); } yaz(DOSYALAR.govde); if (!o.no.uzakBacak) s.notlar.push(`${DOSYALAR.govde}: öbür bacak bulunamadı, iki bacak için aynı çizim kullanılacak.`);
  if (!kol && !d.kollarGovdede) return bitir(); const k = await kuklaYukle(async (ad) => (ad === 'kukla.json' ? s.kayit : var_(ad) ? al(ad) : null)); if (!k) return bitir(); s.kukla = k; const sakin = k.baslar.get('sakin');
  const yuz = (ad: string, l: readonly (readonly [string, boolean])[], sart: readonly string[], kisiye: string, degisen: string, yerine: string) => {
    if (!var_(ad)) return; const yok = l.flatMap(([a, tuttu], i) => (tuttu ? [] : [{ a, yer: YERI[i]! }])), yazi = yok.map((x) => `${x.a} (${x.yer})`).join(', '); if (yok.length > 1 || yok.some((x) => sart.includes(x.a))) yaz(ad, kisiye, `Tutmayanlar: ${yazi}. Baş şablondaki yerinden kaymış veya yüz hiç değişmemiş. Yalnız ${degisen} değişsin, baş yerinden kıpırdamasın.`); else { yaz(ad); if (yok.length) s.notlar.push(`${ad}: ${yazi} tutmadı, ${yerine}.`); }
  };
  yuz(DOSYALAR.agiz, AGIZ_SIRASI.map((a) => [AGIZ_ADI[a], a === 'goz' ? !!sakin.goz : !!sakin.agizlar[a]]), [AGIZ_ADI.a, AGIZ_ADI.goz], sakin.goz ? 'Ağızların bir kısmı tutmamış.' : 'Kapalı göz tutmamış, karakter göz kırpamaz.', 'ağız ve son başta gözler', 'yerine en yakın ağız kullanılacak');
  yuz(DOSYALAR.ifade, IFADE_SIRASI.map((a) => [IFADE_ADI[a], k.baslar.has(a)]), [], 'Yüz ifadelerinin bir kısmı tutmamış.', 'yüz ifadesi', 'o duygu sakin yüzle oynanacak'); return bitir();
}
/** Kol kağıdı: bozuk göz varsa yalnız bu kağıt yeniden çizilir. Boşsa kağıt tuttu. */
function kolSorunu(h: Ham | null, k: KolKagidi | null): string {
  if (!h) return `Zemin düz tek renk değil. Kollar düz parlak yeşil zeminde, ${SABLONLAR.kol} ile aynı yerde dursun.`; if (!k) return `Kağıtta kol bulunamadı. ${SABLONLAR.kol} ile aynı yerde olsunlar.`;
  // Alt sıranın kavrayan elini hiçbir duruş kullanmaz, aranmaz
  const l = k.eksik.filter((x) => x.yan !== 'uzak' || x.el !== 'kavra').map((x) => ({ no: (x.yan === 'uzak' ? 4 : 0) + (KOL_SIRASI[x.yan] as readonly string[]).indexOf(x.el) + 1, neden: KOL_NEDENI[x.neden] })); if (!l.some((x) => x.no === 4) && boruCizilmis(h)) l.push({ no: 4, neden: 'boru çizilmiş, orası düz yeşil kalmalı' });
  return l.length ? `Tutmayan kollar: ${l.map((x) => `${x.no}. (${x.neden})`).join(', ')}. Üst sıra soldan sağa 1-4, alt sıra 5'ten başlar. ${SABLONLAR.kol} ile aynı yerde ve aynı boyda olsunlar.` : '';
}
/** Üst sıranın dördüncü eli zeminle aynı yeşil bir boruyu kavrar; boru çizildiyse gözün iki kenarında da dolu piksel kalır. */
function boruCizilmis(h: Ham): boolean {
  const en = h.en / 4, boy = h.boy / 2, dolu = (a: number, b: number) => { let n = 0, t = 0; for (let j = Math.round((BORU_YERI.y - BORU_YERI.yari) * boy); j < (BORU_YERI.y + BORU_YERI.yari) * boy; j += 2) for (let i = Math.round((3 + a) * en); i < (3 + b) * en; i += 2) { t++; if (h.data[(j * h.en + i) * 4 + 3]! > 128) n++; } return n / t; }; return dolu(0.04, 0.12) > 0.5 && dolu(0.88, 0.96) > 0.5;
}

/** Kuklanın sakin duruşu yan çizime ne kadar benziyor. */
export async function durusBak(k: Kukla, yanB: Blob, { bas }: KuklaKaydi): Promise<DurusFarki> {
  const yan = await createImageBitmap(yanB), tam = pikseller(yan); zeminSil(tam); const kucuk = (ciz: (c: CanvasRenderingContext2D) => void): Ham => { const t = document.createElement('canvas'), c = t.getContext('2d', { willReadFrequently: true })!; t.width = Math.round(yan.width * DURUS_OLCEGI); t.height = Math.round(yan.height * DURUS_OLCEGI); c.imageSmoothingQuality = 'high'; ciz(c); return { data: c.getImageData(0, 0, t.width, t.height).data, en: t.width, boy: t.height }; };
  const s = document.createElement('canvas'); s.width = yan.width; s.height = yan.height; s.getContext('2d')!.putImageData(new ImageData(tam.data as Uint8ClampedArray<ArrayBuffer>, yan.width, yan.height), 0, 0); const h = kucuk((c) => c.drawImage(s, 0, 0, yan.width * DURUS_OLCEGI, yan.height * DURUS_OLCEGI)); let taban = h.boy - 1; while (taban > 0 && !Array.from({ length: h.en }, (_, x) => h.data[(taban * h.en + x) * 4 + 3]!).some((v) => v > 128)) taban--;
  return durusFarki(h, kucuk((c) => kuklaCiz(c, k, { ...kuklaPozu(k, [{ ms: 0, eylem: 'dur', x: 0 }], null, 200), x: 0, kirpik: false, konus: false, sekil: 'kapali' }, { x: h.en / 2, y: taban, olcek: DURUS_OLCEGI }, [])), (bas.y + bas.boy) * DURUS_OLCEGI);
}
/** Kuklayı gösteren kareler: duruş, yürüyüş, el hareketleri, ağızlar, kapalı göz, duygular. */
export function kuklaKareleri(k: Kukla): PaftaKaresi[] {
  const zemin = (c: CanvasRenderingContext2D) => { c.fillStyle = '#dfe6e8'; c.fillRect(0, 0, EN, BOY); }, poz = (eylem: Eylem, ms: number) => kuklaPozu(k, [{ ms: 0, eylem: 'dur', x: 0 }, { ms: 300, eylem, ...(eylem === 'yuru' ? { x: 60 } : {}) }, ...(eylem === 'yuru' ? [{ ms: 2600, eylem: 'dur' as const }] : [])], null, ms), tam = 930 / k.boy, buyuk = 2300 / k.boy, sakin = k.baslar.get('sakin');
  // Uzun burunlu ve geniş saçlı başlar da kareye sığsın: başın kapladığı en ölçülür, ortalanır
  const yuzPozu = { ...poz('dur', 200), kirpik: false, konus: false, sekil: 'kapali' as const }, [yuz, kay] = ((): [number, number] => { const t = document.createElement('canvas'), c = t.getContext('2d', { willReadFrequently: true })!; t.width = EN * 2; t.height = 1300; kuklaCiz(c, k, yuzPozu, { x: EN, y: 230 + k.boy * buyuk, olcek: buyuk }); const { data } = c.getImageData(0, 0, t.width, t.height); let sol = t.width, sag = 0; for (let j = 0; j < t.height; j += 4) for (let i = 0; i < t.width; i += 2) if (data[(j * t.width + i) * 4 + 3]! > 128) { sol = Math.min(sol, i); sag = Math.max(sag, i); } const o = Math.min(1, (EN * 0.86) / Math.max(1, sag - sol)); t.width = 0; return [buyuk * o, ((sol + sag) / 2 - EN) * o]; })();
  const boydan = (etiket: string, z: Poz): PaftaKaresi => ({ etiket, ciz: (c) => { zemin(c); kuklaCiz(c, k, { ...z, x: 0 }, { x: EN / 2, y: BOY - 130, olcek: tam }); } }), yakin = (etiket: string, d: Partial<Poz>): PaftaKaresi => ({ etiket, ciz: (c) => { zemin(c); kuklaCiz(c, k, { ...yuzPozu, ...d }, { x: EN / 2 - kay, y: 230 + k.boy * yuz, olcek: yuz }); } });
  return [boydan('duruyor', poz('dur', 200)), boydan('yürüyor', poz('yuru', 900)), boydan('yürüyor', poz('yuru', 1150)), ...([['goster', 'gösteriyor'], ['elSalla', 'el sallıyor'], ['omuzSilk', 'omuz silkiyor'], ['dusun', 'düşünüyor'], ['tut', 'tutuyor']] as const).map(([e, ad]) => boydan(ad, poz(e, 1300))),
    yakin('sakin', {}), ...AGIZ_SIRASI.flatMap((a) => (a === 'goz' ? (sakin.goz ? [yakin('göz kapalı', { kirpik: true })] : []) : sakin.agizlar[a] ? [yakin(`ağız: ${a}`, { sekil: a, konus: true })] : [])), ...DUYGULAR.filter((d) => d !== 'sakin' && k.baslar.has(d)).map((d) => yakin(`duygu: ${d}`, { duygu: d }))];
}
/** Mekân resmi veya 2x2 kağıt. Kağıtsa dolu gözleri, mekânsa karakterin orada nasıl durduğunu gösterir. sorun: yeniden çizilmeli. */
export async function resimDenetle(ad: string, b: Blob, k: Kukla | null): Promise<{ sorun: boolean; metin: string[]; kareler: PaftaKaresi[] }> {
  const r = await createImageBitmap(b), h = pikseller(r); if (zeminBul(h)) {
    const l = kagitKes(r), bos = l.flatMap((x, i) => (x ? [] : [i])), genis = l.flatMap((x, i) => (x && (x.width > r.width * 0.62 || x.height > r.height * 0.62) ? [i] : [])), sigmayan = l.flatMap((x, i) => (x && !genis.includes(i) && (x.width > r.width * 0.49 || x.height > r.height * 0.49) ? [i] : [])), yerler = (n: number[]) => n.map((i) => GOZ_YERI[i]).join(', '), goz = (x: HTMLCanvasElement) => (c: CanvasRenderingContext2D) => { const o = Math.min((EN - 60) / x.width, (BOY - 60) / x.height); c.fillStyle = '#dfe6e8'; c.fillRect(0, 0, EN, BOY); c.drawImage(x, (EN - x.width * o) / 2, (BOY - x.height * o) / 2, x.width * o, x.height * o); };
    return { sorun: genis.length > 0 || sigmayan.length > 0 || bos.length === 4, kareler: l.flatMap((x, i) => (x ? [{ etiket: `${ad}, sıra ${i + 1}`, ciz: goz(x) }] : [])), metin: [`${ad}: ${4 - bos.length} çizim var${bos.length ? `, boş yer ${yerler(bos)}` : ''}.`, ...(genis.length ? [`${ad}: ${yerler(genis)} çizim yanındakine değiyor. Yalnız bu kağıdı yeniden çiz, aralarında yeşil boşluk kalsın.`] : []), ...(sigmayan.length ? [`${ad}: ${yerler(sigmayan)} çizim yerine sığmamış, kenarı kesik. "boy" değerini küçült, yeniden çiz.`] : [])] };
  }
  const yatay = r.width > r.height * 0.8, kare = (etiket: string, yer: number): PaftaKaresi => ({ etiket, ciz: (c) => { const o = Math.max(EN / r.width, BOY / r.height); c.drawImage(r, (EN - r.width * o) / 2, (BOY - r.height * o) / 2, r.width * o, r.height * o); if (!k) return; const z = { ...kuklaPozu(k, [{ ms: 0, eylem: 'dur', x: 0 }], null, 200), x: 0 }, y = { x: EN / 2, y: (BOY * yer) / 100, olcek: BEN_BOY / k.boy }; golgeCiz(c, k, z, y); kuklaCiz(c, k, z, y); } });
  return { sorun: yatay, kareler: k ? [kare(ad, bosMekanYeri), kare(`${ad}, "yer": "asagi"`, MEKAN_YERI.asagi), kare(`${ad}, "yer": "yukari"`, MEKAN_YERI.yukari)] : [kare(ad, bosMekanYeri)], metin: yatay ? [`${ad}: resim dikey değil, yanları kesilir. Dikey olarak yeniden çiz.`] : [`${ad}: mekân. Karakterin ayağı yere basıyor mu? Basmıyorsa kurgu dosyasında o mekâna "yer": "asagi" veya "yer": "yukari" ekle, hangisi doğru duruyorsa.`] };
}
