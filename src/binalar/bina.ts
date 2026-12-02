import type { BirimTürü, DünyaNoktası, Takım } from "../birimler/birim";
import type { Harita, KaroKonumu } from "../dünya/harita";

export type BinaTürü = "oba";

export interface BinaBilgisi {
  /** Binanın kapladığı kare alanın kenar uzunluğu (karo). */
  boyut: number;
  /** Binanın sağladığı nüfus. */
  nüfus: number;
}

export const BİNA_BİLGİSİ: Record<BinaTürü, BinaBilgisi> = {
  oba: { boyut: 3, nüfus: 20 },
};

/** Bir binanın üretim sırasına aynı anda alınabilecek en fazla birim. */
export const ÜRETİM_SIRASI_SINIRI = 5;

export interface Üretim {
  tür: BirimTürü;
  kalanSüre: number;
  toplamSüre: number;
}

/** Bir binanın oyun mantığındaki hâli. */
export class Bina {
  readonly kuyruk: Üretim[] = [];
  /** Yeni üretilen birimlerin gideceği nokta; boşsa bina önünde beklerler. */
  toplanmaNoktası: KaroKonumu | null = null;
  /** Nüfus sınırı dolu olduğu için üretim bekliyor mu? */
  bekliyor = false;

  constructor(
    readonly kimlik: number,
    readonly tür: BinaTürü,
    readonly takım: Takım,
    /** Kapladığı alanın sol alt karosu. */
    readonly x: number,
    readonly z: number,
  ) {}

  get boyut(): number {
    return BİNA_BİLGİSİ[this.tür].boyut;
  }

  get merkez(): DünyaNoktası {
    return { x: this.x + this.boyut / 2, z: this.z + this.boyut / 2 };
  }

  /** Bir noktanın binanın kapladığı alana uzaklığı; alanın içindeyse 0. */
  uzaklık(nokta: DünyaNoktası): number {
    const dx = Math.max(this.x - nokta.x, 0, nokta.x - (this.x + this.boyut));
    const dz = Math.max(this.z - nokta.z, 0, nokta.z - (this.z + this.boyut));
    return Math.hypot(dx, dz);
  }

  /** Binanın çevresindeki yürünebilir karolar, verilen noktaya yakından uzağa sıralı. */
  çevreKaroları(harita: Harita, yakınlık: DünyaNoktası): KaroKonumu[] {
    const karolar: KaroKonumu[] = [];
    for (let z = this.z - 1; z <= this.z + this.boyut; z++) {
      for (let x = this.x - 1; x <= this.x + this.boyut; x++) {
        const kenarda =
          x === this.x - 1 ||
          x === this.x + this.boyut ||
          z === this.z - 1 ||
          z === this.z + this.boyut;
        if (kenarda && harita.geçilebilirMi(x, z)) karolar.push({ x, z });
      }
    }
    const uzaklık = (k: KaroKonumu) => Math.hypot(k.x + 0.5 - yakınlık.x, k.z + 0.5 - yakınlık.z);
    return karolar.sort((a, b) => uzaklık(a) - uzaklık(b));
  }
}
