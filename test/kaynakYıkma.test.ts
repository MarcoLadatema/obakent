import { describe, expect, it } from "vitest";
import type { BirimTürü, Takım } from "../src/birimler/birim";
import { Harita, KAYNAK_MİKTARI } from "../src/dünya/harita";
import { Oyun } from "../src/oyun/oyun";

function ilerlet(oyun: Oyun, süre: number, adım = 0.05): void {
  for (let t = 0; t < süre && oyun.kazanan === null; t += adım) oyun.güncelle(adım);
}

/** 60×40 açık harita, tek bölge; iki tarafın da uzakta birer çadırı var ki maç hemen bitmesin. */
function kur(): Oyun {
  const harita = new Harita(60, 40, 0);
  harita.bölgeMerkezleri.push({ x: 30, z: 20 });
  harita.bölgeler.fill(0);
  const oyun = new Oyun(harita);
  oyun.binaKur("çadır", 0, { x: 2, z: 2 });
  oyun.binaKur("çadır", 1, { x: 57, z: 37 });
  return oyun;
}

function ekle(oyun: Oyun, tür: BirimTürü, takım: Takım, x: number, z: number) {
  return oyun.birimYöneticisi.ekle(tür, takım, { x: x + 0.5, z: z + 0.5 });
}

function hazineToplamı(oyun: Oyun): number {
  const h = oyun.hazine(0);
  return h.miktar("odun") + h.miktar("taş") + h.miktar("altın") + h.miktar("yiyecek");
}

describe("Kaynak yıkma", () => {
  it("asker vurdukça kaynak azalır, hazineye bir şey girmez", () => {
    const oyun = kur();
    oyun.harita.kaynakYerleştir(30, 20, "taş");
    const asker = ekle(oyun, "kılıçlı", 0, 25, 20);
    const önce = hazineToplamı(oyun);
    expect(oyun.kaynağıYıktır([asker], { x: 30, z: 20 })).toBe(1);
    ilerlet(oyun, 8);
    expect(oyun.harita.kaynakMiktarı(30, 20)).toBeLessThan(KAYNAK_MİKTARI.taş);
    expect(oyun.harita.kaynak(30, 20)).toBe("taş");
    expect(asker.görev?.tür).toBe("kaynakYıkma");
    expect(hazineToplamı(oyun)).toBe(önce);
  });

  it("miktar bitince kaynak kalkar, karo yürünür olur, askerler boşta kalır", () => {
    const oyun = kur();
    oyun.harita.kaynakYerleştir(30, 20, "ağaç");
    const askerler = [ekle(oyun, "kılıçlı", 0, 27, 19), ekle(oyun, "mızraklı", 0, 27, 21)];
    const önce = hazineToplamı(oyun);
    oyun.kaynağıYıktır(askerler, { x: 30, z: 20 });
    ilerlet(oyun, 60);
    expect(oyun.harita.kaynak(30, 20)).toBeNull();
    expect(oyun.harita.geçilebilirMi(30, 20)).toBe(true);
    for (const a of askerler) expect(a.görev).toBeNull();
    expect(hazineToplamı(oyun)).toBe(önce);
  });

  it("okçu menzilinden atar", () => {
    const oyun = kur();
    oyun.harita.kaynakYerleştir(30, 20, "çalı");
    const okçu = ekle(oyun, "okçu", 0, 20, 20);
    oyun.kaynağıYıktır([okçu], { x: 30, z: 20 });
    ilerlet(oyun, 10);
    expect(oyun.harita.kaynakMiktarı(30, 20)).toBeLessThan(KAYNAK_MİKTARI.çalı);
    expect(30 - okçu.x).toBeGreaterThan(1.5);
  });

  it("okçu, komşu karoları kapalı kaynağa menzilinden yetişir", () => {
    const oyun = kur();
    // Kaynağın çevresi iki halka ağaçla kapalı: yanına yürünemez.
    for (let dz = -2; dz <= 2; dz++) {
      for (let dx = -2; dx <= 2; dx++) oyun.harita.kaynakYerleştir(30 + dx, 20 + dz, "ağaç");
    }
    const okçu = ekle(oyun, "okçu", 0, 20, 20);
    const önce = oyun.harita.kaynakMiktarı(30, 20);
    oyun.kaynağıYıktır([okçu], { x: 30, z: 20 });
    ilerlet(oyun, 10);
    expect(okçu.görev?.tür).toBe("kaynakYıkma");
    expect(oyun.harita.kaynakMiktarı(30, 20)).toBeLessThan(önce);
  });

  it("köylü kaynağı yıkmaz, toplar", () => {
    const oyun = kur();
    oyun.harita.kaynakYerleştir(30, 20, "ağaç");
    const köylü = ekle(oyun, "köylü", 0, 28, 20);
    expect(oyun.kaynağıYıktır([köylü], { x: 30, z: 20 })).toBe(0);
    expect(oyun.toplamayaGönder([köylü], { x: 30, z: 20 })).toBe(1);
    expect(köylü.görev?.tür).toBe("toplama");
  });
});
