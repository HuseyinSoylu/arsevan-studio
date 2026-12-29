/** 2. ekran: kahramanın arkasında duran yer. */
import { dosyaGirdisi, dosyaSec, dugme, h, kartlar, katli, RESIM, secim } from '../dom.ts';
import { BOY, CIZGILER, EN, FONLAR, type Proje, RENKLER, ZEMINLER } from '../ortak.ts';
import { zeminCiz } from '../sahne/zemin.ts';
import { type Baglam, duyuru, geriKoy, geriSatiri, type Panel } from './ortak.ts';

type Zemin = keyof typeof ZEMINLER;
function yerResmi(t: Proje['tarz']): HTMLCanvasElement { const b = h('canvas', { width: EN, height: BOY }), k = h('canvas', { width: 360, height: 640, 'aria-hidden': 'true' }), c = k.getContext('2d')!; zeminCiz(b.getContext('2d')!, t); c.imageSmoothingQuality = 'high'; c.drawImage(b, 0, 0, 360, 640); return k; }
export function yerEkrani(b: Baglam): Panel {
  const { d } = b, { tarz: t, arka } = d.proje, bilgi = duyuru(), tarz = (y: Partial<Proje['tarz']>) => d.degistir((p) => { Object.assign(p.tarz, y); }), koy = (l: File[]) => { const eski = { resim: t.resim, arka }; d.resimKoy(-1, l[0]!).then(() => { if (eski.arka) geriKoy(b, 'Yeni resim kondu.', () => { d.degistir((p) => { p.tarz.resim = eski.resim; p.arka = eski.arka; }); void d.hazirla().then(b.tazele); }, 'Önceki resme dön'); b.tazele(); }, bilgi.hata); };
  // Kullanıcının resmi, hazır yer seçilince silinmez; kartında durur ve bir tıkla geri gelir
  const kucuk = h('span', { sinif: `resim yer${arka ? '' : ' arti'}`, 'aria-hidden': 'true' }); if (arka) d.dosyaOku(arka).then(createImageBitmap).then((r) => { const k = h('canvas', { width: 360, height: 640 }), z = Math.max(360 / r.width, 640 / r.height), c = k.getContext('2d')!; c.imageSmoothingQuality = 'high'; c.drawImage(r, (360 - r.width * z) / 2, (640 - r.height * z) / 2, r.width * z, r.height * z); kucuk.append(k); }).catch(() => kucuk.classList.add('arti'));
  const kendi = arka ? h('button', { type: 'button', sinif: 'kart kendi', 'aria-pressed': t.resim ? 'true' : undefined, onclick: () => { d.degistir((p) => { p.tarz.resim = arka; }); void d.hazirla().then(b.tazele); } }, kucuk, h('span', {}, 'Kendi resmim')) : h('label', { sinif: 'kart kendi' }, dosyaGirdisi(RESIM, koy), kucuk, h('span', {}, 'Kendi resmim'));
  return {
    govde: [bilgi.yer, geriSatiri(b), kartlar('Arka plan', (Object.keys(ZEMINLER) as Zemin[]).map((zemin) => ({ deger: zemin, ad: ZEMINLER[zemin], resim: h('span', { sinif: 'resim yer' }, yerResmi({ ...t, zemin })) })), t.resim ? null : t.zemin, (zemin) => { const tazele = !!t.resim || zemin === 'duz' || t.zemin === 'duz'; tarz({ zemin, resim: '' }); if (tazele) b.tazele(); }, [kendi]), arka && h('div', { sinif: 'sira' }, dosyaSec('Başka resim seç', RESIM, koy, 'sade')),
      katli('Çizim tarzını değiştir', secim('Çizgi', CIZGILER, t.cizgi, (cizgi) => tarz({ cizgi })), secim('Renk', RENKLER, t.renk, (renk) => tarz({ renk })), t.zemin === 'duz' && !t.resim && secim('Arka plan rengi', FONLAR, t.fon, (fon) => tarz({ fon })))],
    ana: dugme('Devam', () => b.git(2), 'ana'),
  };
}
