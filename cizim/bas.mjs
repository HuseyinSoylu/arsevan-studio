/** Baş: beş hazır biçim. Her baş hazır ölçüde, sağa dörtte üç dönük çizilir; boy ve boyun oranı sonradan verilir. */
import { elips, kaydir, koyu, ornekle } from './cizgi.mjs';
import { BIYIKLAR, boynuzCiz, burunBoynuzu, camlar, don, gozluk, kulakCiz, kumas, sakalCiz, SACLAR, SAPKALAR } from './sac.mjs';
import { agiz, dinlenen, goz, kaslar, torba, YUZLER } from './yuz.mjs';

/** Biçimlerin yer bilgisi. kasKay: uzak kaş başın dışına taşmasın diye kayar. boyunAlt: boynun gövdeye oturduğu nokta. boyun: orada boynun iki kenarı. cene: çenenin altı. kafa: saç ve şapkanın oturduğu kutu. */
export const TIPLER = {
  'insan': { boyunAlt: [188, 404], boyun: [140, 235], cene: 352, kafa: { x0: 120, x1: 284, ust: 78, alin: 190 }, goz: [{ x: 188, y: 216, rx: 28, ry: 18 }, { x: 257, y: 213, rx: 19, ry: 16.5, uzak: true }], kas: 20, kulak: { insan: [[132, 236], null], yan: [[132, 200], [282, 186]] }, boynuz: [[156, 96], [236, 86]] },
  'kisa-burun': { boyunAlt: [190, 364], boyun: [131, 250], cene: 312, kafa: { x0: 62, x1: 296, ust: 84, alin: 146 }, goz: [{ x: 137, y: 184, rx: 35, ry: 24 }, { x: 247, y: 180, rx: 24, ry: 22, uzak: true }], kas: 24, kulak: { dik: [[114, 128], [262, 128]], sarkik: [[60, 124], [286, 124]], yan: [[82, 142], [284, 138]] }, boynuz: [[142, 98], [238, 94]] },
  'uzun-burun': { boyunAlt: [197, 466], boyun: [100, 294], cene: 430, kafa: { x0: 142, x1: 318, ust: 76, alin: 128 }, goz: [{ x: 226, y: 188, rx: 34, ry: 28 }, { x: 312, y: 170, rx: 17, ry: 24, uzak: true }], kas: 33, kasKay: [-20, 9], kulak: { dik: [[160, 104], [282, 92]], sarkik: [[130, 120], [290, 98]], yan: [[158, 140], [292, 112]] }, boynuz: [[186, 88], [266, 80]] },
  'uzun-boyun': { boyunAlt: [206, 440], boyun: [146, 266], cene: 372, kafa: { x0: 138, x1: 338, ust: 62, alin: 140 }, goz: [{ x: 231, y: 190, rx: 29, ry: 22 }, { x: 320, y: 184, rx: 14, ry: 19, uzak: true }], kas: 27, kasKay: [-5, 2], kulak: { dik: [[122, 160], [312, 118]], sarkik: [[150, 120], [318, 108]], yan: [[146, 136], [322, 122]] }, boynuz: [[180, 80], [270, 72]] },
  'gaga': { boyunAlt: [167, 352], boyun: [106, 228], cene: 304, kafa: { x0: 60, x1: 280, ust: 74, alin: 128 }, goz: [{ x: 184, y: 164, rx: 32, ry: 30 }, { x: 259, y: 154, rx: 17, ry: 25, uzak: true }], kas: 25, kasKay: [-19, 14], kulak: { dik: [[112, 104], [236, 98]], sarkik: [[84, 130], [268, 120]], yan: [[76, 142], [262, 124]] }, boynuz: [[134, 88], [214, 82]] },
};
/** Boynun boyu ve eni: çenenin altı uzar, eni ortasından açılır. */
const boyunEsle = (k) => { const { boyunAlt: [, y1], boyun: [a, b], cene } = TIPLER[k.bas.tip], o = (a + b) / 2, { boyun: e, boyunBoy: u } = k.oran, kalin = e > 1 && k.sac?.tip !== 'yele', t = (y) => { const v = Math.max(0, Math.min(1, kalin ? (y - cene + 235) / 175 : (y - cene + 30) / 50)); return kalin ? v * v * (3 - 2 * v) : v; }; return (x, y) => [o + (x - o) * (1 + (e - 1) * t(y)), y <= cene ? y : y > y1 ? y + (y1 - cene) * (u - 1) : cene + (y - cene) * u]; };
/** Boynun gövdeye oturduğu nokta, baş çiziminde; ve oradaki eni. */
export const basBilgi = (k) => { const G = TIPLER[k.bas.tip], [, y] = boyunEsle(k)(0, G.boyunAlt[1]); return { boyunAlt: [G.boyunAlt[0], y], boyunEn: (G.boyun[1] - G.boyun[0]) * k.oran.bas * k.oran.boyun, orta: ((G.boyun[0] + G.boyun[1]) / 2 - G.boyunAlt[0]) * k.oran.bas }; };

/** Saç insan başının ölçüsünden bu başın kutusuna taşınır. */
const sacYeri = (tip) => { const F = TIPLER[tip].kafa; if (tip === 'insan') return (x, y) => [x, y]; const e = (F.x1 - F.x0) / 164, d = Math.min(1.15, Math.max(0.72, e)), a = tip === 'kisa-burun' || tip === 'gaga' ? 0.88 : 0.92; return (x, y) => [F.x0 + (x - 120) * e, F.ust + (y - 78) * (y < 78 ? d : a)]; };
const desen = (T, B, cizgili, benekli) => (B.desen === 'cizgili' ? cizgili.map(([p, w]) => T.firca(p, w, { renk: B.desenRenk, bas: 0.8 })).join('') : B.desen === 'benekli' ? benekli.map(([x, y, r]) => T.dolgu(elips(x, y, r, r * 0.8, 20), B.desenRenk)).join('') : '');
const tuyler = (T, l, renk) => l.map(([x, y]) => T.firca([[x - 11, y - 6], [x, y + 8], [x + 11, y - 6]], 3.4, { renk, bas: 0.4, son: 0.4 })).join('');

