/** Temizlenen sesin zaman haritası. Duraklar kısalınca ham kayıttaki an, temiz seste başka yere düşer; bu dosya yeni yerini bulur. */

/** Temiz sese giren bölüm: ham kayıttaki başı, temiz sesteki başı ve uzunluğu (ms). */
export type HaritaParcasi = [ham: number, temiz: number, sure: number];
/** Ham kayıttaki anı temiz sese çevirir. An atılan bir duraktaysa durağın kesildiği yer döner. Boş harita: iki ses aynı uzunluktadır. */
export function temizeCevir(h: readonly HaritaParcasi[], ms: number): number { if (!h.length) return ms; let son = 0; for (const [ham, temiz, sure] of h) { if (ms < ham) return temiz; if (ms <= ham + sure) return temiz + ms - ham; son = temiz + sure; } return son; }
