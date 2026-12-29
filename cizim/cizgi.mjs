/** Çizgi araçları: noktalardan geçen eğri, konturlu şekil, uçları incelen çizgi, tüy, kâğıt dokusu. Yalnız SVG metni üretir. Noktanın üçüncü değeri 1 ise orası köşedir. */
const s = (n) => Math.round(n * 100) / 100;
const zar = (t) => () => { t = (t + 0x6d2b79f5) | 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };

// ---------- Renk ----------
const oku = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** Rengin göze gelen parlaklığı, 0-255. */
export const isik = (h) => { const [r, g, b] = oku(h); return r * 0.3 + g * 0.59 + b * 0.11; };
export const karistir = (a, b, t) => { const x = oku(a), y = oku(b); return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`; };
/** Gölge: rengi kendi içinde koyultur, açık renkler griye dönmez. */
export const koyu = (h, t = 0.3) => `#${oku(h).map((v, i) => Math.round(v * (1 - t * [0.74, 0.86, 0.84][i])).toString(16).padStart(2, '0')).join('')}`;
export const acik = (h, t = 0.3) => karistir(h, '#fff3df', t);

// ---------- Eğri ----------
function parcalar(p, kapali) {
  const n = p.length, al = (i) => (kapali ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]), l = [];
  const teget = (i, yon, boy) => { const a = al(i); if (a[2]) { const b = al(i + yon); return [a[0] + (b[0] - a[0]) * 0.33, a[1] + (b[1] - a[1]) * 0.33]; } const o = al(i - 1), k = al(i + 1), dx = k[0] - o[0], dy = k[1] - o[1], u = Math.hypot(dx, dy) || 1; return [a[0] + (yon * dx * boy * 0.35) / u, a[1] + (yon * dy * boy * 0.35) / u]; };
  for (let i = 0; i < (kapali ? n : n - 1); i++) { const a = al(i), b = al(i + 1), boy = Math.hypot(b[0] - a[0], b[1] - a[1]); l.push([a, teget(i, 1, boy), teget(i + 1, -1, boy), b]); }
  return l;
}
export const yol = (p, kapali = true) => { const l = parcalar(p, kapali); return `M${s(l[0][0][0])} ${s(l[0][0][1])}` + l.map(([, a, b, c]) => `C${s(a[0])} ${s(a[1])} ${s(b[0])} ${s(b[1])} ${s(c[0])} ${s(c[1])}`).join('') + (kapali ? 'Z' : ''); };
/** Eğri üstünde sıralı noktalar. */
export function ornekle(p, kapali = false, adim = 14) { const l = []; for (const [a, b, c, d] of parcalar(p, kapali)) for (let i = 0; i < adim; i++) { const t = i / adim, u = 1 - t; l.push([0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k])); } if (!kapali) l.push([p.at(-1)[0], p.at(-1)[1]]); return l; }
export const kaydir = (l, dx, dy = 0) => l.map(([x, y, k]) => [x + dx, y + dy, k]);
/** Elipsin noktaları; aci derece. */
export const elips = (cx, cy, rx, ry = rx, aci = 0) => { const a = (aci * Math.PI) / 180, c = Math.cos(a), n = Math.sin(a); return Array.from({ length: 12 }, (_, i) => { const t = (i / 12) * 2 * Math.PI, x = Math.cos(t) * rx, y = Math.sin(t) * ry; return [cx + x * c - y * n, cy + x * n + y * c]; }); };

/**
 * Karakterin tarzına göre çalışan araçlar. stil: kontur (çizgi kalınlığı), agirlik (sağ alttaki kalınlaşma), titreme, doku, tuy, golge (0-1), murekkep (çizgi rengi).
 * esle: her noktayı başka yere götüren işlev. Parçalar hazır ölçüde çizilir, oranlar bu işlevle verilir; çizgi kalınlığı değişmez.
 */
