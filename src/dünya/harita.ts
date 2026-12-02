/** Bir karonun zemin türü. */
export type Arazi = "çimen" | "kum" | "su";

/** Bir karonun üzerinde duran kaynak. Kaynak bulunan karodan geçilemez. */
export type KaynakTürü = "ağaç" | "taş" | "çalı";

export interface KaroKonumu {
  x: number;
  z: number;
}

/**
 * Oyun haritası: karolardan oluşan bir ızgara.
 *
 * Dünya koordinatlarında (x, z) karosu [x, x+1) × [z, z+1) alanını kaplar;
 * merkezi (x + 0.5, z + 0.5) noktasıdır. Bu sınıf yalnızca veriyi tutar,
 * çizimden habersizdir.
 */
export class Harita {
  readonly araziler: Arazi[];
  readonly kaynaklar: (KaynakTürü | null)[];
  /** Karonun üst yüzeyinin yüksekliği; yalnızca görsel çeşitlilik içindir. */
  readonly yükseklikler: Float32Array;
  readonly başlangıçNoktaları: KaroKonumu[] = [];

  constructor(
    readonly genişlik: number,
    readonly derinlik: number,
    readonly tohum: number,
  ) {
    const adet = genişlik * derinlik;
    this.araziler = new Array<Arazi>(adet).fill("çimen");
    this.kaynaklar = new Array<KaynakTürü | null>(adet).fill(null);
    this.yükseklikler = new Float32Array(adet);
  }

  indeks(x: number, z: number): number {
    return z * this.genişlik + x;
  }

  içindeMi(x: number, z: number): boolean {
    return x >= 0 && z >= 0 && x < this.genişlik && z < this.derinlik;
  }

  arazi(x: number, z: number): Arazi {
    return this.araziler[this.indeks(x, z)] ?? "su";
  }

  kaynak(x: number, z: number): KaynakTürü | null {
    return this.kaynaklar[this.indeks(x, z)] ?? null;
  }

  yükseklik(x: number, z: number): number {
    return this.yükseklikler[this.indeks(x, z)] ?? 0;
  }

  /** Bir birim bu karoya basabilir mi? */
  geçilebilirMi(x: number, z: number): boolean {
    if (!this.içindeMi(x, z)) return false;
    return this.arazi(x, z) !== "su" && this.kaynak(x, z) === null;
  }

  /** Dünya koordinatındaki bir noktanın bulunduğu karo. */
  karoBul(dünyaX: number, dünyaZ: number): KaroKonumu {
    return { x: Math.floor(dünyaX), z: Math.floor(dünyaZ) };
  }

  /** Dünya koordinatındaki noktanın zemin yüksekliği (birimlerin basacağı yer). */
  zeminYüksekliği(dünyaX: number, dünyaZ: number): number {
    const { x, z } = this.karoBul(dünyaX, dünyaZ);
    if (!this.içindeMi(x, z)) return 0;
    return this.yükseklik(x, z);
  }
}
