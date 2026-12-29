/** "Kendi karakterim": anlat, çizdir, resmi bırak, ağzına bir kez dokun. */
import { DENEME, denemeAgzi } from '../ice-al/agizCiz.ts';
import { alan, baglanti, dosyaGirdisi, dosyaSec, dugme, h, katli, kimlik, RESIM, taraf } from '../dom.ts';
import { type HazirResim, parcaSil, resimHazirla } from '../ice-al/png.ts';
import { karakterIstemi, ORNEK_TARIF, SOHBETLER } from '../ice-al/sohbet.ts';
import type { TekSonuc } from '../ice-al/tekResim.ts';
import { type Cizim, SINIR } from '../ortak.ts';
import { cizimPenceresi } from './cizimPenceresi.ts';
import { type Baglam, duyuru, geriKoy, geriSatiri, hataKutusu, type Panel } from './ortak.ts';
import { promptOrnekleri } from './promptOrnekleri.ts';

type Nokta = [number, number]; type Tek = Extract<Cizim, { tur: 'tek' }>; type Durak = 'anlat' | 'cizdir' | 'birak' | 'agiz' | 'temizle';
let durak: Durak | null = null, sorun: HazirResim['sorun'] = null, /** ağız denemesinin biteceği an; bitmeden "Devam" çıkmaz */ denemeBiter = 0, /** son dokunuşun anı */ denemeBasi = 0, tumu = false, silinenler: Cizim[] = [], /** en son kopyalanan çizim metni; tarif değişince eskir */ kopya = '', sohbetAcildi = false;
export const kendiAcik = () => durak !== null;
/** Kişi şu an ağzı gösteriyor mu? */
export const agizda = () => durak === 'agiz';
export const kendiAc = () => { durak = 'anlat'; };
/** Kendi resmi var ama ağzı gösterilmedi. Program yeri tahmin etmez, kişi bir kez dokunur. */
export const agizsiz = (c: Cizim) => c.tur === 'tek' && !c.agiz;
/** Var olan resmin ayarına döner; parçalı çizimde yalnız yeni resim seçilebilir. */
export const kendiAyarla = (b: Baglam) => { durak = b.d.proje.cizim.tur === 'tek' ? 'agiz' : 'birak'; denemeBiter = 0; };
export const kendiKapat = () => { durak = null; };

const SORUN: Record<NonNullable<HazirResim['sorun']>, string> = { iki: 'Resimde birden fazla karakter var gibi. Tek karakterli bir resim daha iyi durur.', kesik: 'Resim alttan kesilmiş görünüyor. Baştan ayağa çizilmiş bir resim daha iyi durur.', kucuk: 'Karakter resimde küçük kalmış, videoda bulanık görünebilir. Daha büyük bir resim daha iyi durur.' };
const YOL = ['Anlat', 'Çizdir', 'Yükle', 'Ağzını göster'];
/** Kullanıcının bu yolda nerede olduğu. */
const yol = (n: number) => h('ol', { sinif: 'yol' }, ...YOL.map((x, i) => h('li', { 'aria-current': i === n ? 'step' : undefined }, x)));

