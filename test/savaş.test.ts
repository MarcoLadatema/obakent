import { describe, expect, it } from "vitest";
import { BİNA_BİLGİSİ } from "../src/binalar/bina";
import { BİRİM_BİLGİSİ, hasarHesapla } from "../src/birimler/birimBilgisi";
import type { BirimTürü, Takım } from "../src/birimler/birim";
import { Harita } from "../src/dünya/harita";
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

describe("Hasar", () => {
  it("üstünlük üçgeni: mızraklı atlıya, atlı okçuya, okçu piyadeye fazla vurur", () => {
    const b = BİRİM_BİLGİSİ;
    expect(hasarHesapla(b.mızraklı, b.atlı)).toBeGreaterThan(hasarHesapla(b.mızraklı, b.okçu));
    expect(hasarHesapla(b.atlı, b.okçu)).toBeGreaterThan(hasarHesapla(b.atlı, b.mızraklı));
    expect(hasarHesapla(b.okçu, b.mızraklı)).toBeGreaterThan(hasarHesapla(b.okçu, b.atlı));
  });

  it("zırh hasarı düşürür ama en az 1 kalır", () => {
    expect(hasarHesapla(BİRİM_BİLGİSİ.köylü, BİRİM_BİLGİSİ.şövalye)).toBe(1);
  });
});

describe("Savaşma", () => {
  it("saldırtılan asker hedefe yürür, vurur ve öldürür", () => {
    const oyun = kur();
    const kılıçlı = ekle(oyun, "kılıçlı", 0, 20, 20);
    const köylü = ekle(oyun, "köylü", 1, 30, 20);
    expect(oyun.saldırtGönder([kılıçlı], köylü)).toBe(1);
    ilerlet(oyun, 20);
    expect(köylü.canlı).toBe(false);
    expect(oyun.birimler).not.toContain(köylü);
  });

  it("kendi birimine saldırılamaz", () => {
    const oyun = kur();
    const a = ekle(oyun, "mızraklı", 0, 20, 20);
    const b = ekle(oyun, "mızraklı", 0, 22, 20);
    expect(oyun.saldırtGönder([a], b)).toBe(0);
  });

  it("okçu menzilinden vurur, yanına kadar yürümez", () => {
    const oyun = kur();
    const okçu = ekle(oyun, "okçu", 0, 20, 20);
    const hedef = ekle(oyun, "mızraklı", 1, 24, 20);
    oyun.saldırtGönder([okçu], hedef);
    const atış = oyun.atışSayısı;
    ilerlet(oyun, 0.5);
    expect(oyun.atışSayısı).toBeGreaterThan(atış);
    expect(Math.abs(okçu.x - 20.5)).toBeLessThan(0.01);
  });

  it("mızraklılar atlıyı, atlılar okçuyu yener", () => {
    const çarpış = (a: BirimTürü, b: BirimTürü) => {
      const oyun = kur();
      const x = ekle(oyun, a, 0, 25, 20);
      const y = ekle(oyun, b, 1, 27, 20);
      oyun.saldırtGönder([x], y);
      oyun.saldırtGönder([y], x);
      ilerlet(oyun, 60);
      return x.canlı && !y.canlı;
    };
    expect(çarpış("mızraklı", "atlı")).toBe(true);
    expect(çarpış("atlı", "okçu")).toBe(true);
  });

  it("boştaki asker yakındaki düşmana kendiliğinden saldırır", () => {
    const oyun = kur();
    const asker = ekle(oyun, "mızraklı", 0, 20, 20);
    // Köylü kaçacağı için karşı koyan bir düşman seçilir.
    const düşman = ekle(oyun, "atlı", 1, 24, 20);
    ilerlet(oyun, 1);
    expect(asker.görev?.tür).toBe("saldırı");
    ilerlet(oyun, 30);
    expect(düşman.canlı).toBe(false);
  });

  it("uzaktaki düşmana kendiliğinden saldırmaz", () => {
    const oyun = kur();
    const asker = ekle(oyun, "mızraklı", 0, 10, 20);
    ekle(oyun, "köylü", 1, 30, 20);
    ilerlet(oyun, 2);
    expect(asker.görev).toBeNull();
  });

  it("askerden darbe alan köylü kaçar, sonra işine döner", () => {
    const oyun = kur();
    oyun.harita.kaynakYerleştir(20, 21, "ağaç");
    const köylü = ekle(oyun, "köylü", 0, 20, 20);
    oyun.toplamayaGönder([köylü], { x: 20, z: 21 });
    ilerlet(oyun, 1);
    const asker = ekle(oyun, "mızraklı", 1, 21, 20);
    oyun.birimeHasar(asker, köylü, 1);
    expect(köylü.kaçış).not.toBeNull();
    expect(köylü.görev).toBeNull();
    oyun.birimiKaldır(asker);
    ilerlet(oyun, 12);
    expect(köylü.kaçış).toBeNull();
    expect(köylü.görev?.tür).toBe("toplama");
  });

  it("köylüden darbe alan köylü karşılık verir", () => {
    const oyun = kur();
    const a = ekle(oyun, "köylü", 0, 20, 20);
    const b = ekle(oyun, "köylü", 1, 21, 20);
    oyun.birimeHasar(b, a, 1);
    expect(a.görev?.tür).toBe("saldırı");
  });
});

