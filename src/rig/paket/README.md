# Karakter motoru 1.0.0

Parçalı bir 2D çizimi konuşturur. Ağız sese uyar, iki kaş ayrı ayrı kalkar, kollar omuzdan ve dirsekten döner.
Motor saf TypeScript ve Canvas2D ile çalışır, npm paketi istemez.

## Motoru çağırma

```ts
import { createRig, drawRig } from './index';

const rig = await createRig(manifest, loadImage);
ctx.clearRect(0, 0, canvas.width, canvas.height);
drawRig(ctx, rig, { timeMs: 1500, mouth: 0.6, browL: 1, browR: 0, armL: 0, armR: 60, elbowL: 0, elbowR: 40 });
```

- `loadImage`, manifestteki göreli yolu alır ve çizimi döndürür. Motor dosyaya ve ağa kendisi erişmez.
- `drawRig` 1000x1000 birimlik alana çizer. Yeri ve boyutu `ctx` dönüşümüyle siz belirlersiniz.
- `drawRig` zemini silmez ve `ctx` ayarlarını geri yükler.

## Pose

| Alan | Değer | Anlamı |
|---|---|---|
| `timeMs` | ms | Karenin zamanı. Bu sürümde çizimi değiştirmez. |
| `mouth` | 0-1 | 0 kapalı, 1 tam açık |
| `browL`, `browR` | 0-1 | 0 nötr, 1 tam kalkık |
| `armL`, `armR` | derece | Artı değer kolu dışarı ve yukarı kaldırır. Varsayılan sınır -45 ile 170 arasıdır. |
| `elbowL`, `elbowR` | derece | Artı değer önkolu kolun kalktığı yönde büker. Eksi değer önkolu öbür yöne, gövdeye doğru büker. Varsayılan sınır -170 ile 150 arasıdır. |

L ve R karaktere göredir. Karakter bize bakarken sağ kolu ekranın solunda durur.
Motor sınır dışındaki değeri sınıra çeker. Sayı olmayan değer hata verir.

## Manifest

```json
{ "version": 1, "name": "Baykuş", "parts": [
  { "id": "body", "parent": null, "src": "baykus/body.png", "pivot": [167, 490], "position": [500, 950] }
] }
```

- `parts` dizisinin ilk öğesi en arkada, son öğesi en önde çizilir.
- `pivot`, eklem noktasının parçanın kendi resmindeki yeridir. Birimi pikseldir.
- `position`, aynı noktanın üst parçanın resmindeki yeridir. `body` için 1000x1000 alandaki yeridir.
- `src` paket içinde göreli bir yoldur. Motor `..`, mutlak yol ve ağ adresini reddeder.
- `limits: [enAz, enCok]` kol ve önkolun açı sınırını, `lift` kaşın kalkma payını değiştirir. İkisi de isteğe bağlıdır.

Zorunlu parçalar: `body`, `head`, `mouth`, `browL`, `browR`, `upperArmL`, `upperArmR`, `forearmL`, `forearmR`.
`mouthClosed` isteğe bağlı kapalı ağız çizimidir. Başka bir `id`, bağlı olduğu parçayla birlikte hareket eden sabit süstür.
Eksik parça varsa `RigError` hangi çizimin gerektiğini Türkçe yazar. Eksiklerin listesi hatanın `missing` alanındadır.
