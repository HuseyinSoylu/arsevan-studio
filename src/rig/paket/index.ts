/**
 * 2D karakter motoru, sözleşme v1. Saf TypeScript ve Canvas2D; hiçbir dosyayı import etmez.
 * createRig manifesti denetler ve çizimleri yükler. drawRig verilen Pose için tek kare çizer.
 * Motor durum tutmaz: aynı rig ve aynı Pose her zaman aynı kareyi verir.
 */

export const VERSION = '1.0.0';
/** Karakterin yerel alanı. drawRig (0,0)-(1000,1000) arasına çizer; yerleşimi çağıranın dönüşümü belirler. */
export const RIG_SIZE = 1000;

export type Vec2 = [number, number];

/** L ve R karaktere göredir: karakterin sağ kolu, yüzü bize dönükken ekranın solunda durur. */
export interface Pose {
  /** Karenin zamanı (ms). Aynı duruş aynı kareyi versin diye v1'de çizimi değiştirmez. */
  timeMs: number;
  /** 0 kapalı, 1 tam açık. */
  mouth: number;
  /** 0 nötr, 1 tam kalkık. */
  browL: number;
  browR: number;
  /** Nötr duruştan derece. Artı değer iki yanda da kolu dışarı ve yukarı kaldırır. */
  armL: number;
  armR: number;
  /** Nötr duruştan derece. Artı değer önkolu dışa, eksi değer gövdenin önüne büker. */
  elbowL: number;
  elbowR: number;
  /** İsteğe bağlı: bileğin dönüşü (derece, dışa artı), öne uzanınca kısalmış görünen üst kol (upper) ve önkol (fore) boyu. Yalnız tek resimden ayrılan kollar okur. */
  handL?: number;
  handR?: number;
  foreL?: number;
  foreR?: number;
  upperL?: number;
  upperR?: number;
}

export interface PartManifest {
  id: string;
  /** Bağlı olduğu parçanın id'si. Yalnız "body" için null. */
  parent: string | null;
  /** Paket içi göreli PNG yolu. */
  src: string;
  /** Eklem noktası, bu parçanın kendi resminde (piksel). */
  pivot: Vec2;
  /** Aynı noktanın üst parçanın resmindeki yeri. "body" için 1000x1000 alandaki yeri. */
  position: Vec2;
  /** İsteğe bağlı: kol ve önkolun en az ve en çok açısı (derece). */
  limits?: Vec2;
  /** İsteğe bağlı: kaş 1 iken kaç birim kalkar. */
  lift?: number;
}

export interface RigManifest {
  version: 1;
  name?: string;
  /** Dizi sırası çizim sırasıdır: ilk parça en arkada durur. */
  parts: PartManifest[];
}

export interface RigPart extends PartManifest {
  readonly image: CanvasImageSource;
  readonly width: number;
  readonly height: number;
}

export interface Rig {
  readonly name: string;
  /** Çizim sırasında. */
  readonly parts: readonly RigPart[];
}

/** x' = a*x + c*y + e ; y' = b*x + d*y + f */
export type Matrix = readonly [number, number, number, number, number, number];

export type RequiredPartId = 'body' | 'head' | 'mouth' | 'browL' | 'browR' | 'upperArmL' | 'upperArmR' | 'forearmL' | 'forearmR';