// ---------- İnsan ----------
const YUZ = { oval: [0, 0, 0], yuvarlak: [9, -10, 7], koseli: [6, 4, 16], sivri: [-4, 6, -12] };
const I_AGIZ = {
  a: { sol: [198, 298], orta: [229, 297], sag: [254, 296], egri: [1, 1], acik: 31, dil: 1, dis: 8 }, e: { sol: [188, 299], orta: [229, 300], sag: [259, 296], egri: [2, 2], acik: 17, dis: 11 }, o: { orta: [230, 296], yuvarlak: [13, 16] }, f: { sol: [198, 302], orta: [229, 301], sag: [254, 300], egri: [1, 1], acik: 8, dis: 8 }, az: { sol: [195, 303], orta: [229, 301], sag: [255, 300], acik: 7 },
  gulumse: { sol: [184, 291], orta: [229, 304], sag: [262, 288], egri: [9, 7] }, kahkaha: { sol: [181, 285], orta: [229, 295], sag: [264, 283], egri: [7, 6], acik: 37, dil: 1, dis: 11 }, saskin: { orta: [230, 293], yuvarlak: [15, 24] }, kizgin: { sol: [195, 317], orta: [230, 302], sag: [255, 312], egri: [-4, -3] }, uzgun: { sol: [195, 319], orta: [229, 306], sag: [255, 314], egri: [-5, -4] }, utangac: { sol: [199, 302], orta: [229, 307], sag: [254, 299], egri: [5, 4] },
};
const BURUNLAR = { normal: [[[242, 226], [248, 236], [257, 249], [260, 260], [250, 271], [238, 270]], [[222, 260], [224, 271], [236, 273]]], kucuk: [[[244, 232], [248, 243], [255, 253], [252, 264], [240, 266]], [[226, 260], [230, 268], [238, 267]]], buyuk: [[[243, 222], [254, 232], [268, 245], [274, 260], [262, 276], [242, 275]], [[218, 260], [220, 275], [236, 279]]], kemerli: [[[242, 218], [256, 224], [265, 238], [272, 256], [260, 272], [242, 272]], [[220, 258], [222, 272], [236, 276]]] };
const INSAN = {
  agizlar: (A) => ({ kapali: dinlenen([229, 303], [[[194, 312], [255, 308], [-4, -3]], [[192, 303], [257, 300], [3, 3]], [[187, 296], [260, 292], [8, 6]]], A.durus), ...I_AGIZ }),
  cene: { a: 18, e: 9, o: 11, f: 4, az: 4, kahkaha: 20, saskin: 18 },
  boyun: [[146, 250, 1], [147, 320], [142, 372], [136, 408], [156, 434], [188, 454, 1], [224, 432], [238, 406], [232, 372], [230, 320], [232, 250, 1]],
  boyunIc: (T, R, G = T) => T.dolgu([[130, 240], [172, 240], [168, 360], [186, 460], [120, 460]], R.tenG) + G.dolgu([[140, 280], [240, 280], [240, 356], [214, 370], [176, 366], [140, 352]], R.tenG) + (G === T ? T.tara([[176, 366], [204, 372], [234, 360]], 12, { boy: 16 }) : '') + (R.sakalli ? '' : T.firca([[208, 366], [214, 392], [206, 418]], 3)) + T.firca([[162, 372], [160, 396], [170, 420]], 2.6),
  kafa: (B, c) => { const [e, d, k] = YUZ[B.yuz]; return [[196, 74], [242, 82], [272, 106], [284, 146], [285, 182], [279, 206], [288 + e * 0.5, 234], [289 + e * 0.5, 264], [281 + e * 0.6 + k * 0.4, 292 + 0.3 * c], [268 + k * 0.5, 317 + d + 0.7 * c], [250 + k * 0.2, 339 + d + c], [227, 347 + d + c], [200 - k * 0.3, 341 + d + c], [168 - k * 0.7 - e * 0.5, 321 + d * 0.8 + 0.7 * c], [143 - k * 0.6 - e, 292 + 0.25 * c], [130 - e * 0.5, 258], [124, 214], [120, 170], [128, 126], [154, 92]]; },
  ic: (T, R, k, c) => T.dolgu([[104, 120], [150, 116], [146, 220], [158, 286], [196, 334 + c], [210, 372 + c], [130, 372 + c], [104, 260]], R.tenG) + T.tara([[150, 250], [160, 290], [190, 330 + c]], 30, { boy: 18 }) + (k.bas.allik ? T.dolgu(elips(178, 268, 21, 14), k.bas.allik, 0.55) + T.dolgu(elips(276, 260, 12, 13), k.bas.allik, 0.55) : '') + (k.bas.sakal === 'kirli' ? T.tuy([146, 282, 280, 350 + c], 90, 8, { boy: 7, kalin: 2, renk: k.bas.killar, op: 0.6, tohum: 9 }) : ''),
  yuz(T, R, k) {
    const { burun: b, burunRenk: r, cizgiler: y } = k.bas, l = BURUNLAR[b]; let o = '';
    if (y > 1) o += T.firca([[176, 128], [214, 122], [252, 128]], 3) + T.firca([[172, 144], [212, 139], [254, 145]], 3) + T.firca([[154, 206], [144, 202], [138, 194]], 3) + T.firca([[154, 220], [142, 222], [136, 220]], 3);
    if (y) o += T.firca([[214, 272], [198, 284], [188, 302]], 3.4) + T.firca([[264, 272], [272, 282], [273, 296]], 3);
    // Yuvarlak burnun çizgisi üstte açıktır; kapalı halka yüzden ayrı bir top gibi durur
    if (!l) return o + T.dolgu([[230, 270], [248, 276], [266, 268], [260, 279], [246, 283], [234, 279]], R.tenG, 0.75) + T.dolgu(elips(248, 256, 20, 17), r) + T.dolgu([[228, 252], [230, 266], [241, 273], [254, 273], [264, 266], [252, 266], [239, 262]], T.golge(r), 0.85) + T.firca([[231, 246], [227, 257], [234, 269], [248, 274], [262, 269], [269, 257], [264, 245]], 5, { bas: 0.25, son: 0.2 });
    return o + T.dolgu([l[0][0], ...l[0].slice(1), l[1][2], l[1][0], [232, 236]], r) + T.dolgu([l[1][0], [l[0][3][0] - 8, l[0][3][1] - 2], l[0][4], l[1][2]], T.golge(r), 0.8) + T.firca(l[0], 6, { bas: 0.2, son: 0.5 }) + T.firca(l[1], 4.6, { bas: 0.3, son: 0.5 });
  },
};

