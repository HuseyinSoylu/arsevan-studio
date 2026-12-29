/** Yama ve ikinci çizim hesabını sayfadan ayrı yapar; önizleme bu sırada donmaz. */
import { type HazirSahne, resimleri, type SetGirdisi, setKurSahne } from './set.ts';

export type SetIstegi = SetGirdisi & { no: number };
export type SetYaniti = { no: number; set: HazirSahne } | { no: number; hata: string };
onmessage = ({ data: { no, ...girdi } }: MessageEvent<SetIstegi>) => {
  const yaz = postMessage as (y: SetYaniti, d?: Transferable[]) => void;
  try { const set = setKurSahne(girdi); yaz({ no, set }, resimleri(set)); } catch (h) { yaz({ no, hata: h instanceof Error ? h.message : String(h) }); }
};