describe("Binalar", () => {
  it("oba menzildeki düşmana ok atar", () => {
    const oyun = kur();
    oyun.binaKur("oba", 0, { x: 20, z: 20 });
    const düşman = ekle(oyun, "mızraklı", 1, 24, 20);
    const can = düşman.can;
    ilerlet(oyun, 0.2);
    expect(düşman.can).toBeLessThan(can);
  });

  it("canı biten bina yıkılır, bedeli geri verilmez, sıradaki işlerin bedeli geri verilir", () => {
    const oyun = kur();
    const oba = oyun.binaKur("oba", 0, { x: 20, z: 20 });
    oyun.üretimeEkle(oba);
    const yiyecek = oyun.hazine(0).miktar("yiyecek");
    // Altı mancınık ilk atışta obayı yıkar; köylü daha üretilmemiştir.
    const mancınıklar = [0, 1, 2, 3, 4, 5].map((i) => ekle(oyun, "mancınık", 1, 17 + i, 28));
    oyun.saldırtGönder(mancınıklar, oba);
    ilerlet(oyun, 2);
    expect(oba.kaldırıldı).toBe(true);
    expect(oyun.hazine(0).miktar("yiyecek")).toBe(yiyecek + 50);
  });

  it("temelin canı ilerlemeyle artar", () => {
    const oyun = kur();
    oyun.hazine(0).ekle("odun", 1000);
    oyun.binaKur("oba", 0, { x: 8, z: 30 });
    const köylü = ekle(oyun, "köylü", 0, 18, 20);
    expect(oyun.temelKoy("kışla", 0, 20, 20, [köylü])).toBe("uygun");
    const kışla = oyun.binalar.find((b) => b.tür === "kışla")!;
    const ilk = kışla.can;
    expect(ilk).toBeCloseTo(BİNA_BİLGİSİ.kışla.can * 0.1);
    ilerlet(oyun, BİNA_BİLGİSİ.kışla.süre + 5);
    expect(kışla.tamamlandı).toBe(true);
    expect(kışla.can).toBeCloseTo(BİNA_BİLGİSİ.kışla.can);
  });

  it("kışla mızraklı üretir; kılıçlı Demir Çağı'nı bekler; oba asker üretmez", () => {
    const oyun = kur();
    oyun.hazine(0).ekle("yiyecek", 1000);
    oyun.hazine(0).ekle("odun", 1000);
    oyun.hazine(0).ekle("altın", 1000);
    const kışla = oyun.binaKur("kışla", 0, { x: 20, z: 20 });
    const oba = oyun.binaKur("oba", 0, { x: 30, z: 30 });
    expect(oyun.üretimeEkle(kışla, "kılıçlı")).toBe("çağKilitli");
    expect(oyun.üretimeEkle(oba, "mızraklı")).toBe("sıraDolu");
    expect(oyun.üretimeEkle(kışla, "mızraklı")).toBe("tamam");
    ilerlet(oyun, BİRİM_BİLGİSİ.mızraklı.süre + 0.5);
    expect(oyun.birimler.some((b) => b.tür === "mızraklı" && b.takım === 0)).toBe(true);
  });
});

