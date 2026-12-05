import { describe, expect, it } from "vitest";
import type { Birim, BirimTürü, Takım } from "../src/birimler/birim";
import { Harita } from "../src/dünya/harita";
import { Oyun } from "../src/oyun/oyun";
import { BİREBİR_SINIRI } from "../src/savaş/savaş";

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

function ekle(oyun: Oyun, tür: BirimTürü, takım: Takım, x: number, z: number): Birim {
  return oyun.birimYöneticisi.ekle(tür, takım, { x: x + 0.5, z: z + 0.5 });
}

function hedefi(birim: Birim): unknown {
  return birim.görev?.tür === "saldırı" ? birim.görev.hedef : null;
}

describe("Saldır emri gruba dağılır", () => {
  it("yakın dövüşçüler tıklanana en fazla sınır kadar gider, kalanı gruptaki başka düşmanlara dağılır", () => {
    const oyun = kur();
    const askerler = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ekle(oyun, "kılıçlı", 0, 20, 14 + i));
    const tıklanan = ekle(oyun, "mızraklı", 1, 30, 18);
    const yandaki = ekle(oyun, "mızraklı", 1, 30, 20);
    const öbürü = ekle(oyun, "mızraklı", 1, 31, 19);
    expect(oyun.saldırtGönder(askerler, tıklanan)).toBe(8);
    const sayı = (h: Birim) => askerler.filter((a) => hedefi(a) === h).length;
    expect(sayı(tıklanan)).toBe(BİREBİR_SINIRI);
    expect(sayı(yandaki)).toBeGreaterThan(0);
    expect(sayı(öbürü)).toBeGreaterThan(0);
  });

  it("okçular tıklanan düşmana ateş eder, sınıra girmez", () => {
    const oyun = kur();
    const okçular = [0, 1, 2, 3, 4].map((i) => ekle(oyun, "okçu", 0, 20, 16 + i));
    const tıklanan = ekle(oyun, "mızraklı", 1, 26, 18);
    ekle(oyun, "mızraklı", 1, 26, 20);
    oyun.saldırtGönder(okçular, tıklanan);
    for (const o of okçular) expect(hedefi(o)).toBe(tıklanan);
  });

  it("gruptaki herkes doluysa fazlası yine tıklanana gider", () => {
    const oyun = kur();
    const askerler = [0, 1, 2, 3, 4].map((i) => ekle(oyun, "kılıçlı", 0, 20, 16 + i));
    const tek = ekle(oyun, "mızraklı", 1, 30, 18);
    expect(oyun.saldırtGönder(askerler, tek)).toBe(5);
    for (const a of askerler) expect(hedefi(a)).toBe(tek);
  });
});

describe("Ordu birlikte savaşır", () => {
  it("vurulan askerin yakınındaki boştaki dostlar düşmana saldırır", () => {
    const oyun = kur();
    const ön = ekle(oyun, "mızraklı", 0, 20, 20);
    // Düşmanı göremeyecek kadar arkada, ama yardım alanının içinde.
    const arka = ekle(oyun, "mızraklı", 0, 13, 20);
    const düşman = ekle(oyun, "kılıçlı", 1, 21, 20);
    oyun.saldırtGönder([düşman], ön);
    ilerlet(oyun, 1.5);
    expect(hedefi(arka)).toBe(düşman);
  });

  it("uzaktaki dostlar ve köylüler çağrılmaz", () => {
    const oyun = kur();
    const ön = ekle(oyun, "mızraklı", 0, 20, 20);
    const uzak = ekle(oyun, "mızraklı", 0, 5, 20);
    const köylü = ekle(oyun, "köylü", 0, 18, 20);
    const düşman = ekle(oyun, "kılıçlı", 1, 21, 20);
    oyun.saldırtGönder([düşman], ön);
    ilerlet(oyun, 1.5);
    expect(hedefi(uzak)).toBeNull();
    expect(hedefi(köylü)).toBeNull();
  });

  it("kovalarken yanına gelip vuran düşmana döner", () => {
    const oyun = kur();
    const asker = ekle(oyun, "mızraklı", 0, 20, 20);
    const uzaktaki = ekle(oyun, "okçu", 1, 25, 20);
    ilerlet(oyun, 0.6);
    expect(hedefi(asker)).toBe(uzaktaki);
    const vuran = ekle(oyun, "kılıçlı", 1, 19, 20);
    oyun.birimeHasar(vuran, asker, 1);
    expect(hedefi(asker)).toBe(vuran);
  });
});

describe("Yürürken savaş", () => {
  it("yürürken vurulan asker karşılık verir, düşman ölünce yoluna devam eder", () => {
    const oyun = kur();
    const asker = ekle(oyun, "şövalye", 0, 10, 20);
    oyun.yürüt([asker], { x: 40, z: 20 });
    ilerlet(oyun, 0.5);
    const düşman = ekle(oyun, "köylü", 1, Math.floor(asker.x) + 1, 20);
    oyun.saldırtGönder([düşman], asker);
    ilerlet(oyun, 2);
    expect(hedefi(asker)).toBe(düşman);
    ilerlet(oyun, 30);
    expect(düşman.canlı).toBe(false);
    expect(Math.hypot(asker.x - 40.5, asker.z - 20.5)).toBeLessThan(1.5);
    expect(asker.yürüyüş).toBeNull();
  });

  it("düz yürüyen asker yolundaki düşmanı görmezden gelir", () => {
    const oyun = kur();
    const asker = ekle(oyun, "şövalye", 0, 10, 20);
    const düşman = ekle(oyun, "köylü", 1, 25, 22);
    oyun.yürüt([asker], { x: 40, z: 20 });
    ilerlet(oyun, 3);
    expect(hedefi(asker)).toBeNull();
    expect(düşman.canlı).toBe(true);
  });

  it("saldırarak yürüyen asker yolda gördüğü düşmanla savaşır, sonra varış yerine gider", () => {
    const oyun = kur();
    const asker = ekle(oyun, "şövalye", 0, 10, 20);
    const düşman = ekle(oyun, "köylü", 1, 25, 22);
    expect(oyun.saldırarakYürüt([asker], { x: 40, z: 20 })).toBe(1);
    ilerlet(oyun, 4);
    expect(hedefi(asker)).toBe(düşman);
    ilerlet(oyun, 40);
    expect(düşman.canlı).toBe(false);
    expect(Math.hypot(asker.x - 40.5, asker.z - 20.5)).toBeLessThan(1.5);
  });

  it("yeni emir yarıda kalan yürüyüşü siler", () => {
    const oyun = kur();
    const asker = ekle(oyun, "şövalye", 0, 10, 20);
    oyun.saldırarakYürüt([asker], { x: 40, z: 20 });
    expect(asker.yürüyüş).not.toBeNull();
    oyun.yürüt([asker], { x: 10, z: 30 });
    expect(asker.yürüyüş).toBeNull();
  });
});
