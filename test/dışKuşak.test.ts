import { describe, expect, it } from "vitest";
import { dışKuşakÜret } from "../src/dünya/dışKuşak";
import { haritaÜret } from "../src/dünya/haritaÜreteci";

describe("dışKuşakÜret", () => {
  const harita = haritaÜret(4242);
  const kuşak = dışKuşakÜret(harita);

  it("aynı haritadan aynı kuşağı üretir", () => {
    const ikinci = dışKuşakÜret(harita);
    for (let i = -kuşak.pay; i < harita.genişlik + kuşak.pay; i += 7) {
      for (let j = -kuşak.pay; j < harita.derinlik + kuşak.pay; j += 7) {
        expect(ikinci.yükseklik(i, j)).toBe(kuşak.yükseklik(i, j));
        expect(ikinci.arazi(i, j)).toBe(kuşak.arazi(i, j));
      }
    }
  });

  it("haritanın içinde harita verisini verir", () => {
    expect(kuşak.yükseklik(10, 20)).toBe(harita.yükseklik(10, 20));
  });

  // Kamera kenara yakın bakarken kuşaktaki dağ oynanabilir alanı örtmemelidir.
  it("dağlar kenardan uzaklaştıkça kameranın bakış açısından daha yavaş yükselir", () => {
    let karaVar = false;
    for (let z = -kuşak.pay; z < harita.derinlik + kuşak.pay; z++) {
      for (let x = -kuşak.pay; x < harita.genişlik + kuşak.pay; x++) {
        if (harita.içindeMi(x, z)) continue;
        if (kuşak.arazi(x, z) !== "su") karaVar = true;
        expect(kuşak.yükseklik(x, z)).toBeLessThanOrEqual(0.75 * kuşak.kenaraUzaklık(x, z) + 1e-6);
      }
    }
    expect(karaVar).toBe(true);
  });

  it("kenarı tamamen su olan yerde dış kuşak da kenarda sudur", () => {
    for (let x = 0; x < harita.genişlik; x++) {
      let su = true;
      for (let dx = -5; dx <= 5 && su; dx++) {
        for (let z = 0; z <= 5; z++) {
          const a = harita.arazi(Math.min(Math.max(x + dx, 0), harita.genişlik - 1), z);
          if (a === "çimen" || a === "kum") su = false;
        }
      }
      if (su) expect(kuşak.arazi(x, -1)).toBe("su");
    }
  });
});