/** Zorunlu parçalar: Türkçe adı, bağlanacağı parça ve kullanıcıdan istenen çizim. */
export const REQUIRED_PARTS: Readonly<Record<RequiredPartId, { label: string; under: RequiredPartId | null; needs: string }>> = {
  body: { label: 'Gövde', under: null, needs: 'başı ve kolları olmayan gövde' },
  head: { label: 'Baş', under: 'body', needs: 'kaşları ve ağzı silinmiş baş' },
  mouth: { label: 'Ağız', under: 'head', needs: 'tam açık ağız, yalnız ağız' },
  browL: { label: 'Sol kaş', under: 'head', needs: 'karakterin sol kaşı (karakter bize bakarken ekranın sağındaki kaş)' },
  browR: { label: 'Sağ kaş', under: 'head', needs: 'karakterin sağ kaşı (karakter bize bakarken ekranın solundaki kaş)' },
  upperArmL: { label: 'Sol üst kol', under: 'body', needs: 'sol kolun omuzdan dirseğe kadarki bölümü, iki ucu yuvarlak' },
  upperArmR: { label: 'Sağ üst kol', under: 'body', needs: 'sağ kolun omuzdan dirseğe kadarki bölümü, iki ucu yuvarlak' },
  forearmL: { label: 'Sol önkol', under: 'upperArmL', needs: 'sol kolun dirsekten ele kadarki bölümü, dirsek ucu yuvarlak' },
  forearmR: { label: 'Sağ önkol', under: 'upperArmR', needs: 'sağ kolun dirsekten ele kadarki bölümü, dirsek ucu yuvarlak' },
};
export const REQUIRED_IDS = Object.keys(REQUIRED_PARTS) as RequiredPartId[];
/** İsteğe bağlı kapalı ağız çizimi. Yoksa kapalı ağız, "mouth" çiziminin ince bir çizgiye inmiş hâlidir. */
export const CLOSED_MOUTH = 'mouthClosed';

export const DEFAULT_ARM_LIMITS: Readonly<Vec2> = [-45, 170];
/** Artı değer önkolu dışa, eksi değer gövdenin önüne büker. */
export const DEFAULT_ELBOW_LIMITS: Readonly<Vec2> = [-170, 150];

export const NEUTRAL_POSE: Readonly<Pose> = { timeMs: 0, mouth: 0, browL: 0, browR: 0, armL: 0, armR: 0, elbowL: 0, elbowR: 0 };

export class RigError extends Error {
  readonly missing: readonly RequiredPartId[];
  constructor(message: string, missing: readonly RequiredPartId[] = []) {
    super(message);
    this.name = 'RigError';
    this.missing = missing;
  }
}

/** Eksik parçaları ve gereken çizimi Türkçe söyler. */
export function describeMissing(missing: readonly RequiredPartId[]): string {
  return missing.map((id) => `${REQUIRED_PARTS[id].label} (${id}) eksik. Gereken çizim: ${REQUIRED_PARTS[id].needs}.`).join('\n');
}

