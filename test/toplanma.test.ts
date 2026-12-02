import { describe, expect, it } from "vitest";
import type { Birim } from "../src/birimler/birim";
import { Harita } from "../src/dünya/harita";
import { haritaÜret } from "../src/dünya/haritaÜreteci";
import { Oyun, TOPLANMA_GECİKMESİ } from "../src/oyun/oyun";
import { toplanmaAlanıBul } from "../src/oyun/toplanmaAlanı";

function ilerlet(oyun: Oyun, süre: number, adım = 0.05): void {
  for (let t = 0; t < süre; t += adım) oyun.güncelle(adım);
}

/** 40×30 açık harita, tek bölge, (20, 15) merkezli bir oba. */
function kur(): Oyun {
  const harita = new Harita(40, 30, 0);
  harita.bölgeMerkezleri.push({ x: 20, z: 15 });
  harita.bölgeler.fill(0);
  const oyun = new Oyun(harita);
  oyun.binaKur("oba", 0, { x: 20, z: 15 });
  return oyun;
}

const anahtar = (b: Birim) => `${b.karo.x},${b.karo.z}`;

describe("Toplanma alanı", () => {
  it("boştaki köylüler alanda ayrı yerlere dizilir ve obaya bakar", () => {
    const oyun = kur();
    const köylüler = oyun.birimYöneticisi.kümeHalindeEkle("köylü", 0, { x: 20, z: 18 }, 5);
    ilerlet(oyun, TOPLANMA_GECİKMESİ + 12);
    const alan = oyun.toplanmaAlanı(oyun.binalar[0]!).map((k) => `${k.x},${k.z}`);
    expect(alan).toHaveLength(12);
    expect(köylüler.every((k) => k.görev?.tür === "bekleme" && k.görev.aşama === "bekliyor")).toBe(
      true,
    );
    expect(köylüler.every((k) => alan.includes(anahtar(k)))).toBe(true);
    expect(new Set(köylüler.map(anahtar)).size).toBe(5);
    // Yerler alanın obaya yakın tarafından dolmaya başlar.
    expect(köylüler.map(anahtar)).toContain(alan[0]);
    expect(oyun.boştakiKöylüler(0)).toHaveLength(5);
  });

  it("oyuncunun yürüttüğü köylü vardığı yerde bekler", () => {
    const oyun = kur();
    const [köylü] = oyun.birimYöneticisi.kümeHalindeEkle("köylü", 0, { x: 20, z: 18 }, 1);
    oyun.yürüt([köylü!], { x: 5, z: 5 });
    ilerlet(oyun, 15);
    expect(köylü!.karo).toEqual({ x: 5, z: 5 });
    expect(köylü!.görev).toBeNull();
  });

  it("alandaki köylüye iş verilince alandan ayrılır", () => {
    const oyun = kur();
    oyun.harita.kaynakYerleştir(30, 5, "ağaç");
    const [köylü] = oyun.birimYöneticisi.kümeHalindeEkle("köylü", 0, { x: 20, z: 18 }, 1);
    ilerlet(oyun, TOPLANMA_GECİKMESİ + 8);
    expect(köylü!.görev?.tür).toBe("bekleme");
    expect(oyun.toplamayaGönder([köylü!], { x: 30, z: 5 })).toBe(1);
    expect(köylü!.görev?.tür).toBe("toplama");
  });

  it("alanın üstüne bina kurulunca alan yeniden seçilir", () => {
    const oyun = kur();
    const oba = oyun.binalar[0]!;
    const eski = oyun.toplanmaAlanı(oba);
    const k = eski[0]!;
    oyun.binaKur("çadır", 0, { x: k.x + 1, z: k.z + 1 });
    const yeni = oyun.toplanmaAlanı(oba);
    expect(yeni.length).toBeGreaterThan(0);
    expect(yeni.every((y) => oyun.harita.geçilebilirMi(y.x, y.z))).toBe(true);
  });

  it.each([98765, ...Array.from({ length: 30 }, (_, i) => i * 31337 + 7)])(
    "%i tohumunda alan obanın bölgesinde, çevresi açık ve kaynaklara değmiyor",
    (tohum) => {
      const harita = haritaÜret(tohum);
      const oyun = new Oyun(harita);
      const oba = oyun.binaKur("oba", 0, harita.başlangıçNoktaları[0]!);
      const alan = toplanmaAlanıBul(harita, oba);
      expect(alan.length).toBeGreaterThanOrEqual(6);
      for (const k of alan) {
        expect(harita.bölge(k.x, k.z)).toBe(0);
        expect(oba.uzaklık({ x: k.x + 0.5, z: k.z + 0.5 })).toBeGreaterThan(1);
        for (let dz = -1; dz <= 1; dz++)
          for (let dx = -1; dx <= 1; dx++) {
            expect(harita.kaynak(k.x + dx, k.z + dz)).toBeNull();
            expect(harita.binaKimliği(k.x + dx, k.z + dz)).toBe(0);
          }
      }
    },
  );
});
