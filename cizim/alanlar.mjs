/** Karakter dosyasının alanları: varsayılanlar ve denetim. Yanlış veya eksik alanı düz Türkçe söyler. */
import { TIPLER } from './bas.mjs';
import { TIPLER_BEDEN } from './beden.mjs';
import { acik, koyu } from './cizgi.mjs';
import { SACLAR, SAPKALAR } from './sac.mjs';

const RENK = /^#[0-9a-f]{6}$/i, liste = (l) => l.map((x) => `"${x}"`).join(', '), adet = (x) => (typeof x === 'string' ? `"${x.slice(0, 40)}"` : Array.isArray(x) ? 'bir liste' : JSON.stringify(x)?.slice(0, 40) ?? String(x));
/** İki kelime arasındaki harf farkı; "bunu mu demek istedin" için. */
function fark(a, b) { const d = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { let o = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const y = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, o + (a[i - 1] === b[j - 1] ? 0 : 1)); o = y; } } return d[b.length]; }
const yakin = (x, l) => { const s = [...l].sort((a, b) => fark(String(x).toLowerCase(), a.toLowerCase()) - fark(String(x).toLowerCase(), b.toLowerCase()))[0]; return s && fark(String(x).toLowerCase(), s.toLowerCase()) <= Math.max(2, s.length / 3) ? ` "${s}" mı demek istedin?` : ''; };

// ---------- Alan türleri. Her biri (değer, yer, hatalar) alır, düzgün değeri döndürür ----------
const sayi = (alt, ust, vars) => ({ vars, bak: (v, y, h) => (typeof v !== 'number' || !Number.isFinite(v) ? h(`${y} bir sayı olsun, ${alt} ile ${ust} arasında. Şu an ${adet(v)}.`) : v < alt || v > ust ? h(`${y} ${alt} ile ${ust} arasında olsun. Şu an ${v}.`) : v) });
const secim = (l, vars) => ({ vars, bak: (v, y, h) => (l.includes(v) ? v : h(`${y} şunlardan biri olsun: ${liste(l)}. Şu an ${adet(v)}.${yakin(v, l)}`)) });
const renk = (vars) => ({ vars, bak: (v, y, h) => (typeof v === 'string' && RENK.test(v) ? v.toLowerCase() : h(`${y} "#c98d5a" gibi altı haneli bir renk olsun. Şu an ${adet(v)}.`)) });
const renkVeya = (vars) => ({ vars, bak: (v, y, h) => (v === null || v === false ? null : renk().bak(v, y, h)) });
const evet = (vars) => ({ vars, bak: (v, y, h) => (typeof v === 'boolean' ? v : h(`${y} true veya false olsun. Şu an ${adet(v)}.`)) });
const zorunlu = (t, ne) => ({ ...t, zorunlu: ne });
const nokta = (v, y, h, en = 2) => { if (!Array.isArray(v) || v.length < en) return h(`${y} en az ${en} noktalı bir liste olsun: [[x, y], [x, y], ...].`); const i = v.findIndex((p) => !Array.isArray(p) || p.length < 2 || !Number.isFinite(p[0]) || !Number.isFinite(p[1])); return i >= 0 ? h(`${y} listesinin ${i + 1}. noktası [x, y] olsun. Şu an ${adet(v[i])}.`) : v; };
const noktalar = (en, vars) => ({ vars, bak: (v, y, h) => (v === null ? null : nokta(v, y, h, en)) });
const TURLER = { sekil: 3, leke: 3, cizgi: 2, serit: 2, daire: 0, tuy: 0 };
/** Araçların döndürdüğü tarifler. */
function tarifler(v, y, h) {
  if (!Array.isArray(v)) return h(`${y} bir liste olsun: [sekil(...), cizgi(...)].`);
  return v.flat(3).filter(Boolean).map((t, i) => {
    const yer = `${y} listesinin ${i + 1}. çizimi`; if (typeof t !== 'object' || !(t.tur in TURLER)) return h(`${yer} sekil, leke, cizgi, serit, daire veya tuy ile yazılsın. Şu an ${adet(t)}.`);
    if (TURLER[t.tur]) nokta(t.noktalar, `${yer} (${t.tur})`, h, TURLER[t.tur]); if (t.tur === 'daire' && ![...t.yer, t.en, t.boy].every(Number.isFinite)) h(`${yer} (daire) sayıları eksik: daire(x, y, en, renk).`); if (t.tur === 'tuy' && !(Array.isArray(t.alan) && t.alan.length === 4 && t.alan.every(Number.isFinite))) h(`${yer} (tuy) alanı [sol, üst, sağ, alt] olsun.`);
    if (!(t.renk == null && ['cizgi', 'tuy'].includes(t.tur)) && !(typeof t.renk === 'string' && RENK.test(t.renk))) h(`${yer} (${t.tur}) rengi "#c98d5a" gibi olsun. Şu an ${adet(t.renk)}.`); if (t.golge) nokta(t.golge, `${yer} golge`, h, 3); if (t.ic) t.ic = tarifler(t.ic, `${yer} ic`, h) ?? []; return t;
  });
}
const cizim = () => ({ vars: [], bak: tarifler });

