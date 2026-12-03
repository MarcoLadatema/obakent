import type { DünyaNoktası } from "../birimler/birim";
import type { Birim } from "../birimler/birim";
import type { KaroKonumu } from "../dünya/harita";

export type HayvanTürü = "geyik" | "domuz";

export interface HayvanBilgisi {
  can: number;
  /** Ölünce leşte kalan yiyecek. */
  yiyecek: number;
  /** Otlarken yürüme hızı (karo/sn). */
  yürüme: number;
  /** Kaçarken ya da saldırırken koşma hızı (karo/sn). */
  koşma: number;
  /** Saldırgan hayvanın darbesi; geyik saldırmaz. */
  saldırı: number;
  /** İki darbe arasındaki süre (saniye). */
  aralık: number;
}

export const HAYVAN_BİLGİSİ: Record<HayvanTürü, HayvanBilgisi> = {
  geyik: { can: 8, yiyecek: 100, yürüme: 0.7, koşma: 3.4, saldırı: 0, aralık: 0 },
  domuz: { can: 40, yiyecek: 300, yürüme: 0.6, koşma: 2.7, saldırı: 4, aralık: 1.5 },
};

/**
 * - `otluyor`: yuvasının çevresinde dolaşır;
 * - `kaçıyor`: vurulan geyik ve sürüsü saldırgandan uzaklaşır;
 * - `saldırıyor`: vurulan domuz kendisine vurana saldırır;
 * - `leş`: hayvan öldü, yerinde toplanacak yiyecek kaldı.
 */
export type HayvanDurumu = "otluyor" | "kaçıyor" | "saldırıyor" | "leş";

/** Hayvanın dünyadaki gövde yarıçapı. */
export const HAYVAN_YARIÇAPI = 0.3;

/**
 * Bir av hayvanının oyun mantığındaki hâli. Hiçbir tarafa ait değildir,
 * karo kapatmaz. Ölünce kaldırılmaz, leş olur; leşteki yiyecek bitince
 * `kaldırıldı` olur ve yönetici onu listeden çıkarır.
 */
export class Hayvan {
  x: number;
  z: number;
  yön = 0;
  can: number;
  durum: HayvanDurumu = "otluyor";
  /** Otladığı yerin merkezi; kaçınca yeni yere taşınır. */
  yuva: DünyaNoktası;
  /** Leşte kalan yiyecek; hayvan yaşarken 0'dır. */
  kalanYiyecek = 0;
  /** Domuzun saldırdığı birim. */
  hedef: Birim | null = null;
  saldırıSayacı = 0;
  /** Otlarken sıradaki yürüyüşe kalan süre; saldırıda yol yenileme sayacı. */
  bekleme: number;
  /** En son hasar aldığı oyun zamanı; can çubuğu buna bakar. */
  sonHasar = -Infinity;
  /** Öldüğü oyun zamanı; görünüm devrilme animasyonu için okur. */
  ölümZamanı = -Infinity;
  kaldırıldı = false;
  /** Sıradaki ara noktalar ve bu yürüyüşün hızı. */
  yol: DünyaNoktası[] = [];
  hız = 0;

  constructor(
    readonly kimlik: number,
    readonly tür: HayvanTürü,
    /** Aynı sürüden geyikler birlikte kaçar; domuzun sürüsü kendisidir. */
    readonly sürü: number,
    konum: DünyaNoktası,
    ilkBekleme: number,
  ) {
    this.x = konum.x;
    this.z = konum.z;
    this.yuva = { x: konum.x, z: konum.z };
    this.can = HAYVAN_BİLGİSİ[tür].can;
    this.bekleme = ilkBekleme;
  }

  get bilgi(): HayvanBilgisi {
    return HAYVAN_BİLGİSİ[this.tür];
  }

  get canlı(): boolean {
    return this.durum !== "leş";
  }

  get karo(): KaroKonumu {
    return { x: Math.floor(this.x), z: Math.floor(this.z) };
  }

  get hareketEdiyorMu(): boolean {
    return this.yol.length > 0;
  }

  dur(): void {
    this.yol.length = 0;
  }

  /** Hayvanı yolu boyunca ilerletir. */
  ilerle(dt: number): void {
    let kalan = this.hız * dt;
    while (kalan > 0 && this.yol.length > 0) {
      const hedef = this.yol[0]!;
      const dx = hedef.x - this.x;
      const dz = hedef.z - this.z;
      const mesafe = Math.hypot(dx, dz);
      if (mesafe > 1e-4) this.yön = Math.atan2(dx, dz);
      if (mesafe <= kalan) {
        this.x = hedef.x;
        this.z = hedef.z;
        kalan -= mesafe;
        this.yol.shift();
      } else {
        this.x += (dx / mesafe) * kalan;
        this.z += (dz / mesafe) * kalan;
        kalan = 0;
      }
    }
  }
}
