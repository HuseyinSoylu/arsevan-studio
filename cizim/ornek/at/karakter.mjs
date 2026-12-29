/** At: usta. Bal rengi, sarı yeleli, alnı akıtmalı. Mavi gömlek, kiremit önlük, kısa bacak, bot. */
import { cizgi, sekil } from '../../cizim/ortak.mjs';

export const ad = 'At';
export const stil = { tarz: 'murekkep', doku: 0.65, tuy: 1.15 };

export const renk = {
  ten: '#bd7842',
  tenG: '#94562c',
  tenA: '#d69a62',
  tuyC: '#6f3d1c',       // tüy çizgileri
  goz: '#6a3c1e',
  tirnak: '#4b3a34',
};

export const oran = { omuz: 1.16, bel: 1.16, etek: 1.12, bacak: 0.8 };   // geniş gövde, kısa bacak

export const bas = { tip: 'uzun-burun', burun: 'delik', burunAlt: '#dcb08a', akit: '#f3e3cb' };
export const goz = { kapak: 0.32, torba: true, kirpik: true };          // yorgun ama sakin
export const kas = { tip: 'normal', renk: '#3b2416', egim: 0.35 };
export const agiz = { durus: 0.3 };
export const kulak = { tip: 'at', ic: '#7a4521' };
export const sac = { tip: 'yele', renk: '#f0dba4' };

export const govde = { tip: 'gomlek', renk: '#5f8bb8' };
export const kol = { tip: 'uzun', manset: 'dugme' };
export const bacak = { tip: 'pantolon', renk: '#5b647e' };
export const ayak = { tip: 'bot', renk: '#74492d' };
export const aksesuar = [{ tip: 'onluk', renk: '#b4493a' }];

export const ek = {
  // Önlüğün göğüs cebinde kalem. Cebin üst kenarı 280 satırındadır, kalem orada biter
  govde: [
    sekil([[258, 246, 1], [258, 281, 1], [274, 280, 1], [274, 246, 1], [266, 224, 1]], '#e2b64a', { golge: [[254, 220], [264, 220], [264, 284], [254, 284]], kontur: 3.5 }),
    cizgi([[259, 247], [266, 250], [273, 247]], 2.4),
  ],
};