export function kendiKahramanim(b: Baglam): Panel {
  const { d, o } = b, bilgi = duyuru(), gec = (x: Durak | null) => { durak = x; b.tazele(); }, tek = d.proje.cizim.tur === 'tek' ? d.proje.cizim : null, bitir = () => { durak = null; b.git(1); }, hazirMi = d.proje.cizim.tur === 'hazir', ad = () => (d.proje.cizim.tur === 'hazir' ? d.proje.kendi?.ad ?? '' : d.proje.karakter.ad);
  if (durak === 'agiz' || durak === 'temizle') { if (!tek || !d.tek) durak = tek || !hazirMi ? 'birak' : 'anlat'; else { o.deneme = durak === 'agiz' && tek.agiz ? { kadraj: 'yakin', hareket: 'bekle', yuze: true } : { kadraj: 'uzak', hareket: 'bekle' }; b.cikista(() => { o.deneme = null; o.agiz = null; }); } }
  const al = async (f: File) => {
    const eski = d.proje.cizim; bilgi.yaz('Resim hazırlanıyor.'); const r = await resimHazirla(f, 1600, true); sorun = r.sorun; tumu = false; denemeBiter = 0; silinenler = [];
    await d.cizimKoy({ tur: 'tek', dosya: d.cizimDosyasi(r.blob), ad: f.name, en: r.en, boy: r.boy, agiz: null, oteki: r.asil ? d.cizimDosyasi(r.asil) : '', silik: r.silik }, ad()); if (d.cizimHatasi) throw d.cizimHatasi; if (eski.tur !== 'hazir') geriKoy(b, 'Yeni resim kondu.', () => { void d.cizimKoy(eski).then(b.tazele); }, 'Önceki resme dön'); gec('agiz');
  };
  const yukle = (l: File[]) => { al(l[0]!).catch(bilgi.hata); };

  if (hazirMi) b.telefon(h('p', { sinif: 'hazirlik yerTutucu' }, 'Karakterin burada görünecek'));
  if (durak === 'anlat') {
    const tarif = d.proje.karakter.gorunus, tarifAlani = alan('Neye benziyor?', { deger: tarif, satir: 3, ornek: ORNEK_TARIF, enCok: SINIR.metin, degisti: (v) => { d.degistir((p) => { p.karakter.gorunus = v; }); bilgi.yaz(null); } });
    const adKoy = (v: string) => d.degistir((p) => { if (p.cizim.tur === 'hazir') p.kendi = { ad: v, cizim: p.kendi?.cizim ?? null }; else p.karakter.ad = v; });
    return {
      baslik: 'Karakterini anlat', govde: [yol(0), bilgi.yer, alan('Karakterinin adı', { deger: ad(), enCok: SINIR.ad, degisti: adKoy }), tarifAlani, h('div', { sinif: 'sira' }, dugme('Elimde resim var', () => gec('birak'), 'sade'))],
      ana: dugme('Devam', () => { if (d.proje.karakter.gorunus.trim()) { gec('cizdir'); return; } bilgi.yaz(h('div', { sinif: 'uyari bilgi' }, h('span', {}, 'Önce neye benzediğini yaz. Birkaç kelime yeter.'), dugme('Örneği kullan', () => { d.degistir((p) => { p.karakter.gorunus = ORNEK_TARIF; }); b.tazele(); }, 'sade'))); tarifAlani.querySelector('textarea')!.focus(); }, 'ana'), geri: () => gec(null),
    };
  }
  if (durak === 'cizdir') {
    const metin = karakterIstemi(d.proje), asama = kopya !== metin ? 0 : sohbetAcildi ? 2 : 1, [gpt, gemini] = SOHBETLER, ac = () => { sohbetAcildi = true; setTimeout(b.tazele); };
    const kopyala = () => { navigator.clipboard.writeText(metin).then(() => { kopya = metin; sohbetAcildi = false; b.tazele(); }, () => { bilgi.yaz('Tarayıcı kopyalamaya izin vermedi. "Kopyalanacak metni göster"i açıp yazıyı elle kopyala.'); }); }, yeniPencere = { target: '_blank', rel: 'noopener noreferrer', onclick: ac };
    return {
      baslik: 'Şimdi çizdir', govde: [yol(1), bilgi.yer, h('ol', { sinif: 'adimlar' }, ...[asama ? 'Metni kopyaladın.' : 'Metni kopyala.', 'ChatGPT’yi aç, metni yapıştır ve çizmesini bekle.', 'Resmi indir: ChatGPT’de resme tıkla, sağ üstteki aşağı ok simgesine bas.'].map((x, i) => h('li', { sinif: i < asama ? 'oldu' : '', 'aria-current': i === asama ? 'step' : undefined }, x))),
        h('div', { sinif: 'sira' }, asama > 0 && dugme('Yeniden kopyala', kopyala, 'sade'), asama === 2 && baglanti('ChatGPT’yi yeniden aç', gpt.adres, 'sade', yeniPencere), asama > 0 && baglanti('Gemini’yi aç', gemini.adres, 'sade', yeniPencere), asama < 2 && dugme('Elimde resim var', () => gec('birak'), 'sade')), katli('Kopyalanacak metni göster', h('pre', {}, metin)), promptOrnekleri(b)],
      ana: asama === 0 ? dugme('Metni kopyala', kopyala, 'ana') : asama === 1 ? baglanti('ChatGPT’yi aç', gpt.adres, 'ana', yeniPencere) : dugme('Resmi indirdim', () => gec('birak'), 'ana'), geri: () => gec('anlat'),
    };
  }
  if (durak === 'agiz' && tek && d.tek) {
    const t = d.tek, simdi = () => d.proje.cizim as Tek, enOrani = t.resme([t.kutu.en, 0])[0] - t.resme([0, 0])[0], agizKoy = (agiz: NonNullable<Tek['agiz']>) => d.cizimKoy({ ...simdi(), agiz }), buyut = (k: number) => void agizKoy({ ...tek.agiz!, en: Math.min(0.6, Math.max(0.02, tek.agiz!.en * k)) }).then(b.tazele), agizYeri = (): Nokta => { const { agiz } = simdi(); return agiz ? t.alana([agiz.x, agiz.y]) : [t.kutu.x + t.kutu.en / 2, t.kutu.y + t.kutu.boy * 0.15]; }, kalan = tek.agiz ? denemeBiter - performance.now() : 0;
    if (kalan > 0) { const z = setTimeout(b.tazele, kalan + 20); b.cikista(() => clearTimeout(z)); }
    if (tek.agiz) o.agiz = () => denemeAgzi(performance.now() - denemeBasi);
    const resim = tiklanan(t, 'Ağzına tıkla.', tumu ? 1 : 0.62, agizYeri, (n) => { if (!t.ustunde(n)) { bilgi.yaz('Orası karakterin dışında kaldı. Yüzündeki ağza tıkla.'); return; } const m = t.agizBul(n), [x, y] = t.resme([m.x, m.y]); denemeBasi = performance.now(); if (!tek.agiz) denemeBiter = denemeBasi + DENEME; bilgi.yaz(null); void agizKoy({ x, y, en: Math.min(0.6, Math.max(0.02, (m.en / t.kutu.en) * enOrani)) }).then(b.tazele); }, () => (tek.agiz ? [agizYeri()] : []));
    const arka = katli('Resmin arkasını düzelt', h('p', {}, tek.silik ? tek.oteki ? 'Resmin arkasını sildim. Karakterinden de bir yer silindiyse "Arkası geri gelsin"e bas.' : 'Resmin arkası zaten boştu.' : 'Resmin arkası duruyor.'), h('div', { sinif: 'sira' }, tek.oteki && dugme(tek.silik ? 'Arkası geri gelsin' : 'Arkasını sil', () => void d.cizimKoy({ ...tek, dosya: tek.oteki, oteki: tek.dosya, silik: !tek.silik }).then(b.tazele), 'orta'), tek.silik && dugme('Kalan yeri elle sil', () => { silinenler = []; gec('temizle'); }, 'orta')));
    return {
      baslik: 'Ağzı nerede?', ikili: true, govde: [resim, h('div', { sinif: 'yanYazi' }, bilgi.yer, geriSatiri(b), tek.agiz ? h('p', { sinif: 'buyuk', role: 'status' }, 'Ağzı burada. ', taraf('Sağdaki', 'Yukarıdaki'), ' ekranda konuşuyor. Yanlış yerdeyse yeniden tıkla.') : h('p', { sinif: 'buyuk' }, 'Resimde ağzına bir kez tıkla.'), sorun && h('p', { sinif: 'uyari' }, SORUN[sorun]), !tek.silik && !tek.oteki && h('p', { sinif: 'uyari' }, 'Resmin arkası düz renk olmadığı için silinmedi. Arkası tek renk olan bir resim daha iyi durur.'),
        tek.agiz && h('div', { sinif: 'sira' }, dugme('Ağzı büyüt', () => buyut(1.25), 'orta'), dugme('Ağzı küçült', () => buyut(0.8), 'orta')), h('div', { sinif: 'sira' }, dugme(tumu ? 'Yüzünü büyüt' : 'Resmin tamamını göster', () => { tumu = !tumu; b.tazele(); }, 'sade')), arka)],
      ana: !tek.agiz || kalan > 0 ? undefined : dugme('Devam', bitir, 'ana'), yan: [dugme('Başka resim seç', () => gec('birak'), 'sade')], geri: () => gec('birak'),
    };
  }
  if (durak === 'temizle' && tek && d.tek) {
    const t = d.tek, resim = tiklanan(t, 'Silinecek parçaya tıkla.', 1, () => [500, 500], (n) => { const [x, y] = t.resme(n), once = d.proje.cizim as Tek; void d.dosyaOku(once.dosya).then((f) => parcaSil(f, x, y)).then(async (f) => { if (!f) { bilgi.yaz('Orada silinecek bir şey yok. Kalan renkli parçaya tıkla.'); return; } silinenler.push(once); await d.cizimKoy({ ...once, dosya: d.cizimDosyasi(f), oteki: once.oteki || once.dosya }); b.tazele(); }).catch(bilgi.hata); });
    return { baslik: 'Arkada ne kaldı?', ikili: true, govde: [resim, h('div', { sinif: 'yanYazi' }, bilgi.yer, h('p', { sinif: 'buyuk' }, 'Soldaki resimde kalan parçaya tıkla, silinsin.'), h('p', {}, 'Örneğin kolla gövde arasında kalan renge.'), h('div', { sinif: 'sira' }, silinenler.length > 0 && dugme('Geri al', () => { void d.cizimKoy(silinenler.pop()!).then(b.tazele); }, 'orta')))], ana: dugme('Tamam', () => gec('agiz'), 'ana'), geri: () => gec('agiz') };
  }
  durak = 'birak'; const kutu = h('label', { sinif: 'birak' }, dosyaGirdisi(RESIM, yukle), h('span', {}, 'Resmi buraya sürükle')); kutu.addEventListener('dragover', (e) => { e.preventDefault(); kutu.classList.add('uzerinde'); }); kutu.addEventListener('dragleave', () => kutu.classList.remove('uzerinde')); kutu.addEventListener('drop', (e) => { e.preventDefault(); kutu.classList.remove('uzerinde'); const l = [...(e.dataTransfer?.files ?? [])]; if (l.length) yukle(l); });
  return { baslik: 'Resmi getir', govde: [yol(2), bilgi.yer, d.cizimHatasi && hataKutusu(d.cizimHatasi), kutu, h('p', { sinif: 'not' }, 'Resim indiyse İndirilenler klasöründedir. İnmediyse sohbette resme tıkla ve sağ üstteki aşağı ok simgesine bas.'), h('div', { sinif: 'sira' }, tek && dugme('Şimdiki resmimle devam et', () => gec('agiz'), 'sade'), dugme('Kolları ayrı çizilmiş resimlerim var', () => cizimPenceresi(b, al, () => { durak = null; }, ad), 'sade'))], ana: dosyaSec('Resmi seç', RESIM, yukle, 'ana'), geri: () => gec(d.proje.cizim.tur !== 'set' && (hazirMi || !tek) ? (d.proje.karakter.gorunus.trim() ? 'cizdir' : 'anlat') : null) };
}

