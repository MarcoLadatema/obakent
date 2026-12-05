import type { Maliyet } from "../ekonomi/kaynak";
import type { Çağ } from "../çağlar/çağ";
import { BİRİM_BİLGİSİ, type BirimBilgisi } from "./birimBilgisi";

/** Beyin çağ atlayınca seçilen özellikleri; her çağda her yoldan bir tane vardır. */
export type BeyÖzelliği =
  | "kalkan"
  | "surUstası"
  | "sonKale"
  | "pehlivan"
  | "yarma"
  | "efsane"
  | "ustaEller"
  | "tutumluluk"
  | "hazine";

export type BeyYolu = "savunma" | "saldırı" | "ekonomi";

export const BEY_YOLLARI: readonly BeyYolu[] = ["savunma", "saldırı", "ekonomi"];

export interface BeyÖzelliğiBilgisi {
  yol: BeyYolu;
  /** Seçilebildiği çağ (1: Tunç, 2: Demir, 3: Orta). */
  çağ: Exclude<Çağ, 0>;
}

/** Kartlardaki sıra da budur. */
export const BEY_ÖZELLİKLERİ: Record<BeyÖzelliği, BeyÖzelliğiBilgisi> = {
  kalkan: { yol: "savunma", çağ: 1 },
  pehlivan: { yol: "saldırı", çağ: 1 },
  ustaEller: { yol: "ekonomi", çağ: 1 },
  surUstası: { yol: "savunma", çağ: 2 },
  yarma: { yol: "saldırı", çağ: 2 },
  tutumluluk: { yol: "ekonomi", çağ: 2 },
  sonKale: { yol: "savunma", çağ: 3 },
  efsane: { yol: "saldırı", çağ: 3 },
  hazine: { yol: "ekonomi", çağ: 3 },
};

export const BEY_ÖZELLİK_ADLARI = Object.keys(BEY_ÖZELLİKLERİ) as BeyÖzelliği[];

/** Çağın üç özelliği, yol sırasıyla. */
export function çağınÖzellikleri(çağ: Çağ): BeyÖzelliği[] {
  return BEY_ÖZELLİK_ADLARI.filter((ö) => BEY_ÖZELLİKLERİ[ö].çağ === çağ);
}

/** Yolun o çağdaki özelliği. */
export function yolunÖzelliği(yol: BeyYolu, çağ: Exclude<Çağ, 0>): BeyÖzelliği {
  return BEY_ÖZELLİK_ADLARI.find(
    (ö) => BEY_ÖZELLİKLERİ[ö].yol === yol && BEY_ÖZELLİKLERİ[ö].çağ === çağ,
  )!;
}

/** Kalkan: beye gelen hasarın çarpanı. */
export const KALKAN_ÇARPANI = 0.7;
/** Pehlivan: beyin canının çarpanı. */
export const PEHLİVAN_ÇARPANI = 1.5;
/** Yarma: çevredeki düşmanların alanı (karo) ve aldıkları hasarın oranı. */
export const YARMA_YARIÇAPI = 1.5;
export const YARMA_ORANI = 0.5;
/** Efsane: beyin çevresindeki düşmanların saldırısından düşülen. */
export const EFSANE_YARIÇAPI = 5;
export const EFSANE_EKSİSİ = 2;
/** Usta eller: kurma hızının çarpanı. */
export const USTA_ELLER_ÇARPANI = 1.3;
/** Tutumluluk: bina ve geliştirme bedelinin çarpanı. */
export const TUTUMLULUK_ÇARPANI = 0.8;
/** Hazine: her dakika gelen altın. */
export const HAZİNE_ALTINI = 100;
export const HAZİNE_ARALIĞI = 60;
/** Son kale: beyin sığındığı binanın ok çarpanı ve aldığı hasarın çarpanı. */
export const SON_KALE_OK_ÇARPANI = 2;
export const SON_KALE_HASAR_ÇARPANI = 0.5;

/** Darbe almadan bu kadar süre geçince bey iyileşmeye başlar (saniye). */
export const BEY_DİNLENME = 10;
/** Dışarıdaki beyin saniyede kazandığı can. */
export const BEY_DIŞ_İYİLEŞMESİ = 1;

/** Taş Devri'nden sonraki çağların değerleri; Taş Devri tablodaki `bey` girdisidir. */
const ÇAĞ_DEĞERLERİ: Record<Exclude<Çağ, 0>, Partial<BirimBilgisi>> = {
  1: { sınıf: "atlı", can: 220, saldırı: 11, zırh: { yakın: 2, ok: 2 }, hız: 3.4, binaya: 6 },
  2: { sınıf: "atlı", can: 260, saldırı: 13, zırh: { yakın: 2, ok: 3 }, hız: 3.4, binaya: 8 },
  3: { sınıf: "atlı", can: 300, saldırı: 15, zırh: { yakın: 3, ok: 3 }, hız: 3.4, binaya: 10 },
};

/** Beyin çağa ve seçilen özelliklere göre değerleri. */
export function beyBilgisi(çağ: Çağ, özellikler: ReadonlySet<BeyÖzelliği>): BirimBilgisi {
  const temel = BİRİM_BİLGİSİ.bey;
  const bilgi: BirimBilgisi = { ...temel, ...(çağ === 0 ? {} : ÇAĞ_DEĞERLERİ[çağ]) };
  if (özellikler.has("pehlivan")) bilgi.can = Math.round(bilgi.can * PEHLİVAN_ÇARPANI);
  return bilgi;
}

/** Tutumlulukla indirilmiş bedel; açılışta bir kez hesaplanır. */
export function indirimliBedel(maliyet: Maliyet): Maliyet {
  const sonuç: Maliyet = {};
  for (const [cins, miktar] of Object.entries(maliyet) as [keyof Maliyet, number][]) {
    sonuç[cins] = Math.round(miktar * TUTUMLULUK_ÇARPANI);
  }
  return sonuç;
}
