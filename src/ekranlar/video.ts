/** 4. ekran: videoyu yapar, sahnede oynatır, indirtir. */
import { api, type SonVideo } from '../api.ts';
import { baglanti, dugme, h, katli, secim, taraf } from '../dom.ts';
import { cizimUyarisi } from '../cekim/uyari.ts';
import { ArsHata } from '../hatalar.ts';
import { type Fps, icerikIzi } from '../ortak.ts';
import { BAKIS } from '../cekim/plan.ts';
import { Cizer, sahneKaresi, SONRA } from '../sahne/ciz.ts';
import { filmHazirla, filmKur } from '../sahne/film.ts';
import { type Asama, videoUret } from '../uretim.ts';
import { kalanSozu } from '../uretim/kalan.ts';
import { type Olcek, olcekMi, OLCEKLER, olcuKur } from '../uretim/kare.ts';
import { agizsiz, kendiAyarla } from './kendi.ts';
import { DUZENLE, kurguBolumu, kurguPenceresi, yaziAlani, yazisiz } from './kurgu.ts';
import { type Baglam, cekimliVideo, duyuru, hataKutusu, type Panel, saniye } from './ortak.ts';
import { yazdir, yazdirPaneli } from './yazdir.ts';

/** Süren iş ve son sonuç, ekran değişse de yaşar. */
let is: { dur: AbortController; asama: Asama | null; id: string } | null = null, sonuc: (SonVideo & { taslak: string }) | null = null, sonHata: { x: unknown; taslak: string } | null = null, durduruldu = '', indirildi = '', gorulmedi = false, haber: (asama: boolean) => void = () => undefined, ffmpeg = true;
/** Videonun ölçüsü bilgisayara göre seçilir; bu yüzden taslakta değil, tarayıcıda saklanır. */
const OLCEK_YERI = 'arsevan-olcek', OLCEK_ADI: Record<Olcek, string> = { 1.5: 'En net (1080x1920)', 1: 'Daha hızlı (720x1280)' };
let olcek: Olcek = OLCEKLER[0]; try { const x = Number(localStorage.getItem(OLCEK_YERI)); if (olcekMi(x)) olcek = x; } catch { /* saklama kapalı */ }
/** Hazır videodan sonra ölçüsü değiştirilen taslak; sayfa yenilense de bilinir. Eski sürümün 720 videosu tek başına eskimiş sayılmaz. */
const DEGISEN_YERI = 'arsevan-olcek-video'; let olcekDegisti = ''; try { olcekDegisti = localStorage.getItem(DEGISEN_YERI) ?? ''; } catch { /* saklama kapalı */ }
/** Altyazı eklenirken 4. ekranın hâli. sor: iki yol sunulur. yaz: yazı kutusu bu ekranda açıktır. inecek: ilk kullanımda inecek bölüm (bayt). */
let altyazi: { taslak: string; hal: 'sor' | 'yaz'; inecek: number; hata: unknown } | null = null;
/** Yazısı olmayan bölümleri sırayla dinleyip yazar. Olmazsa yazı kutusu açılır, kişi kendisi yazabilir. */
async function dinleYaz(b: Baglam) { const bu = altyazi!; bu.hal = 'yaz'; try { for (const s of yazisiz(b.d)) { await yazdir(b, s, true); if (!s.anlati.trim()) break; } } catch (x) { bu.hata = x; } if (b.ekran === 3) b.tazele(); }
/** Kullanıcı bölümü açtıysa seçimden sonra da açık kalır; seçtiğinin yerleştiğini görür. */
let bilgiAcik = false; const teknik = (...c: HTMLElement[]) => { const k = katli('Videonun kalitesini seç', ...c); k.open = bilgiAcik; k.ontoggle = () => { bilgiAcik = k.open; }; return k; };
export const uretiliyor = () => !!is;
/** Diğer ekranlar işin sürdüğünü ve bittiğini bununla gösterir. */
export const uretimSozu = (): string => (is ? `Videon hazırlanıyor, yüzde ${yuzde()}` : gorulmedi ? 'Videon hazır, izle' : '');
/** Sayfa kapanırken sunucudaki yarım işi bırakır; yenilenen sayfa beklemeden yeni video yapabilir. */
export const uretimiBirak = () => { if (is?.id) void api.videoIptal(is.id, true).catch(() => undefined); };
/** Taslak açılınca diskteki son videosunu getirir. */
export async function sonVideoAl(taslak: string): Promise<void> { if (sonuc?.taslak === taslak || !taslak) return; const v = await api.sonVideo(taslak).catch(() => null); if (v) sonuc = { ...v, taslak }; }
/** Komutlar yeni bir video yaptı: diskteki yenisi gelir ve ekrana çıkınca oynar. */
let oynasin = ''; export async function videoGeldi(taslak: string): Promise<void> { sonuc = null; await sonVideoAl(taslak); oynasin = taslak; }
/** Tarayıcı, kişi sayfaya dokunmadan sesli videoyu başlatmaz. O zaman video hazır durur, üstündeki büyük düğme başlatır. */
function oynatici(v: HTMLVideoElement): HTMLElement { const bas = h('button', { type: 'button', sinif: 'oynat', 'aria-label': 'Videoyu oynat', onclick: () => void v.play().catch(() => undefined) }, h('span', {})); v.addEventListener('play', () => { bas.hidden = true; }); v.addEventListener('ended', () => { bas.hidden = false; }); return h('div', { sinif: 'oynatici' }, v, bas); }
/** "1., 2. ve 4." */
const sirali = (l: number[]) => new Intl.ListFormat('tr').format(l.map((n) => `${n}.`));
const YAPILDI = () => dispatchEvent(new Event('uretim'));
async function uret(b: Baglam) {
  const { d } = b; if (is) return; b.o.dur(); b.o.bekle = true; is = { dur: new AbortController(), asama: null, id: '' }; sonHata = null; durduruldu = indirildi = ''; haber(false); YAPILDI(); const taslak = d.proje.id, { signal } = is.dur;
  try { await d.hemenKaydet(); if (d.hal === 'hata') throw d.hata!; await Promise.race([d.kurulus, new Promise((_, r) => signal.addEventListener('abort', r))]); if (!d.oyuncu) throw new ArsHata('ARS-406'); const p = structuredClone(d.proje), s = await videoUret({ olcek, proje: p, cizer: new Cizer(), oyuncu: d.oyuncu, sahneler: d.film().map((x) => ({ ...x, sahne: structuredClone(x.sahne) })), muzik: d.muzik, dur: signal, basladi: (id) => { if (is) is.id = id; }, goster: (k) => b.o.goster(k), ilerleme: (a) => { if (is) { is.asama = a; haber(true); YAPILDI(); } } }); sonuc = { ...s, taslak: p.id, iz: icerikIzi(p) }; gorulmedi = true; altyazi = null; } catch (x) { if (signal.aborted) durduruldu = taslak || d.proje.id; else sonHata = { x, taslak: taslak || d.proje.id }; } finally { is = null; b.o.bekle = false; haber(false); YAPILDI(); }
}
/** Kişi indirirken videonun içeriği */ let inenIz = '';
const yuzde = () => { const a = is?.asama; return !a ? 0 : a.ad === 'kontrol' ? 100 : Math.floor((a.kare / a.toplam) * 100); };
export function videoEkrani(b: Baglam): Panel {
  const { d, o } = b, bilgi = duyuru(), film = d.film(), sessiz = d.proje.sahneler.flatMap((_, i) => (d.sahneSesi(i) ? [] : [i + 1])); haber = () => undefined; o.sahne = d.proje.sahneler.findIndex((_, i) => d.sahneSesi(i)); b.cikista(() => { haber = () => undefined; o.sahne = -1; });   // telefonda videonun kendi kamerası görünür
  gorulmedi = false; if (is) {
    const cubuk = h('progress', { max: 100, value: yuzde(), 'aria-label': 'Videonun ilerlemesi' }), yazi = h('p', { sinif: 'yuzde', role: 'status' }), kalan = h('p', { hidden: true }), yaz = () => { const y = yuzde(), m = !is?.asama && d.hazirlaniyor ? 'Karakter hazırlanıyor…' : y === 100 ? 'Bitmek üzere' : `Yüzde ${y}`; cubuk.value = y; if (yazi.textContent !== m) yazi.textContent = m; const s = kalanSozu(is?.asama?.kalanSn); if (kalan.textContent !== s) kalan.textContent = s; kalan.hidden = !s; }; yaz(); haber = (asama) => { if (asama) yaz(); else b.tazele(); };
    return { baslik: 'Videon hazırlanıyor', govde: [yazi, cubuk, kalan, h('p', {}, 'Bir şey yapman gerekmiyor. Bitene kadar bu sayfayı açık tut.'), h('div', { sinif: 'sira' }, dugme('Durdur', () => is?.dur.abort(), 'sade kucuk'))] };
  }
  haber = (asama) => { if (!asama) b.tazele(); };
  if (!film.length) return { govde: [h('p', {}, 'Video için önce sesini kaydet.')], ana: dugme('Sesimi kaydet', () => { b.sahne = 0; b.git(2); }, 'ana') };
  if (agizsiz(d.proje.cizim)) return { govde: [h('p', {}, 'Karakterinin ağzı nerede, bilmiyorum. Göster, konuşurken oynasın.')], ana: dugme('Ağzını göster', () => { b.git(0); kendiAyarla(b); b.tazele(); }, 'ana') };
  if (altyazi?.taslak !== d.proje.id) altyazi = null; const alt = altyazi; for (const x of d.proje.sahneler) { const p = yazdirPaneli(b, x, bilgi.hata, b.tazele); if (p) return p; }
  // Açılmayan veya uymayan çizim tek satırda söylenir; çizimler açılana kadar ekran beklemez
  const cizimSozu = h('p', { sinif: 'uyari', role: 'status', hidden: true }); if (cekimliVideo(d.proje)) filmHazirla(filmKur(film, d.proje.fps, d.proje.kurgu, null, d.proje), d.proje, (ad) => d.dosyaOku(ad)).then((f) => { const m = cizimUyarisi(f.sorunlar, d.proje); cizimSozu.textContent = m; cizimSozu.hidden = !m; }, bilgi.hata);
  const altyaziSor = () => { const bu = (altyazi = { taslak: d.proje.id, hal: 'sor', inecek: 0, hata: null }); b.tazele(); api.yaziDurumu().then((y) => { if (altyazi === bu && !y.hazir) { bu.inecek = y.toplam; if (b.ekran === 3) b.tazele(); } }, bilgi.hata); };
  if (alt?.hal === 'sor') return { baslik: 'Altyazı ekle', govde: [bilgi.yer, h('div', { sinif: 'kat' }, h('div', {}, dugme('Program dinleyip yazsın', () => void dinleYaz(b), 'orta')), h('p', {}, alt.inecek ? `İlk seferde ${Math.round(alt.inecek / 1e6)} MB iner. ` : '', 'Kaydın bu bilgisayardan çıkmaz.')), h('div', { sinif: 'kat' }, h('div', {}, dugme('Ben yazayım', () => { alt.hal = 'yaz'; b.tazele(); document.querySelector<HTMLElement>('.icerik textarea')?.focus(); }, 'orta')), h('p', {}, 'Ne dediğini aynen yaz, sesine göre yerleşsin.'))], geri: () => { altyazi = null; b.tazele(); } };
  const benim = sonuc?.taslak === d.proje.id ? sonuc : null, guncel = benim?.iz === icerikIzi(d.proje) && !(olcekDegisti === benim.taslak && benim.rapor.en !== olcuKur(olcek).en), hata = sonHata?.taslak === d.proje.id ? sonHata.x : null, durdu = durduruldu === d.proje.id, boyut = (simdi = olcek) => secim('Videonun netliği', { a: OLCEK_ADI[1.5], b: OLCEK_ADI[1] }, simdi === 1 ? 'b' : 'a', (v) => { olcek = v === 'b' ? 1 : 1.5; olcekDegisti = d.proje.id; try { localStorage.setItem(OLCEK_YERI, String(olcek)); localStorage.setItem(DEGISEN_YERI, olcekDegisti); } catch { /* saklama kapalı */ } b.tazele(); }), hiz = () => secim('Görüntü akıcılığı', { 24: 'Normal', 30: 'Daha akıcı' }, String(d.proje.fps) as '24' | '30', (v) => { d.degistir((p) => { p.fps = Number(v) as Fps; }); b.tazele(); });
  const adres = benim && `/api/video/${benim.id}/dosya`, indir = (yazi: string, sinif: string) => baglanti(yazi, `${adres}?indir`, sinif, { download: benim!.ad, onclick: () => { indirildi = benim!.id; inenIz = icerikIzi(d.proje); setTimeout(b.tazele, 200); } }), eksik = sessiz.length > 0 && h('div', { sinif: 'uyari bilgi' }, h('span', {}, `${sirali(sessiz)} bölümü kaydetmedin, videoda olmaz.`), dugme(`${sessiz[0]}. bölümü kaydet`, () => { b.sahne = sessiz[0]! - 1; b.git(2); }, 'orta'));
  /* sonra bir şey değiştiyse eski indirme söylenmez */ const indi = benim && indirildi === benim.id && inenIz === icerikIzi(d.proje) && h('div', { sinif: 'uyari bilgi', role: 'status' }, h('p', {}, h('strong', {}, 'Videon iniyor.'), ` Dosyanın adı "${benim.ad}". Tarayıcıda başka bir klasör seçmediysen İndirilenler klasöründe. Telefonuna gönder, oradan paylaş.`));
  if (benim && guncel && !alt) {
    const v = h('video', { src: adres!, controls: true, playsinline: true, poster: d.oyuncu ? o.tuval.toDataURL('image/jpeg', 0.9) : undefined, 'aria-label': 'Hazır video' }), { rapor: r } = benim; b.telefon(oynatici(v)); if (oynasin === d.proje.id) { oynasin = ''; if (!document.hidden) void v.play().catch(() => undefined); }
    return { baslik: 'Videon hazır', govde: [bilgi.yer, indi || h('p', {}, taraf('Sağdaki', 'Yukarıdaki'), ' ekranda izle. Beğendiysen indir.'), cizimSozu, eksik, h('div', { sinif: 'sira' }, dugme('İzle', () => { v.currentTime = 0; v.play().catch(bilgi.hata); }, 'orta'), (d.proje.kurgu.stil !== 'yok' || cekimliVideo(d.proje)) && dugme(DUZENLE, () => kurguPenceresi(b), 'sade'), d.proje.kurgu.stil !== 'yok' && yazisiz(d).length > 0 && dugme('Altyazı ekle', altyaziSor, 'sade'), dugme(`${d.proje.karakter.ad.trim() || 'Aynı karakter'} ile yeni video`, () => b.ayniKarakterle(), 'orta'), dugme('Baştan yeni video', () => b.yeni(), 'sade')), teknik(h('p', {}, `Videon ${saniye(r.sureSn * 1000)} sürüyor, ölçüsü ${r.en}x${r.boy}.`), /* videonun kendi ölçüsü seçili görünür; öbürüne basınca yeniden yapılır */ boyut(r.en === olcuKur(1).en ? 1 : 1.5), hiz())], ana: indir(indi ? 'Yeniden indir' : 'Videoyu indir', 'ana') };
  }
  const bak = () => { api.durum().then((y) => { if (y.ffmpeg !== ffmpeg) { ffmpeg = y.ffmpeg; b.tazele(); } }, bilgi.hata); }; bak();
  if (!ffmpeg) return { govde: [bilgi.yer, hataKutusu(new ArsHata('ARS-102'))], ana: dugme('Yeniden bak', bak, 'ana') };
  const izle = () => { d.kurulus.then(() => o.film(d.film(), d.proje, d.oyuncu, d.proje.kurgu, d.muzik)).catch(bilgi.hata); }, sure = film.reduce((t, x) => t + (sahneKaresi(x.ses.pcm, d.proje.fps) / d.proje.fps) * 1000, BAKIS - SONRA);
  // Yazı yazılırken ekran yeniden kurulmaz; cümle ve düğme yerinde değişir, "Videoyu yap"a basış boşa gitmez
  const sesli = d.proje.sahneler.filter((_, i) => d.sahneSesi(i)), sozu = h('p', { role: 'status' }), ekle = h('div', { sinif: 'sira' }, dugme('Altyazı ekle', altyaziSor, 'orta')), yazilar = alt ? sesli.map((s) => yaziAlani(d, s, `${sesli.length > 1 ? `${d.proje.sahneler.indexOf(s) + 1}. bölüm: ` : ''}${s.ses?.duyulan.length ? 'Altyazın, yanlış varsa düzelt' : 'Ne dediğini yaz'}`, () => undefined)) : [], soyle = () => {
    const yok = yazisiz(d), kurgusuz = d.proje.kurgu.stil === 'yok', hic = kurgusuz || yok.length === sesli.length, eksigi = !hic && yok.length ? ` ${sirali(yok.map((s) => d.proje.sahneler.indexOf(s) + 1))} bölümün altyazısı yok.` : ''; sozu.textContent = benim && !guncel ? `Değişikliğin videoda yok.${hic && !kurgusuz ? ' Altyazısı yok.' : eksigi}` : `Video ${Math.round(sure / 1000)} saniye${hic ? ', altyazısı yok.' : ` sürecek.${eksigi}`}`; ekle.hidden = !!alt || kurgusuz || !yok.length;
  }; for (const x of yazilar) x.addEventListener('input', soyle); soyle();
  return { govde: [bilgi.yer, hata ? hataKutusu(hata) : null, alt?.hata ? hataKutusu(alt.hata) : null, durdu && h('p', { sinif: 'uyari' }, 'Videoyu durdurdun. Kaydın duruyor, istediğin zaman yeniden başlat.'), sozu, cizimSozu, ekle, ...yazilar, eksik, !alt && indi, ...kurguBolumu(b, izle), h('div', { sinif: 'sira' }, dugme('Önce ekranda izle', izle, 'orta'), benim && indir('Eski videoyu indir', 'sade')), teknik(h('p', {}, 'Video bu bilgisayarda hazırlanır ve burada kalır.'), boyut(), hiz())], ana: dugme(benim ? 'Videoyu yeniden yap' : hata ? 'Yeniden dene' : 'Videoyu yap', () => void uret(b), 'ana') };
}
