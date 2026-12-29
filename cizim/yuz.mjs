/** Yüzün değişen yerleri: göz, göz kapağı, kaş, ağız, diş, dil. Yüz tablosu bütün karakterlerde aynıdır, karakter dosyasına yazılmaz. */
import { elips, isik, karistir, kaydir } from './cizgi.mjs';
import { gurKas } from './sac.mjs';

/** Yüzün adı → ağız, bakış, kaş. */
export const YUZLER = {
  kapali: ['kapali', 'acik', 'sakin'], a: ['a', 'acik', 'sakin'], e: ['e', 'acik', 'sakin'], o: ['o', 'acik', 'sakin'], f: ['f', 'acik', 'sakin'], az: ['az', 'acik', 'sakin'], goz: ['kapali', 'kapali', 'sakin'],
  gulumse: ['gulumse', 'sicak', 'kalkik'], kahkaha: ['kahkaha', 'gul', 'kalkik'], saskin: ['saskin', 'iri', 'yuksek'], kizgin: ['kizgin', 'kisik', 'catik'], uzgun: ['uzgun', 'islak', 'uzgun'], utangac: ['utangac', 'yan', 'mahcup'],
};

// ---------- Göz ----------
/** k: dinlenirken göz kapağının inişi (0 açık, 0,5 yarı kapalı). */
const bakislar = (k) => ({
  acik: { kapak: k }, kapali: { tur: 'kapali' }, gul: { tur: 'gul' }, sicak: { kapak: k * 0.72, alt: 0.18, iris: 0.62 }, iri: { kapak: -0.1, alt: -0.05, iris: 0.42, bakis: [0.18, 0], buyu: 1.16 },
  kisik: { kapak: k * 0.5 + 0.26, alt: 0.18, egim: -6, iris: 0.52, bakis: [0.3, 0.1] }, islak: { kapak: k * 0.8, alt: 0.03, egim: 6, iris: 0.7, bakis: [0.1, 0.14] }, yan: { kapak: k * 0.7 + 0.16, alt: 0.08, iris: 0.52, bakis: [-0.36, 0.4] },
});
/** Göz kapağı tenden en çok bu kadar açık olur. Daha açığı kapanınca kapak gibi değil, buğulu cam gibi durur. */
const KAPAK_FARKI = 32;
const kapakRengi = (R) => { const f = isik(R.tenA) - isik(R.ten); return f > KAPAK_FARKI ? karistir(R.ten, R.tenA, KAPAK_FARKI / f) : R.tenA; };
/** e: gözün yeri { x, y, rx, ry, uzak }. G: karakterin göz alanları. R: renkler. */
export function goz(t0, R, G, e, ad) {
  const t = t0.ince();
  const { kapak = 0, alt = 0.06, bakis = [0.25, 0.05], iris = 0.56, egim = 0, tur = 'acik', buyu = 1 } = bakislar(G.kapak)[ad], { x: cx, y: cy, uzak } = e, b = Math.min(buyu, e.enBuyu ?? buyu), rx = e.rx * b, ry = e.ry * b, k = uzak ? 0.85 : 1, X = (u) => cx + rx * u, Y = (u) => cy + ry * u, kapakR = kapakRengi(R);
  if (tur === 'kapali') return (G.tip === 'nokta' ? '' : t.dolgu([[X(-1), cy], [X(-0.6), Y(-0.8)], [cx, Y(-1)], [X(0.6), Y(-0.8)], [X(1), cy], [cx, Y(0.7)]], kapakR) + t.firca([[X(-0.94), Y(-0.2)], [X(-0.6), Y(-0.8)], [cx, Y(-1)], [X(0.6), Y(-0.8)], [X(0.94), Y(-0.2)]], 3, { bas: 0.4, son: 0.4 })) + t.firca([[X(-1) - 4, Y(0.12)], [X(-0.5), Y(0.62)], [X(0.45), Y(0.66)], [X(1) + 3, Y(0.16)]], 8 * k, { bas: 0.35, son: 0.35 }) + (G.kirpik ? [-0.7, -0.2, 0.3].map((u) => t.firca([[X(u), Y(0.6)], [X(u - 0.12), Y(1.05)]], 3.2, { bas: 1, son: 0.2 })).join('') : '');
  if (tur === 'gul') return t.firca([[X(-1) - 1, Y(0.42)], [X(-0.5), Y(-0.34)], [X(0.35), Y(-0.38)], [X(1) + 2, Y(0.34)]], 8.5 * k, { bas: 0.3, son: 0.3 }) + t.firca([[X(-0.8), Y(0.86)], [cx, Y(0.7)], [X(0.8), Y(0.84)]], 3, { bas: 0.2, son: 0.2 });
  // Nokta göz: akı ve kapağı yoktur, ifade kaştan ve boydan gelir
  if (G.tip === 'nokta') { const r = ry * (ad === 'iri' ? 0.66 : 0.52), dy = ad === 'yan' ? 4 : 0, dx = ad === 'yan' ? -5 : 0, yon = uzak ? -1 : 1; return t.dolgu(elips(cx + dx, cy + dy, r * (uzak ? 0.78 : 0.9), r * (ad === 'kisik' ? 0.72 : 1)), t.M) + t.dolgu(elips(cx + dx + r * 0.3, cy + dy - r * 0.36, r * 0.24), '#ffffff') + (ad === 'kisik' ? t.firca([[cx - yon * rx * 0.8, Y(-0.72)], [cx, Y(-0.5)], [cx + yon * rx * 0.7, Y(-0.2)]], 5) : ''); }
  const ak = G.tip === 'badem' ? [[X(-1), Y(0.12), 1], [X(-0.5), Y(-0.74)], [X(0.15), Y(-1)], [X(0.72), Y(-0.56)], [X(1), Y(0.1), 1], [X(0.45), Y(0.76)], [X(-0.35), Y(0.8)]] : elips(cx, cy, rx, ry);
  const r = ry * iris * G.iris, ix = X(bakis[0]), iy = Y(bakis[1]), ky = Y(-1 + 2 * kapak), ay = Y(1 - 2 * alt), sol = [X(-1) - 6, ky + egim, 1], sag = [X(1) + 6, ky - egim, 1], orta = [cx, ky - ry * 0.14], dikey = G.bebek === 'dikey';
  return t.dolgu(ak, R.gozAki) + t.kirp(ak, t.cokgen([[X(-1) - 2, Y(-1)], [X(1) + 2, Y(-1)], [X(1) + 2, ky + 8], [X(-1) - 2, ky + 8]], t.golge(R.gozAki)) + t.sekil(elips(ix, iy, r * (uzak ? 0.82 : 0.98), r), R.goz, { kontur: 3, agir: 0 }) + t.dolgu(elips(ix, iy, r * (dikey ? 0.28 : 0.5) * (uzak ? 0.85 : 1), r * (dikey ? 0.78 : 0.55)), t.M) + t.dolgu(elips(ix + r * 0.3, iy - r * 0.34, Math.max(2.4, r * 0.22)), '#ffffff')
    + t.dolgu([[X(-1) - 6, Y(-1) - 8, 1], [X(1) + 6, Y(-1) - 8, 1], sag, orta, sol], kapakR) + t.dolgu([[X(-1) - 6, Y(1) + 8, 1], [X(1) + 6, Y(1) + 8, 1], [X(1) + 6, ay, 1], [cx, ay + 3], [X(-1) - 6, ay, 1]], kapakR))
    + t.sekil(ak, 'none', { kontur: G.tip === 'badem' ? 3 : 4, agir: 0 }) + t.kirp(ak, t.cizgi([sol, orta, sag], 7 * k)) + (G.kirpik ? t.firca([[X(uzak ? 0.86 : -0.86), Y(-0.1) + egim * 0.3], [X(uzak ? 1.24 : -1.34), Y(-0.34) + egim * 0.3]], 5.4 * k, { bas: 1 }) : '');
}

