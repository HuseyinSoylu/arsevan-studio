/** Gemini'nin değişmeyen bilgileri. Fiyatlar resmî sayfadan elle doğrulanır; tarih ekranda görünür. */
export const GEMINI = {
  dogrulandi: '29.12.2026', fiyatSayfasi: 'https://aistudio.google.com/docs/pricing', anahtarSayfasi: 'https://aistudio.google.com/api-keys',
  /** 1 Ocak 2027'den geçerli fiyat yazılır (1 milyon token için USD); öncesinde yarısıdır, tahmin düşük çıkmaz. */
  metin: { model: 'gemini-3.8-flash', girdi: 1.5, cikti: 7.5, enCokCikti: 4000 },
  /** Saydam PNG veren tek model. Ücretsiz katmanı yoktur. */
  gorsel: { model: 'gemini-nano-banana-3', gorselBasi: 0.0336 },
} as const;
export type GeminiIsi = 'sahne' | 'karakter' | 'arkaPlan';
export interface GeminiIstegi { is: GeminiIsi; istem: string; onay: boolean }
/** Onay penceresinde gösterilen en yüksek tahmin (USD). Türkçede bir token yaklaşık 3 karakter sayılır. */
export const enCokUcret = (is: GeminiIsi, istem: string): number => is === 'sahne' ? ((istem.length / 3 + 300) * GEMINI.metin.girdi + GEMINI.metin.enCokCikti * GEMINI.metin.cikti) / 1e6 : GEMINI.gorsel.gorselBasi + (istem.length / 3) * 1.5e-6 + 2000 * 7.5e-6;