// ---------- Kısa burunlu hayvan ----------
const K_AGIZ = {
  a: { sol: [178, 258], orta: [217, 246], sag: [250, 255], egri: [3, 3], acik: 32, dil: 1, dis: 6 }, e: { sol: [168, 258], orta: [217, 246], sag: [255, 254], egri: [4, 4], acik: 19, dis: 11 }, o: { orta: [217, 246], yuvarlak: [15, 18] }, f: { sol: [176, 262], orta: [217, 247], sag: [250, 258], egri: [2, 2], acik: 9, dis: 9 }, az: { sol: [174, 264], orta: [217, 247], sag: [251, 259], acik: 9 },
  gulumse: { sol: [162, 246], orta: [217, 248], sag: [260, 243], egri: [15, 12] }, kahkaha: { sol: [154, 240], orta: [217, 247], sag: [264, 237], egri: [12, 10], acik: 39, dil: 1, dis: 9 }, saskin: { orta: [217, 246], yuvarlak: [16, 25] }, kizgin: { sol: [170, 280], orta: [217, 250], sag: [252, 272], egri: [-8, -6] }, uzgun: { sol: [178, 278], orta: [217, 254], sag: [250, 271], egri: [-6, -5] }, utangac: { sol: [180, 256], orta: [217, 248], sag: [252, 253], egri: [9, 8] },
};
const YANAK = {
  tuylu: (c) => [[158, 90], [194, 82], [230, 88], [262, 104], [287, 130], [300, 162], [301, 190], [320, 214, 1], [301, 218], [311, 244, 1], [290, 247], [277, 268 + c * 0.45], [254, 291 + c * 0.9], [222, 303 + c], [190, 302 + c], [160, 292 + c * 0.55], [134, 282 + c * 0.1], [100, 294, 1], [104, 272], [64, 270, 1], [78, 247], [40, 234, 1], [58, 210], [54, 174], [66, 138], [102, 106]],
  yuvarlak: (c) => [[158, 90], [194, 82], [230, 88], [262, 104], [287, 130], [300, 162], [306, 198], [303, 230], [290, 256 + c * 0.2], [274, 276 + c * 0.6], [250, 293 + c * 0.9], [222, 302 + c], [190, 302 + c], [156, 294 + c * 0.6], [120, 280 + c * 0.1], [84, 256], [62, 222], [56, 180], [68, 138], [104, 106]],
  dar: (c) => [[164, 90], [196, 82], [230, 88], [260, 106], [280, 134], [288, 166], [288, 200], [282, 228], [274, 252 + c * 0.2], [264, 274 + c * 0.6], [246, 294 + c * 0.9], [222, 304 + c], [194, 303 + c], [168, 292 + c * 0.6], [142, 270 + c * 0.1], [112, 244], [88, 214], [78, 176], [86, 136], [116, 106]],
};
const KISA = {
  agizlar: (A) => ({ kapali: dinlenen([217, 247], [[[172, 268], [252, 263], [-4, -4]], [[168, 256], [256, 252], [6, 6]], [[164, 248], [259, 245], [13, 11]]], A.durus), ...K_AGIZ }),
  cene: { a: 19, e: 11, o: 14, f: 5, az: 5, kahkaha: 22, saskin: 20 },
  boyun: [[136, 230, 1], [131, 300], [130, 352], [128, 384], [150, 408], [206, 440, 1], [244, 396], [250, 352], [249, 300], [252, 230, 1]],
  boyunIc: (T, R, G = T) => T.dolgu([[110, 220], [168, 220], [166, 340], [190, 450], [110, 450]], R.tenG) + G.dolgu([[130, 270], [252, 270], [262, 318], [226, 326], [180, 326], [130, 320]], R.tenG) + (G === T ? T.tara([[160, 322], [200, 328], [250, 318]], 8, { boy: 18 }) : '') + (R.tuylu ? T.tuy([140, 306, 246, 400], 26, 4, { boy: 15, kalin: 2.1, renk: R.tuyC, op: 0.75, tohum: 8 }) : '') + (R.sakalli ? '' : T.firca([[214, 318], [220, 350], [216, 392]], 3.2)),
  kafa: (B, c) => YANAK[B.yanak](c),
  ic: (T, R, k, c) => T.dolgu([[30, 120], [84, 110], [76, 180], [92, 240], [134, 284], [170, 320], [30, 320]], R.tenG) + T.dolgu([[172, 218], [196, 206], [217, 202], [240, 206], [264, 216], [284, 244], [272, 284 + c], [236, 316 + c], [188, 316 + c], [150, 290 + c * 0.6], [142, 256], [152, 230]], k.bas.agizCevre) + T.dolgu([[140, 262], [164, 278], [200, 292 + c], [250, 288 + c], [282, 262], [280, 320 + c], [150, 320 + c]], T.golge(k.bas.agizCevre), 0.75) + T.dolgu([[196, 212], [204, 178], [217, 150], [230, 178], [236, 210]], R.tenA)
    + desen(T, k.bas, [[[[172, 88], [176, 106], [172, 124]], 9], [[[194, 84], [198, 108], [195, 134]], 10], [[[218, 86], [220, 106], [215, 124]], 9], [[[150, 94], [150, 108], [156, 120]], 7], [[[240, 92], [240, 106], [234, 116]], 7], [[[50, 186], [76, 188], [96, 200]], 9], [[[52, 216], [80, 214], [104, 224]], 9], [[[74, 252], [98, 242], [120, 246]], 8], [[[304, 178], [290, 182], [280, 190]], 7], [[[306, 206], [292, 206], [280, 212]], 7], [[[108, 186], [90, 176], [66, 164]], 8]], [[92, 150, 16], [118, 112, 11], [168, 108, 13], [232, 112, 11], [272, 140, 10], [80, 214, 14], [108, 252, 11], [292, 206, 8]])
    + (R.tuylu ? T.tuy([64, 120, 150, 290], 44, (x) => -60 + (x - 60) * 0.4, { boy: 16, kalin: 2.2, renk: R.tuyC, op: 0.8, tohum: 31 }) + T.tuy([232, 110, 300, 250], 18, 50, { boy: 14, kalin: 2, renk: R.tenG, op: 0.9, tohum: 6 }) + T.tuy([160, 268, 270, 300 + c], 16, 4, { boy: 11, kalin: 2, renk: koyu(k.bas.agizCevre, 0.35), op: 0.8, tohum: 14 }) : ''),
  yuz(T, R, k, a) {
    const B = k.bas, g = T.golge(B.burunRenk, koyu(B.burunRenk, 0.35)); let o = (k.cam ? '' : T.firca([[100, 214], [128, 222], [160, 216]], 3.2) + T.firca([[244, 211], [256, 213], [270, 207]], 2.8)) + T.firca([[199, 208], [196, 190], [200, 172]], 3);
    o += T.cizgi([[217, 228], [217, a.orta[1] - (a.yuvarlak ? 4 : 0)]], 4.4) + (B.burun === 'ucgen' ? T.sekil([[197, 210], [217, 205], [237, 209], [231, 222], [217, 231], [203, 223]], B.burunRenk, { ic: T.dolgu([[190, 216], [217, 222], [240, 214], [240, 236], [190, 236]], g), kontur: 4, agir: 0 }) : B.burun === 'iri' ? T.sekil([[186, 206], [200, 194], [218, 190], [238, 194], [248, 206], [238, 224], [218, 233], [196, 225]], B.burunRenk, { ic: T.dolgu([[180, 212], [218, 222], [252, 210], [252, 240], [180, 240]], g), kontur: 4.6, agir: 0 }) + T.firca([[202, 202], [214, 198], [226, 200]], 5, { renk: '#ffffff', op: 0.55 }) : T.sekil(elips(218, 212, 34, 23), B.burunRenk, { ic: T.dolgu([[180, 214], [218, 226], [256, 214], [256, 240], [180, 240]], g), kontur: 5, agir: 0 }) + T.dolgu(elips(208, 212, 6, 9), T.M) + T.dolgu(elips(232, 211, 5, 8), T.M));
    if (B.biyik === 'kedi') o += [[182, 240], [170, 248], [186, 251], [250, 238], [260, 246]].map(([x, y]) => T.dolgu(elips(x, y, 2.4), koyu(R.ten, 0.6))).join('') + [[[158, 240], [104, 230], [30, 240]], [[160, 250], [104, 250], [36, 274]], [[268, 238], [306, 230], [350, 238]], [[268, 248], [306, 252], [344, 272]]].map((p) => T.firca(p, 4.2, { bas: 0.9, son: 0.3 })).join('');
    return o;
  },
};

