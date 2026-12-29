/** Ölçüme göre temizleme süzgeçleri. Gerekmeyen süzgeç uygulanmaz; temiz kayda bu yüzden az dokunulur. Dosya okumaz, FFmpeg çalıştırmaz. */
import type { Cozumleme } from './cozumle.ts';
import { orandan, sinirla } from './dsp.ts';

/** Telefonda izlenen konuşmanın hedefi. Tavan, video sesinin sıkıştırılırken biraz yükselen tepesine yer bırakır. */
export const HEDEF_LUFS = -16, TAVAN_DBTP = -1.8;
/** Süzgeçlerin içinde konuşma hep bu düzeydedir (dBFS, RMS); eşikler kaydın kendi yüksekliğine bağlı kalmaz. */
const IC_DUZEY = -20;
/** afftdn sesi 25 ms geciktirir ve bunu bildirmez; aynı miktar baştan atılır (48 kHz örnek). */
const GURULTU_GECIKME = 1200;
/** Aralar konuşmanın bu kadar altındaysa gürültü duyulmaz (dB). */
const SESSIZ_ARA = 52;
/** Konuşurken en çok bu kadar gürültü alınır (dB). Fazlası sesi robotlaştırır; kalanı durakları kısarak gider. */
const GURULTU_EN = 12;
const s = (x: number, n = 1) => x.toFixed(n);

/** lra: bölümler arasındaki yükseklik farkı (LU). tepeFarki: tepe ile ortalama arasındaki fark (dB). Döner: FFmpeg süzgeçleri. */
export function zincirKur(c: Cozumleme, lra: number, tepeFarki: number): string[] {
  const l = [`volume=${s(IC_DUZEY - c.konusma, 2)}dB:precision=float`], ekle = (kosul: boolean, x: string) => { if (kosul) l.push(x); }, f = c.araFarki, azalt = f === null ? 0 : sinirla(SESSIZ_ARA - f, 0, GURULTU_EN), u = c.ugultu, gurultulu = f !== null && f < 40;
  ekle(c.sarsinti > -32, 'highpass=f=70:p=2');
  if (u && u.belirginlik > 10 && (f ?? 99) < SESSIZ_ARA + 8) l.push(...[1, 2, 3].map((k) => `equalizer=f=${u.hz * k}:t=q:w=14:g=-${k === 1 ? 18 : 12}`));
  ekle(azalt >= 2, `apad=pad_len=${GURULTU_GECIKME},afftdn=nr=${s(azalt)}:nf=${s(sinirla(IC_DUZEY - (f ?? 0) + 11, -80, -20))},atrim=start_sample=${GURULTU_GECIKME},asetpts=N/SR/TB`);
  // Tını: küçük sapma kişinin kendi sesidir, dokunulmaz. Gürültülü kayıtta tiz yükseltilmez, gürültü de yükselirdi
  const kisma = (sapma: number, olu: number) => -sinirla((sapma - olu) * 0.45, 0, 4), acma = (sapma: number) => (gurultulu ? 0 : sinirla((-sapma - 0.5) * 0.4, 0, 2.5)), { kalin, boguk, varlik, hava } = c.tini, parlak = kisma(varlik, 2) || acma(varlik), tiz = kisma(hava, 3) || acma(hava);
  ekle(kisma(kalin, 3) < -0.5, `equalizer=f=115:t=q:w=0.9:g=${s(kisma(kalin, 3))}`); ekle(kisma(boguk, 2.5) < -0.5, `equalizer=f=290:t=q:w=1:g=${s(kisma(boguk, 2.5))}`); ekle(Math.abs(parlak) >= 0.5, `equalizer=f=3500:t=q:w=0.8:g=${s(parlak)}`); ekle(Math.abs(tiz) >= 0.5, `highshelf=f=7500:t=q:w=0.7:g=${s(tiz)}`);
  ekle(c.patlama > 0, `adynamicequalizer=mode=cutabove:dftype=lowpass:dfrequency=80:tftype=lowshelf:tfrequency=110:tqfactor=0.7:threshold=${s(orandan(IC_DUZEY - 8), 4)}:ratio=3:range=${s(orandan(10), 2)}:attack=3:release=90`);
  ekle(lra > 4 || tepeFarki > 14, `acompressor=threshold=${s(orandan(IC_DUZEY), 4)}:ratio=1.8:attack=18:release=220:knee=4:detection=rms`); return l;
}
/** Hedef yükseklik ve tepe sınırı. Sınırlayıcı dört kat hızda çalışır, örnekler arası tepeyi de görür. ornek: çıktının uzunluğu. */
export const sonSuzgec = (kazanc: number, ornek: number) => `volume=${s(kazanc, 2)}dB:precision=float,aresample=192000,alimiter=limit=${orandan(TAVAN_DBTP).toFixed(4)}:attack=3:release=60:level=0:latency=1,aresample=48000,apad=whole_len=${ornek},atrim=end_sample=${ornek}`;
