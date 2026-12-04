import { Gürültü } from "../çekirdek/gürültü";
import type { Harita } from "./harita";
import { KUM_YÜKSEKLİĞİ, SU_TABANI } from "./haritaÜreteci";

/**
 * Oynanabilir haritanın çevresindeki oynanamayan kuşağın genişliği (karo).
 * Kamera en uzaktan ve en geniş ekranda bile kuşağın dış kenarını göremez.
 */
export const DIŞ_PAY = 120;

/** Dış kuşaktaki bir karonun görünüşü. */
export type DışArazi = "su" | "kum" | "çimen" | "kaya" | "kar";

/** Kara, haritanın kenarından uzaklaştıkça en fazla bu eğimle yükselir. */
const EN_DİK_EĞİM = 0.72;
/** Dağ yüksekliğinin basamağı; diorama görünümüne uysun diye yamaçlar basamaklıdır. */
const BASAMAK = 0.25;
/** Kenarın kara mı su mu olduğuna karar verilirken bakılan pencerenin yarı boyu (karo). */
const PENCERE = 5;
/** Karalık bu eşiğin üstündeyse dış karo karadır. */
const KARA_EŞİĞİ = 0.45;
const KAYA_YÜKSEKLİĞİ = 5.5;
const KAR_YÜKSEKLİĞİ = 10;

/**
 * Haritanın çevresindeki oynanamayan kuşak: kenarı kara olan yerde dağlara
 * yükselir, su olan yerde açık denize uzanır. Yalnızca görünüştür; birimler
 * ve kamera odağı haritanın içinde kalır. Aynı harita her zaman aynı kuşağı verir.
 *
 * Koordinatlar haritanınkiyle aynıdır: `x` ve `z`, `-pay` ile `genişlik + pay`
 * arasındadır. Haritanın içindeki karolar için harita verisi döner.
 */
export class DışKuşak {
  /** Kuşakla birlikte toplam kenar uzunlukları. */
  readonly toplamGenişlik: number;
  readonly toplamDerinlik: number;
  private readonly yükseklikler: Float32Array;
  private readonly araziler: Uint8Array;

  constructor(
    private readonly harita: Harita,
    readonly pay: number,
  ) {
    this.toplamGenişlik = harita.genişlik + pay * 2;
    this.toplamDerinlik = harita.derinlik + pay * 2;
    const adet = this.toplamGenişlik * this.toplamDerinlik;
    this.yükseklikler = new Float32Array(adet);
    this.araziler = new Uint8Array(adet);
  }

  /** Karo kuşağın ya da haritanın içinde mi? */
  içindeMi(x: number, z: number): boolean {
    const p = this.pay;
    return x >= -p && z >= -p && x < this.harita.genişlik + p && z < this.harita.derinlik + p;
  }

  /** Karonun üst yüzeyinin yüksekliği; kuşağın dışında açık deniz tabanı. */
  yükseklik(x: number, z: number): number {
    if (this.harita.içindeMi(x, z)) return this.harita.yükseklik(x, z);
    if (!this.içindeMi(x, z)) return SU_TABANI;
    return this.yükseklikler[this.indeks(x, z)]!;
  }

  arazi(x: number, z: number): DışArazi {
    if (this.harita.içindeMi(x, z)) {
      const a = this.harita.arazi(x, z);
      return a === "çimen" || a === "kum" ? a : "su";
    }
    if (!this.içindeMi(x, z)) return "su";
    return ARAZİLER[this.araziler[this.indeks(x, z)]!]!;
  }

  /** Karonun haritanın dikdörtgenine uzaklığı; haritanın içinde 0. */
  kenaraUzaklık(x: number, z: number): number {
    const { genişlik, derinlik } = this.harita;
    const dx = x < 0 ? -x - 0.5 : x >= genişlik ? x - genişlik + 0.5 : 0;
    const dz = z < 0 ? -z - 0.5 : z >= derinlik ? z - derinlik + 0.5 : 0;
    return Math.hypot(dx, dz);
  }