/** Kâğıttaki büyük resim ve üstündeki noktalar. ust: resmin üstten gösterilen payı. */
function cerceve(t: TekSonuc, ust: number, noktalar: Nokta[]) {
  const pay = t.kutu.boy * 0.04, x0 = t.kutu.x - pay, y0 = t.kutu.y - pay, en = t.kutu.en + 2 * pay, boy = (t.kutu.boy + 2 * pay) * ust, resim = h('canvas', { width: Math.round(en), height: Math.round(boy), 'aria-hidden': 'true' }), yuzde = (n: Nokta) => `left:${((n[0] - x0) / en) * 100}%;top:${((n[1] - y0) / boy) * 100}%`; resim.getContext('2d')!.drawImage(t.resim, -x0, -y0);
  return { x0, y0, en, boy, resim, yuzde, stil: `--oran:${(en / boy).toFixed(4)}`, l: noktalar.map((n) => h('i', { sinif: 'nokta', style: yuzde(n) })) };
}
/** Nokta resimden seçilir. Fareyle, parmakla veya ok tuşları ve Enter ile çalışır. */
function tiklanan(t: TekSonuc, ad: string, ust: number, basla: () => Nokta, secildi: (alan: Nokta) => void, noktalar: () => Nokta[] = () => []): HTMLElement {
  const { x0, y0, en, boy, resim, yuzde, stil, l } = cerceve(t, ust, noktalar()), imlec = h('i', { sinif: 'imlec', hidden: true });
  const k = h('button', { type: 'button', id: kimlik('dokun'), sinif: 'dokun', style: stil, 'aria-label': `${ad} Ok tuşlarıyla gez, Enter ile seç.` }, resim, ...l, imlec); let yer = basla(); const sec = (n: Nokta) => { yer = n; secildi(n); };
  k.addEventListener('click', (e) => { if (e.detail === 0) { sec(yer); return; } const r = resim.getBoundingClientRect(); sec([x0 + ((e.clientX - r.left) / r.width) * en, y0 + ((e.clientY - r.top) / r.height) * boy]); });
  k.addEventListener('keydown', (e) => { const y = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key]; if (!y) return; e.preventDefault(); yer = [Math.min(x0 + en, Math.max(x0, yer[0] + y[0]!)), Math.min(y0 + boy, Math.max(y0, yer[1] + y[1]!))]; imlec.hidden = false; imlec.setAttribute('style', yuzde(yer)); }); return k;
}