// --- manifest denetimi ---

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Paket dışına çıkan veya ağa giden yolu reddeder. */
export function isSafePath(src: string): boolean {
  if (src === '' || src.length > 300 || src.startsWith('/')) return false;
  if (/[\\:%?#\u0000-\u001f]/.test(src)) return false;
  return src.split('/').every((s) => s !== '' && s !== '.' && s !== '..');
}

function readPair(v: unknown, where: string): Vec2 {
  if (Array.isArray(v) && v.length === 2) {
    const [a, b] = v as unknown[];
    if (typeof a === 'number' && typeof b === 'number' && Number.isFinite(a) && Number.isFinite(b)) return [a, b];
  }
  throw new RigError(`${where} iki sayıdan oluşmalı, örneğin [120, 40].`);
}

/** Manifesti denetler ve tipli kopyasını döndürür. Çizimleri yüklemez. */
export function parseManifest(input: unknown): RigManifest {
  if (!isObject(input)) throw new RigError('Manifest bir JSON nesnesi olmalı.');
  if (input.version !== 1) throw new RigError('Manifestte "version": 1 bulunmalı. Bu motor yalnız sürüm 1 okur.');
  if (!Array.isArray(input.parts)) throw new RigError('Manifestte "parts" dizisi bulunmalı.');
  if (input.name !== undefined && typeof input.name !== 'string') throw new RigError('Manifestteki "name" metin olmalı.');

  const parts: PartManifest[] = [];
  const byId = new Map<string, PartManifest>();
  (input.parts as unknown[]).forEach((raw, i) => {
    if (!isObject(raw) || typeof raw.id !== 'string' || raw.id === '') throw new RigError(`parts dizisinin ${i + 1}. öğesinde "id" yok.`);
    const id = raw.id;
    if (byId.has(id)) throw new RigError(`"${id}" parçası iki kez yazılmış.`);
    if (raw.parent !== null && typeof raw.parent !== 'string') throw new RigError(`"${id}" parçasının "parent" değeri bir parça adı veya null olmalı.`);
    if (typeof raw.src !== 'string' || !isSafePath(raw.src)) throw new RigError(`"${id}" parçasının "src" değeri paket içinde göreli bir dosya yolu olmalı, örneğin assets/bas.png.`);
    const part: PartManifest = {
      id, parent: raw.parent, src: raw.src,
      pivot: readPair(raw.pivot, `"${id}" parçasının "pivot" değeri`),
      position: readPair(raw.position, `"${id}" parçasının "position" değeri`),
    };
    if (raw.limits !== undefined) {
      part.limits = readPair(raw.limits, `"${id}" parçasının "limits" değeri`);
      if (part.limits[0] > part.limits[1]) throw new RigError(`"${id}" parçasının "limits" değerinde küçük açı önce yazılmalı.`);
    }
    if (raw.lift !== undefined) {
      if (typeof raw.lift !== 'number' || !Number.isFinite(raw.lift) || raw.lift < 0) throw new RigError(`"${id}" parçasının "lift" değeri sıfır veya artı bir sayı olmalı.`);
      part.lift = raw.lift;
    }
    parts.push(part);
    byId.set(id, part);
  });

  const missing = REQUIRED_IDS.filter((id) => !byId.has(id));
  if (missing.length > 0) throw new RigError(describeMissing(missing), missing);

  for (const p of parts) {
    if (p.id === 'body') {
      if (p.parent !== null) throw new RigError('"body" en üst parçadır; "parent" değeri null olmalı.');
      continue;
    }
    // Üst parçalar gövdeye kadar izlenir: yanlış ad, kopuk parça ve döngü burada yakalanır.
    const above: string[] = [];
    for (let up = p.parent; up !== null; ) {
      const next = byId.get(up);
      if (!next) throw new RigError(`"${p.id}" parçası, manifestte olmayan "${up}" parçasına bağlı.`);
      if (above.includes(up) || up === p.id) throw new RigError(`"${p.id}" parçasının bağlantısı kendine dönüyor.`);
      above.push(up);
      up = next.parent;
    }
    if (above[above.length - 1] !== 'body') throw new RigError(`"${p.id}" parçası gövdeye bağlı değil.`);
    const need = p.id === CLOSED_MOUTH ? 'head' : (REQUIRED_IDS as string[]).includes(p.id) ? REQUIRED_PARTS[p.id as RequiredPartId].under : null;
    if (need && !above.includes(need)) throw new RigError(`"${p.id}" parçası "${need}" parçasına bağlı olmalı.`);
  }
  return { version: 1, ...(input.name === undefined ? {} : { name: input.name as string }), parts };
}

function imageSize(image: CanvasImageSource): Vec2 {
  const s = image as unknown as Record<string, unknown>;
  const pick = (...keys: string[]): number => {
    for (const k of keys) {
      const v = s[k];
      if (typeof v === 'number' && v > 0) return v;
    }
    return 0;
  };
  return [pick('naturalWidth', 'videoWidth', 'displayWidth', 'width'), pick('naturalHeight', 'videoHeight', 'displayHeight', 'height')];
}

/** Manifesti denetler, her çizimi loadImage ile yükler. Motor dosyaya veya ağa kendisi erişmez. */
export async function createRig(manifest: unknown, loadImage: (relativePath: string) => Promise<CanvasImageSource>): Promise<Rig> {
  const m = parseManifest(manifest);
  const parts = await Promise.all(m.parts.map(async (p): Promise<RigPart> => {
    let image: CanvasImageSource;
    try {
      image = await loadImage(p.src);
    } catch {
      throw new RigError(`"${p.id}" parçasının çizimi açılamadı: ${p.src}`);
    }
    const [width, height] = imageSize(image);
    if (width === 0 || height === 0) throw new RigError(`"${p.id}" parçasının çizimi boş: ${p.src}`);
    return { ...p, image, width, height };
  }));
  return { name: m.name ?? '', parts };
}

// --- duruş ---

const RAD = Math.PI / 180;
const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);

const multiply = (m: Matrix, n: Matrix): Matrix => [
  m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
];
export const applyMatrix = (m: Matrix, p: Readonly<Vec2>): Vec2 => [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]];

