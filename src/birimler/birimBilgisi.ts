import type { Maliyet } from "../ekonomi/kaynak";
import type { BirimTürü } from "./birim";

export interface BirimBilgisi {
  maliyet: Maliyet;
  /** Üretim süresi (saniye). */
  süre: number;
}

export const BİRİM_BİLGİSİ: Record<BirimTürü, BirimBilgisi> = {
  köylü: { maliyet: { yiyecek: 50 }, süre: 10 },
};
