/** Resmî belgedeki yanıt biçimini taklit eden yerel sunucu. Google'a hiçbir istek gitmez. */
import { createServer, type IncomingHttpHeaders, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
export interface Istek { yol: string; basliklar: IncomingHttpHeaders; govde: Record<string, unknown> }
export type Yanit = { durum: number; govde: string; basliklar?: Record<string, string> } | 'susar';
export async function sahteGemini(yanit: () => Yanit): Promise<{ adres: string; istekler: Istek[]; kapat: () => Promise<void>; bekle: () => Promise<void> }> {
  const istekler: Istek[] = []; let geldi: () => void; const ilk = new Promise<void>((r) => { geldi = r; });
  const s: Server = createServer((i, y) => { if (i.method !== 'POST') { y.writeHead(404).end(); return; } /* açık kapı arayan başka bir program; uygulamanın isteği değildir, sayılmaz */ let m = ''; i.on('data', (d: Buffer) => { m += d; }); i.on('end', () => { istekler.push({ yol: i.url!, basliklar: i.headers, govde: JSON.parse(m) as Record<string, unknown> }); const v = yanit(); if (v !== 'susar') { y.writeHead(v.durum, { 'Content-Type': 'application/json', ...v.basliklar }); y.end(v.govde); } geldi(); }); });
  await new Promise<void>((r) => { s.listen(0, '127.0.0.1', r); }); return { adres: `http://127.0.0.1:${(s.address() as AddressInfo).port}`, istekler, bekle: () => ilk, kapat: () => new Promise((r) => { s.closeAllConnections(); s.close(() => r()); }) };
}
export const cevap = (content: object[], status = 'completed') => ({ durum: 200, govde: JSON.stringify({ id: 'v1_deneme', object: 'interaction', status, steps: [{ type: 'thought', signature: 'x' }, { type: 'model_output', content }], usage: { total_tokens: 10 } }) });
export const hataCevabi = (durum: number, code: string, message: string) => ({ durum, govde: JSON.stringify({ error: { code, message } }) });
