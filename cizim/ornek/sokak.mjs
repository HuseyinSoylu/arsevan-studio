/** Örnek mekân: yağmurdan sonra serin bir sabah, mahalle sokağı. dosyalar/mekan.mjs olarak kopyalanır. Ayak y=1344 satırına basar. */
import { agac, bina, bulut, cizgi, copKutusu, dikis, dolgu, firca, gok, kalem, kapi, kasa, koy, koyu, mekanKagidi, saksi, sekil, sokakLambasi, tabure, tasZemin, tepe } from '../cizim/sahne.mjs';
kalem('mekan', { hava: '#dde2ea', renk: '#41424f', pus: 0.16 });
/** İki bina arasına gerilmiş çamaşır ipi. */
const ip = (l, y) => cizgi([[300, y], [560, y + 40], [800, y - 6]], 3.4) + l.map(([x, renk, tur]) => { const Y = y + 40 - ((x - 555) / 255) ** 2 * 42, p = tur === 'gomlek' ? [[x - 40, Y, 1], [x + 40, Y, 1], [x + 58, Y + 40, 1], [x + 38, Y + 48, 1], [x + 34, Y + 30], [x + 32, Y + 104, 1], [x - 32, Y + 102, 1], [x - 34, Y + 30], [x - 40, Y + 48, 1], [x - 58, Y + 38, 1]] : tur === 'corap' ? [[x - 10, Y, 1], [x + 10, Y, 1], [x + 11, Y + 40], [x + 26, Y + 54], [x + 18, Y + 64], [x - 8, Y + 58], [x - 11, Y + 36]] : [[x - 44, Y, 1], [x + 44, Y, 1], [x + 40, Y + 92, 1], [x, Y + 98], [x - 41, Y + 90, 1]]; return sekil(p, renk, { kontur: 5, ic: dolgu([[x - 70, Y - 6], [x - 16, Y - 6], [x - 20, Y + 120], [x - 70, Y + 120]], koyu(renk, 0.26)) + (tur ? '' : dikis([[x - 50, Y + 74], [x + 50, Y + 76]], '#ffffff')) }); }).join('');

export default mekanKagidi([
  gok([[0, '#a9bfd6'], [300, '#c3d1de'], [560, '#dfdcd9'], [780, '#f3dcc4']]), koy(bulut({ en: 460, kabarik: 6, tohum: 11, renk: '#eceff2' }), 560, 250, 84, { uzak: 0.3 }), koy(bulut({ en: 360, tohum: 4, renk: '#f3ece4' }), 520, 640, 50, { uzak: 0.5 }),
  // Sokağın ucu
  koy(bina({ en: 260, boy: 620, renk: '#b7a6ae', kat: 4, sutun: 2, tohum: 6 }), 420, 1150, 400, { uzak: 0.75 }), koy(bina({ en: 300, boy: 700, renk: '#c4ab98', kat: 5, sutun: 3, tohum: 8 }), 598, 1150, 330, { uzak: 0.8 }), koy(bina({ en: 280, boy: 700, renk: '#9fb0ba', kat: 4, sutun: 2, tohum: 3 }), 736, 1150, 470, { uzak: 0.6 }),
  tepe([[-40, 1140], [540, 1134], [1120, 1140]], '#aab0b8', { tarama: 0 }), koy(agac({ tohum: 5, yaprak: '#8fa27c' }), 500, 1158, 200, { uzak: 0.45 }), koy(agac({ tohum: 2, yaprak: '#8a9f76' }), 690, 1176, 300, { uzak: 0.25 }),
  // İki yandaki binalar
  koy(bina({ en: 400, boy: 1180, renk: '#8ba0b3', kat: 4, sutun: 2, dukkan: '#c9614f', tohum: 2 }), 118, 1196),
  koy(bina({ en: 380, boy: 1060, renk: '#cf9884', kat: 3, sutun: 2, alt: 300, tohum: 12 }), 978, 1196), koy(kapi({ en: 150, boy: 300, renk: '#4f7f80' }), 906, 1198, 262),
  ip([[388, '#e8dcc0', 'gomlek'], [492, '#c9614f', ''], [580, '#7f9bb0', 'gomlek'], [664, '#dba545', 'corap'], [700, '#dba545', 'corap']], 252),
  tasZemin(1190, '#b4b3b6'),
  koy(sokakLambasi(), 806, 1244, 820), koy(copKutusu(), 268, 1262, 128), koy(tabure({ renk: '#7a5a48' }), 60, 1272, 118), koy(saksi({ cicek: '#dba545' }), 1022, 1246, 124),
  // Yağmurdan kalan su birikintisi ve ön köşeler
  sekil([[610, 1716], [700, 1676], [860, 1684], [960, 1712], [930, 1758], [770, 1776], [650, 1758]], '#a9bfd2', { kontur: 4, agir: 0, ic: dolgu([[720, 1670], [800, 1670], [740, 1790], [660, 1790]], '#ffffff', 0.35) + firca([[820, 1720], [870, 1728], [920, 1718]], 4, { op: 0.6 }) }),
  koy(kasa({ en: 280, renk: '#a88a6a' }), 60, 1850, 186), koy(saksi({ cicek: '#c9614f' }), 70, 1668, 176),
]);
