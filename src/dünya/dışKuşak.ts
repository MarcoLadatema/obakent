import { Gürültü } from "../çekirdek/gürültü";
import type { Harita } from "./harita";
import {
  çimenYüksekliği,
  KUM_EŞİĞİ,
  KUM_YÜKSEKLİĞİ,
  SU_EŞİĞİ,
  SU_TABANI,
  suDeğeri,
  zeminGürültüleri,
} from "./haritaÜreteci";
import { nehirEğrisi } from "./nehirÜreteci";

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
/** Dağlar kenardan bu uzaklıkta belirmeye başlar, bu uzaklıkta tam boyuna ulaşır (karo). */
const DAĞ_BAŞLANGICI = 10;
const DAĞ_TAMAMI = 45;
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

/**
 * Haritanın çevresindeki kuşağı üretir. Kuşak haritanın kendi zemin
 * gürültülerini ve nehrini sürdürür: sınırın hemen dışı haritanın devamı gibi
 * ova, göl ve kıyıdır. Dağlar ancak kenardan uzaklaştıkça, yer yer yükselir.
 */
export function dışKuşakÜret(harita: Harita, pay = DIŞ_PAY): DışKuşak {
  const kuşak = new DışKuşak(harita, pay);
  const { genişlik, derinlik } = harita;
  const zemin = zeminGürültüleri(harita.tohum);
  const nehir = nehirEğrisi(harita);
  const dağlıkGürültüsü = new Gürültü(harita.tohum ^ 0x2b7);
  const dağGürültüsü = new Gürültü(harita.tohum ^ 0x4e9);

  for (let z = -pay; z < derinlik + pay; z++) {
    for (let x = -pay; x < genişlik + pay; x++) {
      if (harita.içindeMi(x, z)) continue;
      const d = kuşak.kenaraUzaklık(x, z);
      const su = suDeğeri(zemin.su, x, z);
      const { uzaklık, yarıGenişlik } = nehir.ölç(x, z);
      if (su < SU_EŞİĞİ || uzaklık < yarıGenişlik) {
        kuşak.yaz(x, z, SU_TABANI, "su");
        continue;
      }
      if (su < KUM_EŞİĞİ || uzaklık < yarıGenişlik + 1) {
        kuşak.yaz(x, z, KUM_YÜKSEKLİĞİ, "kum");
        continue;
      }
      // Dağlar kenarın yakınında hiç yoktur, uzaklaştıkça yer yer belirir;
      // göl ve nehir kıyısında alçalır, vadiler suyun çevresinde açılır.
      const uzaklaşma = yumuşakEşik(DAĞ_BAŞLANGICI, DAĞ_TAMAMI, d);
      const dağlık = yumuşakEşik(0.35, 0.6, dağlıkGürültüsü.katmanlı(x / 40, z / 40));
      const kıyı = Math.min(
        yumuşakEşik(KUM_EŞİĞİ, KUM_EŞİĞİ + 0.12, su),
        yumuşakEşik(yarıGenişlik + 1, yarıGenişlik + 8, uzaklık),
      );
      const dağ =
        uzaklaşma * dağlık * kıyı * (1 + 11 * dağGürültüsü.katmanlı(x / 18, z / 18) ** 1.3);
      const ham = çimenYüksekliği(zemin.tepe, x, z) + Math.floor(dağ / BASAMAK) * BASAMAK;
      const yükseklik = Math.min(EN_DİK_EĞİM * d, ham);
      const arazi =
        yükseklik >= KAR_YÜKSEKLİĞİ ? "kar" : yükseklik >= KAYA_YÜKSEKLİĞİ ? "kaya" : "çimen";
      kuşak.yaz(x, z, yükseklik, arazi);
    }
  }
  return kuşak;
}

/** `a`'dan `b`'ye yumuşakça 0'dan 1'e çıkar. */
function yumuşakEşik(a: number, b: number, değer: number): number {
  const t = Math.min(1, Math.max(0, (değer - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