export function araclar(stil, esle = null, ortak = { no: 0, kutu: null, iz: null, dy: 0 }) {
  const M = stil.murekkep, kk = stil.kontur / 6, e = esle ? (p) => p.map((q) => { const [x, y] = esle(q[0], q[1]); return [x, y, q[2]]; }) : (p) => p, w = (v, renk) => (renk === M ? v * kk : v);
  const say = (l, pay = 0) => { const k = ortak.kutu; if (k) for (const [x, y] of l) { k.x0 = Math.min(k.x0, x - pay); k.x1 = Math.max(k.x1, x + pay); k.y0 = Math.min(k.y0, y - pay); k.y1 = Math.max(k.y1, y + pay); } return l; }, izle = (l, pay, kapali) => { if (ortak.iz) ortak.iz.push(Object.assign(ornekle(l, kapali, 8).map(([x, y]) => [x, y + ortak.dy, pay]), { ad: ortak.ad })); return l; };
  const T = {
    M, stil, ornekle, nokta: e,
    /** Aynı araçların, önce f ile yer değiştiren hâli. */
    oranla: (f) => araclar(stil, esle ? (x, y) => esle(...f(x, y)) : f, ortak),
    /** Aynı araçların küçük parçalar için hâli: kalın tarzda çizgi incelir, elin ve yüzün içi dolmaz. */
    ince: () => (stil.kontur <= 6 ? T : araclar({ ...stil, kontur: 6 + (stil.kontur - 6) * 0.35, agirlik: Math.min(1.4, stil.agirlik) }, esle, ortak)),
    /** Çizimin kapladığı yeri ölçer. */
    olc: (ciz) => { const eski = ortak.kutu, k = (ortak.kutu = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }); ciz(); ortak.kutu = eski; return k; },
    /** Bundan sonra çizilen yerin adı; izlerde ad alanında durur. */
    yer: (ad) => { ortak.ad = ad; return ''; },
    /** Çizimin kenar çizgileri: [x, y, çizginin yarı eni] listeleri. */
    izler: (ciz) => { const eski = ortak.iz, l = (ortak.iz = []); ciz(); ortak.iz = eski; return l; },
    /** Çizimi aşağı kaydırır. */
    indir: (dy, ciz) => { ortak.dy += dy; const o = ciz(); ortak.dy -= dy; return `<g transform="translate(0 ${dy})">${o}</g>`; },
    /** Gölge rengi: tarzın gölge gücü kadar koyu. */
    golge: (renk, g) => karistir(renk, g ?? koyu(renk), stil.golge),
    /** Kalın çizgi. ic: üstüne gelecek renkli çizginin kalınlığı; tarz o zaman yalnız dışarıda kalan kenarı kalınlaştırır veya inceltir. */
    cizgi: (p, kalin = 5, renk = M, uc = 'round', ic = 0) => `<path d="${yol(izle(say(e(p), kalin / 2), kalin / 2), false)}" fill="none" stroke="${renk}" stroke-width="${s(ic + w(kalin - ic, renk))}" stroke-linecap="${uc}" stroke-linejoin="round"/>`,
    dolgu: (p, renk, op = 1) => `<path d="${yol(e(p))}" fill="${renk}"${op < 1 ? ` opacity="${op}"` : ''}/>`,
    /** Uçları incelen çizgi. bas, son: uçtaki kalınlığın ortadakine oranı. */
    firca: (p, kalin, { renk = M, bas = 0.15, son = 0.05, op = 1 } = {}) => {
      const l = ornekle(e(p)), n = l.length - 1, sol = [], sag = [], K = w(kalin, renk); say(l);
      l.forEach(([x, y], i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(n, i + 1)], u = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = i / n, g = (K / 2) * (t < 0.4 ? bas + (1 - bas) * Math.sin((t / 0.4) * Math.PI * 0.5) : son + (1 - son) * Math.cos(((t - 0.4) / 0.6) * Math.PI * 0.5)), dx = (-(b[1] - a[1]) / u) * g, dy = ((b[0] - a[0]) / u) * g; sol.push([x + dx, y + dy]); sag.push([x - dx, y - dy]); });
      return `<path d="M${[...sol, ...sag.reverse()].map(([x, y]) => `${s(x)} ${s(y)}`).join('L')}Z" fill="${renk}"${op < 1 ? ` opacity="${op}"` : ''}/>`;
    },
    /** Düz kenarlı çokgen. */
    cokgen: (p, renk, kalin = 0) => `<path d="M${e(p).map(([x, y]) => `${s(x)} ${s(y)}`).join('L')}Z" fill="${renk}"${kalin ? ` stroke="${M}" stroke-width="${s(kalin * kk)}" stroke-linejoin="round"` : ''}/>`,
    /** ic yalnız p'nin içinde görünür. */
    kirp: (p, ic) => { const id = `k${++ortak.no}`; return `<clipPath id="${id}"><path d="${yol(e(p))}"/></clipPath><g clip-path="url(#${id})">${ic}</g>`; },
    /** Konturlu düz renk; ic şeklin içinde kalır. kontur 0 ise çizgisizdir. */
    sekil: (p, renk, { ic = '', kontur = 6, agir = 1 } = {}) => {
      const d = yol(izle(say(e(p), 4), 3, true)), st = `stroke="${M}" stroke-width="${s(kontur * kk)}" stroke-linejoin="round"`, a = agir * stil.agirlik;
      return (kontur && a ? `<path d="${d}" fill="${M}" ${st} transform="translate(${s(a)} ${s(a * 1.2)})"/>` : '') + `<path d="${d}" fill="${renk}"/>` + (ic ? T.kirp(p, ic) : '') + (kontur ? `<path d="${d}" fill="none" ${st}/>` : '');
    },
    /** Kısa tüy veya kumaş çizgileri. alan: [x0,y0,x1,y1]; aci: derece (0 aşağı, 90 sağa) veya (x,y) => derece. */
    tuy: ([x0, y0, x1, y1], sayi, aci, { boy = 14, kalin = 2, renk, op = 0.7, tohum = 1 } = {}) => {
      const r = zar(tohum), n = Math.round(sayi * stil.tuy); let o = '';
      for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * r(), y = y0 + (y1 - y0) * r(), a = (((typeof aci === 'function' ? aci(x, y) : aci) + (r() - 0.5) * 24) * Math.PI) / 180, b = boy * (0.6 + 0.8 * r()), g = (r() - 0.5) * b * 0.3, dx = Math.sin(a) * b, dy = Math.cos(a) * b; o += T.firca([[x, y], [x + dx / 2 + Math.cos(a) * g, y + dy / 2 - Math.sin(a) * g], [x + dx, y + dy]], kalin, { renk, op, bas: 0.7, son: 0.1 }); }
      return o;
    },
    /** Çizginin dışına taşan kısa kıllar: tüylü kenar. yon: kılın baktığı derece (0 aşağı, 90 sağa, -90 sola). */
    kil: (p, yon, { boy = 13, adim = 15, kalin = 4.6, renk = M, tohum = 3, kapali = false, ilk = 0, son = p.length } = {}) => {
      const r = zar(tohum), l = kapali ? ornekle(e(p), true).slice(ilk * 14, son * 14 + 1) : ornekle(e(p)), u = boy * Math.min(1, 0.4 + 0.6 * stil.tuy); let o = '', yolda = 0; if (!stil.tuy) return o;
      for (let i = 1; i < l.length; i++) { yolda += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); if (yolda < adim) continue; yolda = -r() * adim * (r() < 0.22 ? 2.6 : 0.6); const a = ((yon + (r() - 0.5) * 26) * Math.PI) / 180, b = u * (0.55 + 0.9 * r()), [x, y] = l[i], dx = Math.sin(a) * b, dy = Math.cos(a) * b; o += `<path d="M${s(x - dx * 0.5 - dy * 0.12)} ${s(y - dy * 0.5 + dx * 0.12)}Q${s(x + dx * 0.3 + dy * 0.1)} ${s(y + dy * 0.3 - dx * 0.1)} ${s(x + dx)} ${s(y + dy)}Q${s(x + dx * 0.2 - dy * 0.28)} ${s(y + dy * 0.2 + dx * 0.28)} ${s(x - dx * 0.5 - dy * 0.12)} ${s(y - dy * 0.5 + dx * 0.12)}Z" fill="${renk}" stroke="${renk}" stroke-width="${s(kalin * 0.3)}" stroke-linejoin="round"/>`; }
      return o;
    },
    /** Tarama: eğri boyunca aynı yöne inen kısa mürekkep çizgileri. Gölgenin kenarına konur. */
    tara: (p, aci, { boy = 22, adim = 9, kalin = 2.3, renk = M, op = 0.62, tohum = 11 } = {}) => {
      const r = zar(tohum), l = ornekle(e(p)), k = stil.tarama; let o = '', yolda = 0, sira = 0, kume = 5; if (!k) return o;
      for (let i = 1; i < l.length; i++) { yolda += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); if (yolda < adim / k) continue; yolda = 0; if (++sira > kume) { sira = 0; kume = 4 + Math.round(r() * 6); yolda = -adim * (1.5 + 3 * r()); } const a = ((aci * 0.62 + (r() - 0.5) * 14) * Math.PI) / 180, b = boy * (0.75 + 0.9 * Math.sin((Math.PI * (sira + 0.6)) / (kume + 1.2)) + 0.25 * r()), [x, y] = l[i], dx = Math.sin(a) * b, dy = Math.cos(a) * b; const d = [[x, y], [x + dx * 0.5 + dy * 0.06, y + dy * 0.5 - dx * 0.06], [x + dx, y + dy]], q = ornekle(d, false, 5), w = kalin / 2; o += `<path d="M${q.map(([a1, b1], j) => { const g = w * (1 - j / q.length); return `${s(a1 + (dy / b) * g)} ${s(b1 - (dx / b) * g)}`; }).join('L')}L${q.slice().reverse().map(([a1, b1], j) => { const g = w * ((j + 1) / q.length); return `${s(a1 - (dy / b) * g)} ${s(b1 + (dx / b) * g)}`; }).join('L')}Z" fill="${renk}" opacity="${op}"/>`; }
      return o;
    },
  };
  return T;
}
/** El çizimi titremesi ve kâğıt dokusu: ince tane, üstüne geniş ve soluk lekeler. Süzgeç parçanın kendi koordinatında çalışır, bu yüzden aynı baş her gözde aynı çıkar. */
export const suzgec = (id, [x, y, en, boy], { titreme, doku }) => `<filter id="${id}" filterUnits="userSpaceOnUse" x="${x}" y="${y}" width="${en}" height="${boy}" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="2" seed="7" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="${titreme}" xChannelSelector="R" yChannelSelector="G" result="c"/><feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="3" result="g"/><feColorMatrix in="g" values="0 0 0 0 0.16  0 0 0 0 0.09  0 0 0 0 0.05  ${s(0.7 * doku)} 0 0 0 ${s(-0.31 * doku)}" result="k"/><feTurbulence type="fractalNoise" baseFrequency="0.028 0.02" numOctaves="3" seed="12" result="l"/><feColorMatrix in="l" values="0 0 0 0 0.24  0 0 0 0 0.13  0 0 0 0 0.05  ${s(0.34 * doku)} 0 0 0 ${s(-0.155 * doku)}" result="m"/><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="1" seed="21" result="h"/><feColorMatrix in="h" values="0 0 0 0 1  0 0 0 0 0.96  0 0 0 0 0.86  0 ${s(0.8 * doku)} 0 0 ${s(-0.38 * doku)}" result="n"/><feMerge result="z"><feMergeNode in="m"/><feMergeNode in="k"/><feMergeNode in="n"/></feMerge><feComposite in="z" in2="c" operator="in" result="b"/><feMerge><feMergeNode in="c"/><feMergeNode in="b"/></feMerge></filter>`;
