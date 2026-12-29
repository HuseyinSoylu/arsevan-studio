/** Örnek mekân: çöl. dosyalar/mekan.mjs olarak kopyalanır. Karakterin ayağı y=1344 satırına basar (yüksekliğin %70'i). */
import { ayakIzi, bulut, cali, dolgu, firca, gok, kalem, kayaMasa, koy, kumDalgasi, mekanKagidi, palmiye, tas, teker, tepe } from '../cizim/sahne.mjs';
kalem('mekan', { hava: '#f3dcb0', renk: '#6d4630' });

export default mekanKagidi([
  gok([[0, '#9ccbd2'], [330, '#b6d8d4'], [600, '#d2e2cd'], [810, '#ebe0bd'], [960, '#f4d9a8']]),
  koy(bulut({ en: 400, kabarik: 6, tohum: 3 }), 214, 322, 92, { uzak: 0.3 }),
  koy(bulut({ en: 520, kabarik: 7, tohum: 8 }), 880, 556, 100, { uzak: 0.3 }),
  koy(bulut({ en: 420, kabarik: 6, tohum: 5 }), 452, 716, 52, { uzak: 0.5 }),
  koy(bulut({ en: 430, tohum: 9 }), 40, 640, 44, { uzak: 0.55 }),
  // Ufuktaki kayalar
  koy(kayaMasa({ en: 420, tohum: 5 }), 610, 1066, 120, { uzak: 0.85 }),
  koy(kayaMasa({ en: 300, tohum: 2 }), 900, 1070, 262, { uzak: 0.62 }),
  koy(kayaMasa({ en: 200, tohum: 7 }), 1052, 1074, 176, { uzak: 0.5 }),
  // Uzaktan yakına kum tepeleri
  tepe([[-40, 1000], [90, 972], [240, 1010], [420, 1046], [620, 1040], [800, 1062], [960, 1046], [1120, 1058]], '#efcf96', { tarama: 0 }),
  tepe([[-40, 930], [70, 872], [196, 822, 1], [330, 880], [470, 968], [640, 1052], [860, 1100], [1120, 1112]], '#ecc381', { bel: [[196, 822], [214, 884], [190, 950], [250, 1030], [330, 1090], [360, 1180]], tohum: 5 }),
  koy(palmiye({ egim: -22, tohum: 3 }), 836, 1122, 128, { uzak: 0.4 }), koy(palmiye({ egim: 30 }), 884, 1128, 168, { uzak: 0.35 }), koy(cali({ tohum: 4 }), 936, 1128, 34, { uzak: 0.35 }),
  tepe([[-40, 1168], [160, 1150], [380, 1158], [560, 1130], [720, 1104], [880, 1112], [1010, 1066], [1120, 1040]], '#e6b974', { bel: [[380, 1158], [330, 1176], [352, 1200], [300, 1230]], tohum: 9, tarama: 12 }), firca([[1010, 1066], [968, 1100], [986, 1138], [936, 1176], [916, 1214]], 4.6, { bas: 0.9 }), dolgu([[1010, 1068], [968, 1100], [986, 1138], [936, 1176], [916, 1216], [820, 1212], [836, 1170], [900, 1120]], '#cf9153', 0.75), kumDalgasi([420, 1140, 860, 1200], 12, { op: 0.4, yakin: 0.6, tohum: 31 }),
  ayakIzi([[700, 1112], [640, 1136], [662, 1160], [610, 1190]], 13, { bas: 0.22, son: 0.42 }),
  // Karakterin bastığı düzlük: boş ve sakin
  tepe([[-40, 1206], [140, 1196], [330, 1212], [560, 1204], [800, 1216], [960, 1204], [1120, 1212]], '#edc587', { tarama: 0 }),
  kumDalgasi([0, 1228, 1080, 1300], 26, { op: 0.32, tohum: 6, yakin: 0.8 }),
  koy(teker(), 92, 1276, 150, { don: -14 }), dolgu([[-30, 1262], [40, 1246], [96, 1254], [170, 1250], [230, 1270], [150, 1300], [-30, 1310]], '#edc587'), firca([[-30, 1262], [40, 1247], [96, 1254], [168, 1251]], 5, { bas: 0.6 }), koy(cali({ tohum: 2 }), 178, 1272, 62), koy(tas({ tohum: 3 }), 1010, 1262, 44), koy(tas({ tohum: 6 }), 956, 1266, 24),
  kumDalgasi([-60, 1390, 1120, 1540], 20, { op: 0.34, tohum: 11 }),
  // Ön plan: yakın sırt, iz, ot ve taş yalnız köşelerde
  tepe([[-40, 1590], [150, 1560], [360, 1592], [560, 1640], [760, 1636], [940, 1588], [1120, 1566]], '#e4b26c', { bel: [[360, 1592], [330, 1660], [400, 1740], [370, 1840], [420, 1960]], tohum: 14, tarama: 30 }),
  kumDalgasi([440, 1680, 1120, 1910], 26, { op: 0.42, tohum: 21, yakin: 1.3 }),
  ayakIzi([[1010, 1590], [930, 1680], [960, 1790], [860, 1930]], 9, { bas: 0.9, son: 1.7 }),
  koy(cali({ tohum: 7, sayi: 21 }), 92, 1800, 190), koy(tas({ tohum: 2 }), 206, 1822, 66), koy(tas({ tohum: 9 }), 28, 1846, 88), koy(tas({ tohum: 4 }), 1040, 1716, 60),
]);
