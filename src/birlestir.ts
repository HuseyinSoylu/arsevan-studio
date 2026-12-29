/** Kişi yazarken komutlar da aynı videoyu değiştirebilir. Kişinin değiştirdiği yer kalır, gerisi komutların yazdığı hâli alır. */
type Nesne = Record<string, unknown>;
const nesneMi = (x: unknown): x is Nesne => typeof x === 'object' && x !== null && !Array.isArray(x), esit = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** temel: iki tarafın da başladığı hâl. İkisi de aynı yeri değiştirdiyse kişininki kalır. */
export function birlestir(temel: unknown, benim: unknown, onun: unknown): unknown {
  if (esit(benim, temel)) return onun; if (esit(onun, temel)) return benim;
  if (nesneMi(benim) && nesneMi(onun)) { const t = nesneMi(temel) ? temel : {}; return Object.fromEntries([...new Set([...Object.keys(onun), ...Object.keys(benim)])].map((k) => [k, birlestir(t[k], benim[k], onun[k])] as const).filter(([, v]) => v !== undefined)); }
  // Bölüm sayısını yalnız biri değiştirdiyse ortak bölümler tek tek birleşir. İkisi de değiştirdiyse kişinin listesi kalır.
  if (Array.isArray(benim) && Array.isArray(onun) && Array.isArray(temel)) { if (benim.length !== temel.length && onun.length !== temel.length) return benim; const uzun = benim.length === temel.length ? onun : benim, l = uzun.map((x: unknown, i) => (i < temel.length ? birlestir(temel[i], i < benim.length ? benim[i] : temel[i], i < onun.length ? onun[i] : temel[i]) : x)); return l.concat(benim.slice(l.length).filter((x: unknown, i) => !esit(x, temel[l.length + i]))); }
  return benim;
}
/** Yeni hâli var olan nesnelerin içine yazar. Ekrandaki alanlar bu nesneleri tutar; yenisi konsaydı kişinin yazdığı eskisine giderdi. */
export function yerlestir(hedef: Nesne, kaynak: Nesne): void {
  for (const k of Object.keys(hedef)) if (!(k in kaynak)) delete hedef[k];
  for (const [k, v] of Object.entries(kaynak)) { const e = hedef[k]; if (nesneMi(e) && nesneMi(v)) yerlestir(e, v); else if (Array.isArray(e) && Array.isArray(v)) { e.length = Math.min(e.length, v.length); v.forEach((x: unknown, i) => { if (nesneMi(e[i]) && nesneMi(x)) yerlestir(e[i], x); else e[i] = x; }); } else hedef[k] = v; }
}
