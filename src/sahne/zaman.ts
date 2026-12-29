export const kis = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ara = (a: number, b: number, t: number) => a + (b - a) * t;
export const yumusak = (a: number, b: number, x: number) => { const t = kis((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Aynı sayıya hep aynı sonucu verir, 0-1. */
export const rasgele = (n: number) => { let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b); x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
