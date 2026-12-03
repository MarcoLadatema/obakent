import { describe, expect, it } from "vitest";
import { BÖLGE_YOK } from "../src/dünya/harita";
import { haritaÜret } from "../src/dünya/haritaÜreteci";
import { Oyun } from "../src/oyun/oyun";

const TOHUMLAR = Array.from({ length: 60 }, (_, i) => i * 104729 + 11);

describe("Bölgeler", () => {
  it("aynı tohum aynı bölgeleri verir", () => {
    expect(haritaÜret(4321).bölgeler).toEqual(haritaÜret(4321).bölgeler);
  });

  it.each(TOHUMLAR)("%i tohumunda 16-20 bölge var ve kurallara uyuyor", (tohum) => {
    const harita = haritaÜret(tohum);
    expect(harita.bölgeSayısı).toBeGreaterThanOrEqual(16);
    expect(harita.bölgeSayısı).toBeLessThanOrEqual(20);

    const büyüklükler = new Array<number>(harita.bölgeSayısı).fill(0);
    const yakalar = new Array<number>(harita.bölgeSayısı).fill(-1);
    for (let z = 0; z < harita.derinlik; z++) {
      for (let x = 0; x < harita.genişlik; x++) {
        const i = harita.indeks(x, z);
        const bölge = harita.bölgeler[i]!;
        // Su ve sığ geçit hiçbir bölgeye girmez, kara mutlaka bir bölgeye girer.
        if (!harita.karaMı(x, z)) {
          expect(bölge).toBe(BÖLGE_YOK);
          continue;
        }
        büyüklükler[bölge]!++;
        // Bölge nehri aşmaz: bütün karoları aynı yakadadır.
        if (yakalar[bölge] === -1) yakalar[bölge] = harita.yakalar[i]!;
        else expect(harita.yakalar[i]).toBe(yakalar[bölge]);
      }
    }
    // Her bölgeye en az bir oba sığacak kadar yer var.
    expect(Math.min(...büyüklükler)).toBeGreaterThanOrEqual(45);

    // Başlangıç obalarının bütün alanı kendi bölgesindedir.
    harita.başlangıçNoktaları.forEach((b, takım) => {
      for (let dz = -1; dz <= 1; dz++)
        for (let dx = -1; dx <= 1; dx++) expect(harita.bölge(b.x + dx, b.z + dz)).toBe(takım);
    });
  });

  it("maç başında iki taraf birer bölgeye sahiptir", () => {
    const harita = haritaÜret(99);
    const oyun = new Oyun(harita);
    const [a, b] = harita.başlangıçNoktaları;
    oyun.binaKur("oba", 0, a!);
    oyun.binaKur("oba", 1, b!);
    expect(oyun.bölgeSayısı(0)).toBe(1);
    expect(oyun.bölgeSayısı(1)).toBe(1);
    expect(oyun.bölgeSahipleri().filter((s) => s === null)).toHaveLength(harita.bölgeSayısı - 2);
  });
});
