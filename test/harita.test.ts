import { describe, expect, it } from "vitest";
import { haritaÜret, ulaşılabilirMi } from "../src/dünya/haritaÜreteci";

describe("haritaÜret", () => {
  it("aynı tohumdan birebir aynı haritayı üretir", () => {
    const a = haritaÜret(1234);
    const b = haritaÜret(1234);
    expect(a.tohum).toBe(b.tohum);
    expect(a.araziler).toEqual(b.araziler);
    expect(a.kaynaklar).toEqual(b.kaynaklar);
    expect(Array.from(a.yükseklikler)).toEqual(Array.from(b.yükseklikler));
    expect(a.başlangıçNoktaları).toEqual(b.başlangıçNoktaları);
  });

  it("farklı tohumlar farklı haritalar verir", () => {
    // Oynanamayan tohumda sonraki tohum denenir; bu yüzden aralıklı tohumlar karşılaştırılır.
    expect(haritaÜret(10).araziler).not.toEqual(haritaÜret(500).araziler);
  });

  // Rastgele haritanın tek bir tohumda değil, geniş bir örneklemde oynanabilir olması gerekir.
  it.each(Array.from({ length: 40 }, (_, i) => i * 7919 + 3))("%i tohumu oynanabilir", (tohum) => {
    const harita = haritaÜret(tohum);
    const [a, b] = harita.başlangıçNoktaları;
    expect(a && b).toBeTruthy();
    expect(ulaşılabilirMi(harita, a!, b!)).toBe(true);

    // Her başlangıcın yakınında dört kaynak türünün de bulunması adil bir başlangıç demektir.
    for (const başlangıç of [a!, b!]) {
      const türler = new Set<string>();
      for (let dz = -10; dz <= 10; dz++) {
        for (let dx = -10; dx <= 10; dx++) {
          const x = başlangıç.x + dx;
          const z = başlangıç.z + dz;
          if (!harita.içindeMi(x, z)) continue;
          const kaynak = harita.kaynak(x, z);
          if (kaynak) türler.add(kaynak);
        }
      }
      expect([...türler].sort()).toEqual(["ağaç", "altın", "çalı", "taş"].sort());
    }
  });
});
