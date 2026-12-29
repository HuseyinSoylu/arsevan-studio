/**
 * Örnek öbür kişiler: gülümseyen komşu teyze ve uykulu leylek postacı. dosyalar/yan.mjs olarak kopyalanır.
 * kisi({ ... }) içine karakter.mjs dosyasındaki alanlar yazılır, hepsi ALANLAR.md dosyasındadır. Yalnız renk.ten ve bas.tip şarttır.
 * Duruşunu, şaşkın hâlini ve konuşurken oynayan ağzını takım çizer. İki kişi yeter, tek kişi de olur.
 */
import { kisi, kisiKagidi } from '../cizim/sahne.mjs';

const teyze = kisi({
  stil: 'keceli', renk: { ten: '#e0a889', goz: '#3f6b57' }, oran: { bas: 1.12, boyunBoy: 0.6, bel: 1.3, etek: 1.35, bacak: 0.74, bacakEn: 1.2 },
  bas: { tip: 'insan', yuz: 'yuvarlak', burun: 'yuvarlak', allik: '#d9736a' }, goz: { boy: 1.1, kirpik: true }, kas: { tip: 'ince', renk: '#6b6560', egim: 0.3 }, agiz: { durus: 0.5, dudak: '#b5483f' }, sac: { tip: 'topuz', renk: '#8f8a86' },
  govde: { tip: 'hirka', renk: '#3f7a8a', ic: '#f1e6d2' }, bacak: { tip: 'esofman', renk: '#6b4a68' }, ayak: { tip: 'terlik' },
});
const postaci = kisi({
  renk: { ten: '#efe7da', goz: '#6b4a1e' }, oran: { bel: 0.88, etek: 0.9, bacak: 1.06, kol: 0.95 },
  bas: { tip: 'gaga', gagaRenk: '#de6b3b' }, goz: { kapak: 0.5 }, kas: { egim: -0.3 }, agiz: { durus: -0.4 },
  govde: { tip: 'gomlek', renk: '#5b7d9c' }, bacak: { tip: 'pantolon', renk: '#4d4a63' }, ayak: { tip: 'bot', renk: '#74492d' }, aksesuar: [{ tip: 'atki', renk: '#dda83f' }],
});
export default kisiKagidi([teyze, postaci]);
