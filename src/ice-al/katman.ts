/** Kullanıcının PNG katmanlarını sözleşmedeki parçalara eşler ve motorun okuyacağı manifest'i kurar. */
import { AYAK, type Katman, PARCALAR, type ParcaAdi, PARCA_SIRASI } from '../ortak.ts';

const UST: Record<ParcaAdi, ParcaAdi | null> = { body: null, head: 'body', upperArmR: 'body', upperArmL: 'body', forearmR: 'upperArmR', forearmL: 'upperArmL', mouth: 'head', browR: 'head', browL: 'head' };
/** Dosya adından parçayı tahmin eder; emin değilse boş döner ve seçimi kullanıcıya bırakır. */
export function parcaTahmin(dosyaAdi: string): ParcaAdi | '' {
  const ad = dosyaAdi.replace(/\.[^.]+$/, ''), tam = PARCA_SIRASI.find((p) => p.toLowerCase() === ad.trim().toLowerCase()); if (tam) return tam;
  const k = ` ${ad.replace(/([a-z])([A-Z])/g, '$1 $2').toLocaleLowerCase('tr').replace(/[_\-.\d]+/g, ' ')} `, var_ = (...l: string[]) => l.some((x) => k.includes(x)), sag = var_('sağ', 'sag', 'right', ' r '), sol = var_('sol', 'left', ' l ');
  if (var_('ağız', 'ağiz', 'agiz', 'agız', 'mouth')) return 'mouth'; if (var_('kaş', ' kas', 'brow')) return sag ? 'browR' : sol ? 'browL' : ''; if (var_('ön kol', 'on kol', 'forearm', ' el ', 'hand')) return sag ? 'forearmR' : sol ? 'forearmL' : '';
  if (var_('kol', 'arm')) return sag ? 'upperArmR' : sol ? 'upperArmL' : ''; if (var_('kafa', 'baş ', ' bas ', 'head')) return 'head'; if (var_('gövde', 'govde', 'body')) return 'body'; return '';
}
/** Çizimde olmayan parçalar. gerekli: bunlar olmadan karakter eklemli sayılmaz. */
export function eksikParcalar(var_: readonly string[]): { gerekli: ParcaAdi[]; istege: ParcaAdi[] } { const e = PARCA_SIRASI.filter((p) => !var_.includes(p)); return { gerekli: e.filter((p) => PARCALAR[p].gerek), istege: e.filter((p) => !PARCALAR[p].gerek) }; }
/** Eklem yerinin ilk tahmini: parçanın dolu bölgesine göre. kutu değerleri resim ölçüsüne oranla 0-1. */
export function eklemTahmin(p: ParcaAdi, k: { x: number; y: number; en: number; boy: number }): { x: number; y: number } {
  const orta = k.x + k.en / 2; if (p === 'body' || p === 'head') return { x: orta, y: k.y + k.boy * (p === 'body' ? 1 : 0.95) }; if (p === 'mouth') return { x: orta, y: k.y + k.boy * 0.1 }; if (p.startsWith('brow')) return { x: orta, y: k.y + k.boy / 2 }; return { x: orta, y: k.y + k.boy * 0.12 };
}
/** Kullanıcının çizmediği parçanın yerine geçen saydam resim. */
export const BOS_PARCA = 'bos.png';
/** Bütün katmanlar aynı tuvalden çıktığı için eklemin resimdeki yeri ile üst parçadaki yeri aynıdır. Resimler 1000x1000 alana sığdırılmış verilir. Motor dokuz parçayı da ister; çizilmeyenler saydam konur. */
export function manifestKur(l: Katman[]) {
  const var_ = new Map(l.map((k) => [k.parca, k])), nokta = (k: Katman): [number, number] => { const z = 1000 / Math.max(k.en, k.boy); return [Math.round((1000 - k.en * z) / 2 + k.x * k.en * z), Math.round(1000 - k.boy * z + k.y * k.boy * z)]; };
  return { version: 1, parts: PARCA_SIRASI.map((p) => { const k = var_.get(p); const n: [number, number] = k ? nokta(k) : [0, 0]; return { id: p, parent: UST[p], src: k?.dosya ?? BOS_PARCA, pivot: n, position: p === 'body' ? [n[0], n[1] - (1000 - AYAK)] as [number, number] : n }; }) };
}