  /** @internal Üretici yazar. */
  yaz(x: number, z: number, yükseklik: number, arazi: DışArazi): void {
    const i = this.indeks(x, z);
    this.yükseklikler[i] = yükseklik;
    this.araziler[i] = ARAZİLER.indexOf(arazi);
  }

  private indeks(x: number, z: number): number {
    return (z + this.pay) * this.toplamGenişlik + (x + this.pay);
  }
}

const ARAZİLER: readonly DışArazi[] = ["su", "kum", "çimen", "kaya", "kar"];

/** Haritanın kenarına bakarak çevresindeki kuşağı üretir. */
export function dışKuşakÜret(harita: Harita, pay = DIŞ_PAY): DışKuşak {
  const kuşak = new DışKuşak(harita, pay);
  const { genişlik, derinlik } = harita;
  const karalık = karalıkTablosu(harita);
  const kıyıGürültüsü = new Gürültü(harita.tohum ^ 0x2b7);
  const dağGürültüsü = new Gürültü(harita.tohum ^ 0x4e9);

  for (let z = -pay; z < derinlik + pay; z++) {
    for (let x = -pay; x < genişlik + pay; x++) {
      if (harita.içindeMi(x, z)) continue;
      const d = kuşak.kenaraUzaklık(x, z);
      // Kenara yakın yerde haritanın kenarı izlenir; uzaklaştıkça kıyı gürültüyle kıvrılır.
      const cx = Math.min(Math.max(x, 0), genişlik - 1);
      const cz = Math.min(Math.max(z, 0), derinlik - 1);
      const gürültü = (kıyıGürültüsü.katmanlı(x / 14, z / 14) - 0.5) * 0.4;
      const kara = karalık(cx, cz) + gürültü * Math.min(1, d / 8);
      if (kara <= KARA_EŞİĞİ) {
        kuşak.yaz(x, z, SU_TABANI, "su");
        continue;
      }
      // Kıyıya yakın kara alçak kalır; içeri girdikçe dağlar yükselir.
      const kıyı = Math.min(1, (kara - KARA_EŞİĞİ) / 0.25);
      if (kıyı < 0.15) {
        kuşak.yaz(x, z, KUM_YÜKSEKLİĞİ, "kum");
        continue;
      }
      const dağ = 1.5 + 11 * dağGürültüsü.katmanlı(x / 18, z / 18) ** 1.3;
      const ham = Math.min(EN_DİK_EĞİM * d, dağ) * kıyı;
      const yükseklik = Math.floor(ham / BASAMAK) * BASAMAK;
      const arazi =
        yükseklik >= KAR_YÜKSEKLİĞİ ? "kar" : yükseklik >= KAYA_YÜKSEKLİĞİ ? "kaya" : "çimen";
      kuşak.yaz(x, z, yükseklik, arazi);
    }
  }
  return kuşak;
}

/**
 * Haritanın bir karosunun çevresindeki kara oranını verir (0–1). Toplamlı alan
 * tablosuyla her soru sabit sürede cevaplanır.
 */
function karalıkTablosu(harita: Harita): (x: number, z: number) => number {
  const { genişlik, derinlik } = harita;
  const g = genişlik + 1;
  const toplam = new Uint32Array(g * (derinlik + 1));
  for (let z = 0; z < derinlik; z++) {
    for (let x = 0; x < genişlik; x++) {
      const a = harita.arazi(x, z);
      const kara = a === "çimen" || a === "kum" ? 1 : 0;
      toplam[(z + 1) * g + x + 1] =
        kara + toplam[z * g + x + 1]! + toplam[(z + 1) * g + x]! - toplam[z * g + x]!;
    }
  }
  return (x, z) => {
    const x0 = Math.max(0, x - PENCERE);
    const z0 = Math.max(0, z - PENCERE);
    const x1 = Math.min(genişlik, x + PENCERE + 1);
    const z1 = Math.min(derinlik, z + PENCERE + 1);
    const adet = (x1 - x0) * (z1 - z0);
    const kara =
      toplam[z1 * g + x1]! - toplam[z0 * g + x1]! - toplam[z1 * g + x0]! + toplam[z0 * g + x0]!;
    return kara / adet;
  };
}
