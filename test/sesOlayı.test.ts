import { describe, expect, it } from "vitest";
import { Harita } from "../src/dünya/harita";
import type { BirimTürü, Takım } from "../src/birimler/birim";
import { Oyun, SES_HALKASI, type SesOlayıTürü } from "../src/oyun/oyun";

function ilerlet(oyun: Oyun, süre: number, adım = 0.05): void {
  for (let t = 0; t < süre && oyun.kazanan === null; t += adım) oyun.güncelle(adım);
}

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

/** Halkadaki son olayların türleri, eskiden yeniye. */
function olaylar(oyun: Oyun): SesOlayıTürü[] {
  const sonuç: SesOlayıTürü[] = [];
  const baş = Math.max(0, oyun.sesOlayıSayısı - SES_HALKASI);
  for (let i = baş; i < oyun.sesOlayıSayısı; i++) {
    sonuç.push(oyun.sesOlayları[i % SES_HALKASI]!.tür);
  }
  return sonuç;
}

describe("Ses olayları", () => {
  it("yakın dövüş vuruş, ok atışı ok ve isabet, ölen birim ölüm yazar", () => {
    const oyun = kur();
    const kılıçlı = ekle(oyun, "kılıçlı", 0, 20, 20);
    const düşman = ekle(oyun, "köylü", 1, 21, 20);
    oyun.saldırtGönder([kılıçlı], düşman);
    ilerlet(oyun, 20);
    expect(olaylar(oyun)).toContain("vuruş");
    expect(olaylar(oyun)).toContain("ölüm");
    const ölüm = oyun.sesOlayları.find((o) => o.tür === "ölüm")!;
    expect(ölüm.takım).toBe(1);

    const okçu = ekle(oyun, "okçu", 0, 20, 30);
    const hedef = ekle(oyun, "kılıçlı", 1, 24, 30);
    oyun.saldırtGönder([okçu], hedef);
    ilerlet(oyun, 3);
    const son = olaylar(oyun);
    expect(son).toContain("ok");
    expect(son).toContain("isabet");
  });

  it("temel, bina bitişi ve birim üretimi tarafıyla yazılır", () => {
    const oyun = kur();
    const oba = oyun.binaKur("oba", 0, { x: 30, z: 10 });
    const köylü = ekle(oyun, "köylü", 0, 20, 20);
    expect(oyun.temelKoy("çadır", 0, 22, 20, [köylü])).toBe("uygun");
    expect(olaylar(oyun)).toContain("temel");
    ilerlet(oyun, 40);
    expect(olaylar(oyun)).toContain("binaBitti");
    const bitti = oyun.sesOlayları.find((o) => o.tür === "binaBitti")!;
    expect(bitti.takım).toBe(0);

    oyun.hazine(0).ekle("yiyecek", 500);
    expect(oyun.üretimeEkle(oba, "köylü")).toBe("tamam");
    ilerlet(oyun, 30);
    expect(olaylar(oyun)).toContain("birimHazır");
  });

  it("halka taşınca eskilerin üstüne yazar, büyümez", () => {
    const oyun = kur();
    for (let i = 0; i < SES_HALKASI * 3; i++) oyun.sesOlayıEkle("ok", i, 0, -1);
    expect(oyun.sesOlayları).toHaveLength(SES_HALKASI);
    expect(oyun.sesOlayıSayısı).toBe(SES_HALKASI * 3);
    const son = oyun.sesOlayları[(oyun.sesOlayıSayısı - 1) % SES_HALKASI]!;
    expect(son.x).toBe(SES_HALKASI * 3 - 1);
  });
});
