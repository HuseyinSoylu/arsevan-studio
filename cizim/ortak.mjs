/** Karakter dosyasının araçları. Hepsi yalnız tarif döndürür; çizgi kalınlığını, dokuyu ve oranı takım verir. Nokta [x, y] veya köşe için [x, y, 1] yazılır. */
export { acik, koyu } from './cizgi.mjs';
/** Konturlu, içi boyalı kapalı şekil. secenek: { kontur: çizgi kalınlığı (0 çizgisiz), golge: gölgenin noktaları, ic: şeklin içinde kalan tarifler } */
export const sekil = (noktalar, renk, secenek = {}) => ({ tur: 'sekil', noktalar, renk, ...secenek });
/** Çizgisiz boya. Desen, leke ve yama için. */
export const leke = (noktalar, renk) => ({ tur: 'leke', noktalar, renk });
/** Uçları incelen çizgi. Renk verilmezse mürekkep rengidir. */
export const cizgi = (noktalar, kalin = 4, renk = null) => ({ tur: 'cizgi', noktalar, kalin, renk });
/** Eni aynı kalan şerit: askı, kayış, dikiş. kontur: iki yanındaki çizgi. */
export const serit = (noktalar, kalin, renk, kontur = 4) => ({ tur: 'serit', noktalar, kalin, renk, kontur });
/** Daire veya elips. boy verilmezse dairedir. */
export const daire = (x, y, en, renk, { boy = en, kontur = 3 } = {}) => ({ tur: 'daire', yer: [x, y], en, boy, renk, kontur });
/** Dağınık kısa çizgiler. alan: [sol, üst, sağ, alt]; aci: 0 aşağı, 90 sağa. */
export const tuy = (alan, sayi, aci, renk, boy = 14) => ({ tur: 'tuy', alan, sayi, aci, renk, boy });
