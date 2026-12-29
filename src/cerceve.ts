/** Düğme, kart ve kutuların çevresine kalınlığı değişen mürekkep çizgisi koyar. Boyut değişince çizgi yeniden çizilir. */
import { dortgen, sekil } from './cizim/murekkep.ts';
const SVG = 'http://www.w3.org/2000/svg'; let no = 0;
const isler = new WeakMap<Element, () => void>(), gozcu = new ResizeObserver((l) => { for (const e of l) isler.get(e.target)?.(); });
/** İçin rengi --dolgu, çizginin rengi --cizgi değişkeninden gelir. */
export function cerceveli<T extends HTMLElement>(e: T, kalin = 3): T {
  const tohum = 3 + (++no % 17), s = document.createElementNS(SVG, 'svg'), dis = document.createElementNS(SVG, 'path'), ic = document.createElementNS(SVG, 'path'); s.setAttribute('class', 'cerceve'); s.setAttribute('aria-hidden', 'true'); dis.setAttribute('class', 'dis'); ic.setAttribute('class', 'ic'); s.append(dis, ic); e.classList.add('cerceveli'); e.prepend(s);
  isler.set(e, () => { const { offsetWidth: en, offsetHeight: boy } = e; if (!en || !boy) return; const y = sekil(dortgen(2, 2, en - 4, boy - 4), kalin, tohum); dis.setAttribute('d', y.dis); ic.setAttribute('d', y.ic); }); gozcu.observe(e); return e;
}
