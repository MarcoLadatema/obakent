import { describe, expect, it } from "vitest";
import { Harita } from "../src/dünya/harita";
import { hedefleriDağıt, yolBul } from "../src/yolBulma/aYıldız";

/** Metinden küçük test haritası: "." çimen, "~" su, "T" ağaç. */
function haritaÇiz(satırlar: string[]): Harita {
  const harita = new Harita(satırlar[0]!.length, satırlar.length, 0);
  satırlar.forEach((satır, z) => {
    [...satır].forEach((k, x) => {
      const i = harita.indeks(x, z);
      if (k === "~") harita.araziler[i] = "su";
      if (k === "T") harita.kaynaklar[i] = "ağaç";
    });
  });
  return harita;
}

describe("yolBul", () => {
  it("açık alanda köşegen kestirme yol bulur", () => {
    const harita = haritaÇiz(["....", "....", "....", "...."]);
    const yol = yolBul(harita, { x: 0, z: 0 }, { x: 3, z: 3 });
    expect(yol).toEqual([
      { x: 1, z: 1 },
      { x: 2, z: 2 },
      { x: 3, z: 3 },
    ]);
  });

  it("engelin etrafından dolaşır", () => {
    const harita = haritaÇiz([".....", ".TTT.", ".T...", ".T.T.", "....."]);
    const yol = yolBul(harita, { x: 2, z: 2 }, { x: 0, z: 0 });
    expect(yol).not.toBeNull();
    for (const k of yol!) expect(harita.geçilebilirMi(k.x, k.z)).toBe(true);
    expect(yol!.at(-1)).toEqual({ x: 0, z: 0 });
  });

  it("köşe kesmez: iki engelin arasındaki çapraz boşluktan geçmez", () => {
    const harita = haritaÇiz([".T", "T."]);
    expect(yolBul(harita, { x: 0, z: 0 }, { x: 1, z: 1 })).toBeNull();
  });

  it("ulaşılamayan hedef için null döner", () => {
    const harita = haritaÇiz(["..~..", "..~..", "..~.."]);
    expect(yolBul(harita, { x: 0, z: 1 }, { x: 4, z: 1 })).toBeNull();
  });

  it("kapalı hedef için null döner", () => {
    const harita = haritaÇiz(["..T"]);
    expect(yolBul(harita, { x: 0, z: 0 }, { x: 2, z: 0 })).toBeNull();
  });
});

describe("hedefleriDağıt", () => {
  it("istenen sayıda, birbirinden farklı ve geçilebilir karo verir", () => {
    const harita = haritaÇiz([".....", ".....", "..T..", ".....", "....."]);
    const karolar = hedefleriDağıt(harita, { x: 2, z: 2 }, 6);
    expect(karolar).toHaveLength(6);
    const anahtarlar = new Set(karolar.map((k) => `${k.x},${k.z}`));
    expect(anahtarlar.size).toBe(6);
    for (const k of karolar) expect(harita.geçilebilirMi(k.x, k.z)).toBe(true);
  });

  it("açık hedefte ilk karo hedefin kendisidir", () => {
    const harita = haritaÇiz(["...", "...", "..."]);
    expect(hedefleriDağıt(harita, { x: 1, z: 1 }, 3)[0]).toEqual({ x: 1, z: 1 });
  });
});
