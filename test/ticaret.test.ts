import { describe, expect, it } from "vitest";
import type { BirimTürü, Takım } from "../src/birimler/birim";
import { Harita } from "../src/dünya/harita";
import { KÖY_DİRENİŞİ } from "../src/köyler/köy";
import { köyeHasar } from "../src/köyler/köyYönetimi";
import { EN_DÜŞÜK_FİYAT, TAKAS_MİKTARI } from "../src/köyler/takas";
import { Oyun } from "../src/oyun/oyun";
import { saldırıyaBaşlat } from "../src/savaş/savaş";

function ilerlet(oyun: Oyun, süre: number, adım = 0.05): void {
  for (let t = 0; t < süre; t += adım) oyun.güncelle(adım);
}

/** 60×40 düz harita, (40, 18)'de tek köy; oyuncunun obası (8, 18)'de. */
function ticaretOyunu(): Oyun {
  const harita = new Harita(60, 40, 0);
  harita.köyYerleri.push({ x: 40, z: 18 });
  const oyun = new Oyun(harita);
  oyun.binaKur("oba", 0, { x: 8, z: 20 });
  oyun.binaKur("çadır", 1, { x: 57, z: 37 });
  return oyun;
}

function birim(oyun: Oyun, tür: BirimTürü, takım: Takım, x: number, z: number) {
  return oyun.birimYöneticisi.ekle(tür, takım, { x: x + 0.5, z: z + 0.5 });
}

describe("Ticaret: takas", () => {
  it("satış fiyatın %75'ini verir ve fiyatı düşürür; alış tam fiyatı alır ve artırır", () => {
    const oyun = ticaretOyunu();
    const köy = oyun.köyler[0]!;
    const h = oyun.hazine(0);
    h.iadeEt({ odun: 500, altın: 500 });
    const odun = h.miktar("odun");
    const altın = h.miktar("altın");
    expect(oyun.takasYap(köy, 0, "odun", "sat")).toBe("tamam");
    expect(h.miktar("odun")).toBe(odun - TAKAS_MİKTARI);
    expect(h.miktar("altın")).toBe(altın + 75);
    expect(köy.fiyat.odun).toBeCloseTo(0.96);
    expect(oyun.takasYap(köy, 0, "taş", "al")).toBe("tamam");
    expect(h.miktar("altın")).toBe(altın + 75 - 100);
    expect(köy.fiyat.taş).toBeCloseTo(1.04);
  });

  it("kendi köyünde satış %85; rakibin köyü ve teslim olmuş köy takas yapmaz", () => {
    const oyun = ticaretOyunu();
    const köy = oyun.köyler[0]!;
    const h = oyun.hazine(0);
    köy.sahip = 0;
    const altın = h.miktar("altın");
    oyun.takasYap(köy, 0, "yiyecek", "sat");
    expect(h.miktar("altın")).toBe(altın + 85);
    köy.sahip = 1;
    expect(oyun.takasYap(köy, 0, "yiyecek", "sat")).toBe("takasYok");
    köy.sahip = 0;
    köyeHasar(köy, KÖY_DİRENİŞİ, 0);
    expect(oyun.takasYap(köy, 0, "yiyecek", "sat")).toBe("takasYok");
  });

  it("kaynak yetmezse hiçbir şey değişmez; fiyat sınırda kalır ve zamanla 1'e döner", () => {
    const oyun = ticaretOyunu();
    const köy = oyun.köyler[0]!;
    const h = oyun.hazine(0);
    h.harca({ taş: h.miktar("taş") });
    expect(oyun.takasYap(köy, 0, "taş", "sat")).toBe("kaynakYetersiz");
    expect(köy.fiyat.taş).toBe(1);
    h.iadeEt({ taş: 10_000 });
    for (let i = 0; i < 60; i++) oyun.takasYap(köy, 0, "taş", "sat");
    expect(köy.fiyat.taş).toBe(EN_DÜŞÜK_FİYAT);
    ilerlet(oyun, 200);
    expect(köy.fiyat.taş).toBeGreaterThan(0.6);
    expect(köy.fiyat.taş).toBeLessThan(1);
  });
});

