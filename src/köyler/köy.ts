import type { Takım } from "../birimler/birim";
import type { Harita, KaroKonumu } from "../dünya/harita";
import type { Maliyet } from "../ekonomi/kaynak";

/** Köyün kenar uzunluğu (karo). */
export const KÖY_BOYUTU = 4;
/** Köyün direnişi: muhafızlarını temsil eder. */
export const KÖY_DİRENİŞİ = 500;
/** Köylerin harita ızgarasındaki kimlikleri bu sayıdan başlar; binalarla karışmaz. */
export const KÖY_KİMLİK_TABANI = 1_000_000;
/** Teslim olmuş köyü ele geçirmek için askerlerin durması gereken yarıçap (karo). */
export const ELE_GEÇİRME_YARIÇAPI = 6;
/** Teslim olmuş köyün ele geçirilme süresi (saniye). */
export const ELE_GEÇİRME_SÜRESİ = 15;
/** Teslim olmuş köy bu süre ele geçirilmezse eski hâline döner (saniye). */
export const TESLİM_SÜRESİ = 30;
/** Köyün gelir aralığı (saniye) ve her aralıkta verdiği kaynak. */
export const GELİR_ARALIĞI = 20;
export const KÖY_GELİRİ: Maliyet = { yiyecek: 10, altın: 5 };
/** Köyün nüfus sınırına kattığı. */
export const KÖY_NÜFUSU = 5;
/** Bir hediye: bedeli, kattığı bağlılık ve elçinin iki hediye arasındaki süresi. */
export const HEDİYE_BEDELİ: Maliyet = { yiyecek: 40, altın: 20 };
export const HEDİYE_BAĞLILIĞI = 0.1;
export const HEDİYE_ARALIĞI = 10;
/** Köyle takas edilen kaynaklar; karşılığı altındır. */
export type TakasCinsi = "yiyecek" | "odun" | "taş";
export const TAKAS_CİNSLERİ: readonly TakasCinsi[] = ["yiyecek", "odun", "taş"];

/** Köy kulesinin oku. */
export const KÖY_OKU = { saldırı: 6, menzil: 7, aralık: 2 };

/**
 * Haritadaki tarafsız köy (belgedeki "Tarafsız köyler"). Sahibi yoksa
 * tarafsızdır. Direnişi biten köy teslim olur: sahibine kazanç sağlamaz ve
 * yanında askeri kalan tarafın olur.
 */
export class Köy {
  sahip: Takım | null = null;
  direniş = KÖY_DİRENİŞİ;
  /** Direnişi bitti; ele geçirilmeyi bekliyor. */
  teslim = false;
  /** Teslim olmadan önceki sahibi; köy kendini toparlarsa ona döner. */
  öncekiSahip: Takım | null = null;
  /** İki tarafın hediyelerle kazandığı bağlılık (0–1). */
  readonly bağlılık: [number, number] = [0, 0];
  /** Teslim olmuş köyü ele geçiren taraf ve ilerlemesi (0–1). */
  eleGeçiren: Takım | null = null;
  eleGeçirme = 0;
  /** Teslim olduğundan beri kimsenin ele geçirmeye çalışmadığı süre. */
  boşBekleme = 0;
  gelirSayacı = 0;
  atışSayacı = 0;
  sonHasar = -Infinity;
  /** Takasta bir birim kaynağın altın fiyatı; satış düşürür, alış artırır. */
  readonly fiyat: Record<TakasCinsi, number> = { yiyecek: 1, odun: 1, taş: 1 };
  fiyatSayacı = 0;

  constructor(
    readonly kimlik: number,
    /** Sol alt köşe. */
    readonly x: number,
    readonly z: number,
  ) {}

  /** Saldırı kuralları için tarafı: sahibi, tarafsızsa `null`. */
  get takım(): Takım | null {
    return this.sahip;
  }

  /** Sahibine kazanç sağlıyor mu? */
  get işliyor(): boolean {
    return this.sahip !== null && !this.teslim;
  }

  get boyut(): number {
    return KÖY_BOYUTU;
  }

  get merkez(): { x: number; z: number } {
    return { x: this.x + KÖY_BOYUTU / 2, z: this.z + KÖY_BOYUTU / 2 };
  }

  içerirMi(x: number, z: number): boolean {
    return x >= this.x && x < this.x + KÖY_BOYUTU && z >= this.z && z < this.z + KÖY_BOYUTU;
  }

  /** Noktadan köyün kenarına en kısa uzaklık; içindeyse 0. */
  uzaklık(nokta: { x: number; z: number }): number {
    const dx = Math.max(this.x - nokta.x, 0, nokta.x - (this.x + KÖY_BOYUTU));
    const dz = Math.max(this.z - nokta.z, 0, nokta.z - (this.z + KÖY_BOYUTU));
    return Math.hypot(dx, dz);
  }

  /**
   * Köyün çevresindeki yürünebilir karolar, noktaya yakından uzağa. Köşeler
   * dışarıda kalır: merkezleri yakın dövüş menzilinden uzaktır.
   */
  çevreKaroları(harita: Harita, yakınlık: { x: number; z: number }): KaroKonumu[] {
    const karolar: KaroKonumu[] = [];
    for (let i = 0; i < KÖY_BOYUTU; i++) {
      karolar.push(
        { x: this.x + i, z: this.z - 1 },
        { x: this.x + i, z: this.z + KÖY_BOYUTU },
        { x: this.x - 1, z: this.z + i },
        { x: this.x + KÖY_BOYUTU, z: this.z + i },
      );
    }
    const uzaklık = (k: KaroKonumu) => Math.hypot(k.x + 0.5 - yakınlık.x, k.z + 0.5 - yakınlık.z);
    return karolar
      .filter((k) => harita.geçilebilirMi(k.x, k.z))
      .sort((a, b) => uzaklık(a) - uzaklık(b));
  }
}
