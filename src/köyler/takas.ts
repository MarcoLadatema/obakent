import type { Takım } from "../birimler/birim";
import type { Hazine } from "../ekonomi/kaynak";
import type { Köy, TakasCinsi } from "./köy";

/** Bir takasta el değiştiren kaynak. */
export const TAKAS_MİKTARI = 100;
/** Satışta fiyatın ödenen payı: tarafsız köyde ve kendi köyünde. */
export const SATIŞ_ORANI = 0.75;
export const KENDİ_SATIŞ_ORANI = 0.85;
/** Her satış fiyatı bu oranda düşürür, her alış artırır. */
const FİYAT_ADIMI = 0.04;
export const EN_DÜŞÜK_FİYAT = 0.3;
export const EN_YÜKSEK_FİYAT = 3;
/** Fiyat bu aralıkla (saniye) 1'e olan farkının bu payı kadar geri döner. */
const DÖNÜŞ_ARALIĞI = 10;
const DÖNÜŞ_ORANI = 0.05;

export type TakasSonucu = "tamam" | "kaynakYetersiz" | "takasYok";

/** Köy bu tarafla takas yapar mı? Tarafsız ya da kendi köyü, teslim olmamış. */
export function takasYaparMı(köy: Köy, takım: Takım): boolean {
  return !köy.teslim && (köy.sahip === null || köy.sahip === takım);
}

/** 100 kaynak satılınca alınacak altın. */
export function satışGeliri(köy: Köy, takım: Takım, cins: TakasCinsi): number {
  const oran = köy.sahip === takım ? KENDİ_SATIŞ_ORANI : SATIŞ_ORANI;
  return Math.floor(TAKAS_MİKTARI * köy.fiyat[cins] * oran);
}

/** 100 kaynak almanın altın bedeli. */
export function alışBedeli(köy: Köy, cins: TakasCinsi): number {
  return Math.ceil(TAKAS_MİKTARI * köy.fiyat[cins]);
}

/** 100 kaynağı köye satar. */
export function sat(köy: Köy, takım: Takım, cins: TakasCinsi, hazine: Hazine): TakasSonucu {
  if (!takasYaparMı(köy, takım)) return "takasYok";
  const gelir = satışGeliri(köy, takım, cins);
  if (!hazine.harca({ [cins]: TAKAS_MİKTARI })) return "kaynakYetersiz";
  hazine.ekle("altın", gelir);
  köy.fiyat[cins] = sınırla(köy.fiyat[cins] * (1 - FİYAT_ADIMI));
  return "tamam";
}

/** Köyden 100 kaynak alır. */
export function al(köy: Köy, takım: Takım, cins: TakasCinsi, hazine: Hazine): TakasSonucu {
  if (!takasYaparMı(köy, takım)) return "takasYok";
  if (!hazine.harca({ altın: alışBedeli(köy, cins) })) return "kaynakYetersiz";
  hazine.ekle(cins, TAKAS_MİKTARI);
  köy.fiyat[cins] = sınırla(köy.fiyat[cins] * (1 + FİYAT_ADIMI));
  return "tamam";
}

/** Fiyatlar zamanla 1'e döner. */
export function fiyatGüncelle(köy: Köy, dt: number): void {
  köy.fiyatSayacı += dt;
  if (köy.fiyatSayacı < DÖNÜŞ_ARALIĞI) return;
  köy.fiyatSayacı -= DÖNÜŞ_ARALIĞI;
  for (const cins in köy.fiyat) {
    const c = cins as TakasCinsi;
    köy.fiyat[c] += (1 - köy.fiyat[c]) * DÖNÜŞ_ORANI;
  }
}

function sınırla(fiyat: number): number {
  return Math.min(EN_YÜKSEK_FİYAT, Math.max(EN_DÜŞÜK_FİYAT, fiyat));
}
