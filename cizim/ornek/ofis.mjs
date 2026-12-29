/** Örnek mekân: gündüz, beyaz ışıklı ofis. dosyalar/mekan.mjs olarak kopyalanır. Ayak y=1344 satırına basar. */
import { bardak, bilgisayar, calismaMasasi, copKutusu, dolgu, dosyaDolabi, duvar, halifleks, kagitlar, kalem, koy, kutu, mekanKagidi, ofisKoltugu, ofisPenceresi, ofisTavani, saat, saksi, sebil, supurgelik, yaziTahtasi } from '../cizim/sahne.mjs';
kalem('mekan', { hava: '#eaefe9', renk: '#434853', pus: 0.16 });

export default mekanKagidi([
  duvar('#cfdad3', { catlak: 0, leke: 0 }), ofisTavani(190), supurgelik(1180, '#93a09c'), halifleks(1180, '#8090a8'),
  dolgu([[470, 1240, 1], [800, 1240, 1], [640, 1520, 1], [240, 1520, 1]], '#c3d0da', 0.4),
  koy(saat({ renk: '#596273', saat: 285, dakika: 190 }), 520, 404, 104),
  // Sağ: pencere, dolap, sebil
  koy(ofisPenceresi({ en: 370, boy: 540 }), 890, 856), koy(sebil(), 760, 1240, 390), koy(dosyaDolabi(), 976, 1250, 268), koy(saksi({ cicek: '', yaprak: '#6f9272', renk: '#d9a23f' }), 950, 983, 150), koy(kagitlar({ n: 5 }), 1040, 983, 44),
  // Sol: yazı tahtası ve çalışma masası
  koy(yaziTahtasi({ en: 350 }), 150, 700, 270),
  koy(calismaMasasi({ en: 430 }), 100, 1244, 252), koy(bilgisayar(), 56, 994, 200), koy(kagitlar({ n: 7 }), 212, 994, 60), koy(bardak({ renk: '#c4574a', sap: true }), 276, 994, 56), koy(ofisKoltugu(), 92, 1306, 316), koy(copKutusu({ renk: '#6d7787' }), 336, 1262, 92),
  // Ön köşeler
  koy(kutu({ en: 230, renk: '#b98f63', bezek: '' }), 1010, 1838, 190), koy(kagitlar({ n: 9 }), 1000, 1652, 84),
]);
