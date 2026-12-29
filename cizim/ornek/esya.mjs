/** Örnek eşya kağıdı. dosyalar/esya.mjs olarak kopyalanır. Kapalı ve açık termos aynı boyda çizilir: "boy" iki gözde de parçanın kendi boyudur. */
import { canta, kagit2x2, kalem, kapakBardak, termos } from '../cizim/sahne.mjs';
kalem('esya');

export default kagit2x2([
  { parca: termos(), boy: 620, ekran: 24 },
  { parca: termos({ acik: true }), boy: 620, ekran: 24 },
  { parca: kapakBardak(), boy: 250, ekran: 10 },
  { parca: canta(), boy: 620, ekran: 40 },
]);