// ---------- Gagalı kuş ----------
const GAGA = {
  sivri: [[[230, 178, 1], [266, 172], [312, 190], [350, 214], [356, 226, 1], [306, 230], [262, 232], [224, 226, 1]], [[224, 226, 1], [262, 232], [306, 230], [338, 228, 1], [304, 250], [262, 256], [232, 244, 1]]],
  kivrik: [[[228, 170, 1], [270, 160], [316, 176], [340, 208], [334, 254, 1], [316, 236], [268, 232], [222, 226, 1]], [[222, 226, 1], [268, 232], [304, 234, 1], [300, 252], [264, 260], [230, 246, 1]]],
  yassi: [[[230, 180, 1], [270, 184], [316, 200], [360, 202], [380, 216], [368, 232], [308, 234], [262, 234], [224, 226, 1]], [[224, 226, 1], [262, 234], [308, 234], [360, 234, 1], [350, 250], [300, 256], [260, 256], [232, 244, 1]]],
};
const G_AGIZ = { a: [17, 0], e: [9, 0.2], o: [12, -0.2], f: [4, 0], az: [3.4, 0], gulumse: [0, 1], kahkaha: [21, 1], saskin: [22, -0.4], kizgin: [0, -0.8], uzgun: [0, -1], utangac: [0, 0.6] };
const KUS = {
  boyun: [[100, 240, 1], [106, 300], [106, 350], [104, 378], [130, 404], [170, 424, 1], [214, 400], [230, 376], [228, 346], [226, 296], [238, 240, 1]],
  boyunIc: (T, R, G = T) => T.dolgu([[90, 230], [146, 230], [142, 340], [160, 430], [90, 430]], R.tenG) + G.dolgu([[100, 270], [240, 270], [240, 312], [204, 322], [150, 322], [100, 310]], R.tenG) + (G === T ? T.tara([[130, 318], [170, 324], [226, 314]], 8, { boy: 16 }) : '') + (R.tuylu ? tuyler(T, [[128, 336], [162, 344], [196, 336], [144, 366], [180, 368], [212, 360]], R.tuyC) : ''),
  kafa: () => [[170, 72], [216, 80], [252, 102], [274, 138], [281, 182], [272, 226], [250, 262], [216, 288], [176, 298], [130, 290], [94, 264], [68, 226], [58, 182], [66, 138], [92, 100], [128, 78]],
  ic: (T, R, k) => T.dolgu([[40, 90], [96, 90], [84, 170], [100, 240], [150, 286], [200, 310], [40, 310]], R.tenG) + (k.bas.yanakRenk ? T.dolgu([[140, 190], [178, 200], [214, 222], [236, 260], [216, 300], [160, 306], [112, 280], [108, 226]], k.bas.yanakRenk) : '') + desen(T, k.bas, [[[[76, 150], [104, 156], [124, 170]], 9], [[[66, 190], [96, 194], [116, 204]], 9], [[[80, 234], [106, 228], [126, 232]], 8], [[[166, 80], [170, 98], [166, 114]], 9], [[[200, 82], [200, 100], [194, 114]], 8]], [[92, 150, 12], [82, 196, 13], [110, 232, 11], [150, 104, 11], [200, 100, 9], [150, 270, 10], [200, 262, 9]]) + (R.tuylu ? tuyler(T, [[96, 170], [112, 208], [92, 226], [136, 240], [122, 264], [164, 272], [198, 262], [130, 120], [156, 100]], R.tuyC) : ''),
  /** Gaga ağzın yerini tutar: alt gaga açılır, ağız köşesi güler veya asılır. */
  agiz(T, R, k, ad) {
    const B = k.bas, [ust, altK] = GAGA[B.gaga], r = B.gagaRenk, g = T.golge(r), [aci, durus] = ad === 'kapali' ? [0, k.agiz.durus * 0.8] : G_AGIZ[ad], m = [226, 230], alt = don(altK, aci, m); let o = '';
    if (aci > 2) { const u = ust.slice(3).reverse(), l = alt.slice(0, 4).reverse(); o += T.dolgu([...u, ...l.map(([x, y]) => [x, y])], R.agiz) + (aci > 8 ? T.sekil(don([[240, 238, 1], [262, 226], [290, 222], [312, 232, 1], [290, 240], [262, 242]], aci * 0.86, m), R.dil, { kontur: 3, agir: 0 }) : ''); }
    o += T.sekil(alt, r, { ic: T.dolgu(don([[216, 240], [262, 244], [340, 236], [340, 270], [216, 270]], aci, m), g), kontur: 5, agir: 0 }) + T.sekil(ust, r, { ic: T.dolgu([[216, 212], [262, 216], [316, 218], [360, 220], [390, 240], [216, 240]], g), kontur: 5, agir: 0 }) + T.dolgu(elips(262, 196, 7, 4.4, 20), T.M);
    return o + T.firca([[232, 227], [218, 226 - durus * 4], [207, 226 - durus * 15]], 5.4, { bas: 0.9, son: 0.3 }) + (durus > 0.5 ? T.firca([[204, 200], [196, 214], [202, 230]], 3.2) : '');
  },
  yuz: (T, R, k) => (k.cam ? '' : T.firca([[154, 202], [178, 208], [204, 202]], 3)),
};

