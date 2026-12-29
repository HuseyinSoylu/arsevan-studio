export function kimlik(yol: string): string;
export function veriYolu(): string;
export function acikOlan(ilk: number, o?: { klasor?: string; veri?: string }): Promise<{ adres: string; ayni: boolean; pencere: boolean } | null>;
export function bosKapi(ilk: number): Promise<number>;
export function kilitle(adresi: () => string, ad?: string): Promise<string | null>;
export function kilitSor(ad?: string): Promise<string | null | undefined>;
export function hazirOlsun(o: { sor?: () => Promise<string | null | undefined>; yaz: (metin: string) => void; bekle: (ms: number) => Promise<unknown>; sinir?: number }): Promise<string | null | undefined>;
