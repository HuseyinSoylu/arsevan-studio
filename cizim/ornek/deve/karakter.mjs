/** Deve: uzun boyunlu, ince. Kızıl dağınık saç, yarı kapalı bıkkın göz, önü açık lacivert yelek, kahverengi kuşak, bol krem şalvar, bot. */
import { cizgi, sekil } from '../../cizim/ortak.mjs';

export const ad = 'Deve';
export const stil = { tarz: 'murekkep', doku: 1, tuy: 1.25, tarama: 1.3 };

export const renk = {
  ten: '#f8e0b0',
  tenG: '#d8b27a',
  tenA: '#fdeecb',
  tuyC: '#8d6334',        // tüy çizgileri
  goz: '#4a2a1a',
  tirnak: '#f6e3bf',
};

export const oran = { boyunBoy: 1.16, omuz: 0.98, bel: 0.94, etek: 0.92, kol: 0.9, bacakEn: 0.98 };

export const bas = { tip: 'uzun-boyun', sarkma: 0.25 };
export const goz = { kapak: 0.42, boy: 1.08, kirpik: true, torba: true };   // bıkkın, göz altı torbalı
export const kas = { tip: 'gur', renk: '#2a1c16', egim: 0.75 };  // iç ucu yukarıda, mahzun
export const agiz = { durus: 0.45 };
export const kulak = { tip: 'yaprak', ic: '#c79a62' };

/** Saç elle çizildi. Yerler baş çiziminin kendi noktalarıdır: yakın göz (231, 190), alın 110, tepe 62. */
const KIZIL = '#a5502a', KOYU = '#5c2413', ACIK = '#c4703c';
const tel = (l, kalin = 3.6, renk = null) => l.map((p) => cizgi(p, kalin, renk));
export const sac = {
  tip: 'ozel',
  // Ensede kalan kısım: kulağın arkasından boyna iner
  arka: [
    sekil([[150, 96], [118, 130], [102, 166], [94, 196], [78, 216, 1], [98, 216], [95, 246], [82, 274, 1], [106, 266], [108, 292], [98, 320, 1], [124, 300], [130, 322], [126, 348, 1], [147, 318], [158, 342, 1], [167, 300], [178, 268], [180, 200], [176, 130]], KIZIL, {
      golge: [[80, 160], [150, 150], [140, 240], [156, 330], [90, 330]],
      ic: [...tel([[[140, 150], [118, 200], [112, 250]], [[152, 170], [132, 226], [126, 290]], [[164, 190], [146, 246], [144, 312]], [[128, 146], [108, 184], [102, 214]]], 4, KOYU), ...tel([[[158, 160], [142, 206], [134, 250]]], 5, ACIK)],
    }),
  ],
  // Önde yana taranmış, dağılan perçem
  on: [
    cizgi([[196, 34], [236, 20], [276, 44]], 5), cizgi([[262, 40], [290, 52], [300, 78]], 5), cizgi([[118, 78], [108, 62], [118, 46]], 6),
    sekil([[178, 224, 1], [170, 196], [176, 164], [190, 142], [214, 128], [240, 122], [252, 128], [246, 140, 1], [264, 128], [280, 104], [284, 82], [300, 96], [306, 88, 1], [300, 62], [276, 40], [236, 26], [196, 30], [160, 46], [130, 66], [112, 70, 1], [120, 84], [112, 108], [124, 150], [122, 186], [134, 200], [138, 232, 1], [150, 214], [160, 240, 1], [166, 216]], KIZIL, {
      kontur: 6,
      golge: [[100, 90], [140, 90], [146, 150], [150, 260], [110, 260]],
      ic: [
        ...tel([[[268, 60], [214, 52], [160, 76], [132, 120]], [[276, 72], [226, 70], [174, 98], [146, 150]], [[280, 84], [240, 92], [196, 112], [166, 160]], [[272, 96], [236, 108], [204, 122]], [[240, 34], [190, 46], [144, 78]], [[150, 120], [138, 160], [144, 206]], [[172, 140], [156, 180], [158, 222]], [[216, 40], [172, 58], [136, 92]], [[290, 70], [286, 92], [266, 118]], [[184, 150], [172, 176], [174, 204]]], 4, KOYU),
        ...tel([[[252, 50], [204, 56], [162, 86]], [[262, 82], [218, 88], [180, 118]], [[160, 132], [148, 172], [150, 200]]], 6, ACIK),
      ],
    }),
    ...tel([[[258, 128], [276, 110], [288, 86]], [[140, 200], [136, 220], [140, 236]], [[232, 128], [250, 134], [262, 128]]]),
  ],
};

export const govde = { tip: 'yelek', renk: '#3b3568', ic: null };   // ic: null, göğüs açık
export const kol = { tip: 'yok' };                                    // çıplak, tüylü kol
export const bacak = { tip: 'salvar', renk: '#f2e4c4' };
export const ayak = { tip: 'bot', renk: '#74472b', taban: '#4a2c1c' };
export const aksesuar = [{ tip: 'kusak', renk: '#6b4127' }];

export const ek = {
  // Boğazda ve göğsün üstünde sık tüy
  boyun: tel([[[176, 380], [182, 404], [180, 428]], [[232, 372], [236, 400], [228, 430]], [[204, 392], [210, 420], [206, 446]]], 3),
  govde: tel([[[212, 128], [224, 150], [240, 160]], [[262, 124], [252, 146], [242, 160]], [[232, 196], [228, 220], [234, 244]], [[252, 210], [256, 234], [250, 256]]], 3.4),
};
