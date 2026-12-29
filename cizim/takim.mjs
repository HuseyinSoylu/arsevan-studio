/** Çizim takımı. Bir karakter dosyasından tam boyu ve dört parça kâğıdını SVG metni olarak çıkarır. Kâğıt düzeni programın beklediği düzendir. */
import { karakterOku } from './alanlar.mjs';
import { bas, basBilgi, boyunPayi, boyunSagi, golgeAlti } from './bas.mjs';
import { bacak, bacakBoyu, eklemler, govde, kol, yaka } from './beden.mjs';
import { araclar, elips, suzgec } from './cizgi.mjs';

const EN = 1024, BOY = 1536, GOZ = 512, ZEMIN = '#00ff00', BOSLUK = 26, EKSEN = [128, 384, 640, 896];
const AGIZLAR = ['a', 'e', 'o', 'f', 'az', 'goz'], IFADELER = ['gulumse', 'kahkaha', 'saskin', 'kizgin', 'uzgun', 'utangac'], UST = ['rahat', 'sun', 'isaret', 'kavra'], ALT = ['rahat', 'acik', 'sun'];

/** Karakter dosyasındaki tarifleri çizer. */
function tarif(T, l = []) {
  return l.map((t) => { const p = t.noktalar; switch (t.tur) {
    case 'sekil': return T.sekil(p, t.renk, { kontur: t.kontur ?? 5, ic: (t.golge ? T.dolgu(t.golge, T.golge(t.renk)) : '') + tarif(T, t.ic) });
    case 'leke': return T.dolgu(p, t.renk); case 'cizgi': return T.firca(p, t.kalin, t.renk ? { renk: t.renk, bas: 0.3 } : {});
    case 'serit': return (t.kontur ? T.cizgi(p, t.kalin + 2 * t.kontur, undefined, 'butt', t.kalin) : '') + T.cizgi(p, t.kalin, t.renk, 'butt');
    case 'daire': return T.sekil(elips(...t.yer, t.en / 2, t.boy / 2), t.renk, { kontur: t.kontur, agir: 0 });
    default: return T.tuy(t.alan, t.sayi, t.aci, { boy: t.boy, kalin: 2.4, ...(t.renk ? { renk: t.renk } : {}), op: 0.8 });
  } }).join('');
}
/** Tam boyda başın, gövdenin ve bacağın kapladığı boy. */
const boylar = (k, T, by) => { const o = T.olc(() => bas(T, k)), e = eklemler(k), bacakUstu = e.kalca[2] - 60, basBoyu = by - o.y0 + bacakUstu - e.boyun[1]; return { o, e, bacakUstu, kalan: BOY - 2 * BOSLUK - basBoyu }; };
/** Okunmuş karakter, araçları ve tam boydaki yeri. Kâğıda sığmayan karakterin bacağı kısalır; yetmezse başı, boynu ve gövdesi birlikte küçülür. yan: öbür kişi; başı gövdeden ayrı kesilmez. */
export function hazirla(modul, yan = false) {
  const k = karakterOku(modul), r = k.oran; k.yan = yan; k.tarif = tarif; k.ekCiz = (yer, t) => tarif(t, k.ek[yer]); boynuAc(k);
  const T = araclar(k.stil), alt = () => basBilgi(k).boyunAlt; let [bx, by] = alt(), { o, e, bacakUstu, kalan } = boylar(k, T, by);
  if (bacakBoyu(k) > kalan) { r.bacak = Math.max(0.5, 1 - (681 - kalan) / 560); for (let i = 0; i < 30 && bacakBoyu(k) > kalan + 4; i++) { r.bas *= 0.97; r.govde *= 0.97; if (r.boyunBoy > 1) r.boyunBoy *= 0.96; boynuAc(k); [bx, by] = alt(); ({ o, e, bacakUstu, kalan } = boylar(k, T, by)); } }
  const GY = Math.round(BOSLUK + by - o.y0 - e.boyun[1]), genis = [Math.min(o.x0 - bx, e.omuzYakin[0] - e.boyun[0] - 60), Math.max(o.x1 - bx, e.omuzUzak[0] - e.boyun[0] + 60)], GX = Math.round(EN / 2 - e.boyun[0] - (genis[0] + genis[1]) / 2);
  return { k, T, e, G: [GX, GY], P: [GX + e.boyun[0] - bx, GY + e.boyun[1] - by], by, bacakUstu };
}
/** Duran kolun ve bacağın yeri. Zeminin iki parça arasında ince çizgi kalmasın diye kol gövdeye değer veya ondan açık durur, bacaklar birbirine değer. */
const satirlar = (izler, yon, [ox, oy] = [0, 0], don = 0, adim = 4) => {
  const m = new Map(), a = (don * Math.PI) / 180, c = Math.cos(a), n = Math.sin(a);
  for (const l of izler) for (let i = 1; i < l.length; i++) { const [p, q] = [l[i - 1], l[i]].map(([x, y, w]) => [ox + x * c - y * n + yon * w, oy + x * n + y * c]), s0 = Math.round(Math.min(p[1], q[1]) / adim), s1 = Math.round(Math.max(p[1], q[1]) / adim); for (let s = s0; s <= s1; s++) { const t = s1 === s0 ? 0 : Math.max(0, Math.min(1, (s * adim - p[1]) / (q[1] - p[1]))), x = p[0] + (q[0] - p[0]) * t, e = m.get(s); if (e === undefined || (x - e) * yon > 0) m.set(s, x); } }
  return m;
};
/** Sol parçanın sağ kenarı ile sağ parçanın sol kenarı arasındaki boşluk, yukarıdan aşağı. */
const araliklar = (sol, sag, ust = -Infinity, alt = Infinity) => [...sag.keys()].filter((s) => sol.has(s) && s * 4 > ust && s * 4 < alt).sort((a, b) => a - b).map((s) => sag.get(s) - sol.get(s));
export function yerlestir(T, k, e, bacakUstu) {
  const bacakIz = { yakin: T.izler(() => bacak(T, k, 'yakin')), uzak: T.izler(() => bacak(T, k, 'uzak')) }, kesik = (l) => l.filter((x) => Math.max(...x.map((p) => p[1])) < k.oran.bacak * 560 + 62);
  const bosluk = Math.max(...araliklar(satirlar(kesik(bacakIz.yakin), 1, [e.kalca[0], 0]), satirlar(kesik(bacakIz.uzak), -1, [e.kalca[1], 0]), 120, k.oran.bacak * 560 + 34)), kay = bosluk > -14 && bosluk < 44 ? (bosluk + 15) / 2 : 0, kalca = [e.kalca[0] + kay, e.kalca[1] - kay];
  const beden = [T.izler(() => govde(T, k, false)), ...['yakin', 'uzak'].map((y, i) => bacakIz[y].map((l) => l.map(([x, y1, w]) => [x + kalca[i], y1 + bacakUstu, w])))].flat(), don = (yan, yer, ilk) => {
    const iz = T.izler(() => kol(T, k, yan, 'rahat')), yon = yan === 'uzak' ? 1 : -1, govdeKenari = satirlar(beden, yon); let en = [Infinity, ilk];
    for (let a = -9; a <= 9; a += 0.5) { const d = ilk + a, b = satirlar(iz, -yon, yer, d), l = yon > 0 ? araliklar(govdeKenari, b) : araliklar(b, govdeKenari), son = l.findLastIndex((x) => x <= -5), bedel = l.filter((x, i) => x > -5 && (x < 18 || i < son)).length * 4 + l.filter((x, i) => x > -5 && i < son).length * 6 + Math.abs(a) * 5; if (bedel < en[0]) en = [bedel, d]; } return en[1]; };
  return { kalca, don: { uzak: don('uzak', e.omuzUzak, -5), yakin: don('yakin', e.omuzYakin, 4) } };
}
/** Boynun yeri, başın koordinatında: cene çenenin veya sakalın boynun önündeki altı (kalın boyunda bütün çenenin altı), yaka kumaşın başladığı satır, onu yalnız boynun sütunlarında çenenin altı, kesim başın kesildiği satır, omuz motorun gövdede boynu bulduğu satır, inme motorun başı oturturken indirdiği boy, sol ve sag kesimde boynun iki kenarı. Ölçü ayrı araçlarla alınır, çizim değişmez. */
function boyunYeri(k) {
  const T = araclar(k.stil), [bx, by] = basBilgi(k).boyunAlt, iz = T.izler(() => bas(T, k)), boyun = iz.filter((l) => l.ad === 'boyun').slice(0, 1), tasi = (l) => l.map((x) => x.map(([a, b, w]) => [a - 202 + bx, b - 104 + by, w])), kenar = (l) => { const sol = satirlar(l, -1, [0, 0], 0, 1), sag = satirlar(l, 1, [0, 0], 0, 1); return { sol, sag, en: (s) => (sag.get(s) ?? 0) - (sol.get(s) ?? 0) }; };
  const dip = boyun[0].filter(([, y]) => y > by - 40 && y < by + 10).map(([x]) => x), x0 = Math.min(...dip), x1 = Math.max(...dip), cene = Math.max(...iz.filter((l) => l.ad === 'yuz').flat().filter(([x]) => x > x0 + 8 && (k.dip || k.bas.sakal !== 'yok' || x < x1 - 8)).map(([, y, w]) => y + w)), onu = Math.max(...iz.filter((l) => l.ad === 'yuz').flat().filter(([x]) => x > x0 + 8 && x < x1 - 8).map(([, y, w]) => y + w)), kumas = tasi(T.izler(() => yaka(T, k))).flat(), usti = (sec) => Math.min(by, ...kumas.filter(([x]) => sec(x > x0 - 12 && x < x1 + 12)).map(([, y, w]) => y - w)), ust = usti((ic) => ic), yani = usti((ic) => !ic);
  // Boynun yanında ondan yüksek duran kapüşon ucu başın resmine girmez
  const kesim = Math.round(Math.min(ust + 8, yani + 1, by - 2)), b = kenar(boyun), kagit = kenar(tasi(T.izler(() => govde(T, k)))), ilk = Math.round(by - 104 + 58), kok = kagit.en(ilk); let omuz = ilk; while (omuz < by + 160 && kagit.en(omuz) < kok * KOK) omuz++;
  return { cene, onu, yaka: Math.min(ust, yani + 4), kesim, omuz, inme: omuz - kesim + 6, sol: b.sol.get(kesim), sag: b.sag.get(kesim) };
}
/** Motor boynu, gövde kâğıdında genişliğin boyun kökünün bu katına çıktığı satırda arar (studio/src/kukla/parca.ts, govdeOlc). */
const KOK = 1.32;
/** Çene ile yaka arasında boyun görünür kalır. Kalın boyunda omzun dibi dolar, yoksa motor boynu omuzda bulur ve baş aşağı iner. Yer dar kalırsa boyun uzar. Yan kişinin başı kesilmez: sakalı yakasına kadar inebilir. */
function boynuAc(k) {
  let b = boyunYeri(k); if (!k.yan && !k.dip && b.inme > 48) { k.dip = true; b = boyunYeri(k); }
  for (let i = 0; i < 4; i++) { const eksik = (k.yan ? 6 : k.dip ? Math.max(40, b.inme + 24) : Math.max(28, Math.min(43, b.inme + 8))) - (b.yaka - b.cene); if (eksik <= 0) break; k.oran.boyunBoy += Math.min(120, eksik + 2) / boyunPayi(k); b = boyunYeri(k); }
  // Çenenin gölgesi kesim yerine inerse boyunla gövdenin teni ayrı renk olur; gölge çeneye çekilir. Yelenin altında kalan boyunda gerekmez
  const boy = b.kesim - b.onu, alt = golgeAlti(k); k.boyunGolge = k.sac.tip !== 'yele' && alt > b.onu + boy * 0.45 ? { ust: b.onu, oran: (boy * 0.35) / (alt - b.onu) } : null;
}
const sayfa = (k, l) => `<svg xmlns="http://www.w3.org/2000/svg" width="${EN}" height="${BOY}" viewBox="0 0 ${EN} ${BOY}"><defs>${suzgec('doku', [-240, -260, 1000, 1260], k.stil)}</defs><rect width="${EN}" height="${BOY}" fill="${ZEMIN}"/>${l.map(({ x, y, svg, kes, olcek = 1, don = 0 }, i) => { const g = `<g filter="url(#doku)">${svg}</g>`; return `<g transform="translate(${x} ${y})${don ? ` rotate(${don})` : ''}${olcek === 1 ? '' : ` scale(${olcek})`}">${kes ? `<clipPath id="kes${i}"><path d="M-300 -400H900V${kes[2]}H${kes[0]}V${kes[1]}H-300Z"/></clipPath><g clip-path="url(#kes${i})">${g}</g>` : g}</g>`; }).join('')}</svg>`;