/** Göz altı torbası ve kapağın kıvrımı. Bütün yüzlerde aynı durur. Gözlük varsa yalnız camın içinde kalan çizgi çizilir. */
export const torba = (t, e, cam) => { const l = (p, w) => t.firca(p.map(([x, y]) => [e.x + x * e.rx, e.y + y * e.ry]), w, { bas: 0.2, son: 0.2 }); return cam ? l([[-0.7, 0.86], [-0.1, 1.12], [0.6, 0.92]], 2.8) : l([[-1.1, 0.5], [-0.55, 1.32], [0.3, 1.5], [1.02, 0.86]], 3.4) + l([[-0.8, 1.35], [-0.2, 1.78], [0.5, 1.72]], 2.6) + l([[-1.08, -0.62], [-0.45, -1.42], [0.4, -1.44], [1.04, -0.66]], 3.4); };

// ---------- Kaş ----------
/** Kaşın üç noktası gözün enine ve kaş birimine orandır; önce yakın, sonra uzak kaş. */
const KASLAR = {
  sakin: [[[-0.94, -1.42], [-0.03, -1.83], [0.94, -1.42]], [[-1.04, -1.36], [-0.04, -1.77], [0.96, -1.55]]], kalkik: [[[-1, -1.83], [-0.03, -2.45], [0.94, -1.92]], [[-1.04, -1.9], [-0.04, -2.45], [0.96, -2.05]]], yuksek: [[[-1, -2.2], [-0.03, -2.9], [1, -2.38]], [[-1.04, -2.4], [-0.04, -2.95], [1.04, -2.5]]],
  catik: [[[-0.94, -1.92], [0.09, -1.5], [1.17, -0.55]], [[-1.04, -0.4], [-0.04, -1.3], [1.04, -1.73]]], uzgun: [[[-1.11, -1.1], [-0.09, -1.75], [0.89, -2.33]], [[-0.96, -2.36], [0.04, -1.82], [1.12, -1.1]]], mahcup: [[[-1, -1.5], [-0.03, -2.25], [0.94, -2.17]], [[-1.04, -2.18], [-0.04, -2.36], [0.96, -1.73]]],
};
const KALIN = { ince: 7, normal: 12, gur: 16 };
/** Tenden açık kaş kendi başına leke gibi durur; altına bu kalınlıkta kontur çizilir. */
const KAS_KONTURU = 6;
/** Kaşın camın üstüne çıkması için gereken yol; eksi değer camla arasındaki boşluktur. kalin: kaşın çizgisinin alttaki yarısı. */
const camdanKalk = (p, cam, kalin) => Math.max(...p.map(([x, y]) => { const u = (x - cam.x) / (cam.r + 3); return Math.abs(u) >= 1 ? -99 : y + kalin - (cam.y - (cam.q + 3) * Math.sqrt(1 - u * u)); }));
/** Saç ve şapka kaştan sonra çizilir; kaş onların altında kalır. K.egim: 1 mahzun, -1 çatık. camlar: gözlüğün iki camı, varsa kaş üstlerinde durur; pay camın başın tepesine uzaklığıdır, azsa gür kaş incelir. enUzak: kaşın camdan en çok ne kadar yukarı çıkacağı; boynuzlu başta kaş boynuzun altına girmesin diye verilir. */
export function kaslar(t, R, K, yakin, uzak, birim, ad, camlar = null, enUzak = Infinity) {
  if (K.tip === 'yok') return '';
  const acikMi = isik(R.kas) > isik(R.ten);
  return [yakin, uzak].map((e, i) => {
    const l = KASLAR[ad][i].map(([x, y]) => [x, y - K.egim * 0.42 * (i ? -x : x)]), o = l.reduce((t, q) => t + q[1], 0) / l.length, ince = Math.min(1, Math.max(0.65, (camlar?.pay ?? 99) / 54)), p0 = l.map(([x, y]) => [e.x + x * e.rx, e.y + (i ? o + (y - o) * 0.68 : y) * birim]), yol = camlar ? camdanKalk(t.ornekle(p0), camlar[i], KALIN[K.tip] * ince / 2 + 3) : 0, kalk = Math.max(yol, 0) || Math.min(0, yol + enUzak), p = kalk ? kaydir(p0, 0, -kalk) : p0;
    if (acikMi && K.tip === 'gur') return gurKas(t, R.kas, p, KALIN.gur * ince * (i ? 0.9 : 1.1), i ? 1 : -1);
    const ciz = (renk, ek) => t.firca(p, KALIN[K.tip] * (i ? 0.84 : 1) + ek, { renk, bas: ek ? 0.68 : 0.5, son: ek ? 0.55 : 0.3 });
    const tel = K.tip === 'gur' ? t.ornekle(p).filter((_, j) => j % 6 === 3).map(([x, y], j) => t.firca([[x - 2, y + 2], [x + (i ? -3 : 3) * (j - 1.5), y - 11]], 5, { renk: R.kas, bas: 0.9 })).join('') : '';
    return (acikMi ? ciz(t.M, KAS_KONTURU) : '') + ciz(R.kas, 0) + tel;
  }).join('');
}