describe("Ticaret: kervan", () => {
  it("kervan Tunç Çağı'nda obada üretilir", () => {
    const oyun = ticaretOyunu();
    const oba = oyun.binalar.find((b) => b.tür === "oba")!;
    oyun.hazine(0).iadeEt({ yiyecek: 500, odun: 500 });
    expect(oyun.üretimeEkle(oba, "kervan")).toBe("çağKilitli");
    oyun.gelişim(0).çağ = 1;
    expect(oyun.üretimeEkle(oba, "kervan")).toBe("tamam");
    ilerlet(oyun, 31);
    expect(oyun.birimler.some((b) => b.tür === "kervan" && b.takım === 0)).toBe(true);
  });

  it("köyle oba arasında gidip gelir ve yolun yarısı kadar altın getirir", () => {
    const oyun = ticaretOyunu();
    const köy = oyun.köyler[0]!;
    const kervan = birim(oyun, "kervan", 0, 12, 21);
    const altın = oyun.hazine(0).miktar("altın");
    expect(oyun.kervanGönder([kervan], köy)).toBe(1);
    ilerlet(oyun, 40);
    // Köyle oba arası yaklaşık 26 karo: dönüşte 13 altın civarı.
    const ilk = oyun.hazine(0).miktar("altın") - altın;
    expect(ilk).toBeGreaterThanOrEqual(11);
    expect(ilk).toBeLessThanOrEqual(16);
    ilerlet(oyun, 25);
    expect(oyun.hazine(0).miktar("altın") - altın).toBeGreaterThanOrEqual(ilk * 2);
    expect(kervan.görev?.tür).toBe("kervan");
  });

  it("en yakın obaya yol yoksa varılabilen öbür obaya döner", () => {
    const harita = new Harita(60, 40, 0);
    harita.köyYerleri.push({ x: 40, z: 18 });
    // Köyün hemen yanındaki oba suyla çevrili bir adada.
    for (let z = 17; z <= 25; z++) {
      for (let x = 45; x <= 53; x++) {
        if (x < 47 || x > 51 || z < 19 || z > 23) harita.araziler[harita.indeks(x, z)] = "su";
      }
    }
    const oyun = new Oyun(harita);
    const uzak = oyun.binaKur("oba", 0, { x: 8, z: 20 });
    const ada = oyun.binaKur("oba", 0, { x: 48, z: 20 });
    const köy = oyun.köyler[0]!;
    expect(ada.uzaklık(köy.merkez)).toBeLessThan(uzak.uzaklık(köy.merkez));
    const kervan = birim(oyun, "kervan", 0, 39, 19);
    const altın = oyun.hazine(0).miktar("altın");
    oyun.kervanGönder([kervan], köy);
    ilerlet(oyun, 40);
    expect(oyun.hazine(0).miktar("altın")).toBeGreaterThan(altın);
  });

  it("kendi köyünde %20 fazla getirir", () => {
    const yolla = (sahip: Takım | null) => {
      const oyun = ticaretOyunu();
      const köy = oyun.köyler[0]!;
      köy.sahip = sahip;
      const kervan = birim(oyun, "kervan", 0, 12, 21);
      oyun.kervanGönder([kervan], köy);
      ilerlet(oyun, 20);
      const g = kervan.görev;
      return g?.tür === "kervan" ? g.yük : 0;
    };
    const tarafsız = yolla(null);
    const kendi = yolla(0);
    expect(tarafsız).toBeGreaterThan(0);
    expect(kendi).toBeCloseTo(tarafsız * 1.2, -0.5);
  });

  it("köy rakibe geçince kervan taşıdığını getirip boşa çıkar; rakibin köyüne gönderilemez", () => {
    const oyun = ticaretOyunu();
    const köy = oyun.köyler[0]!;
    const kervan = birim(oyun, "kervan", 0, 36, 19);
    oyun.kervanGönder([kervan], köy);
    ilerlet(oyun, 3);
    const g = kervan.görev;
    expect(g?.tür === "kervan" && g.aşama).toBe("obayaDönüyor");
    köy.sahip = 1;
    const altın = oyun.hazine(0).miktar("altın");
    ilerlet(oyun, 25);
    expect(oyun.hazine(0).miktar("altın")).toBeGreaterThan(altın);
    expect(kervan.görev).toBeNull();
    expect(oyun.kervanGönder([kervan], köy)).toBe(0);
  });

  it("kervan saldırmaz, köyü ele geçirmez ve vurulunca kaçar", () => {
    const oyun = ticaretOyunu();
    const köy = oyun.köyler[0]!;
    const kervan = birim(oyun, "kervan", 0, 38, 19);
    const düşman = birim(oyun, "mızraklı", 1, 37, 19);
    expect(saldırıyaBaşlat(kervan, düşman)).toBe(false);
    expect(saldırıyaBaşlat(kervan, köy)).toBe(false);
    düşman.yerindeBekle = true;
    köyeHasar(köy, KÖY_DİRENİŞİ, 0);
    oyun.birimeHasar(düşman, kervan, 5);
    expect(kervan.kaçış).not.toBeNull();
    // Teslim köyün yanında yalnızca kervan var: köy kimsenin olmaz (mızraklı rakibin).
    const sadece = ticaretOyunu();
    const k2 = sadece.köyler[0]!;
    birim(sadece, "kervan", 0, 38, 19).yerindeBekle = true;
    köyeHasar(k2, KÖY_DİRENİŞİ, 0);
    ilerlet(sadece, 20);
    expect(k2.sahip).toBeNull();
  });
});