describe("Zafer", () => {
  it("son binasını kendisi yıkan ya da son temelini iptal eden taraf da kaybeder", () => {
    const oyun = kur();
    const rakipÇadırı = oyun.binalar.find((b) => b.takım === 1)!;
    oyun.binayıYık(rakipÇadırı);
    expect(oyun.kazanan).toBe(0);
  });

  it("bütün binası ve birimi giden taraf kaybeder, oyun durur", () => {
    const oyun = kur();
    const rakipÇadırı = oyun.binalar.find((b) => b.takım === 1)!;
    const şövalyeler = [0, 1, 2].map((i) => ekle(oyun, "şövalye", 0, 52 + i, 34));
    oyun.saldırtGönder(şövalyeler, rakipÇadırı);
    ilerlet(oyun, 60);
    expect(oyun.kazanan).toBe(0);
    const zaman = oyun.zaman;
    oyun.güncelle(1);
    expect(oyun.zaman).toBe(zaman);
  });
});

describe("Onarım", () => {
  function hasarlıKışla() {
    const oyun = kur();
    oyun.binaKur("oba", 0, { x: 8, z: 30 });
    const kışla = oyun.binaKur("kışla", 0, { x: 20, z: 20 });
    kışla.can = 150;
    return { oyun, kışla };
  }

  it("köylü hasarlı binayı onarır, bedelin bir kısmı düşer", () => {
    const { oyun, kışla } = hasarlıKışla();
    const köylü = ekle(oyun, "köylü", 0, 17, 20);
    const odun = oyun.hazine(0).miktar("odun");
    expect(oyun.onarmayaGönder([köylü], kışla)).toBe(1);
    ilerlet(oyun, BİNA_BİLGİSİ.kışla.süre);
    expect(kışla.can).toBeCloseTo(BİNA_BİLGİSİ.kışla.can);
    // 300 canlık onarım: 150 odun × 0,5 × 300/450 = 50 odun.
    expect(odun - oyun.hazine(0).miktar("odun")).toBeCloseTo(50, 0);
    expect(köylü.görev?.tür).not.toBe("kurma");
  });

  it("kaynak yetmezse onarım durur", () => {
    const { oyun, kışla } = hasarlıKışla();
    const h = oyun.hazine(0);
    h.harca({ odun: h.miktar("odun") });
    oyun.onarmayaGönder([ekle(oyun, "köylü", 0, 17, 20)], kışla);
    ilerlet(oyun, 10);
    expect(kışla.can).toBe(150);
    expect(kışla.onarımBekliyor).toBe(true);
  });

  it("hasarsız bina, yarım temel ve asker onarıma gönderilemez", () => {
    const { oyun, kışla } = hasarlıKışla();
    const asker = ekle(oyun, "mızraklı", 0, 17, 20);
    expect(oyun.onarmayaGönder([asker], kışla)).toBe(0);
    kışla.can = kışla.bilgi.can;
    expect(oyun.onarmayaGönder([ekle(oyun, "köylü", 0, 17, 21)], kışla)).toBe(0);
  });

  it("iki köylü daha hızlı onarır", () => {
    const süre = (adet: number) => {
      const { oyun, kışla } = hasarlıKışla();
      const köylüler = Array.from({ length: adet }, (_, i) => ekle(oyun, "köylü", 0, 17, 19 + i));
      oyun.onarmayaGönder(köylüler, kışla);
      let t = 0;
      while (kışla.can < kışla.bilgi.can - 0.01 && t < 120) {
        oyun.güncelle(0.05);
        t += 0.05;
      }
      return t;
    };
    expect(süre(2)).toBeLessThan(süre(1));
  });
});
