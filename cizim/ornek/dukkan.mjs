/** Örnek mekân: küçük çay ocağı. dosyalar/mekan.mjs olarak kopyalanır. Karakterin ayağı y=1344 satırına basar (yüksekliğin %70'i). Orta boş, eşyalar iki kenarda. */
import { bardak, cayBardagi, cuval, demlik, dolgu, duvar, elips, firca, kalem, karo, kasa, kavanoz, koy, koyu, kutu, kutuYolu, lamba, lambri, masa, mekanKagidi, pencere, raf, saat, saksi, sekil, sise, tabure, tahtaZemin, tezgah } from '../cizim/sahne.mjs';
kalem('mekan', { hava: '#f1e2c4', renk: '#5d4234' });
const DUVAR = '#e8d3a8', AHSAP = '#a47048', LAMBRI = '#9db0a4';
/** Tezgâhtaki küçük ocak. */
const ocak = (x, y) => sekil(kutuYolu(x - 82, y - 26, 164, 26, 5), '#6b6460', { ic: dolgu(kutuYolu(x - 84, y - 28, 40, 30), '#4a4240') }) + sekil(kutuYolu(x - 52, y - 36, 104, 11, 3), '#4a4240', { kontur: 4.4, agir: 0 }) + sekil(elips(x + 58, y - 13, 6, 6), '#c4664f', { kontur: 3.6, agir: 0 });

export default mekanKagidi([
  duvar(DUVAR, { tugla: [392, 236], tohum: 12 }),
  // Tavan kirişi, lamba, saat
  sekil(kutuYolu(-40, -40, 1160, 112, 2), AHSAP, { ic: dolgu(kutuYolu(-40, 44, 1160, 40), koyu(AHSAP, 0.34)) }) + firca([[80, 10], [330, 16], [560, 8]], 3.4, { op: 0.5 }) + firca([[640, 28], [820, 22], [1010, 30]], 3.4, { op: 0.5 }),
  lamba(560, 268), koy(saat(), 566, 470, 112),
  lambri(872, 312, LAMBRI),
  tahtaZemin(1180, '#c79a6c'),
  // Pencereden yere vuran ışık
  dolgu([[300, 1250, 1], [640, 1250, 1], [520, 1500, 1], [90, 1500, 1]], '#f3d9a4', 0.4),
  // Sağ: pencere, önünde küçük masa
  koy(pencere({ en: 300, boy: 470 }), 904, 836), koy(sise({ renk: '#7d8f86', etiket: '' }), 812, 804, 96), koy(saksi(), 990, 804, 104),
  koy(tabure(), 770, 1246, 118), koy(masa(), 928, 1262, 206), koy(cayBardagi(), 896, 1074, 66), koy(cayBardagi({ dolu: false }), 968, 1070, 60), koy(tabure(), 1064, 1286, 126),
  // Sol: raflar ve çay ocağı
  karo(-20, 756, 322, 200, 46, '#c9d6cc'),
  raf(-30, 470, 316, [[kutu({ en: 104, renk: '#8f5a3f', bezek: 'kuşak' }), 34, 112], [kutu({ en: 90, renk: '#5f7f8a' }), 124, 90], [sise(), 196, 142], [sise({ renk: '#8a8a5c' }), 240, 118]], AHSAP),
  raf(-30, 684, 316, [[kavanoz(), 30, 104], [kavanoz({ icinde: '#c8973f', kapak: '#6f8b94', tohum: 4 }), 108, 104], [kavanoz({ icinde: '#a34b34', kapak: '#c79a4a', doluluk: 0.45, tohum: 7 }), 184, 92], [bardak(), 240, 56], [bardak(), 264, 56]], AHSAP),
  koy(tezgah({ en: 350, renk: AHSAP }), 118, 1236, 282), ocak(82, 955), koy(demlik(), 82, 920, 176), koy(cayBardagi(), 196, 956, 74), koy(cayBardagi({ dolu: false }), 252, 957, 74),
  // Ön köşeler
  koy(cuval(), 1012, 1830, 262), koy(kasa({ en: 300 }), 70, 1846, 196), koy(kutu({ en: 130, renk: '#8f5a3f', bezek: 'kuşak' }), 40, 1652, 108),
]);
