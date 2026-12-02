/**
 * Tohumlu sözde rastgele sayı üreteci (mulberry32).
 *
 * Oyun mantığı `Math.random` kullanmaz: aynı tohum her zaman aynı haritayı
 * ve aynı olay sırasını vermelidir. Bu, hataları yeniden üretmeyi ve
 * ileride tekrar (replay) özelliğini mümkün kılar.
 */
export class Rastgele {
  private durum: number;

  constructor(tohum: number) {
    this.durum = tohum >>> 0;
  }

  /** [0, 1) aralığında bir sayı döndürür. */
  sonraki(): number {
    this.durum = (this.durum + 0x6d2b79f5) >>> 0;
    let t = this.durum;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** [en küçük, en büyük) aralığında ondalıklı sayı. */
  aralık(enKüçük: number, enBüyük: number): number {
    return enKüçük + this.sonraki() * (enBüyük - enKüçük);
  }

  /** [en küçük, en büyük] aralığında tam sayı (iki uç dahil). */
  tamSayı(enKüçük: number, enBüyük: number): number {
    return Math.floor(this.aralık(enKüçük, enBüyük + 1));
  }

  /** Boş olmayan bir diziden rastgele bir öğe seçer. */
  seç<T>(dizi: readonly T[]): T {
    if (dizi.length === 0) throw new Error("Boş diziden seçim yapılamaz.");
    return dizi[Math.floor(this.sonraki() * dizi.length)] as T;
  }
}

/** Kullanıcıya gösterilebilecek kısa, rastgele bir tohum üretir. */
export function yeniTohum(): number {
  return Math.floor(Math.random() * 1_000_000);
}
