/** "Konuşmamdan altyazı çıkar": ilk kullanımda parçayı indirir, sonra kaydı bu bilgisayarda yazıya döker. */
import { api } from '../api.ts';
import { dugme, h } from '../dom.ts';
import { ArsHata } from '../hatalar.ts';
import type { Sahne } from '../ortak.ts';
import type { Baglam, Panel } from './ortak.ts';

/** Süren iş, ekran yenilense de yaşar. sor: indirme için kişiden cevap bekleniyor. */
let is: { sahne: Sahne; hal: 'sor' | 'iniyor' | 'yaziyor'; inen: number; toplam: number; dur: AbortController } | null = null;
let haber: () => void = () => undefined;
const MB = (b: number) => Math.round(b / 1e6), bekle = (ms: number) => new Promise((r) => { setTimeout(r, ms); });

export async function yazdir(b: Baglam, s: Sahne, indirsin = false): Promise<void> {
  if (is && is.hal !== 'sor') throw new ArsHata('ARS-707'); b.o.dur(); const { hazir, iniyor, inen, toplam } = await api.yaziDurumu(), bu = (is = { sahne: s, hal: hazir ? 'yaziyor' : iniyor || indirsin ? 'iniyor' : 'sor', inen, toplam, dur: new AbortController() }); b.tazele(); if (bu.hal === 'sor') return; const { signal } = bu.dur;
  try {
    if (bu.hal === 'iniyor') { for (let y = await api.yaziIndir(); !y.hazir; y = await api.yaziDurumu()) { if (y.hata) throw new ArsHata(y.hata); if (signal.aborted || !y.iniyor) return; bu.inen = y.inen; haber(); await bekle(400); } bu.hal = 'yaziyor'; b.tazele(); }
    await b.d.sesDok(s, signal);
  } catch (x) { if (!signal.aborted) throw x; } finally { is = null; if (b.ekran >= 2) b.tazele(); }
}
/** İş sürerken ses veya video ekranının yerine geçer; iş yoksa boş döner. olmadi: hata ses ekranında gösterilir. kendim: kişi kendisi yazacak. */
export function yazdirPaneli(b: Baglam, s: Sahne, olmadi: (x: unknown) => void, kendim: () => void): Panel | null {
  haber = () => undefined; if (is?.sahne !== s) return null; const bu = is, birak = () => { is = null; b.tazele(); };
  if (bu.hal === 'sor') return { baslik: 'Konuşmandan altyazı çıkarayım', govde: [h('p', {}, `Bunun için bir kez ${MB(bu.toplam)} MB inecek. Sonra internet gerekmez.`), h('p', {}, 'Kaydın bu bilgisayardan çıkmaz.'), h('div', { sinif: 'sira' }, dugme('Kendim yazarım', () => { is = null; kendim(); }, 'sade'))], ana: dugme('İndir ve başla', () => { void yazdir(b, s, true).catch(olmadi); }, 'ana'), geri: birak };
  const dur = dugme('Durdur', () => { bu.dur.abort(); if (bu.hal === 'iniyor') void api.yaziDur().catch(() => undefined); }, 'sade kucuk');
  if (bu.hal === 'yaziyor') return { baslik: 'Kaydını yazıya döküyorum', govde: [h('p', { role: 'status' }, 'Kısa kayıtta bir dakikadan az sürer. Yavaş bilgisayarda birkaç dakika olabilir.'), h('progress', { 'aria-label': 'Yazıya dökülüyor' }), h('div', { sinif: 'sira' }, dur)], geri: null };
  const cubuk = h('progress', { max: bu.toplam, value: bu.inen, 'aria-label': 'İnen bölüm' }), yazi = h('p', { role: 'status' }); haber = () => { cubuk.value = bu.inen; yazi.textContent = `${MB(bu.inen)} / ${MB(bu.toplam)} MB indi. Kaydın duruyor.`; }; haber();
  return { baslik: 'İniyor', govde: [yazi, cubuk, h('div', { sinif: 'sira' }, dur)], geri: null };
}
