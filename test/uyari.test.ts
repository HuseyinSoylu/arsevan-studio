import { expect, test } from 'vitest';
import { cizimUyarisi } from '../src/cekim/uyari.ts';
import { projeCoz } from '../src/ortak.ts';

test('Kullanılamayan göz çizimi ve ikinci resim düz Türkçeyle söylenir', () => {
  const p = projeCoz({ surum: 2, cizim: { tur: 'set', resimler: [{ ad: 'kapali', tur: 'kapali', dosya: 'kapali.png' }, { ad: 'a', tur: 'agiz', dosya: 'a.png' }, { ad: 'goz', tur: 'goz', dosya: 'goz-1.png' }], en: 1024, boy: 1536 }, cekimler: [{ soz: 'Kapıyı çaldım', resim: 'kapi.png', ikinci: { resim: 'kapi-2.png', nasil: 'vur' } }] }, 'a'.repeat(16));
  for (const ad of ['goz', 'goz-1.png']) expect(cizimUyarisi([{ ad, neden: 'Yüz tutmadı.' }], p)).toBe('Göz kırpma çizimi uymadı, karakter göz kırpmıyor.');
  expect(cizimUyarisi([{ ad: 'yuz-gulen', neden: 'Yüz tutmadı.' }], p)).toBe('Karakterinin "gulen" yüzü uymadı, yerine düz yüzü göründü.');
  expect(cizimUyarisi([{ ad: 'kapi-2.png', neden: 'Dosya açılamadı.' }], p)).toBe('"Kapıyı çaldım" sözünün ikinci resmi açılmadı, sahne tek resimle göründü.');
});
