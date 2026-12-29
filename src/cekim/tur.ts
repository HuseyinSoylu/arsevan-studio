/** Çekimli kurgunun ortak türleri. Videonun birimi çekimdir: konuşmanın bir sözüyle başlar, sonraki çekimin sözünde biter. */
import type { Efekt, GECISLER } from '../ortak.ts';
import type { Yazi } from '../kurgu/altyazi.ts';
import { bosSahnesi, type CekimSahnesi } from './sahne-tur.ts';

/** Ağız şekilleri. Sıra, ağız planındaki numaralardır (0-5). */
export const SEKILLER = ['kapali', 'a', 'e', 'o', 'f', 'az'] as const;
export type Sekil = (typeof SEKILLER)[number];
export const KAMERALAR = ['yaklas', 'uzaklas', 'yukari', 'asagi', 'sabit', 'atla'] as const;
export type Kamera = (typeof KAMERALAR)[number];
/** İkinci çizimin gelişi. vur: çekimin başında iki kez değer. gitgel: söz boyunca birinciyle sırayla gelir. degis: bir kez geçilir, orada kalır. */
export const NASILLAR = ['vur', 'gitgel', 'degis'] as const;
export type Nasil = (typeof NASILLAR)[number];
/** Konuşanın başının yanında kısa süre duran, elle çizilmiş işaret. */
export const ISARETLER = ['soru', 'unlem'] as const;
export type Isaret = (typeof ISARETLER)[number];
/** Karakter setinin bir çizimi. ad: ağızda şeklin adı, pozda pozun adı, gözleri kapalı çizimde 'goz', yüz ifadesinde ifadenin adı (yuz-gulen.png için 'gulen'). Bir pozla bir ifadenin adı aynı olabilir. dosya: taslak klasöründeki png adı. */
export interface SetResmi { ad: string; tur: 'kapali' | 'agiz' | 'poz' | 'goz' | 'ifade'; dosya: string }

/** Kişinin veya ajanın yazdığı çekim. Boş alanı program seçer. Resim, ağız ve arka alanları taslak klasöründeki dosya adıdır. */
export interface CekimAyari extends CekimSahnesi {
  /** çekimin başladığı söz; konuşmada sırayla aranır */ soz: string;
  /** çekimin sahne resmi; boşsa karakter yakın planda konuşur */ resim: string;
  /** sahnedeki kişi konuşuyorsa aynı resmin başka ağızlı çizimleri */ agizlar: Partial<Record<Exclude<Sekil, 'kapali'>, string>>;
  /** karakter çekiminde setteki pozun adı */ poz: string;
  /** karakter çekiminde arkadaki resim */ arka: string;
  kamera: Kamera | '';
  /** kameranın baktığı yer, resmin yüzdesiyle (0-100) */ odak: [number, number] | null;
  /** altyazıda renkli yazılan ve pozun geldiği söz */ vurgu: string;
  efekt: Efekt | ''; gecis: keyof typeof GECISLER | '';
  /** söz bitince yapılan kamera işi */ sonra: { kamera: Kamera; odak: [number, number] | null } | null;
  /** sahne resminin aynısı, yalnız hareket eden yeri başka. degis'in anı vurgu sözüdür, vurgu yoksa çekimin ortası */ ikinci: { resim: string; nasil: Nasil } | null;
  isaret: Isaret | '';
  /** Setteki yüz ifadesinin adı ('gulen'). Söz bitince, çekimin sonundaki sessiz bakışta görünür; o sırada ağız oynamaz. poz ve resim ile birlikte olmaz. */ ifade: string;
}
/** Konuşmanın bir sözü; zamanlar filmin başından ms. */
export interface Soz { soz: string; bas: number; son: number }
export interface PlanliCekim {
  bas: number; son: number; tur: 'sahne' | 'karakter'; ayar: CekimAyari;
  poz: string; /** pozun geldiği an */ pozAni: number; kadraj: 'orta' | 'yakin';
  sozler: Soz[]; /** son sözün bittiği an */ sozBit: number;
  /** vurgulanan sözün başı ve sonu; karakter o sırada göz kırpmaz */ vurguAni?: readonly [number, number] | null;
  /** İki çizimin yer değiştirdiği anlar: ilkinde ikinci çizim gelir, sonrakinde birinciye dönülür. İkinci çizimi olmayan çekimde boştur. */ ikinciAnlari?: readonly number[];
  /** işaretin belirdiği an; işaret başka dilimdeyse veya yoksa null */ isaretAni?: number | null;
  /** yüz ifadesinin geldiği an; ifade seçilmediyse veya söz bitince yer kalmadıysa null */ ifadeAni?: number | null;
}
export interface CekimPlani { cekimler: PlanliCekim[]; yazilar: Yazi[]; efektler: { ms: number; ad: Exclude<Efekt, 'yok'> }[]; /** konuşmada bulunamayan sözler ve en yakın karşılıkları */ bulunamayan: { soz: string; yakin: string }[] }
export const bosCekim = (soz: string): CekimAyari => ({ soz, resim: '', agizlar: {}, poz: '', arka: '', kamera: '', odak: null, vurgu: '', efekt: '', gecis: '', sonra: null, ikinci: null, isaret: '', ifade: '', ...bosSahnesi() });
