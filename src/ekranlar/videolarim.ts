/** "Videolarım": yapılmış videolar burada oynar ve klasöründe gösterilir. Yarım kalanlar altta durur, kaldığı yerden sürer. */
import { api, type SonVideo, type TaslakOzeti } from '../api.ts';
import { dugme, h } from '../dom.ts';
import { ArsHata } from '../hatalar.ts';
import { kahramanResmi } from './kahraman.ts';
import { duyuru } from './ortak.ts';
import type { Sayfa } from './ust.ts';

const tarih = (t: TaslakOzeti) => new Date(t.guncel).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }), adres = (v: SonVideo) => `/api/video/${v.id}/dosya`;
/** Videonun ilk saniyesinden resmi. Tarayıcı bir adrese az sayıda bağlantı açar; resimler bu yüzden sırayla alınır ve saklanır. */
const resimler = new Map<string, HTMLCanvasElement>(); let sira: Promise<unknown> = Promise.resolve();
function videoResmi(v: SonVideo): Promise<HTMLCanvasElement> {
  const eski = resimler.get(v.id); if (eski) return Promise.resolve(eski);
  const is = sira.then(() => new Promise<HTMLCanvasElement>((tamam, olmadi) => { const x = h('video', { muted: true, preload: 'auto', src: `${adres(v)}#t=0.8` }), birak = () => { x.removeAttribute('src'); x.load(); }; x.addEventListener('seeked', () => { const k = h('canvas', { width: 360, height: 640, 'aria-hidden': 'true' }); k.getContext('2d')!.drawImage(x, 0, 0, 360, 640); birak(); resimler.set(v.id, k); tamam(k); }, { once: true }); x.addEventListener('error', () => { if (x.getAttribute('src')) olmadi(new Error(`Video açılamadı: ${v.ad}`)); }, { once: true }); })); sira = is.catch(() => undefined); return is;
}

export function videolarimKur(b: { /** taslağı açar; ekran verilmezse kaldığı yer */ ac: (taslak: string, ekran?: number) => Promise<void>; yeni: () => void }): Sayfa {
  const bilgi = duyuru(), govde = h('div', { sinif: 'vGovde' }), yer = h('main', { sinif: 'sayfa videolarim', 'aria-labelledby': 'vBaslik', hidden: true }, h('header', {}, h('h1', { id: 'vBaslik', tabindex: -1 }, 'Videolarım'), dugme('Yeni video yap', () => b.yeni(), 'orta')), bilgi.yer, govde); let nesil = 0;
  const oku = (t: TaslakOzeti) => (x: string) => api.dosya(t.id, x), ac = (t: TaslakOzeti, ekran?: number) => { b.ac(t.id, ekran).catch(bilgi.hata); }, oynuyor = () => [...govde.querySelectorAll('video')].some((v) => !v.paused && !v.ended);
  const goster = (t: TaslakOzeti) => { api.videoyuGoster(t.id).then(() => bilgi.yaz('Klasör ayrı bir pencerede açıldı.'), (x: unknown) => { if (x instanceof ArsHata && x.kod === 'ARS-201') bilgi.yaz('Bu videonun dosyası yerinde yok. Silmiş veya taşımış olabilirsin. "Düzenle"ye basıp yeniden yapabilirsin.'); else bilgi.hata(x); }); };
  function kart(t: TaslakOzeti, v: SonVideo): HTMLElement {
    const resim = kahramanResmi(t.cizim, oku(t)), bas = h('button', { type: 'button', sinif: 'oynat', 'aria-label': `${t.ad}, ${tarih(t)}, oynat` }, h('span', {})), kutu = h('div', { sinif: 'vResim' }, resim, bas); videoResmi(v).then((k) => { resim.replaceChildren(k); }, () => undefined /* karesi alınamayan videonun yerinde karakter durur */);
    bas.onclick = () => { for (const x of govde.querySelectorAll('video')) x.pause(); const film = h('video', { src: adres(v), controls: true, playsinline: true, 'aria-label': `${t.ad} videosu` }); kutu.replaceChildren(film); film.addEventListener('ended', () => { kutu.replaceChildren(resim, bas); }); film.focus(); film.play().catch(bilgi.hata); };
    return h('li', {}, kutu, h('strong', {}, t.ad), h('small', {}, tarih(t)), h('div', { sinif: 'sira' }, dugme('Klasörde göster', () => goster(t), 'sade'), dugme('Düzenle', () => ac(t, 3), 'sade')));
  }
  const yarim = (t: TaslakOzeti) => h('li', {}, h('button', { type: 'button', sinif: 'taslak', onclick: () => ac(t) }, kahramanResmi(t.cizim, oku(t)), h('span', {}, h('strong', {}, `${t.ad}, devam et`), h('small', {}, tarih(t)))));
  async function getir(): Promise<void> {
    const n = ++nesil, l = await api.taslaklar().catch((x: unknown) => { bilgi.hata(x); return null; }); if (!l || n !== nesil) return; const videolar = new Map(await Promise.all(l.filter((t) => t.bitti).map(async (t) => [t.id, await api.sonVideo(t.id).catch(() => null)] as const))); if (n !== nesil || yer.hidden) return;
    const bitenler = l.flatMap((t) => { const v = videolar.get(t.id); return v ? [kart(t, v)] : []; }), kalanlar = l.filter((t) => t.dolu && !videolar.get(t.id)).map(yarim);
    govde.replaceChildren(...(bitenler.length ? [h('ul', { sinif: 'vListe', 'aria-label': 'Yapılmış videolar' }, ...bitenler)] : [h('div', { sinif: 'vBos' }, h('h2', {}, 'Henüz bitmiş videon yok'), h('p', {}, 'Yaptığın videolar burada durur. Buradan izler, klasörünü açarsın.'))]), ...(kalanlar.length ? [h('h2', {}, 'Yarım kalanlar'), h('ul', { sinif: 'vYarim' }, ...kalanlar)] : []));
  }
  return {
    yer, acik: () => !yer.hidden, tazele: () => { if (!yer.hidden && !oynuyor()) void getir(); }, ac: () => { if (!yer.hidden) return; yer.hidden = false; bilgi.yaz(null); if (!govde.firstChild) govde.replaceChildren(h('p', { role: 'status' }, 'Videoların açılıyor.')); yer.querySelector('h1')!.focus({ preventScroll: true }); void getir(); },
    kapat: () => { if (yer.hidden) return; nesil++; for (const v of govde.querySelectorAll('video')) v.pause(); yer.hidden = true; },
  };
}
