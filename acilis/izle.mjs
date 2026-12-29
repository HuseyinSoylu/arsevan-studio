/** Sunucuyla birlikte yüklenir. Sayfaya dönen hata kodlarını günlüğe yazar ki sorun raporunda görünsün. Yalnız kod ve adres yazılır, isteğin içeriği yazılmaz. */
import { subscribe } from 'node:diagnostics_channel';

subscribe('http.server.request.start', ({ request, response }) => {
  const bitir = response.end; response.end = function (veri, ...kalan) {
    const yol = (request.url ?? '').split('?')[0].replace(/[^\w/.-]/g, ''); if (response.statusCode >= 400 && yol.startsWith('/api/')) { const kod = /"kod":"(ARS-\d{3})"/.exec(typeof veri === 'string' ? veri : '')?.[1] ?? 'kodsuz'; console.error(`HATA ${kod} ${request.method} ${yol} ${response.statusCode}`); }
    else if (response.statusCode === 200 && /^\/api\/video\/\w+\/bitir$/.test(yol)) console.log('Video hazırlandı.');
    return bitir.call(this, veri, ...kalan);
  };
});
