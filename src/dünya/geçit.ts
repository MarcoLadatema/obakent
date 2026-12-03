import type { Harita, KaroKonumu } from "./harita";

/**
 * Nehrin üzerinden geçilen yer:
 * - `taşKöprü`: maç başından açık, kimsenin değil;
 * - `sığ`: suyu sığ, yürünebilir ama yavaş;
 * - `köprüYeri`: köylülerin ahşap köprü kurabildiği yer.
 */
export type GeçitTürü = "taşKöprü" | "sığ" | "köprüYeri";

/** Köprü yerinin durumu; hazır geçitler hep `bitti` sayılır. */
export type KöprüDurumu = "boş" | "kuruluyor" | "bitti";

/** Köprüyü kurmanın bedeli (odun). */
export const KÖPRÜ_BEDELİ = 150;
/** Tek köylünün köprüyü bitirme süresi (saniye). */
export const KÖPRÜ_SÜRESİ = 40;
/** Bitmiş ahşap köprünün canı. */
export const KÖPRÜ_CANI = 300;

/**
 * Bir geçidin kapladığı dikdörtgen. Uzun kenarı `eksen` yönünde, nehrin bir
 * kıyısından öbürüne uzanır; iki ucunun ötesi yürünebilir kıyıdır.
 */
export class Geçit {
  durum: KöprüDurumu;
  /** Köprüyü başlatan taraf; yalnızca o taraf devam edebilir. Hazır geçitte `null`. */
  takım: number | null = null;
  /** Köprünün kurulma oranı (0–1). */
  ilerleme: number;
  /** Ahşap köprünün canı; biterse köprü çöker. */
  can = KÖPRÜ_CANI;
  /** En son hasar aldığı oyun zamanı (saniye). */
  sonHasar = -Infinity;

  constructor(
    readonly kimlik: number,
    readonly tür: GeçitTürü,
    /** Kapladığı alanın köşeleri (ikisi de dahil). */
    readonly x0: number,
    readonly z0: number,
    readonly x1: number,
    readonly z1: number,
    /** Geçidin nehri aştığı yön. */
    readonly eksen: "x" | "z",
  ) {
    this.durum = tür === "köprüYeri" ? "boş" : "bitti";
    this.ilerleme = this.durum === "bitti" ? 1 : 0;
  }

  /** Üzerinden yürünebilir mi? */
  get açık(): boolean {
    return this.durum === "bitti";
  }

  /** Askerlerin yıkabileceği bitmiş ahşap köprü mü? */
  get yıkılabilir(): boolean {
    return this.tür === "köprüYeri" && this.durum === "bitti";
  }

  içerirMi(x: number, z: number): boolean {
    return x >= this.x0 && x <= this.x1 && z >= this.z0 && z <= this.z1;
  }

  get merkez(): { x: number; z: number } {
    return { x: (this.x0 + this.x1 + 1) / 2, z: (this.z0 + this.z1 + 1) / 2 };
  }

  /** Nehri aşan uzunluk (karo). */
  get uzunluk(): number {
    return this.eksen === "x" ? this.x1 - this.x0 + 1 : this.z1 - this.z0 + 1;
  }

  /** Geçidin enine genişliği (karo). */
  get genişlik(): number {
    return this.eksen === "x" ? this.z1 - this.z0 + 1 : this.x1 - this.x0 + 1;
  }

  /** Noktadan geçidin dikdörtgenine en kısa uzaklık; içindeyse 0. */
  uzaklık(nokta: { x: number; z: number }): number {
    const dx = Math.max(this.x0 - nokta.x, 0, nokta.x - (this.x1 + 1));
    const dz = Math.max(this.z0 - nokta.z, 0, nokta.z - (this.z1 + 1));
    return Math.hypot(dx, dz);
  }

  /**
   * Köprüye vurmak için durulabilecek uç karoları, noktaya yakından uzağa.
   * Köşedeki uç karolar dışarıda kalır: merkezleri köprüye yakın dövüş
   * menzilinden uzaktır, oraya duran asker vuramaz.
   */
  çevreKaroları(harita: Harita, yakınlık: { x: number; z: number }): KaroKonumu[] {
    const uzaklık = (k: KaroKonumu) => Math.hypot(k.x + 0.5 - yakınlık.x, k.z + 0.5 - yakınlık.z);
    return this.uçKaroları()
      .filter((k) => !this.köşeMi(k) && harita.geçilebilirMi(k.x, k.z))
      .sort((a, b) => uzaklık(a) - uzaklık(b));
  }

  /** Uç karo, geçidin enine genişliğinin dışına taşan köşe karosu mu? */
  private köşeMi(k: KaroKonumu): boolean {
    return this.eksen === "x" ? k.z < this.z0 || k.z > this.z1 : k.x < this.x0 || k.x > this.x1;
  }

  /**
   * İki kıyıdaki uç karolar: geçidin iki ucunun hemen ötesindeki şerit,
   * yanlara birer karo taşarak. Köylüler köprüyü buradan kurar.
   */
  uçKaroları(): KaroKonumu[] {
    const sonuç: KaroKonumu[] = [];
    if (this.eksen === "x") {
      for (let z = this.z0 - 1; z <= this.z1 + 1; z++) {
        sonuç.push({ x: this.x0 - 1, z }, { x: this.x1 + 1, z });
      }
    } else {
      for (let x = this.x0 - 1; x <= this.x1 + 1; x++) {
        sonuç.push({ x, z: this.z0 - 1 }, { x, z: this.z1 + 1 });
      }
    }
    return sonuç;
  }
}
