import type { BirimTürü, DünyaNoktası, Takım } from "../birimler/birim";
import type { Harita, KaroKonumu } from "../dünya/harita";
import type { Maliyet } from "../ekonomi/kaynak";

export type BinaTürü = "oba" | "çadır" | "ambar";

/** Kurma menüsündeki sıra. */
export const KURULABİLİR_BİNALAR: readonly BinaTürü[] = ["çadır", "ambar", "oba"];

export interface BinaBilgisi {
  /** Binanın kapladığı kare alanın kenar uzunluğu (karo). */
  boyut: number;
  /** Binanın sağladığı nüfus. */
  nüfus: number;
  maliyet: Maliyet;
  /** Tek köylünün binayı bitirme süresi (saniye). */
  süre: number;
  /** Köylüler kaynaklarını buraya bırakabilir mi? */
  bırakma: boolean;
  /** Köylü üretir mi? */
  üretim: boolean;
}

export const BİNA_BİLGİSİ: Record<BinaTürü, BinaBilgisi> = {
  oba: {
    boyut: 3,
    nüfus: 20,
    maliyet: { odun: 200, taş: 100 },
    süre: 60,
    bırakma: true,
    üretim: true,
  },
  çadır: { boyut: 2, nüfus: 5, maliyet: { odun: 40 }, süre: 15, bırakma: false, üretim: false },
  ambar: { boyut: 2, nüfus: 0, maliyet: { odun: 80 }, süre: 25, bırakma: true, üretim: false },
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
  /** Kurulma oranı: 0 yeni konmuş temel, 1 bitmiş bina. */
  ilerleme: number;

  constructor(
    readonly kimlik: number,
    readonly tür: BinaTürü,
    readonly takım: Takım,
    /** Kapladığı alanın sol alt karosu. */
    readonly x: number,
    readonly z: number,
    ilerleme = 1,
  ) {
    this.ilerleme = ilerleme;
  }

  get bilgi(): BinaBilgisi {
    return BİNA_BİLGİSİ[this.tür];
  }

  get boyut(): number {
    return this.bilgi.boyut;
  }

  get tamamlandı(): boolean {
    return this.ilerleme >= 1;
  }

  /** Bitmiş ve kaynak kabul eden bir bina mı? */
  get bırakmaYeriMi(): boolean {
    return this.tamamlandı && this.bilgi.bırakma;
  }

  /** Karo bu binanın kapladığı alanda mı? */
  içerirMi(x: number, z: number): boolean {
    return x >= this.x && z >= this.z && x < this.x + this.boyut && z < this.z + this.boyut;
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
