/** Sayfanın girişi. Programın penceresi ile komutların kullandığı görünmeyen sayfa aynı kodu paylaşır. */
void (new URLSearchParams(location.search).has('isci') ? import('./ajan/isci.ts') : import('./main.ts'));