/** Tam boyun SVG metni, 1024x1536, yeşil zeminli. karakter: karakter.mjs dosyasının kendisi. */
export function boyYanSvg(karakter) {
  const { k, T, e, G: [x, y], P, by, bacakUstu } = hazirla(karakter), b = y + bacakUstu, { kalca, don } = yerlestir(T, k, e, bacakUstu);
  return sayfa(k, [{ x: x + e.omuzUzak[0], y: y + e.omuzUzak[1], svg: kol(T, k, 'uzak', 'rahat'), don: don.uzak }, { x: x + kalca[1], y: b, svg: bacak(T, k, 'uzak') }, { x: x + kalca[0], y: b, svg: bacak(T, k, 'yakin') }, { x, y, svg: govde(T, k, false) }, { x: P[0], y: P[1], svg: bas(T, k), kes: [boyunSagi(T, k), by + 7, by + 90] }, { x, y, svg: yaka(T, k) }, { x: x + e.omuzYakin[0], y: y + e.omuzYakin[1], svg: kol(T, k, 'yakin', 'rahat'), don: don.yakin }]);
}
/** Dört parça kâğıdının SVG metni. kesim: programın tam boyda bulduğu baş kesimi. */
export function kagitSvg(karakter, kesim) {
  const { k, T, e, P } = hazirla(karakter), { x, y, boy, gx, gy, olcek } = kesim ?? {}; if (![x, y, boy, gx, gy, olcek].every(Number.isFinite)) throw new Error('Baş kesimi eksik: x, y, boy, gx, gy ve olcek sayı olmalı.');
  // Baş boynun eninde kesilir. Boynun sağındaki çene gözün altına kadar iner, sığmıyorsa o başta daha az açılır
  const sag = boyunSagi(T, k), alt = y - P[1] + (GOZ - 7 - gy) / olcek, enAlt = (ad, a) => Math.max(...T.izler(() => bas(T, k, ad, a)).flat().filter(([px]) => px > sag).map(([, py, w]) => py + w + 3)), acilma = (ad) => { let a = 1; while (a > 0.2 && enAlt(ad, a) > alt) a -= 0.04; return a; };
  const yuzler = (l) => sayfa(k, l.map((ad, i) => ({ x: (i % 2) * GOZ + gx + (P[0] - x) * olcek, y: Math.floor(i / 2) * GOZ + gy + (P[1] - y) * olcek, olcek, kes: [sag, y + boy - P[1], alt + 3], svg: bas(T, k, ad, acilma(ad)) }))), bb = bacakBoyu(k), by = Math.max(Math.ceil(e.alt) + 6, Math.min(840, BOY - bb - 20));
  const Y = araclar(k.stil), sol = Math.min(...Y.izler(() => yaka(Y, k)).flat().map(([x, , w]) => x - w)) - 6;   // geniş atkı ve kapüşon gövdeden dışarı taşar
  if (by + bb > BOY - 6) throw new Error(`Gövde ile bacak kâğıda birlikte sığmıyor. oran.govde veya oran.bacak değerini küçült.`);
  return { 'parca-1.png': sayfa(k, [{ x: Math.max(0, 14 - Math.min(e.sol, sol)), y: -22, svg: govde(T, k) }, { x: 142, y: by, svg: bacak(T, k, 'yakin') }, { x: 475, y: by, svg: bacak(T, k, 'uzak') }]), 'parca-2.png': yuzler(AGIZLAR), 'parca-3.png': yuzler(IFADELER), 'parca-4.png': sayfa(k, [...UST.map((el, i) => ({ x: EKSEN[i], y: 96, svg: kol(T, k, 'yakin', el) })), ...ALT.map((el, i) => ({ x: EKSEN[i], y: 864, svg: kol(T, k, 'uzak', el) }))]) };
}
/** Boynun ölçüleri, geliştirme araçları için. */
export const boyunOlcusu = (karakter) => boyunYeri(hazirla(karakter).k);
/** Boynun kesileceği satır ve o satırda boynun iki kenarı, tam boy resimde (1024x1536). Program başı buradan keser. */
export function kesimYeri(karakter) { const { k, P } = hazirla(karakter), b = boyunYeri(k); return { y: Math.round(P[1] + b.kesim), x0: Math.round(P[0] + b.sol), x1: Math.round(P[0] + b.sag) }; }
