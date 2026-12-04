import type { BeyÖzelliği } from "../birimler/bey";
import type { BinaTürü } from "../binalar/bina";
import type { KaynakCinsi, Maliyet } from "../ekonomi/kaynak";
import type { Çağ } from "./çağ";

export type GeliştirmeAdı = "sepet" | "saban" | "balta" | "kazma" | "heybe" | "pulluk" | "taşDuvar";

export interface GeliştirmeBilgisi {
  /** Araştırıldığı bina. */
  bina: BinaTürü;
  /** Açıldığı çağ. */
  çağ: Çağ;
  maliyet: Maliyet;
  /** Araştırma süresi (saniye). */
  süre: number;
  /** Önce yapılmış olması gereken geliştirme. */
  önce?: GeliştirmeAdı;
}

/** Paneldeki sıra da budur. */
export const GELİŞTİRME_BİLGİSİ: Record<GeliştirmeAdı, GeliştirmeBilgisi> = {
  sepet: { bina: "oba", çağ: 1, maliyet: { yiyecek: 100, odun: 50 }, süre: 25 },
  heybe: {
    bina: "oba",
    çağ: 3,
    maliyet: { yiyecek: 200, altın: 150 },
    süre: 50,
    önce: "sepet",
  },
  saban: { bina: "değirmen", çağ: 1, maliyet: { yiyecek: 100, odun: 75 }, süre: 30 },
  pulluk: {
    bina: "değirmen",
    çağ: 3,
    maliyet: { odun: 200, altın: 150 },
    süre: 50,
    önce: "saban",
  },
  balta: { bina: "demirci", çağ: 2, maliyet: { yiyecek: 150, altın: 75 }, süre: 40 },
  kazma: { bina: "demirci", çağ: 2, maliyet: { yiyecek: 150, altın: 100 }, süre: 40 },
  /** Bütün duvar, kapı ve kuleleri taşa çevirir; yeni parçalar taş olur. */
  taşDuvar: { bina: "oba", çağ: 2, maliyet: { taş: 150, odun: 100 }, süre: 40 },
};

export const GELİŞTİRMELER = Object.keys(GELİŞTİRME_BİLGİSİ) as GeliştirmeAdı[];

/** Temel taşıma kapasitesi ve geliştirmelerle eklenen. */
const TEMEL_TAŞIMA = 10;
const SEPET_EKİ = 3;
const HEYBE_EKİ = 3;
/** Her toplama geliştirmesinin hıza katkısı (%20). */
const HIZ_EKİ = 0.2;

/** Bir tarafın çağı ve yaptığı geliştirmeler; toplama ve taşıma bunlara göre hesaplanır. */
export class Gelişim {
  çağ: Çağ = 0;
  readonly yapılanlar = new Set<GeliştirmeAdı>();
  /** Çağ atlayınca seçilen bey özellikleri; bey ölse de taraf için sürer. */
  readonly beyÖzellikleri = new Set<BeyÖzelliği>();

  yapıldıMı(ad: GeliştirmeAdı): boolean {
    return this.yapılanlar.has(ad);
  }

  get taşımaKapasitesi(): number {
    return (
      TEMEL_TAŞIMA +
      (this.yapıldıMı("sepet") ? SEPET_EKİ : 0) +
      (this.yapıldıMı("heybe") ? HEYBE_EKİ : 0)
    );
  }

  /** Toplama hızının çarpanı; tarla için saban ve pulluk, ağaç için balta, maden için kazma. */
  toplamaÇarpanı(cins: KaynakCinsi, tarla: boolean): number {
    let ek = 0;
    if (tarla) {
      if (this.yapıldıMı("saban")) ek += HIZ_EKİ;
      if (this.yapıldıMı("pulluk")) ek += HIZ_EKİ;
    } else if (cins === "odun") {
      if (this.yapıldıMı("balta")) ek += HIZ_EKİ;
    } else if (cins === "taş" || cins === "altın") {
      if (this.yapıldıMı("kazma")) ek += HIZ_EKİ;
    }
    return 1 + ek;
  }
}
