import type { Color } from "three";
import type { Arazi, Harita } from "../dünya/harita";

/** Zemin bloklarının temel renkleri; haritada her blok bunun biraz tonlanmış hâlidir. */
export const ARAZİ_RENKLERİ: Record<Arazi, string> = {
  çimen: "#8ccf65",
  kum: "#f1dc9c",
  su: "#5b9fc2",
  sığ: "#b9c9a0",
};

/** Yüksek çimen basamakları bu oranla açılır; tepeler okunur. */
export const ÇİMEN_AÇILMASI = 0.35;

const sayaçlar: Record<Arazi, number> = { çimen: 0, kum: 0, su: 0, sığ: 0 };

/**
 * Bir alanın (bina, köy) kaidesinin rengi: alanda en çok bulunan zeminin
 * rengi, çimense haritadaki gibi yüksekliğe göre açılmış hâli. Kaide çevresindeki
 * zeminle aynı renkte olur, göze ayrı bir toprak parçası gibi batmaz.
 * Sonuç `hedef`e yazılır.
 */
export function alanınZeminRengi(
  harita: Harita,
  x0: number,
  z0: number,
  boyut: number,
  yükseklik: number,
  hedef: Color,
): Color {
  sayaçlar.çimen = sayaçlar.kum = sayaçlar.su = sayaçlar.sığ = 0;
  for (let z = z0; z < z0 + boyut; z++) {
    for (let x = x0; x < x0 + boyut; x++) {
      if (harita.içindeMi(x, z)) sayaçlar[harita.arazi(x, z)]++;
    }
  }
  let baskın: Arazi = "çimen";
  for (const arazi of ["kum", "sığ", "su"] as const) {
    if (sayaçlar[arazi] > sayaçlar[baskın]) baskın = arazi;
  }
  hedef.set(ARAZİ_RENKLERİ[baskın]);
  if (baskın === "çimen") hedef.offsetHSL(0, 0, yükseklik * ÇİMEN_AÇILMASI);
  return hedef;
}
