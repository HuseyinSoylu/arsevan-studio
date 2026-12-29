/** Karakter motorunun bağlandığı tek dosya. Motor src/rig/paket altındadır. */
import type { Kukla } from '../kukla/tur.ts';
import type { KarakterSeti } from '../cekim/ac.ts';
import type { Beden } from '../sahne/jest.ts';
import type { Iskelet } from '../sahne/omurga.ts';
import type { Pose, Rig } from './paket/index.ts';
export { createRig, drawRig, RIG_SIZE as YEREL } from './paket/index.ts';
export type { Pose, Rig } from './paket/index.ts';
/** Karakterin oynayan hâli. kapali: gözleri kapalı çizimi; yoksa göz kırpmaz. yuz: yüzün ortasının 1000 birimlik alandaki yüksekliği; yakın kadraj buraya bakar. */
export interface Oyuncu { acik: Rig; kapali: Rig | null; yuz: number; /** çizilmiş ağız ve pozlar; varsa karakter yalnız bunlarla çizilir */ set?: KarakterSeti; /** parça kağıtlarından kurulan kukla; varsa karakteri sahne çizer */ kukla?: Kukla; /** programın çizdiği ağzı gövdenin üstüne koyar */ ustune?: (c: CanvasRenderingContext2D, poz: Pose) => void; /** boynun ve belin yeri; yoksa yüzden tahmin edilir */ iskelet?: Iskelet; /** resmi belden kesik biter; ayağı yoktur, kesik yeri karenin altında kalır */ kesik?: boolean; /** yüzün alandaki yatay yeri; doluysa yakın kare karakterin değil yüzün ortasına bakar */ yuzX?: number; /** oynayan kollar ve kolun boyuna göre ayarlanan duruşlar; yoksa iki kol da oynar */ beden?: Beden; /** kaynak resmin kendi ayrıntısındaki hâli; resim 1000 birimden küçükse yoktur */ keskin?: Keskin }
/** Aynı karakter, aynı duruş, daha çok piksel. yogunluk: bir birime düşen piksel. x, y: alandaki bu nokta tam piksele oturursa resmin pikselleri bozulmadan kopyalanır. */
export interface Keskin { yogunluk: number; x: number; y: number; acik: Rig; ustune?: (c: CanvasRenderingContext2D, poz: Pose) => void }
