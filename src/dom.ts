/** Küçük öğe kurucu. Metin hep yazı olarak eklenir; HTML olarak yorumlanmaz. */
import { cerceveli } from './cerceve.ts';
type Cocuk = Node | string | null | undefined | false; type Ozellik = Record<string, unknown>;
export function h<K extends keyof HTMLElementTagNameMap>(ad: K, o: Ozellik = {}, ...c: Cocuk[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(ad); for (const [k, v] of Object.entries(o)) { if (v === undefined || v === false || v === null) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener); else if (k === 'sinif') e.className = String(v); else if (k === 'deger') (e as unknown as HTMLInputElement).value = String(v); else if (v === true) e.setAttribute(k, ''); else e.setAttribute(k, String(v)); }
  for (const x of c) if (x) e.append(x); return e;
}
let no = 0; export const kimlik = (ad: string) => `${ad}-${++no}`;
/** sinif: ana (ekranın tek ana düğmesi), orta (çerçeveli) veya sade (altı çizili yazı). */
const susle = <T extends HTMLElement>(e: T, sinif: string): T => (/\b(ana|orta)\b/.test(sinif) ? cerceveli(e, sinif.includes('ana') ? 4 : 3) : e);
export const dugme = (yazi: string, tikla: (e: MouseEvent) => void, sinif = '', o: Ozellik = {}) => susle(h('button', { type: 'button', sinif: `dugme ${sinif}`, onclick: tikla, ...o }, yazi), sinif);
export const baglanti = (yazi: string, adres: string, sinif = '', o: Ozellik = {}) => susle(h('a', { sinif: `dugme ${sinif}`, href: adres, ...o }, yazi), sinif);
export function alan(ad: string, o: { deger: string; degisti: (v: string) => void; satir?: number; ornek?: string; enCok: number; not?: string }): HTMLElement {
  const id = kimlik('alan'), notId = o.not ? `${id}-not` : undefined, g = h(o.satir ? 'textarea' : 'input', { id, rows: o.satir, placeholder: o.ornek, 'aria-describedby': notId, autocomplete: 'off', oninput: () => { const fazla = g.value.length - o.enCok; if (fazla > 0) g.value = g.value.slice(0, o.enCok); sigmadi.textContent = fazla > 0 ? `Buraya en çok ${o.enCok} harf sığıyor. Sondaki ${fazla} harf alınmadı.` : ''; o.degisti(g.value); } }) as HTMLInputElement | HTMLTextAreaElement, sigmadi = h('p', { sinif: 'uyari', role: 'status' }); g.value = o.deger;
  return h('div', { sinif: `alan${o.satir ? '' : ' yan'}` }, h('label', { for: id }, ad), cerceveli(h('div', { sinif: 'kutu' }, g), 2.5), sigmadi, o.not && h('p', { id: notId, sinif: 'not' }, o.not));
}
/** Klavyede ok tuşlarıyla gezilen tek seçimlik grup. */
export function secim<T extends string>(ad: string, tablo: Record<T, string>, secili: T, degisti: (v: T) => void): HTMLElement {
  const grup = kimlik('secim'); return h('fieldset', { sinif: 'secim' }, h('legend', {}, ad), ...(Object.entries(tablo) as [T, string][]).map(([k, y]) => cerceveli(h('label', {}, h('input', { type: 'radio', name: grup, value: k, checked: k === secili, onchange: () => degisti(k) }), h('span', {}, y)), 2.5)));
}
export interface Kart<T extends string> { deger: T; ad: string; resim: Node }
/** Resimli kartlar. once ve sonra: seçim olmayan kartlar; kişinin kendi karakterleri veya kendi dosyasını koyma yolu gibi. */
export function kartlar<T extends string>(ad: string, l: Kart<T>[], secili: T | null, degisti: (v: T) => void, sonra: HTMLElement[], once: HTMLElement[] = []): HTMLElement {
  const grup = kimlik('kart'); return h('fieldset', { sinif: 'kartlar' }, h('legend', { sinif: 'gizli' }, ad), ...once.map(cerceveli), ...l.map((k) => cerceveli(h('label', { sinif: 'kart' }, h('input', { type: 'radio', name: grup, value: k.deger, checked: k.deger === secili, onchange: () => degisti(k.deger) }), k.resim, h('span', {}, k.ad)))), ...sonra.map(cerceveli));
}
export function dosyaSec(yazi: string, tur: string, secildi: (l: File[]) => void, sinif = '', cok = false): HTMLElement { return susle(h('label', { sinif: `dugme ${sinif}` }, dosyaGirdisi(tur, secildi, cok), yazi), sinif); }
export function dosyaGirdisi(tur: string, secildi: (l: File[]) => void, cok = false): HTMLInputElement { const g = h('input', { type: 'file', accept: tur, multiple: cok, sinif: 'gizli', onchange: () => { const l = [...(g.files ?? [])]; g.value = ''; if (l.length) secildi(l); } }); return g; }
export const katli = (ad: string, ...c: Cocuk[]) => h('details', {}, h('summary', {}, ad), h('div', { sinif: 'kat' }, ...c));
export const RESIM = '.png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp', SES = 'audio/*,.m4a,.mp3,.ogg,.wav';
/** Büyük ekranın geniş düzende sağda, dar düzende yukarıda durduğunu söyler. */
export const taraf = (genis: string, dar: string) => h('span', {}, h('span', { sinif: 'genisSoz' }, genis), h('span', { sinif: 'darSoz' }, dar));