// ---------- Uzun burunlu ve uzun boyunlu hayvan: çene menteşeden döner ----------
/** kose: ağız köşesinin dinlenik yerden kayması. cene: açılma derecesi. ust: dudak çizgisinin sarkması. */
const U_AGIZ = {
  a: { cene: 16, kose: [6, 2], ust: -2, dil: 1, altDis: 1, ustDis: 8 }, e: { cene: 7, kose: [-18, -14], ust: 5, ustDis: 21, dil: 0.4 }, o: { yuvarlak: [20, 25], cene: 7, kose: [66, 16], ust: 0 }, f: { cene: 5, kose: [6, 8], ust: 0, ustDis: 40 }, az: { cene: 2.6, kose: [-2, 0], ust: 2 },
  gulumse: { cene: 0, kose: [-36, -40], ust: 17, gamze: 1 }, kahkaha: { cene: 15.5, kose: [-44, -48], ust: 15, dil: 1, altDis: 1, ustDis: 23, gamze: 1 }, saskin: { yuvarlak: [21, 36], cene: 13, kose: [64, 20], ust: 0 }, kizgin: { cene: 0, kose: [26, 24], ust: -14, sik: 1 }, uzgun: { cene: 0, kose: [18, 25], ust: -11 }, utangac: { cene: 0, kose: [-14, -22], ust: 9, gamze: 1 },
};
const UZUN = {
  'uzun-burun': {
    dudak: [454, 390], kose: [300, 364], mentese: [230, 330], rampa: [250, 130], s: 1, aci: 1, dip: [250, 340, 1],
    cene: [[250, 407], [300, 401], [350, 407], [392, 426], [424, 430], [445, 414], [450, 393]], on: [[158, 96], [200, 74], [252, 74], [290, 94], [314, 132], [337, 180], [361, 228], [396, 268], [434, 302], [458, 332], [465, 362], [455, 390, 1]], arka: [[250, 407, 1], [212, 400], [178, 374], [152, 322], [140, 250], [142, 160]],
    boyun: [[118, 220, 1], [102, 300], [98, 390], [103, 492], [116, 520], [234, 562, 1], [288, 516], [296, 492], [292, 456], [284, 424], [262, 392, 1], [240, 300, 1]],
    boyunIc: (T, R, G = T) => T.dolgu([[90, 220], [150, 220], [148, 340], [140, 520], [90, 520]], R.tenG) + G.dolgu([[150, 380], [262, 384], [300, 420], [300, 450], [250, 432], [190, 440], [140, 470]], R.tenG) + (G === T ? T.tara([[170, 440], [220, 434], [290, 446]], 6, { boy: 26 }) : '') + (R.tuylu ? T.tuy([110, 420, 290, 486], 46, 5, { boy: 15, kalin: 2.1, renk: R.tuyC, op: 0.75, tohum: 8 }) : '') + T.firca([[232, 430], [240, 460], [238, 490]], 3.4) + T.firca([[186, 440], [180, 464], [184, 488]], 3),
    ic: (T, R, B, u, uG) => T.dolgu([[130, 90], [178, 100], [170, 220], [186, 320], [236, 392], [262, 410], [180, 420], [130, 330]], R.tenG) + (B.akit ? T.dolgu([[270, 70], [296, 92], [324, 146], [352, 212], [392, 262], [436, 300], [424, 312], [380, 290], [338, 244], [306, 180], [276, 112]], B.akit) : '') + T.dolgu([[372, 300], [400, 288], [436, 300], [476, 330], [476, 440], [330, 440], [352, 372], [356, 330]], u) + T.dolgu([[356, 372], [400, 374], [440, 366], [474, 344], [474, 440], [340, 440]], uG, 0.55)
      + desen(T, B, [[[[170, 180], [180, 230], [200, 270]], 11], [[[150, 230], [176, 290], [206, 320]], 11], [[[190, 300], [220, 340], [250, 352]], 9], [[[216, 80], [222, 104], [218, 126]], 9], [[[248, 78], [252, 100], [248, 122]], 9]], [[172, 210, 14], [196, 266, 12], [232, 316, 13], [262, 280, 9], [178, 320, 11], [230, 104, 10]])
      + (R.tuylu ? T.tuy([176, 214, 350, 400], 70, (x, y) => 38 - (y - 214) * 0.1, { boy: 17, kalin: 2.3, renk: R.tuyC, op: 0.7, tohum: 31 }) + T.tuy([184, 90, 290, 170], 18, 20, { boy: 14, kalin: 2, renk: R.tenG, op: 0.8, tohum: 6 }) + T.tara([[176, 240], [186, 310], [226, 376]], 40, { boy: 24 }) : ''),
    yuz: (T, R, B, u) => (B.burun === 'delik' ? T.sekil([[414, 338], [426, 324], [443, 328], [446, 343], [434, 350], [420, 350]], koyu(u, 0.85), { kontur: 3, agir: 0 }) + T.firca([[404, 350], [404, 326], [424, 313], [448, 318]], 4) : T.sekil([[408, 292], [430, 280], [458, 286], [482, 308], [484, 336], [464, 352], [438, 344], [418, 322]], B.burunRenk, { ic: T.dolgu([[400, 300], [430, 324], [470, 334], [490, 320], [490, 360], [400, 360]], koyu(B.burunRenk, 0.4)), kontur: 5, agir: 0 }) + T.dolgu(elips(462, 332, 7, 9, 30), T.M) + T.firca([[428, 294], [446, 292], [462, 302]], 7, { renk: '#ffffff', op: 0.5 }) + T.firca([[452, 352], [454, 370], [454, 388]], 4.4, { bas: 0.9, son: 0.8 }))
      + T.firca([[262, 238], [292, 262], [326, 306], [342, 330]], 3.2) + T.firca([[284, 176], [296, 204], [318, 238]], 3) + T.firca([[196, 236], [216, 246], [244, 242]], 2.8),
  },
  'uzun-boyun': {
    dudak: [374, 322], kose: [262, 304], mentese: [214, 286], rampa: [226, 84], s: 0.72, aci: 1.28, dip: [236, 292, 1],
    cene: [[238, 334], [264, 342], [290, 355], [322, 366], [348, 363], [365, 348], [371, 326]], on: [[150, 92], [196, 66], [250, 62], [296, 84], [322, 114], [335, 146], [342, 178], [352, 206], [365, 230], [372, 246], [371, 258, 1], [381, 282], [384, 304], [376, 322, 1]], arka: [[238, 334, 1], [212, 324], [186, 304], [166, 274], [152, 236], [142, 190], [138, 140]],
    boyun: [[150, 230, 1], [158, 290], [154, 350], [148, 410], [144, 452], [160, 486], [206, 510, 1], [252, 486], [268, 452], [262, 410], [266, 360], [276, 330, 1], [240, 250, 1]], boyunKil: [[[158, 290], [154, 350], [149, 400]], [[272, 346], [266, 362], [262, 402]]],
    boyunIc: (T, R, G = T) => T.dolgu([[130, 230], [186, 230], [180, 320], [176, 400], [184, 510], [130, 510]], R.tenG) + G.dolgu([[170, 296], [240, 320], [290, 350], [276, 380], [238, 372], [200, 350]], R.tenG) + T.tara([[196, 338], [226, 358], [262, 368]], 20, { boy: 34, adim: 6 }) + T.tara([[212, 340], [240, 356], [266, 360]], -12, { boy: 24, adim: 6 }) + (R.tuylu ? T.tuy([152, 340, 262, 470], 60, (x) => (x - 206) * -0.12, { boy: 22, kalin: 2.4, renk: R.tuyC, op: 0.85, tohum: 8 }) + T.tuy([150, 280, 186, 470], 34, -14, { boy: 20, kalin: 2.6, renk: T.M, op: 0.7, tohum: 18 }) : '') + T.firca([[196, 366], [206, 400], [218, 440]], 3.2) + T.firca([[246, 384], [240, 412], [232, 440]], 3),
    ic: (T, R, B, u, uG) => T.dolgu([[124, 90], [172, 90], [166, 190], [184, 258], [222, 316], [250, 344], [160, 330], [124, 240]], R.tenG) + T.dolgu([[284, 314], [310, 306], [340, 310], [386, 296], [386, 370], [284, 370]], uG, 0.4) + T.dolgu([[296, 232], [312, 214], [336, 222], [330, 240], [306, 246]], R.tenA, 0.8)
      + desen(T, B, [[[[160, 180], [176, 214], [200, 240]], 10], [[[166, 236], [190, 266], [216, 286]], 10], [[[236, 70], [244, 92], [238, 116]], 9]], [[186, 236, 12], [214, 270, 11], [248, 244, 9], [178, 276, 9], [250, 96, 10]])
      + (R.tuylu ? T.tuy([176, 222, 262, 320], 34, 40, { boy: 18, kalin: 2.4, renk: R.tuyC, op: 0.85, tohum: 31 }) + T.tuy([264, 264, 356, 312], 26, 30, { boy: 12, kalin: 2, renk: R.tuyC, op: 0.6, tohum: 12 }) + T.tuy([250, 96, 330, 150], 12, 8, { boy: 14, kalin: 2, renk: R.tuyC, op: 0.7, tohum: 6 }) + T.tara([[178, 270], [204, 302], [238, 326]], 38, { boy: 24, adim: 7 }) : ''),
    yuz: (T, R) => T.dolgu([[304, 242], [320, 242], [342, 251], [352, 263, 1], [334, 259], [314, 253]], '#3a221a') + T.firca([[318, 226], [302, 228], [292, 241], [299, 256], [318, 261]], 3.6, { bas: 0.2, son: 0.3 }) + T.firca([[303, 241], [322, 240], [344, 250], [354, 265]], 4.6, { bas: 0.3, son: 0.4 }) + T.firca([[372, 250], [361, 264], [356, 284], [357, 304], [355, 321]], 4, { bas: 0.7, son: 0.8 }) + T.firca([[352, 264], [362, 262], [371, 256]], 3.4) + T.firca([[282, 196], [288, 214], [300, 226]], 3) + T.firca([[256, 214], [262, 238], [256, 262]], 2.8) + T.firca([[288, 124], [300, 118], [314, 126]], 3) + T.firca([[284, 136], [298, 131], [314, 138]], 2.8),
  },
};
/** Burnun boyu: 290'dan sonrası kısalır veya uzar, kısalan burun biraz yukarı kalkar. */
const burunEsle = (b) => (x, y) => (x <= 290 ? [x, y] : [290 + (x - 290) * b, y - (x - 290) * (1 - b) * 0.34 * Math.min(1, Math.max(0, (y - 60) / 200))]);
function uzunBas(T, R, k, ad, acilma) {
  const B = k.bas, V = UZUN[B.tip], q = V.s, D = k.agiz.durus, a = ad === 'kapali' ? { cene: 0, kose: [-4 - D * 18 - (D < 0 ? D * 6 : 0), -4 - D * 22], ust: 3 + D * (D > 0 ? 9 : 11) } : U_AGIZ[ad], cene = a.cene * V.aci * acilma, kose = [V.kose[0] + a.kose[0] * q, V.kose[1] + a.kose[1] * q], sark = B.sarkma * (a.yuvarlak ? 0 : 1), acikMi = a.cene > 1.5 && !a.yuvarlak;
  const u = B.burunAlt, uG = u === R.ten ? R.tenG : T.golge(u), ceneDon = (p) => don([p], cene * Math.max(0, Math.min(1, (p[0] - V.rampa[0]) / V.rampa[1])), V.mentese)[0], [DX, DY] = V.dudak;
  const ust = [0, 0.25, 0.5, 0.75, 1].map((t) => [DX + (kose[0] - DX) * t, DY + (kose[1] - DY) * t + (a.ust + 20 * sark) * q * Math.sin(Math.PI * t) * 1.25 + (t === 0.25 ? (3 + 8 * sark) * q : 0)]);
  const alt = ust.map(([x, y], i) => (i === 4 ? [x, y] : acikMi ? ceneDon([x - (i ? 4 : 8) * q, y + (4 - 14 * sark * (i === 1 || i === 2 ? 1 : 0.4)) * q]) : [x - (i ? 0 : 8) * q, y - 5]));
  const cizgiAlt = V.cene.map(([x, y]) => ceneDon([x, y + 6 * sark * q])), sekilC = [...cizgiAlt, ...alt.slice(1), V.dip].map(([x, y, z], i) => [x, y, i === 0 ? 1 : z]);
  const [x0, y0] = ust[0], [x1, y1] = alt[0], uzak = [[x0 - 2, y0 - 6 * q], [(x0 + x1) / 2 + 1 - cene * 0.25, (y0 + y1) / 2], [x1 + 1, y1 + 3]], cy = cizgiAlt.at(-3)[1] + 40;
  const golge = [...cizgiAlt.map(([x, y]) => [x - 8 * q, y - 13 * q]), [x1 + 30, cy], [cizgiAlt[0][0] - 20, cy]], on = cizgiAlt.slice(2), uc = [...on.map(([x, y]) => [x, y + 8]), ...alt.slice(0, 3).map(([x, y]) => [x + 6, y - 4])];
  let o = (acikMi ? T.cizgi(uzak, 20 * q, undefined, 'round', 9 * q) + T.cizgi(uzak, 9 * q, uG) : '') + T.dolgu(sekilC, R.ten) + T.kirp(sekilC, (u === R.ten ? '' : T.dolgu(uc, u)) + T.dolgu(golge, u === R.ten ? R.tenG : uG, u === R.ten ? 1 : 0.8) + (R.tuylu ? T.tuy([cizgiAlt[1][0], cizgiAlt[1][1] - 34 * q, x1, cizgiAlt[4][1]], 18, 34, { boy: 11, kalin: 2, renk: R.tuyC, op: 0.6, tohum: 15 }) : '') + (a.yuvarlak ? T.dolgu([[DX - 100 * q, DY - 20 * q], [DX + 8, DY - 14 * q], [DX + 8, DY + 42 * q], [DX - 98 * q, DY + 34 * q]], u) : '')) + T.cizgi(cizgiAlt, 6) + sakal(T, k, () => ceneSakali(B.sakal, cizgiAlt, q));
  if (acikMi) {
    const bosluk = [...ust.map((p) => [...p]), ...alt.slice(0, 4).reverse().map((p) => [...p])]; bosluk[0][2] = 1; bosluk[4][2] = 1; bosluk.at(-1)[2] = 1; let ic = T.dolgu(bosluk, R.agiz);
    const kay = (l, dy) => l.map(([x, y], i) => [x, y + dy * (i === 4 ? 0.15 : i === 3 ? 0.62 : 1)]), m = alt[2], n = alt[1], d = a.dil * q * (V.aci > 1 ? 1.25 : 1);
    if (a.dil) ic += T.sekil([[m[0] - 34 * q, m[1] + 16 * q], [m[0] - 20 * q, m[1] - 20 * d], [m[0] + 16 * q, m[1] - 26 * d], [n[0] + 6 * q, n[1] - 16 * d], [n[0] + 14 * q, n[1] + 22 * q]], R.dil, { kontur: 3.5, agir: 0, ic: T.dolgu([[m[0] - 40, m[1] - 4 * q], [m[0] + 10, m[1] - 8 * q], [n[0] + 20, n[1] + 4], [n[0], n[1] + 30], [m[0] - 40, m[1] + 30]], T.golge(R.dil)) }) + T.firca([[m[0] - 8 * q, m[1] - 14 * d], [m[0] + 18 * q, m[1] - 12 * d], [n[0] - 4 * q, n[1] - 6 * d]], 2.6);
    const dizi = (l, dy) => { const p = T.ornekle(l), v = T.ornekle(kay(l, dy)); let s = T.cokgen([...p, ...v.slice().reverse()], R.dis, 3.4); for (let i = 7; i < p.length - 6; i += Math.max(5, Math.round((8 - i * 0.05) / q ** 0.5))) s += T.cizgi([p[i], v[i]], 2.2); return s; };
    if (k.agiz.kopek) ic += [10, 40].map((i) => { const [x, y] = T.ornekle(ust)[i]; return T.cokgen([[x - 9, y - 4], [x, y + 9 + cene * 1.3], [x + 9, y - 4]], R.dis, 3); }).join(''); else { if (a.altDis) ic += dizi(alt, -15 * q); if (a.ustDis) ic += dizi(ust, a.ustDis * q); }
    o += T.kirp(bosluk, ic) + T.cizgi(alt, 4.6) + T.cizgi(uzak, 3.4);
  }
  const kafa = [...V.on, ...ust.slice(1, 4), [...ust[4], 1], ...V.arka];
  o += T.dolgu(kafa, R.ten) + T.kirp(kafa, V.ic(T, R, B, u, uG) + k.ekCiz('yuz', T)) + T.cizgi(V.on.map((p, i) => (i === V.on.length - 1 ? p.slice(0, 2) : p)), 6) + T.cizgi([...V.arka.map((p) => p.slice(0, 2)), V.on[0]], V.boyunKil ? 4.4 : 6) + (R.tuylu && V.boyunKil ? T.kil(V.arka.slice(0, 5).map((p) => p.slice(0, 2)), 34, { boy: 16, adim: 10 }) : '');
  if (a.yuvarlak) {
    const [rx, ry] = a.yuvarlak.map((v, i) => v * (q < 1 ? 0.84 : 1) * (i ? Math.min(1, acilma * 1.15) : 1)), x = DX - 18 * q, y = DY + 2 + ry * 0.5; o += T.sekil(elips(x, y, rx + 9, ry + 9, -8), u, { ic: T.dolgu(elips(x - 4, y + 5, rx + 4, ry + 4, -8), uG), kontur: 5, agir: 0 }) + T.sekil(elips(x, y, rx - 4, ry - 3, -8), R.agiz, { kontur: 4, agir: 0, ic: T.dolgu(elips(x - 2, y + ry * 0.75, rx * 0.75, ry * 0.5), R.dil) }) + T.firca([[kose[0] - 4, kose[1] - 14 * q], [kose[0] + 4, kose[1] + 6 * q], [kose[0] + 2, kose[1] + 26 * q]], 3.4);
  } else { const [kx, ky] = ust[4], g = a.gamze ? 1 : 0; o += T.cizgi(ust, acikMi ? 5 : 5.4) + T.firca([[kx + 3, ky - (8 + 8 * g) * q], [kx - 5, ky - 1], [kx - 2, ky + 10 * q]], 5, { bas: 0.2, son: 0.2 }) + (g ? T.firca([[kx - 18 * q, ky - 16 * q], [kx - 25 * q, ky + 6 * q], [kx - 14 * q, ky + 30 * q]], 3.4) : '') + (a.sik ? T.firca([[DX - 62 * q, DY + 22 * q], [DX - 42 * q, DY + 27 * q], [DX - 24 * q, DY + 22 * q]], 3.4) : ''); }
  return o + V.yuz(T, R, B, u);
}
const BICIM = { 'insan': INSAN, 'kisa-burun': KISA, 'gaga': KUS };

