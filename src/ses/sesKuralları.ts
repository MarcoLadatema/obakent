import type { SesOlayıTürü } from "../oyun/oyun";
import type { SesAdı } from "./sesListesi";

/**
 * Sesin listedeki temel düzeyi: dosyalar tepe düzeyine göre eşitlendiği için
 * kulağa eşit gelmezler; burada dengelenir. Sık çalan sesler (iş, dövüş)
 * kısıktır ki çok sayıda üst üste binince kulak yormasın.
 */
export const SES_DÜZEYİ: Record<SesAdı, number> = {
  tık: 0.35,
  uyarı: 0.4,
  seçBirim: 0.3,
  seçBina: 0.4,
  komut: 0.45,
  temel: 0.6,
  binaBitti: 1,
  birimHazır: 0.6,
  çağ: 1,
  saldırıAltında: 0.8,
  takas: 0.6,
  kesme: 0.35,
  kazma: 0.3,
  çekiç: 0.35,
  kılıç: 0.45,
  savurma: 0.4,
  binayaVuruş: 0.45,
  ok: 0.8,
  taş: 0.9,
  ölüm: 0.5,
  yıkım: 0.8,
  müzik: 1,
  ortam: 1,
};

/**
 * Aynı sesin iki çalınışı arasındaki en kısa süre (saniye). Kalabalık bir
 * savaşta aynı kareye düşen onlarca vuruş tek sese iner.
 */
export const SES_ARALIĞI: Partial<Record<SesAdı, number>> = {
  tık: 0.05,
  seçBirim: 0.1,
  seçBina: 0.1,
  komut: 0.12,
  kılıç: 0.07,
  savurma: 0.1,
  binayaVuruş: 0.1,
  ok: 0.06,
  taş: 0.15,
  ölüm: 0.08,
  yıkım: 0.2,
  binaBitti: 0.5,
  birimHazır: 0.3,
  saldırıAltında: 12,
};

/** Aynı anda çalabilen en fazla efekt; fazlası çalınmaz. */
export const EN_FAZLA_SES = 14;

/**
 * Olay türünün sesi ve duyulma biçimi:
 * - `dünya`: kameraya yakınsa duyulur, uzaklaştıkça kısılır, ekranın hangi
 *   yanındaysa o hoparlörden gelir;
 * - `bildirim`: yalnızca oyuncunun kendi tarafında olunca, nerede olursa
 *   olsun tam düzeyde duyulur;
 * - `sessiz`: kendi sesi yoktur (saldırı uyarısına bakılır).
 */
export const OLAY_SESİ: Record<
  SesOlayıTürü,
  { ses: SesAdı | null; biçim: "dünya" | "bildirim" | "sessiz" }
> = {
  vuruş: { ses: "kılıç", biçim: "dünya" },
  binayaVuruş: { ses: "binayaVuruş", biçim: "dünya" },
  isabet: { ses: null, biçim: "sessiz" },
  ok: { ses: "ok", biçim: "dünya" },
  taş: { ses: "taş", biçim: "dünya" },
  ölüm: { ses: "ölüm", biçim: "dünya" },
  yıkım: { ses: "yıkım", biçim: "dünya" },
  temel: { ses: "temel", biçim: "bildirim" },
  binaBitti: { ses: "binaBitti", biçim: "bildirim" },
  birimHazır: { ses: "birimHazır", biçim: "bildirim" },
  çağ: { ses: "çağ", biçim: "bildirim" },
  takas: { ses: "takas", biçim: "bildirim" },
};

/** Olay saldırıya uğramak mı (kendi birimine ya da binasına darbe)? */
export function saldırıOlayıMı(tür: SesOlayıTürü): boolean {
  return tür === "vuruş" || tür === "binayaVuruş" || tür === "isabet";
}

/** Kameranın duyduğu alanın yarıçapı (karo); uzaklaştıkça genişler. */
export function duymaYarıçapı(görüşUzaklığı: number): number {
  return görüşUzaklığı * 1.1 + 6;
}

/**
 * Odaktan (dx, dz) uzaktaki sesin düzey çarpanı, 0 ile 1 arası. Duyma
 * yarıçapının dışı 0'dır. Kamera uzaklaştıkça bütün dünya sesleri biraz kısılır.
 */
export function konumDüzeyi(dx: number, dz: number, görüşUzaklığı: number): number {
  const yarıçap = duymaYarıçapı(görüşUzaklığı);
  const uzaklık = Math.hypot(dx, dz);
  if (uzaklık >= yarıçap) return 0;
  const yakınlık = 1 - uzaklık / yarıçap;
  const yakınlaştırma = Math.min(1, Math.max(0.45, 20 / görüşUzaklığı));
  return yakınlık * yakınlık * yakınlaştırma;
}

/**
 * Sesin sağ-sol payı, -1 (sol) ile 1 (sağ) arası. Kameranın yön açısına göre
 * ekranın sağı (cos a, -sin a) yönüdür. Tam sağa ya da sola atılmaz ki ses
 * tek kulakta kalmasın.
 */
export function sağSolPayı(dx: number, dz: number, açı: number, görüşUzaklığı: number): number {
  const sağa = dx * Math.cos(açı) - dz * Math.sin(açı);
  const oran = sağa / Math.max(1, görüşUzaklığı * 0.8);
  return Math.max(-1, Math.min(1, oran)) * 0.7;
}

/**
 * MP3 kodlayıcısı başa ve sona sessizlik ekleyebilir. Çözülen sesin süresi
 * gerçek süreden uzunsa döngü baştaki boşluğun ardından başlar ve gerçek süre
 * sonunda biter; değilse ses olduğu gibi döner.
 */
export function döngüSınırları(
  çözülenSüre: number,
  gerçekSüre: number,
  örnekHızı: number,
): { baş: number; son: number } {
  const fazla = çözülenSüre - gerçekSüre;
  if (fazla < 0.005) return { baş: 0, son: çözülenSüre };
  // LAME kodlayıcısının başa koyduğu gecikme 1105 örnektir; fazlası sondadır.
  const baş = Math.min(fazla, 1105 / örnekHızı);
  return { baş, son: baş + gerçekSüre };
}
