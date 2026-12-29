/** Şevket: orta yaşlı, gri tekir memur kedi. Uzun ve ince. Krem gömleğinin kolları kıvrık, kravatı gevşek. Sabırlı ve yorgun. */
import { cizgi } from '../../cizim/ortak.mjs';

export const ad = 'Şevket';
export const stil = 'murekkep';

export const renk = {
  ten: '#9c9086',        // tüyün rengi
  tenA: '#b9ada1',       // göz kapağı ve burun sırtı
  goz: '#d3a024',        // göz bebeğinin çevresi
  gozAki: '#efcf57',
  tirnak: '#d9cbb8',
};

export const oran = { omuz: 1, bel: 1, bacak: 1, bacakEn: 1 };

export const bas = {
  tip: 'kisa-burun',
  yanak: 'tuylu',
  burun: 'ucgen',
  burunRenk: '#d58d82',
  agizCevre: '#ecdfc8',
  biyik: 'kedi',
  desen: 'cizgili',      // tekir çizgileri
  desenRenk: '#4b423c',
};

export const goz = { kapak: 0.36, iris: 1 };                 // yarı kapalı, yorgun
export const kas = { tip: 'normal', renk: '#2f2824' };
export const agiz = { durus: -1 };                           // asık
export const kulak = { tip: 'sivri', ic: '#cf8a7d' };

export const govde = { tip: 'gomlek', renk: '#ecd8b2', cep: true };
export const kol = { tip: 'kivrik' };
export const bacak = { tip: 'pantolon', renk: '#434a6b', utu: true };
export const ayak = { tip: 'kundura', renk: '#51463f' };
export const aksesuar = [{ tip: 'kravat', renk: '#3b4468' }];

/** Hazır parçaların üstüne kendi çizdiklerin. Burada kolun tekir çizgileri var. */
const TEKIR = '#4b423c';
export const ek = {
  kolTen: [
    cizgi([[-40, 336], [-22, 344], [-2, 340]], 7, TEKIR),
    cizgi([[-38, 366], [-20, 374], [0, 370]], 7, TEKIR),
    cizgi([[36, 350], [22, 358], [10, 356]], 7, TEKIR),
    cizgi([[34, 384], [20, 391], [8, 388]], 7, TEKIR),
    cizgi([[-32, 396], [-16, 402], [-2, 399]], 6, TEKIR),
  ],
  boyun: [
    cizgi([[134, 330], [152, 340], [172, 338]], 7, TEKIR),
    cizgi([[132, 356], [150, 366], [168, 364]], 7, TEKIR),
  ],
  // Gömlekten sarkan göbek kıvrımı
  govde: [cizgi([[214, 520], [218, 548], [212, 576]], 3.4)],
};