// ---------- Sakal ----------
/** Sakalın yeri. bas: üst kenarın başladığı satır, ust: sağdan sola üst kenar (c: çenenin inmesi), uc: ucun x'i, dar: ucun iki yanındaki en, sol: yanaktaki en soldaki yer. keci: yalnız çenedeki sakal: sol kenar, sağ kenar, üst kenar. */
const SAKAL_YERI = {
  'insan': { bas: 246, uc: 226, dar: 88, ust: () => [[272, 270], [256, 282], [230, 288], [200, 284], [184, 288], [166, 282], [152, 262]], keci: [[[202, 320], [206, 346], [228, 376]], [[256, 318], [252, 346], [228, 376]], [[232, 316]]] },
  'kisa-burun': { bas: 244, uc: 216, dar: 84, ust: (c) => [[270, 254 + 0.5 * c], [250, 270 + c], [216, 276 + c], [182, 273 + c], [158, 262 + 0.6 * c], [138, 250]], keci: [[[184, 290], [190, 316], [212, 350]], [[248, 286], [240, 316], [212, 350]], [[216, 280]]] },
  'gaga': { bas: 252, uc: 200, dar: 70, sol: 126, ust: () => [[232, 246], [206, 254], [178, 268], [152, 282]], keci: [[[172, 292], [180, 314], [202, 342]], [[238, 270], [230, 306], [202, 342]], [[206, 276]]] },
};
/** Sakalın ucunun çeneden ne kadar sarktığı ve tutamları. */
const SAKAL_BOYU = { kisa: { uzat: 9, adim: 24, boy: 10 }, uzun: { uzat: 38, adim: 28, boy: 14 }, keci: { uzat: 0, adim: 26, boy: 11 } };
const sakal = (T, k, yer) => { const S = SAKAL_BOYU[k.bas.sakal]; return S ? sakalCiz(T, k.bas.killar, yer(), S) : ''; };
/** Uca doğru uzayan kenar. l: soldan sağa çenenin kenarı, x: ucun yeri. İki kenara ayrılır, ikisi de yukarıdan uca iner. */
function ucaIn(l, x, dar, uzat) { const y = l.map(([a, b]) => [a, b + uzat * Math.pow(Math.max(0, 1 - Math.abs(a - x) / dar), 1.2)]), n = y.reduce((e, p, i) => (p[1] > y[e][1] ? i : e), 0), sec = (d) => d.filter((_, i) => i % 5 === 0 || i === d.length - 1); return { sol: sec(y.slice(0, n + 1)), sag: sec(y.slice(n).reverse()) }; }
/** Kısa başların sakalı başın kenarını izler. agiz: asık ağzın köşesi inince sakalın üst kenarı da iner, çizgiler kesişmez. */
function yuzSakali(T, k, kafa, c, agiz) {
  const V = SAKAL_YERI[k.bas.tip], tur = k.bas.sakal; if (tur === 'keci') { const [sol, sag, ust] = V.keci.map((l) => kaydir(l, 0, c)); return { sol, sag, ust: [sag[0], ...ust, sol[0]] }; }
  const yol = k.bas.tip === 'kisa-burun' && !k.bas.kafa && k.bas.yanak === 'tuylu' ? YANAK.yuvarlak(c) : kafa, l = T.ornekle(yol, true).filter(([x, y]) => y > V.bas && x > (V.sol ?? 0)).reverse(), { sol, sag } = ucaIn(l, V.uc, V.dar, SAKAL_BOYU[tur].uzat); return { sol, sag, ust: [sag[0], ...kaydir(V.ust(c), 0, k.bas.tip === 'kisa-burun' ? Math.max(0, (agiz?.sol?.[1] ?? 0) - 256) * 0.6 : 0), sol[0]] };
}
/** Uzun burunlu başın sakalı alt çeneden sarkar, çeneyle birlikte açılır. */
function ceneSakali(tur, cene, q) {
  const n = tur === 'keci' ? 2 : 1, l = ornekle(cene.slice(n, tur === 'keci' ? 6 : 7)), [x] = cene[4], { sol, sag } = ucaIn(l, x - 8 * q, (tur === 'keci' ? 62 : 104) * q, { kisa: 16, uzun: 62, keci: 54 }[tur] * q); return { sol, sag, ust: [sag[0], ...cene.slice(n + 1, 6).reverse().map(([a, b]) => [a - 3, b - 17 * q]), sol[0]] };
}

