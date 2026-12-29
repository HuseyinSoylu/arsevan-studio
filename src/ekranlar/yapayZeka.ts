/** Sohbetten metin kopyalama ve isteğe bağlı Gemini isteği. Gemini'ye hiçbir şey onaysız gitmez. */
import { api } from '../api.ts';
import { cerceveli } from '../cerceve.ts';
import { baglanti, dugme, h, kimlik } from '../dom.ts';
import { enCokUcret, GEMINI, type GeminiIsi } from '../gemini.ts';
import { SOHBETLER } from '../ice-al/sohbet.ts';
import { duyuru } from './ortak.ts';

/** Kopyalanacak metin ve resmî sohbet adresleri. */
export function sohbetKutusu(istem: string): HTMLElement {
  const bilgi = duyuru(), id = kimlik('istem'), g = h('textarea', { id, readonly: true, rows: 4 }); g.value = istem;
  return h('div', { sinif: 'sohbet' }, h('label', { for: id }, 'ChatGPT’ye yapıştıracağın metin'), g, h('div', { sinif: 'sira' }, dugme('Metni kopyala', () => { navigator.clipboard.writeText(g.value).then(() => bilgi.yaz('Kopyalandı. Şimdi ChatGPT’yi aç ve yapıştır.'), () => { g.focus(); g.select(); bilgi.yaz('Tarayıcı kopyalamaya izin vermedi. Metin seçili, Ctrl+C ile kopyala.'); }); }, 'orta'), ...SOHBETLER.map((s) => baglanti(`${s.ad}’yi aç`, s.adres, 'sade', { target: '_blank', rel: 'noopener noreferrer' }))), bilgi.yer);
}
const dolar = (n: number) => `${n.toFixed(3).replace('.', ',')} USD`;
/** Her istekten önce modeli, giden metni ve ücreti gösterir. alindi: sonuç gelince çalışır. */
export function geminiKutusu(is: GeminiIsi, istem: () => string, alindi: (s: string | Blob) => Promise<void> | void): HTMLElement {
  const govde = h('div', {}), bilgi = duyuru(), metinMi = is === 'sahne', model = metinMi ? GEMINI.metin.model : GEMINI.gorsel.model; let dur: AbortController | null = null, hazir = false;
  const ucretNotu = metinMi ? 'Ücretsiz bir anahtarla para ödemezsin ama Google metni ürünlerini geliştirmek için kullanabilir.' : 'Resim çizdirmek ücretsiz değil. Ödeme bilgisi girilmiş bir Google hesabı gerekir.';
  const anahtarEkrani = () => { const id = kimlik('anahtar'), g = h('input', { id, type: 'password', autocomplete: 'off', spellcheck: 'false', maxlength: 200 }), koy = () => { const v = g.value; g.value = ''; api.anahtar(v).then((y) => { hazir = y.gemini; bilgi.yaz(null); ciz(); }, bilgi.hata); }; g.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); koy(); } });
    return [h('div', { sinif: 'alan' }, h('label', { for: id }, 'Gemini API anahtarın'), cerceveli(h('div', { sinif: 'kutu' }, g), 2.5), h('p', { sinif: 'not' }, 'Anahtarın dosyaya yazılmaz, program kapanınca silinir. ChatGPT veya Gemini aboneliğin bu ücreti karşılamaz.')), h('div', { sinif: 'sira' }, dugme('Anahtarı kullan', koy, 'orta'), baglanti('Google’dan anahtar al', GEMINI.anahtarSayfasi, 'sade', { target: '_blank', rel: 'noopener noreferrer' }))]; };
  const istekEkrani = () => [dugme(metinMi ? 'Metni Gemini’den iste' : 'Resmi Gemini’den iste', () => { govde.replaceChildren(...onayEkrani(istem())); govde.querySelector('button')?.focus(); }, 'orta'), dugme('Anahtarı unut', () => { api.anahtarSil().then(() => { hazir = false; ciz(); }, bilgi.hata); }, 'sade')];
  const onayEkrani = (metin: string) => [h('div', { sinif: 'uyari' }, h('strong', {}, `Bu istek en çok ${dolar(enCokUcret(is, metin))} tutabilir`), h('p', {}, ucretNotu), h('p', {}, `Model: ${model}. Fiyat ${GEMINI.dogrulandi} tarihinde Google’ın sayfasından alındı.`), h('details', {}, h('summary', {}, 'Google’a gidecek metin'), h('pre', {}, metin)), h('p', {}, 'Ses kaydın ve resimlerin gönderilmez.')), h('div', { sinif: 'sira' }, dugme('Onayla ve gönder', () => void gonder(metin), 'orta'), dugme('Vazgeç', () => ciz(), 'sade'))];
  async function gonder(metin: string) {
    dur = new AbortController(); bilgi.yaz(null); govde.replaceChildren(h('p', { role: 'status' }, metinMi ? 'Gemini yazıyor. En çok 1 dakika sürer.' : 'Gemini çiziyor. En çok 3 dakika sürer.'), dugme('İptal et', () => dur?.abort(), 'sade')); const g = { is, istem: metin, onay: true };
    try { await alindi(metinMi ? await api.geminiMetin(g, dur.signal) : await api.geminiResim(g, dur.signal)); } catch (x) { if (dur.signal.aborted) bilgi.yaz('İstek iptal edildi. Google bu isteği yine de ücretlendirmiş olabilir.'); else bilgi.hata(x); } finally { dur = null; ciz(); }
  }
  const ciz = () => { govde.replaceChildren(...(hazir ? istekEkrani() : anahtarEkrani())); }; const k = h('details', { sinif: 'gemini' }, h('summary', {}, metinMi ? 'Gemini anahtarım var, burada yazsın' : 'Gemini anahtarım var, burada çizsin (ücretli)'), govde, bilgi.yer);
  k.addEventListener('toggle', () => { if (k.open && !dur) api.durum().then((y) => { hazir = y.gemini; if (!dur) ciz(); }, bilgi.hata); }); return k;
}
