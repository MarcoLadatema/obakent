import type { Maliyet } from "../ekonomi/kaynak";

/** 0: Taş Devri, 1: Tunç Çağı, 2: Demir Çağı, 3: Orta Çağ. */
export type Çağ = 0 | 1 | 2 | 3;

export const SON_ÇAĞ: Çağ = 3;

/** Arayüz metinlerindeki anahtarlar (`çağ.tunçÇağı` gibi), çağ sırasıyla. */
export const ÇAĞ_ANAHTARLARI = ["taşDevri", "tunçÇağı", "demirÇağı", "ortaÇağ"] as const;
export type ÇağAnahtarı = (typeof ÇAĞ_ANAHTARLARI)[number];

export interface ÇağAtlamaBilgisi {
  maliyet: Maliyet;
  /** Obada geçen süre (saniye). */
  süre: number;
  /** Önceki çağa ait kaç bitmiş bina gerektiği (tarla sayılmaz). */
  gerekenBina: number;
}

/** Bir çağa geçmenin bedeli; anahtar hedef çağdır. */
export const ÇAĞ_ATLAMA: Record<Exclude<Çağ, 0>, ÇağAtlamaBilgisi> = {
  1: { maliyet: { yiyecek: 400 }, süre: 50, gerekenBina: 0 },
  2: { maliyet: { yiyecek: 700, altın: 150 }, süre: 75, gerekenBina: 2 },
  3: { maliyet: { yiyecek: 1000, altın: 500 }, süre: 100, gerekenBina: 2 },
};

/** Bir sonraki çağ; son çağdaysa `null`. */
export function sonrakiÇağ(çağ: Çağ): Exclude<Çağ, 0> | null {
  return çağ < SON_ÇAĞ ? ((çağ + 1) as Exclude<Çağ, 0>) : null;
}