// ---------- Baş ----------
const KIL_YERI = { 'insan': [0, 0], 'kisa-burun': [-12, -48] };
/** gergedan boynuzunun yeri: burnun üstü ve ondan geride küçük ikincisi. [x, y, eğim, ölçek] */
const BURUN_USTU = { 'insan': [[240, 248, 34, 0.32], [230, 222, 20, 0.2]], 'kisa-burun': [[218, 194, 6, 0.6], [217, 146, 4, 0.36]], 'uzun-burun': [[408, 283, 40, 0.92], [368, 240, 40, 0.5]], 'uzun-boyun': [[352, 218, 52, 0.62], [338, 172, 60, 0.36]], 'gaga': [[292, 186, 24, 0.42], [246, 116, 30, 0.34]] };
/** Kulağın sırası: sarkık kulak ve insan kulağı başın önünde, ötekiler arkasında. */
function kulaklar(T, R, k, on) {
  const K = k.kulak, y = TIPLER[k.bas.tip].kulak; if (K.tip === 'yok') return '';
  const yer = K.tip === 'insan' ? y.insan ?? [[y.dik[0][0] - 24, y.dik[0][1] + 60], null] : K.tip === 'sarkik' ? y.sarkik ?? [[128, 150], [286, 150]] : K.tip === 'keci' ? y.yan : y.dik ?? [[150, 112], [250, 104]], one = K.tip === 'sarkik' || K.tip === 'insan';
  return on ? (one ? kulakCiz(T, R, K, yer[0], false) : '') : kulakCiz(T, R, K, yer[1], true) + (one ? '' : kulakCiz(T, R, K, yer[0], false));
}
/** Boynun kenarı. Yelesi olmayan uzun burunlunun ensesi başın içinden başlar, köşe yapmaz. */
const ENSE = [[176, 140, 1], [146, 190], [118, 240], [102, 300]], boyunYolu = (k) => { const p = (UZUN[k.bas.tip] ?? BICIM[k.bas.tip]).boyun; return k.bas.tip === 'uzun-burun' && k.sac.tip !== 'yele' ? [...ENSE, ...p.slice(2)] : p; };
/** oran.boyunBoy 1 artınca boynun uzadığı boy. */
export const boyunPayi = (k) => (TIPLER[k.bas.tip].boyunAlt[1] - TIPLER[k.bas.tip].cene) * k.oran.bas;
/** Çenenin boyuna düşen gölgesinin alt satırı. */
const GOLGE = { 'insan': 368, 'kisa-burun': 326, 'uzun-burun': 450, 'uzun-boyun': 380, 'gaga': 322 };
export const golgeAlti = (k) => { const { boyunAlt: [, oy] } = basBilgi(k); return oy + (boyunEsle(k)(0, GOLGE[k.bas.tip])[1] - oy) * k.oran.bas; };
/** Boynun alt ucunun sağ kenarı. Bundan sağda kalan çene boynun kesildiği satırın altına inebilir. */
export const boyunSagi = (T, k) => { const { boyunAlt: [bx, y1] } = TIPLER[k.bas.tip], [ox] = basBilgi(k).boyunAlt, b0 = k.oran.bas; return Math.max(...T.ornekle(boyunYolu(k).map(([x, y, q]) => [...boyunEsle(k)(x, y), q]), true).filter(([, y]) => y > boyunEsle(k)(0, y1)[1] - 30).map(([x]) => ox + (x - bx) * b0)) + 6; };
/** Gözlüğün sapı başın sol kenarında, sarkık kulak varsa onun önünde biter. */
const sapSonu = (T, k, kafa, cam) => { const y = cam.y - 8, l = T.ornekle(kafa, true).filter(([x, b]) => x < cam.x && Math.abs(b - y) < 9), sol = l.length ? Math.max(...l.map(([x]) => x)) : cam.x - cam.r, S = TIPLER[k.bas.tip].kulak.sarkik; return k.kulak.tip === 'sarkik' && S ? Math.max(sol, S[0][0] + 44 * k.kulak.boy) : sol + 2; };
/** Bütün baş, boynuyla. T0: araçlar. yuz: yüzün adı. acilma: çenenin açılma oranı, gözün altına sığmayan çenede 1'den küçüktür. */
export function bas(T0, k, yuz = 'kapali', acilma = 1) {
  const { tip } = k.bas, G = TIPLER[tip], R = k.R, uzun = UZUN[tip], [ox, oy] = basBilgi(k).boyunAlt, b0 = k.oran.bas, T = T0.oranla((x, y) => [ox + (x - ox) * b0, oy + (y - oy) * b0]), BT = tip === 'uzun-burun' ? T.oranla(burunEsle(k.bas.burunBoy)) : T, F = uzun ?? BICIM[tip], esle = boyunEsle(k), NT = T.oranla(esle), dar = k.boyunGolge, GT = dar ? T0.oranla((x, y) => [x, y <= dar.ust ? y : dar.ust + (y - dar.ust) * dar.oran]).oranla((x, y) => [ox + (x - ox) * b0, oy + (y - oy) * b0]).oranla(esle) : NT;
  const [a, g, ks] = YUZLER[yuz], c = (F.cene?.[a] ?? 0) * acilma, S = k.sac, ST = T.oranla(sacYeri(tip)), renkli = { ...kumas(T, S.renk), bag: S.bag }, sac = S.tip === 'yok' ? {} : S.tip === 'ozel' ? { arka: k.tarif(T, S.arka), on: k.tarif(T, S.on) } : SACLAR[S.tip](ST, renkli), [y, u] = G.goz.map((e) => ({ ...e, rx: e.rx * k.goz.boy, ry: e.ry * k.goz.boy }));
  const cam = k.cam ? camlar(y, u) : null; if (cam) cam.pay = cam[0].y - cam[0].q - G.kafa.ust; if (cam) [y, u].forEach((e, i) => { e.enBuyu = Math.max(1, (cam[i].r - 4) / e.rx); });
  const kil = (p) => { const m = KIL_YERI[tip], r = k.bas.killar; return T.sekil(kaydir(p, ...m), r, { kontur: 4.6, agir: 0, ic: T.tuy([140 + m[0], 256 + m[1], 290 + m[0], 390 + m[1]], 60, 4, { boy: 15, kalin: 2.6, renk: koyu(r, 0.35), op: 0.8, tohum: 5 }) }); };
  let o = T.yer('arka') + k.ekCiz('basArka', T) + T.yer('boyun') + NT.sekil(boyunYolu(k), R.ten, { ic: F.boyunIc(NT, R, GT) + k.ekCiz('boyun', NT) }) + (R.tuylu && F.boyunKil ? NT.kil(F.boyunKil[0], -12, { adim: 13, boy: 17 }) + NT.kil(F.boyunKil[1], 12, { adim: 14, boy: 16 }) : '') + T.yer('arka') + (sac.arka ?? '') + kulaklar(T, R, k, false) + T.yer('yuz');
  let kafa = uzun && [...uzun.on, ...uzun.arka];
  if (uzun) o += uzunBas(BT, R, k, a, acilma);
  else {
    kafa = k.bas.kafa ? k.bas.kafa.map(([x, yy, q]) => [x, yy + c * Math.max(0, Math.min(1, (yy - G.cene + 90) / 60)), q]) : F.kafa(k.bas, c);
    const A = F.agizlar?.(k.agiz)[a], sakalli = k.bas.sakal in SAKAL_BOYU;
    o += T.sekil(kafa, R.ten, { ic: F.ic(T, R, k, c) + k.ekCiz('yuz', T) }) + sakal(T, k, () => yuzSakali(T, k, kafa, c, A)) + (A ? agiz(T, R, A, { burma: tip === 'kisa-burun', dudak: k.agiz.dudak, halka: tip === 'insan' ? k.agiz.dudak ?? (sakalli && k.bas.sakal !== 'keci' ? null : R.tenG) : null, kopek: k.agiz.kopek, altCizgi: tip === 'insan' && !sakalli }) : F.agiz(T, R, k, a)) + F.yuz(T, R, k, A) + (BIYIKLAR[k.bas.biyik] ? kil(BIYIKLAR[k.bas.biyik]) : '');
  }
  T.yer('on'); if (yuz === 'utangac') o += T.dolgu(elips(y.x - y.rx * 0.2, y.y + y.ry * 2.1, y.rx * 0.62, y.ry * 0.42), '#d9736a', 0.45) + T.dolgu(elips(u.x + u.rx * 0.3, u.y + u.ry * 2.1, u.rx * 0.6, u.ry * 0.42), '#d9736a', 0.4);
  if (k.goz.torba) o += torba(T, u, cam) + torba(T, y, cam);
  const kaslari = kaslar(T, R, k.kas, y, { ...u, x: u.x + (G.kasKay?.[0] ?? 0), y: u.y + (G.kasKay?.[1] ?? 0) }, G.kas * k.goz.boy, ks, cam, cam && Math.max(4, ['yok', 'gergedan'].includes(k.boynuz.tip) ? cam.pay - 34 : 0));   // yelenin kâkülü alnı örter, kaş onun önünde durur
  o += goz(T, R, k.goz, u, g) + goz(T, R, k.goz, y, g) + (S.tip === 'yele' ? '' : kaslari) + kulaklar(T, R, k, true) + (sac.on ?? '') + (S.tip === 'yele' ? kaslari : '') + (k.boynuz.tip === 'yok' ? '' : k.boynuz.tip === 'gergedan' ? BURUN_USTU[tip].slice(0, k.boynuz.ikinci ? 2 : 1).reverse().map(([x, y1, aci, olcek]) => burunBoynuzu(BT, R, k.boynuz, [x, y1], aci, olcek)).join('') : [1, 0].map((i) => boynuzCiz(T, k.boynuz, k.boynuz.tip === 'keci' ? [G.boynuz[i][0] + 5, G.boynuz[i][1] - 10] : G.boynuz[i], !!i)).join(''));
  return o + k.aksesuar.map((x) => (x.tip === 'gozluk' ? gozluk(T, x.renk, cam, kafa, sapSonu(T, k, kafa, cam[0])) : x.tip === 'sapka' ? SAPKALAR[x.bicim](ST, kumas(T, x.renk)) : '')).join('') + k.ekCiz('basUst', T);
}
