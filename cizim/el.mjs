/** Eller ve çıplak kol. Bilek (0,0), parmaklar aşağı, baş parmak sağda. Karakter dosyasından değiştirilmez: eşya bu ellerin parmak boşluğuna oturur. */
import { kaydir } from './cizgi.mjs';
const K = 5, SIRT = [[-25, -8, 1], [-32, 18], [-38, 46], [-38, 74, 1], [-20, 84], [0, 87], [20, 84], [37, 72, 1], [37, 44], [32, 18], [25, -8, 1]], SOL = [[-25, -8], [-32, 18], [-38, 46], [-38, 72]], SAG = [[25, -8], [32, 18], [37, 44], [37, 70]];
/** T: araçlar, R: renkler. Yakın kol sağ eldir, sırtı bize dönük. Uzak kol sol eldir, avucu bize dönük, tırnak görünmez. */
export function eller(T0, R) {
  // Parmak araları ince çizgiyle ayrılır, elin dış kenarı tarzın kendi kalınlığında kalır
  const T = T0.ince(), dis = [], kenarli = (l) => Object.fromEntries(Object.entries(l).map(([ad, ciz]) => [ad, () => { dis.length = 0; const o = ciz(); return (T === T0 ? '' : dis.join('')) + o; }]));
  const parmak = (p, w, { tirnak = null, bogum = [] } = {}) => {
    const l = T.ornekle(p); dis.push(T0.cizgi(p, w + 2 * K, undefined, 'round', w)); let o = T.cizgi(p, w + 2 * K, undefined, 'round', w) + T.cizgi(p, w, R.ten) + T.cizgi(kaydir(p, -w * 0.31), w * 0.36, R.tenG);
    for (const t of bogum) { const [x, y] = l[Math.round(t * (l.length - 1))]; o += T.firca([[x - w * 0.36, y - 1], [x, y + 2], [x + w * 0.34, y - 1]], 2.8, { bas: 0.4, son: 0.3 }); }
    if (tirnak !== null) { const [x, y] = p.at(-1), a = (tirnak * Math.PI) / 180, X = x + Math.sin(a) * w * 0.16, Y = y + Math.cos(a) * w * 0.16; o += `<g transform="translate(${X.toFixed(1)} ${Y.toFixed(1)}) rotate(${-tirnak})"><path d="M${-w * 0.3} ${-w * 0.36}Q0 ${-w * 0.56} ${w * 0.3} ${-w * 0.36}L${w * 0.27} ${w * 0.16}Q0 ${w * 0.42} ${-w * 0.27} ${w * 0.16}Z" fill="${R.tirnak}" stroke="${T.M}" stroke-width="2"/><path d="M${-w * 0.12} ${-w * 0.28}L${-w * 0.1} ${w * 0.08}" stroke="${R.tirnakA}" stroke-width="2.4" stroke-linecap="round"/></g>`; }
    return o;
  };
  const aya = (p, yan, ic = '') => { dis.push(...yan.map((y) => T0.cizgi(y, K))); return T.dolgu(p, R.ten) + T.kirp(p, ic) + yan.map((y) => T.cizgi(y, K)).join(''); }, tel = (alan, n, tohum) => (R.tuylu ? T.tuy(alan, n, 4, { boy: 13, kalin: 2, renk: R.tuyC, op: 0.7, tohum }) : '');
  const SIRT_IC = T.dolgu([[-50, -10], [-18, -10], [-22, 40], [-26, 90], [-50, 90]], R.tenG) + tel([-30, 0, 34, 52], 22, 9);
  const BOGUM = [[-27, 70], [-9, 74], [10, 74], [27, 68]].map(([x, y]) => T.firca([[x - 7, y + 3], [x - 1, y - 5], [x + 7, y + 2]], 3.4, { bas: 0.4, son: 0.3 })).join('') + T.firca([[-14, 26], [-11, 44], [-10, 58]], 2.4) + T.firca([[9, 24], [10, 42], [10, 58]], 2.4);
  const AVUC_IC = T.dolgu([[-50, -10], [-20, -10], [-24, 40], [-26, 90], [-50, 90]], R.tenG) + T.dolgu([[4, 4], [24, 8], [36, 30], [34, 52], [18, 50], [6, 32]], R.tenA, 0.75);
  const CIZGILER = T.firca([[8, 6], [3, 26], [10, 44], [26, 54]], 3.4) + T.firca([[-31, 60], [-14, 52], [8, 53], [28, 60]], 3.2, { bas: 0.3, son: 0.3 }) + T.firca([[-27, 42], [-12, 38], [2, 42]], 2.8);
  return {
    yakin: kenarli({
      rahat: () => parmak([[24, 12], [48, 40], [52, 82]], 22, { tirnak: 8, bogum: [0.55] }) + parmak([[-27, 66], [-28, 92], [-22, 114]], 20, { tirnak: 10, bogum: [0.45] }) + parmak([[27, 66], [33, 96], [31, 122]], 21, { tirnak: -4, bogum: [0.45] }) + parmak([[-9, 70], [-9, 102], [-2, 131]], 22, { tirnak: 10, bogum: [0.45] }) + parmak([[10, 70], [13, 106], [14, 137]], 22, { tirnak: 2, bogum: [0.45] }) + aya(SIRT, [SOL, SAG], SIRT_IC) + BOGUM,
      sun: () => parmak([[2, 60], [4, 104], [32, 138]], 21, { tirnak: 48 }) + parmak([[-9, 58], [-10, 108], [20, 143]], 23, { tirnak: 44, bogum: [0.42, 0.7] }) + aya([[-25, -8, 1], [-31, 24], [-30, 50], [-23, 74, 1], [-6, 79], [6, 76], [17, 66, 1], [24, 40], [25, -8, 1]], [[[-25, -8], [-31, 24], [-30, 50], [-22, 76]], [[25, -8], [25, 24], [22, 46], [15, 66]]], T.dolgu([[-50, -10], [-16, -10], [-18, 40], [-14, 80], [-50, 90]], R.tenG) + tel([-20, 0, 20, 50], 12, 4)) + parmak([[5, 20], [30, 48], [38, 84]], 24, { tirnak: 10, bogum: [0.6] }),
      isaret: () => parmak([[-28, 66], [-29, 88]], 21) + parmak([[-10, 70], [-10, 95]], 23) + parmak([[9, 70], [10, 95]], 23) + parmak([[27, 62], [31, 104], [30, 151]], 24, { tirnak: -2, bogum: [0.42, 0.68] }) + aya(SIRT, [SOL, SAG], SIRT_IC) + BOGUM + parmak([[27, 14], [54, 40], [47, 78]], 22, { tirnak: -14, bogum: [0.6] }),
      kavra: () => parmak([[-28, 66], [-30, 99]], 21) + parmak([[-10, 70], [-10, 107]], 23) + parmak([[9, 70], [10, 107]], 23) + parmak([[27, 64], [29, 99]], 22) + aya(SIRT, [SOL, SAG], SIRT_IC) + BOGUM,
    }),
    uzak: kenarli({
      rahat: () => parmak([[-27, 66], [-28, 88], [-21, 108]], 20, { bogum: [0.4, 0.75] }) + parmak([[27, 64], [34, 90], [33, 115]], 21, { bogum: [0.4, 0.75] }) + parmak([[-9, 70], [-9, 98], [-1, 125]], 22, { bogum: [0.4, 0.75] }) + parmak([[10, 70], [14, 102], [16, 129]], 22, { bogum: [0.4, 0.75] }) + aya(SIRT, [SOL, SAG], AVUC_IC) + CIZGILER + parmak([[24, 16], [48, 42], [50, 84]], 23, { bogum: [0.6] }),
      acik: () => parmak([[-28, 62], [-44, 88], [-58, 113]], 20, { bogum: [0.45, 0.75] }) + parmak([[-10, 68], [-17, 106], [-22, 141]], 22, { bogum: [0.4, 0.72] }) + parmak([[10, 68], [13, 108], [14, 148]], 23, { bogum: [0.4, 0.72] }) + parmak([[27, 62], [38, 98], [47, 134]], 21, { bogum: [0.4, 0.72] }) + parmak([[22, 18], [54, 34], [80, 56]], 23, { bogum: [0.62] }) + aya([[-25, -8, 1], [-32, 18], [-37, 44], [-36, 66, 1], [-20, 76], [0, 80], [20, 76], [35, 64, 1], [36, 50], [32, 24], [25, -8, 1]], [[[-25, -8], [-32, 18], [-38, 46], [-40, 60]], [[25, -8], [27, 4]], [[36, 44], [38, 54]]], AVUC_IC) + CIZGILER,
      sun: () => parmak([[10, 20], [42, 44], [50, 73]], 21, { bogum: [0.6] }) + parmak([[2, 58], [5, 104], [34, 134]], 21, { bogum: [0.6] }) + aya([[-25, -8, 1], [-33, 24], [-33, 50], [-27, 74, 1], [-8, 81], [8, 78], [18, 68, 1], [24, 40], [25, -8, 1]], [[[-25, -8], [-33, 24], [-33, 50], [-27, 72]], [[25, -8], [25, 24], [23, 46], [17, 66]]], T.dolgu([[-50, -10], [-18, -10], [-20, 40], [-16, 90], [-50, 90]], R.tenG) + T.dolgu([[10, 10], [20, 12], [22, 40], [10, 66], [3, 38]], R.tenA, 0.75)) + parmak([[-14, 62], [-16, 110], [18, 145]], 24, { bogum: [0.32, 0.62] }),
    }),
  };
}
