/** Sahne metnini ve arka planı bir sohbette hazırlatma pencereleri. */
import { alan, dosyaSec, dugme, h, kimlik, RESIM } from '../dom.ts';
import { ArsHata } from '../hatalar.ts';
import { cevapOku } from '../ice-al/cevap.ts';
import { type Senaryo, senaryoKoy } from '../ice-al/senaryoJson.ts';
import { arkaPlanIstemi, senaryoIstemi } from '../ice-al/sohbet.ts';
import { type Proje, type Sahne, SINIR } from '../ortak.ts';
import { type Baglam, duyuru, geriKoy } from './ortak.ts';
import { pencere } from './pencere.ts';
import { geminiKutusu, sohbetKutusu } from './yapayZeka.ts';

/** Pencere kapanıp açılınca yapıştırılan cevap ve düzeltilen bölümler kaybolmasın. Başka videoya geçince düşer. */
let yarim: { p: Proje; cevap: string; senaryo: Senaryo | null } | null = null;
/** Cevabın bölümleri videoya konur. Ses kaydı ve resmi olan bölüm silinmez, yazısız kalan eski bölümler kalkar. */
function metniKoy(b: Baglam, s: Senaryo): void {
  const { d } = b, once = d.proje.sahneler.map((x) => ({ x, anlati: x.anlati, sesten: x.sesten, gorsel: x.gorsel })), dolu = (x: Sahne) => !!x.ses || !!x.resim, vardi = once.some((x) => x.anlati.trim());
  d.degistir((p) => { senaryoKoy(p, s); p.sahneler = p.sahneler.filter((x, i) => i < s.scenes.length || dolu(x)); });
  if (vardi) geriKoy(b, 'Yeni metnin bölümlere kondu.', () => d.degistir((p) => { for (const { x, ...eski } of once) Object.assign(x, eski); p.sahneler = [...once.map((y) => y.x), ...p.sahneler.filter((x) => dolu(x) && !once.some((y) => y.x === x))]; }), 'Eski yazıma dön', true);
}
/** ChatGPT'nin sitesindeki cevabı alır. Kişi cevabın bölümlerini önce burada görür ve düzeltir, sonra videosuna ekler. */
export function metinPenceresi(b: Baglam, klasorden: () => void) {
  const { d } = b, p = d.proje, bu = (yarim = yarim?.p === p ? yarim : { p, cevap: '', senaryo: null }), bilgi = duyuru(), id = kimlik('cevap'), govde = h('div', { sinif: 'kat metinGovde' }); let kapat: () => void = () => undefined;
  const oku = (m: string) => { bu.cevap = g.value = m; bu.senaryo = cevapOku(m, d.proje.karakter.ad); bilgi.yaz(null); ciz(); govde.querySelector<HTMLElement>('textarea')?.focus({ preventScroll: true }); govde.closest('dialog')!.scrollTop = 0; }, dene = (m: string) => { try { oku(m); } catch (x) { bilgi.hata(x); } };
  const g = h('textarea', { id, rows: 4, spellcheck: 'false', oninput: () => { bu.cevap = g.value; }, onpaste: () => { setTimeout(() => dene(g.value)); } }); g.value = bu.cevap;
  const istem = h('div', {}, sohbetKutusu(senaryoIstemi(d.proje))), sor = () => [alan('Videon ne anlatsın?', { deger: d.proje.konu, enCok: SINIR.konu, ornek: 'Evde anahtar aramak', degisti: (v) => { d.degistir((y) => { y.konu = v; }); istem.querySelector('textarea')!.value = senaryoIstemi(d.proje); } }), istem,
    h('div', { sinif: 'alan' }, h('label', { for: id }, 'ChatGPT’nin cevabını buraya yapıştır'), g), bilgi.yer, h('div', { sinif: 'sira' }, dugme('Devam', () => dene(g.value), 'ana'), dosyaSec('Cevabı dosyadan al', '.json,.txt,.md,application/json,text/plain,text/markdown', (l) => { const f = l[0]!; if (f.size > 256 * 1024) { bilgi.hata(new ArsHata('ARS-403')); return; } f.text().then(dene).catch(bilgi.hata); }, 'sade')), geminiKutusu('sahne', () => senaryoIstemi(d.proje, true), (m) => { oku(m as string); }), dugme('ChatGPT uygulamasında yaptır', () => { kapat(); klasorden(); }, 'sade')];
  const bak = (s: Senaryo) => [h('p', {}, 'Karakterin bunları söyleyecek. Yanlış varsa düzelt.'), ...s.scenes.map((x, i) => alan(s.scenes.length > 1 ? `${i + 1}. bölüm` : 'Metin', { deger: x.narration, satir: 3, enCok: SINIR.anlati, degisti: (v) => { x.narration = v; } })), bilgi.yer,
    h('div', { sinif: 'sira' }, dugme('Videoma ekle', () => { const l = s.scenes.filter((x) => x.narration.trim()); if (!l.length) { bilgi.yaz('Bölümler boş. En az birine ne söyleneceğini yaz.'); return; } metniKoy(b, { ...s, scenes: l }); yarim = null; kapat(); }, 'ana'), dugme('Geri', () => { bu.senaryo = null; bilgi.yaz(null); ciz(); }, 'sade'))];
  const ciz = () => { govde.replaceChildren(...(bu.senaryo ? bak(bu.senaryo) : sor())); }; pencere('Metni ChatGPT’ye yazdır', (k) => { kapat = k; ciz(); return [govde]; }, () => b.tazele());
}
export function arkaPlanPenceresi(b: Baglam) {
  const { d } = b, i = b.sahne, bilgi = duyuru(), s = d.proje.sahneler[i]!, istemYeri = h('div', {}, sohbetKutusu(arkaPlanIstemi(d.proje, i))), koy = async (x: Blob) => { const eski = s.resim; await d.resimKoy(i, x); if (eski) geriKoy(b, 'Yeni resim kondu.', () => d.degistir(() => { s.resim = eski; }), 'Önceki resme dön'); };
  pencere(`${i + 1}. bölümün arka planı`, (kapat) => [alan('Orada ne var?', { deger: s.gorsel, enCok: SINIR.metin, ornek: 'Dağınık bir mutfak, solda pencere', degisti: (v) => { d.degistir(() => { s.gorsel = v; }); istemYeri.querySelector('textarea')!.value = arkaPlanIstemi(d.proje, i); } }), istemYeri, h('div', { sinif: 'sira' }, dosyaSec('Çıkan resmi seç', RESIM, (l) => { koy(l[0]!).then(kapat, bilgi.hata); }, 'orta')), bilgi.yer, geminiKutusu('arkaPlan', () => arkaPlanIstemi(d.proje, i), async (x) => { await koy(x as Blob); kapat(); })], () => b.tazele());
}