// ---------- Alanlar ----------
const TARZLAR = { murekkep: { kontur: 6, agirlik: 1.4, titreme: 5, doku: 1, tuy: 1, tarama: 1, golge: 1, murekkep: '#17110f' }, temiz: { kontur: 5, agirlik: 0.5, titreme: 0, doku: 0, tuy: 0.25, tarama: 0, golge: 0.8, murekkep: '#1f1b24' }, kalem: { kontur: 3.6, agirlik: 0, titreme: 8, doku: 1.3, tuy: 1.7, tarama: 1.8, golge: 0.6, murekkep: '#2b2622' }, keceli: { kontur: 9, agirlik: 2.2, titreme: 7, doku: 0.5, tuy: 0.45, tarama: 0, golge: 0.9, murekkep: '#120e10' } };
const HAYVAN = (k) => k.bas.tip !== 'insan', DESENLER = ['duz', 'cizgili', 'cubuk', 'kareli', 'puantiye'];
/** Bölümler sırayla okunur; varsayılan bir işlevse o ana kadar okunan karaktere bakar. */
const ALANLAR = {
  stil: (k, x) => { const t = TARZLAR[x.tarz] ?? TARZLAR.murekkep; return { tarz: secim(Object.keys(TARZLAR), 'murekkep'), kontur: sayi(2, 14, t.kontur), agirlik: sayi(0, 4, t.agirlik), titreme: sayi(0, 14, t.titreme), doku: sayi(0, 2, t.doku), tuy: sayi(0, 2, t.tuy), tarama: sayi(0, 2, t.tarama), golge: sayi(0, 1, t.golge), murekkep: renk(t.murekkep) }; },
  bas: (k, x) => {
    const t = x.tip, ten = k.renk0; return { tip: zorunlu(secim(Object.keys(TIPLER)), `başın biçimini yaz: ${liste(Object.keys(TIPLER))}`), deri: secim(['tuylu', 'duz'], t === 'insan' ? 'duz' : 'tuylu'), kafa: noktalar(8, null), sakal: secim(['yok', ...(t === 'insan' ? ['kirli'] : []), 'kisa', 'uzun', 'keci'], 'yok'), killar: renk(t === 'insan' ? '#3a2c26' : koyu(ten, 0.4)),
      ...(t === 'insan' ? { yuz: secim(['oval', 'yuvarlak', 'koseli', 'sivri'], 'oval'), burun: secim(['normal', 'kucuk', 'buyuk', 'kemerli', 'yuvarlak'], 'normal'), burunRenk: renk(acik(ten, 0.16)), biyik: secim(['yok', 'ince', 'pala', 'gur'], 'yok'), cizgiler: sayi(0, 2, 0), allik: renkVeya(null) } : {}),
      ...(t === 'kisa-burun' ? { yanak: secim(['tuylu', 'yuvarlak', 'dar'], 'yuvarlak'), burun: secim(['ucgen', 'iri', 'domuz'], 'ucgen'), burunRenk: renk('#d58d82'), agizCevre: renk(acik(ten, 0.6)), biyik: secim(['yok', 'kedi', 'ince', 'pala', 'gur'], 'yok') } : {}),
      ...(t === 'uzun-burun' ? { burunBoy: sayi(0.5, 1.15, 1), burun: secim(['delik', 'uc'], 'delik'), burunRenk: renk('#3a2c28'), burunAlt: renk(acik(ten, 0.45)), sarkma: sayi(0, 1, 0), akit: renkVeya(null) } : {}), ...(t === 'uzun-boyun' ? { burunAlt: renk(ten), sarkma: sayi(0, 1, 0.2) } : {}),
      ...(t === 'gaga' ? { gaga: secim(['sivri', 'kivrik', 'yassi'], 'sivri'), gagaRenk: renk('#e2a23b'), yanakRenk: renkVeya(null) } : {}), ...(t !== 'insan' ? { desen: secim(['yok', 'cizgili', 'benekli'], 'yok'), desenRenk: renk(koyu(ten, 0.45)) } : {}) };
  },
  renk: (k) => { const t = k.renk0; return { ten: zorunlu(renk(), 'derinin veya tüyün rengini yaz, örneğin ten: "#c98d5a"'), tenG: renk(koyu(t, 0.27)), tenA: renk(acik(t, 0.32)), tuyC: renk(koyu(t, 0.52)), goz: renk('#6a3c1e'), gozAki: renk('#fffaf0'), agiz: renk('#46191b'), dil: renk('#d9737a'), dis: renk('#fbf3df'), tirnak: renk(k.bas.tip === 'insan' ? acik(t, 0.45) : acik(t, 0.55)), tirnakA: renk('#fff6e6') }; },
  oran: (k) => ({ bas: sayi(0.75, 1.3, 1), boyun: sayi(0.6, 1.4, 1), boyunBoy: sayi(0.6, 2.2, 1), omuz: sayi(0.75, 1.4, 1), bel: sayi(0.7, 1.5, 1), etek: sayi(0.75, 1.5, 1), govde: sayi(0.75, 1.2, 1), kol: sayi(0.75, 1.35, 1), bacak: sayi(0.5, 1.1, 1), bacakEn: sayi(0.7, 1.35, 1), ayak: sayi(0.8, 1.35, 1) }),
  goz: (k) => ({ tip: secim(['yuvarlak', 'badem', 'nokta'], k.bas.tip === 'insan' ? 'badem' : 'yuvarlak'), boy: sayi(0.6, 1.4, 1), kapak: sayi(0, 0.6, 0.24), iris: sayi(0.6, 1.4, 1), bebek: secim(['yuvarlak', 'dikey'], 'yuvarlak'), kirpik: evet(false), torba: evet(false) }),
  kas: (k) => ({ tip: secim(['ince', 'normal', 'gur', 'yok'], k.bas.tip === 'gaga' ? 'ince' : 'normal'), renk: renk(koyu(k.renk.ten, 0.8)), egim: sayi(-1, 1, 0) }),
  agiz: () => ({ durus: sayi(-1, 1, 0), dudak: renkVeya(null), kopek: evet(false) }),
  kulak: (k, x) => ({ tip: secim(['yok', 'insan', 'sivri', 'yuvarlak', 'uzun', 'at', 'yaprak', 'sarkik', 'puskul', 'keci'], k.boynuz0 === 'keci' ? 'keci' : { 'insan': 'insan', 'kisa-burun': 'yuvarlak', 'uzun-burun': 'at', 'uzun-boyun': 'yaprak', 'gaga': 'yok' }[k.bas.tip]), boy: sayi(0.5, 1.6, 1), egim: sayi(-60, 60, 0), renk: renk(k.renk.ten), ic: renk(x.tip === 'insan' ? k.renk.tenG : koyu(acik(k.renk.ten, 0.2), 0.3)) }),
  boynuz: () => ({ tip: secim(['yok', 'kisa', 'ince', 'kivrik', 'dal', 'manda', 'gergedan', 'keci'], 'yok'), renk: renk('#d8c39a'), boy: sayi(0.5, 1.5, 1), ikinci: evet(false) }),
  sac: (k) => ({ tip: secim(['yok', 'ozel', ...Object.keys(SACLAR)], k.bas.tip === 'insan' ? 'kisa' : 'yok'), renk: renk('#4a342b'), bag: renk('#b4493a'), arka: cizim(), on: cizim() }),
  govde: (k, x) => ({ tip: secim(TIPLER_BEDEN.govde, 'tisort'), renk: renk(x.tip === 'yok' ? k.renk.ten : '#5f8bb8'), yaka: renk(typeof x.renk === 'string' && RENK.test(x.renk) ? x.renk : '#5f8bb8'), ic: renkVeya(x.tip === 'yelek' ? null : '#ecdfc8'), karin: renkVeya(null), cep: evet(true), desen: secim(DESENLER, 'duz'), desenRenk: renk('#ecdfc8') }),
  kol: (k, x) => ({ tip: secim(TIPLER_BEDEN.kol, { tisort: 'kisa', yok: 'yok', yelek: k.govde.ic ? 'uzun' : 'yok' }[k.govde.tip] ?? 'uzun'), renk: renk(k.govde.tip === 'yelek' && k.govde.ic ? k.govde.ic : k.govde.renk), manset: secim(['duz', 'dugme', 'lastik'], { gomlek: 'dugme', kazak: 'lastik', hirka: 'lastik', mont: 'lastik' }[k.govde.tip] ?? 'duz'), desen: secim(DESENLER, k.govde.desen), desenRenk: renk(k.govde.desenRenk) }),
  bacak: (k) => ({ tip: secim(TIPLER_BEDEN.bacak, k.govde.tip === 'yok' ? 'yok' : 'pantolon'), renk: renk('#4c526e'), utu: evet(false), desen: secim(DESENLER, 'duz'), desenRenk: renk('#ecdfc8') }),
  ayak: (k, x) => { const t = k.bacak.tip === 'yok' && HAYVAN(k) ? (k.bas.tip === 'gaga' ? 'kus' : 'pati') : 'kundura', s = x.tip ?? t; return { tip: secim(TIPLER_BEDEN.ayak, t), renk: renk({ kus: k.bas.gagaRenk ?? '#e2a23b', toynak: '#4b3a34', terlik: '#e6cfb6', spor: '#d9574a' }[s] ?? '#5a4638'), taban: renk({ spor: '#f4ead6', terlik: '#a98a72' }[s] ?? '#2e211b') }; },
  ek: () => Object.fromEntries(['basArka', 'boyun', 'yuz', 'basUst', 'govde', 'yaka', 'kol', 'kolTen', 'kolYakin', 'bacak'].map((a) => [a, cizim()])),
};
const TAKI = { kravat: '#3b4468', papyon: '#a33b3b', atki: '#d8b13a', onluk: '#b4493a', kusak: '#6d4026', kolye: '#d9b45c', gozluk: '#2a2422', sapka: '#5b4a3c' };

