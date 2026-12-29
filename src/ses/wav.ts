/** Tek kanallı 16 bit WAV yazar. */
export function wavYaz(pcm: Float32Array, hz: number): Uint8Array<ArrayBuffer> {
  const n = pcm.length, b = new Uint8Array(44 + n * 2), d = new DataView(b.buffer), yaz = (i: number, m: string) => { for (let j = 0; j < m.length; j++) d.setUint8(i + j, m.charCodeAt(j)); };
  yaz(0, 'RIFF'); d.setUint32(4, 36 + n * 2, true); yaz(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, hz, true); d.setUint32(28, hz * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); yaz(36, 'data'); d.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) { const x = Math.max(-1, Math.min(1, pcm[i]!)); d.setInt16(44 + i * 2, Math.round(x * 32767), true); } return b;
}
/** wavYaz'ın yazdığı sesi okur; başka biçimde boş döner. */
export function wavOku(b: Uint8Array, hz: number): Float32Array | null {
  const d = new DataView(b.buffer, b.byteOffset, b.byteLength), yazi = (i: number, n: number) => String.fromCharCode(...b.subarray(i, i + n)); if (b.length < 46 || yazi(0, 4) !== 'RIFF' || yazi(8, 8) !== 'WAVEfmt ' || d.getUint32(16, true) !== 16 || d.getUint16(20, true) !== 1 || d.getUint16(22, true) !== 1 || d.getUint32(24, true) !== hz || d.getUint16(34, true) !== 16 || yazi(36, 4) !== 'data' || 44 + d.getUint32(40, true) !== b.length) return null;
  const x = new Float32Array((b.length - 44) >> 1); for (let i = 0; i < x.length; i++) x[i] = d.getInt16(44 + i * 2, true) / 32767; return x;
}
/** Bütün kanalların ortalaması. */
export function tekKanal(kanallar: Float32Array[]): Float32Array { const ilk = kanallar[0]; if (!ilk) return new Float32Array(0); if (kanallar.length === 1) return ilk; const c = new Float32Array(ilk.length); for (const k of kanallar) for (let i = 0; i < c.length; i++) c[i]! += k[i]! / kanallar.length; return c; }
export const tepeDb = (pcm: Float32Array) => { let t = 0; for (const x of pcm) t = Math.max(t, Math.abs(x)); return 20 * Math.log10(t + 1e-9); };
