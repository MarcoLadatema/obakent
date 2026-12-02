import { describe, expect, it } from "vitest";
import { Birim, doğruAçıkMı, yoluDüzleştir } from "../src/birimler/birim";
import { Harita } from "../src/dünya/harita";

describe("yoluDüzleştir", () => {
  it("açık alanda ara noktaları atıp doğrudan hedefe gider", () => {
    const harita = new Harita(8, 8, 0);
    const noktalar = [1, 2, 3, 4].map((n) => ({ x: n + 0.5, z: 0.5 + (n % 2) }));
    const sonuç = yoluDüzleştir(harita, { x: 0.5, z: 0.5 }, noktalar);
    expect(sonuç).toEqual([noktalar.at(-1)]);
  });

  it("engel varken engelin köşesinde ara nokta bırakır", () => {
    const harita = new Harita(5, 5, 0);
    harita.kaynaklar[harita.indeks(2, 1)] = "ağaç";
    harita.kaynaklar[harita.indeks(2, 2)] = "ağaç";
    expect(doğruAçıkMı(harita, { x: 0.5, z: 1.5 }, { x: 4.5, z: 1.5 })).toBe(false);
  });
});

describe("Birim", () => {
  it("yolu boyunca hızıyla ilerler ve hedefte durur", () => {
    const harita = new Harita(10, 3, 0);
    const birim = new Birim(1, "köylü", 0, { x: 0.5, z: 1.5 });
    birim.yolAta(harita, [{ x: 5, z: 1 }]);
    expect(birim.hareketEdiyorMu).toBe(true);
    birim.güncelle(1);
    expect(birim.x).toBeCloseTo(0.5 + birim.hız);
    for (let i = 0; i < 10; i++) birim.güncelle(1);
    expect(birim.x).toBeCloseTo(5.5);
    expect(birim.hareketEdiyorMu).toBe(false);
  });
});