// ---------- Ağız ----------
/**
 * İki dudak çizgisi. sol, orta, sag: üst dudağın yakın köşesi, ortası, uzak köşesi. egri: yarımların sarkması, artı aşağı. acik: alt dudağın ortada ne kadar indiği.
 * dis: üst dişin boyu, dil: dilin yüksekliği (0-1), yuvarlak: [en, boy] büzülmüş dudak. burma: ortası köşe (kedi, ayı, köpek).
 */
export function agiz(t0, R, { sol, orta, sag, egri = [0, 0], acik = 0, dis = 0, dil = 0, yuvarlak = null }, { burma = false, dudak = null, halka = null, kopek = false, altCizgi = true } = {}) {
  const t = t0.ince();
  if (yuvarlak) { const [rx, ry] = yuvarlak, x = orta[0], y = orta[1] + ry * 0.72; return (halka ? t.sekil(elips(x, y, rx + 7, ry + 7), halka, { kontur: 4, agir: 0 }) : '') + t.sekil(elips(x, y, rx, ry), R.agiz, { kontur: 4.4, agir: 0, ic: t.dolgu(elips(x - 2, y + ry * 0.85, rx * 0.8, ry * 0.5), R.dil) }) + (burma ? t.cizgi([[orta[0], orta[1] - 14], [orta[0], orta[1] - 1]], 4.4) : ''); }
  const ara = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], m1 = ara(sol, orta, 0.5), m2 = ara(orta, sag, 0.5), ust = [sol, [m1[0], m1[1] + egri[0]], [orta[0], orta[1], burma ? 1 : 0], [m2[0], m2[1] + egri[1]], sag]; let o = '';
  if (acik > 1.5) {
    const a = ara(sol, orta, 0.34), b = ara(sag, orta, 0.34), alt = [sag, [b[0], b[1] + acik * 0.72], [orta[0] - 1, Math.max(orta[1], (sol[1] + sag[1]) / 2) + acik], [a[0], a[1] + acik * 0.74], sol], bosluk = [[sol[0], sol[1], 1], ...ust.slice(1, 4), [sag[0], sag[1], 1], ...alt.slice(1, 4)], d = alt[2];
    if (dudak) o += t.cizgi(kaydir(alt, 0, 3), 9, dudak) + t.cizgi(kaydir(ust, 0, -2), 7, dudak);
    let ic = t.dolgu(bosluk, R.agiz); if (dil) ic += t.sekil([[d[0] - acik * 0.9, d[1] + 10], [d[0] - acik * 0.55, d[1] - acik * 0.34 * dil], [d[0] + 2, d[1] - acik * 0.42 * dil], [d[0] + acik * 0.55, d[1] - acik * 0.32 * dil], [d[0] + acik * 0.9, d[1] + 10]], R.dil, { kontur: 3, agir: 0 });
    const u = t.ornekle(ust), n = u.length;
    if (dis && !kopek) { const v = u.map(([x, y], i) => [x, y + dis * Math.sin((Math.PI * (i + 1)) / (n + 1)) ** 0.45]); ic += t.cokgen([...u, ...v.slice().reverse()], R.dis, 3); for (let i = 1; i < 8; i++) { const j = Math.round((i / 8) * (n - 1)); ic += t.cizgi([u[j], v[j]], 1.9); } }
    if (kopek && acik > 8) ic += [0.24, 0.76].map((q) => { const [x, y] = u[Math.round(q * (n - 1))]; return t.cokgen([[x - 6, y - 3], [x, y + Math.min(17, acik * 0.5)], [x + 6, y - 3]], R.dis, 2.6); }).join('');
    o += t.kirp(bosluk, ic) + t.cizgi(alt, 4.4);
  } else if (dudak) o += t.cizgi(kaydir(ust.slice(1, 4), 0, 5), 7, dudak) + t.cizgi(kaydir(ust.slice(1, 4), 0, -3), 5, dudak);
  return o + (burma ? t.cizgi(ust.slice(0, 3), 5.2) + t.cizgi(ust.slice(2), 5.2) : t.cizgi(ust, 5.2)) + (acik > 1.5 || !altCizgi ? '' : t.firca([[orta[0] - 13, orta[1] + 17], [orta[0], orta[1] + 20], [orta[0] + 13, orta[1] + 16]], 3));
}
/** Dinlenen ağzın köşeleri. durus: -1 asık, 0 düz, 1 gülümser. uc: üç hâlin [sol, sag, egri] değerleri. */
export function dinlenen(orta, uc, durus) { const [a, b] = durus < 0 ? [uc[1], uc[0]] : [uc[1], uc[2]], u = Math.abs(durus), k = (p, q) => p.map((v, i) => v + (q[i] - v) * u); return { sol: k(a[0], b[0]), orta, sag: k(a[1], b[1]), egri: k(a[2], b[2]) }; }
