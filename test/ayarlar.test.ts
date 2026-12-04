import { describe, expect, it } from "vitest";
import { ayarlarıÇöz, VARSAYILAN_AYARLAR } from "../src/arayüz/ayarlar";
import { dilBelirle } from "../src/arayüz/çeviri";

describe("Ayarlar", () => {
  it("kayıt yoksa ya da bozuksa varsayılanlar gelir", () => {
    expect(ayarlarıÇöz(null)).toEqual(VARSAYILAN_AYARLAR);
    expect(ayarlarıÇöz("{bozuk")).toEqual(VARSAYILAN_AYARLAR);
    expect(ayarlarıÇöz("42")).toEqual(VARSAYILAN_AYARLAR);
  });

  it("aralık dışı değer sınıra çekilir, yanlış tür yok sayılır", () => {
    const ayar = ayarlarıÇöz(
      JSON.stringify({ kameraHızı: 9, arayüzBoyutu: 1.12, gölgeler: "evet" }),
    );
    expect(ayar.kameraHızı).toBe(2);
    expect(ayar.arayüzBoyutu).toBe(1.15);
    expect(ayar.gölgeler).toBe(true);
    expect(ayarlarıÇöz(JSON.stringify({ kameraHızı: 0, gölgeler: false }))).toEqual({
      ...VARSAYILAN_AYARLAR,
      kameraHızı: 0.5,
      gölgeler: false,
    });
  });

  it("dil: adres parametresi, sonra saklanan seçim, sonra tarayıcı dili", () => {
    const adres = (sorgu: string) => new URL(`https://ornek.test/obakent/${sorgu}`);
    expect(dilBelirle(adres("?dil=en"), "tr", "tr-TR")).toBe("en");
    expect(dilBelirle(adres(""), "en", "tr-TR")).toBe("en");
    expect(dilBelirle(adres(""), null, "tr-TR")).toBe("tr");
    expect(dilBelirle(adres(""), "fr", "de-DE")).toBe("en");
  });
});
