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

  // Kuşak haritanın gürültüsünü sürdürür: sınırın iki yanındaki karolar çoğunlukla aynı türdendir.
  it("sınırın iki yanında arazi kesilmeden sürer", () => {
    const tür = (x: number, z: number) => (kuşak.arazi(x, z) === "su" ? "su" : "kara");
    let aynı = 0;
    let toplam = 0;
    for (let i = 0; i < harita.genişlik; i++) {
      for (const [ix, iz, dx, dz] of [
        [i, 0, i, -1],
        [i, harita.derinlik - 1, i, harita.derinlik],
        [0, i, -1, i],
        [harita.genişlik - 1, i, harita.genişlik, i],
      ] as const) {
        toplam++;
        if (tür(ix, iz) === tür(dx, dz)) aynı++;
      }
    }
    expect(aynı / toplam).toBeGreaterThan(0.9);
  });
});