/** Pivot noktasını "at" noktasına koyar, çevresinde döndürür ve ölçekler. */
function place(at: Vec2, pivot: Vec2, degrees = 0, sx = 1, sy = 1): Matrix {
  const cos = Math.cos(degrees * RAD), sin = Math.sin(degrees * RAD);
  const a = cos * sx, b = sin * sx, c = -sin * sy, d = cos * sy;
  return [a, b, c, d, at[0] - a * pivot[0] - c * pivot[1], at[1] - b * pivot[0] - d * pivot[1]];
}

/** Bu değerin altında ağız kapalı sayılır. */
const CLOSED_BELOW = 0.02;

function localMatrix(rig: Rig, p: RigPart, pose: Pose): Matrix {
  // Ekranda artı açı saat yönüdür. Sağ kol (ekranın solu) saat yönünde, sol kol tersine dönerek dışarı kalkar.
  const left = p.id.endsWith('L'), side = left ? -1 : 1;
  switch (p.id) {
    case 'upperArmL':
    case 'upperArmR': {
      const [lo, hi] = p.limits ?? DEFAULT_ARM_LIMITS;
      return place(p.position, p.pivot, side * clamp(left ? pose.armL : pose.armR, lo, hi));
    }
    case 'forearmL':
    case 'forearmR': {
      const [lo, hi] = p.limits ?? DEFAULT_ELBOW_LIMITS;
      return place(p.position, p.pivot, side * clamp(left ? pose.elbowL : pose.elbowR, lo, hi));
    }
    case 'browL':
    case 'browR': {
      const v = clamp(left ? pose.browL : pose.browR, 0, 1);
      const lift = p.lift ?? 0.07 * (rig.parts.find((q) => q.id === 'head')?.height ?? 0);
      return place([p.position[0], p.position[1] - lift * v], p.pivot, side * 6 * v);
    }
    case 'mouth': {
      const v = clamp(pose.mouth, 0, 1);
      return place(p.position, p.pivot, 0, 0.86 + 0.14 * v, v < CLOSED_BELOW ? 0.06 : 0.1 + 0.9 * v);
    }
    default:
      return place(p.position, p.pivot);
  }
}

/** Her parçanın resminden 1000x1000 alana dönüşümü. Düzenleyici ve test de bunu kullanır. */
export function partMatrices(rig: Rig, pose: Pose): Map<string, Matrix> {
  for (const k of Object.keys(NEUTRAL_POSE) as (keyof Pose)[]) {
    if (!Number.isFinite(pose[k])) throw new RigError(`Pose içindeki "${k}" bir sayı olmalı.`);
  }
  const byId = new Map(rig.parts.map((p) => [p.id, p]));
  const world = new Map<string, Matrix>();
  const solve = (p: RigPart): Matrix => {
    const known = world.get(p.id);
    if (known) return known;
    const parent = p.parent === null ? undefined : byId.get(p.parent);
    const local = localMatrix(rig, p, pose);
    const m = parent ? multiply(solve(parent), local) : local;
    world.set(p.id, m);
    return m;
  };
  rig.parts.forEach(solve);
  return world;
}

/** Tek kare çizer. Zemini silmez; çağıranın dönüşümünü ve saydamlığını kullanır, kendi ayarlarını geri yükler. */
export function drawRig(ctx: CanvasRenderingContext2D, rig: Rig, pose: Pose): void {
  const world = partMatrices(rig, pose);
  const closed = pose.mouth < CLOSED_BELOW && rig.parts.some((p) => p.id === CLOSED_MOUTH);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  for (const p of rig.parts) {
    if (p.id === CLOSED_MOUTH ? !closed : p.id === 'mouth' && closed) continue;
    const m = world.get(p.id)!;
    ctx.save();
    ctx.transform(m[0], m[1], m[2], m[3], m[4], m[5]);
    ctx.drawImage(p.image, 0, 0, p.width, p.height);
    ctx.restore();
  }
  ctx.restore();
}
