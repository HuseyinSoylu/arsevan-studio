/** Tarayıcının kendi iletişim penceresi: odak içeride kalır, Esc kapatır. */
import { dugme, h, kimlik } from '../dom.ts';
export function pencere(baslik: string, kur: (kapat: () => void) => Node[], kapaninca?: () => void): void {
  const id = kimlik('pencere'), p = h('dialog', { 'aria-labelledby': id }), kapat = () => p.close(); p.append(h('header', {}, h('h2', { id }, baslik), dugme('Kapat', kapat, 'sade')), ...kur(kapat)); p.addEventListener('close', () => { kapaninca?.(); p.remove(); }); document.body.append(p); p.showModal();
}