/** Dosyayı okur, eksikleri doldurur. Yanlış varsa hepsini tek hatada söyler. */
export function karakterOku(modul) {
  const x0 = modul && typeof modul.default === 'object' && modul.default ? { ...modul, ...modul.default } : modul, h = [], hata = (m) => { h.push(m); return undefined; }, bitir = () => { throw new Error(`Karakter dosyasında düzeltilecek yer var:\n${h.map((x) => `- ${x}`).join('\n')}`); };
  if (!x0 || typeof x0 !== 'object') { hata('Dosya boş. En yakın örneği kopyalayıp değiştir.'); bitir(); }
  const adlar = ['ad', 'aksesuar', ...Object.keys(ALANLAR)]; for (const a of Object.keys(x0)) if (a !== 'default' && !adlar.includes(a)) hata(`"${a}" diye bir bölüm yok.${yakin(a, adlar)} Bölümler: ${adlar.join(', ')}.`);
  const k = { ad: '' }; if (typeof x0.ad !== 'string' || !x0.ad.trim()) hata('Eksik alan: ad. Karakterin adını yaz, örneğin export const ad = \'Şevket\';'); else k.ad = x0.ad.trim();
  k.boynuz0 = x0.boynuz?.tip; k.renk0 = RENK.test(x0.renk?.ten ?? '') ? x0.renk.ten : '#c98d5a';
  for (const [bolum, yap] of Object.entries(ALANLAR)) {
    let x = x0[bolum] ?? {}; if (bolum === 'stil' && typeof x === 'string') x = { tarz: x }; if (typeof x !== 'object' || Array.isArray(x)) { hata(`${bolum} süslü ayraç içinde yazılsın: export const ${bolum} = { ... };`); x = {}; }
    const l = yap(k, x), s = (k[bolum] = {}); for (const a of Object.keys(x)) if (!(a in l)) hata(`${bolum} içinde "${a}" diye bir alan yok.${yakin(a, Object.keys(l))} Buraya yazılabilenler: ${Object.keys(l).join(', ')}.`);
    for (const [a, t] of Object.entries(l)) if (x[a] === undefined) { if (t.zorunlu) hata(`Eksik alan: ${bolum}.${a}. ${t.zorunlu[0].toUpperCase()}${t.zorunlu.slice(1)}.`); s[a] = t.vars; } else s[a] = t.bak(x[a], `${bolum}.${a}`, hata) ?? t.vars;
    if (bolum === 'bas' && !TIPLER[k.bas.tip]) bitir(); if (bolum === 'renk') s.ten ??= k.renk0;
  }
  const l = x0.aksesuar ?? []; k.aksesuar = !Array.isArray(l) ? (hata("aksesuar köşeli ayraç içinde yazılsın: export const aksesuar = [{ tip: 'kravat', renk: '#3b4468' }];"), []) : l.map((x, i) => {
    const y = `aksesuar listesinin ${i + 1}. sırası`, z = typeof x === 'string' ? { tip: x } : x ?? {}, tip = secim(Object.keys(TAKI)).bak(z.tip, `${y} tip`, hata), izin = ['tip', 'renk', ...(tip === 'sapka' ? ['bicim'] : [])]; for (const a of Object.keys(z)) if (!izin.includes(a)) hata(`${y}: "${a}" diye bir alan yok. Yazılabilenler: ${izin.join(', ')}.`);
    return { tip, renk: z.renk === undefined ? TAKI[tip] : renk().bak(z.renk, `${y} renk`, hata), ...(tip === 'sapka' ? { bicim: secim(Object.keys(SAPKALAR)).bak(z.bicim ?? 'kasket', `${y} bicim`, hata) } : {}) };
  });
  if (h.length) bitir(); k.cam = k.aksesuar.some((x) => x.tip === 'gozluk'); k.R = { sakalli: !['yok', 'kirli'].includes(k.bas.sakal), ...k.renk, kas: k.kas.renk, tuylu: k.bas.deri === 'tuylu' }; return k;
}
