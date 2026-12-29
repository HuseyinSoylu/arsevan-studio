/** Hangi el hangi kolda çizilir. Karakter sağa bakar: yakın kol sağ koldur, elin sırtı bize dönüktür; uzak kol sol koldur, avucu bize dönüktür. */
import { ara, kis } from '../sahne/zaman.ts';
import type { Tutus, UzakEl, YakinEl } from './tur.ts';

/** Ön kolun yönüne göre elin doğru göründüğü yer: 0 aşağı, 90 öne, 180 yukarı. Arkaya uzanan elde aynı sayılar geçerlidir, çizim aynalanır. Yazılmayan el her yönde doğrudur. */
const YAKIN_YERI: Partial<Record<YakinEl, readonly [enAz: number, enCok: number]>> = { sun: [20, 150], acik: [120, 180] };
const UZAK_YERI: Partial<Record<UzakEl, readonly [enAz: number, enCok: number]>> = { rahat: [0, 60], sun: [20, 150] };
/** Yanlış yönde istenen elin yerine geçen. Uzak kol kalkınca avuç açık görünür. */
const YAKIN_YEDEK: YakinEl = 'rahat', UZAK_YEDEK: UzakEl = 'acik';
/** El arkaya uzanıyor. Az geriye düşen kol sarkık sayılır. */
const GERI = 30;
/** aci: ön kolun duruş bitince geleceği yön. Hareketin ortasında değil hedefinde sorulur; el yolda değişmez. */
export function yakinEl(el: YakinEl, aci: number): { el: YakinEl; ayna: boolean } { const y = YAKIN_YERI[el], a = Math.abs(aci); return { el: y && (a < y[0] || a > y[1]) ? YAKIN_YEDEK : el, ayna: aci < -GERI }; }
/** Uzak kol gövdenin önünden arkaya geçince avuç göğse döner, elin sırtı görünür. */
export function uzakEl(el: UzakEl, aci: number): { el: UzakEl; ayna: boolean } { const y = UZAK_YERI[el], a = Math.abs(aci); if (aci < -GERI) return { el: 'sirt', ayna: true }; return { el: y && (a < y[0] || a > y[1]) ? UZAK_YEDEK : el, ayna: false }; }

/** omuz gövdeye, dirsek üst kola göredir. el: elin yerdeki yönü; eşya dik dursun diye bilek bunu tamamlar. govde: tutarken gövdenin eğimi. */
export interface KolAcisi { omuz: number; dirsek: number; el: number; govde: number }
/** Eşya tutan kolun duruşları: üst kol gövdenin yanından iner, dirsek kaburganın yanında kalır, eşyayı ön kol kaldırır. */
export const TUTUS_ACISI: Record<Tutus, KolAcisi> = { belde: { omuz: 4, dirsek: 88, el: 90, govde: 0 }, gogus: { omuz: 10, dirsek: 108, el: 104, govde: -1 }, goster: { omuz: 34, dirsek: 100, el: 114, govde: -2 }, uzat: { omuz: 55, dirsek: 32, el: 90, govde: 4 } };
/** Bileğin iki yana bükülebildiği açı. */
export const BILEK = 34;
/** Üst kol öne kalktıkça dirsek açılır; ikisi birden büyürse kol göğsün önünde V olur. */
const OMUZ = [-36, 65] as const, enCokDirsek = (omuz: number): number => (omuz <= 35 ? 122 : ara(122, 40, (omuz - 35) / 30));
/** Eşya tutan kolun açılarını doğal sınırda tutar. */
export const kolSinirla = (omuz: number, dirsek: number): readonly [omuz: number, dirsek: number] => { const o = kis(omuz, ...OMUZ); return [o, kis(dirsek, 4, enCokDirsek(o))]; };
