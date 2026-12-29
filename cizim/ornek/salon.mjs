/** Örnek mekân: akşam, abajur ışığında ev salonu. dosyalar/mekan.mjs olarak kopyalanır. Ayak y=1344 satırına basar. Resim zaten akşam ışığındadır, kurguda "gun" yazma. */
import { abajur, cayBardagi, cerceve, dolgu, duvar, duvarKagidi, elips, hali, kalem, koltuk, koseli, koy, koyu, kutuYolu, mekanKagidi, pencere, saksi, sekil, supurgelik, tahtaZemin, televizyon, tezgah } from '../cizim/sahne.mjs';
kalem('mekan', { hava: '#e6c4a6', renk: '#4a3038', pus: 0.12 });
const DUVAR = '#a88696', PERDE = '#c08a4e';
/** Gece penceresi: koyu gök, ışığı yanan evler. */
const gece = [[-150, 120, 210, '#59607f'], [-60, 96, 270, '#4d5474'], [30, 110, 180, '#5f6585'], [120, 90, 240, '#525978']].map(([x, w, b, r], j) => sekil(koseli([[x, 0], [x, -b], [x + w, -b], [x + w, 0]]), r, { kontur: 3.4, agir: 0 }) + [0, 1, 2, 3].map((i) => dolgu(kutuYolu(x + 16 + (i % 2) * 34, -b + 24 + (i > 1 ? 46 : 0), 18, 24), (i + j) % 3 ? '#f2cf86' : '#6c7393')).join('')).join('');
/** Pencerenin yanındaki uzun perde. */
const perde = (x, y0, y1, w, ters) => sekil([[x - w / 2, y0, 1], [x + w / 2, y0, 1], [x + w / 2 + (ters ? 4 : 16), (y0 + y1) / 2], [x + w / 2 + (ters ? -2 : 8), y1, 1], [x, y1 + 8], [x - w / 2 - (ters ? 8 : -2), y1, 1], [x - w / 2 - (ters ? 16 : 4), (y0 + y1) / 2]], PERDE, { ic: [-0.3, 0.02, 0.3].map((k) => dolgu([[x + w * k, y0], [x + w * (k + 0.12), y0], [x + w * (k + 0.16), y1 + 10], [x + w * (k - 0.02), y1 + 10]], koyu(PERDE, 0.3))).join('') });

export default mekanKagidi([
  duvar(DUVAR, { catlak: 0, leke: 0 }), duvarKagidi(70, 1090, koyu(DUVAR, 0.22)),
  // Abajurun ışığı: düz iki halka
  dolgu(elips(40, 700, 470, 430), '#f0bf83', 0.2), dolgu(elips(40, 690, 290, 270), '#f7d596', 0.26),
  sekil(kutuYolu(-40, -40, 1160, 100, 2), '#d9bca4', { ic: dolgu(kutuYolu(-40, 36, 1160, 30), koyu('#d9bca4', 0.3)) }),
  supurgelik(1180, '#7a5148'), tahtaZemin(1180, '#9b6a4a', { adim: 76, tohum: 9 }), dolgu(elips(60, 1330, 460, 120), '#f3c98a', 0.22),
  hali(560, 1430, 860, 330, '#96504c', '#b87a63', false),
  // Sağ: gece penceresi ve televizyon
  koy(pencere({ en: 280, boy: 470, renk: '#8a5a48', perde: '', cam: '#3f4a6e', disari: gece }), 896, 830), sekil(kutuYolu(700, 322, 400, 14, 7), '#6e4a35', { kontur: 5 }), perde(748, 334, 900, 92, false), perde(1050, 334, 900, 92, true),
  koy(tezgah({ en: 380, renk: '#8a5a42', ust: '#a8714f' }), 930, 1240, 190), koy(televizyon(), 884, 1052, 214), koy(cayBardagi(), 1052, 1052, 60),
  // Sol: çerçeveler, kanepe, abajur. Abajur kenarda durur, "sol" yerindeki karakterin arkasına gelmez
  koy(cerceve({ en: 190, gok: '#d9c39a', tepeler: '#7f8f86' }), 130, 400, 170), koy(cerceve({ en: 140 }), 330, 380, 150),
  koy(abajur({ renk: '#f0c878' }), 44, 1232, 640), koy(koltuk({ en: 430, renk: '#4f7f80' }), 20, 1262, 330), koy(saksi({ cicek: '', renk: '#4f7f80' }), 1016, 1850, 330),
]);
