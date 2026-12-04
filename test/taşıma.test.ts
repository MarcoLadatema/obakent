import { describe, expect, it } from "vitest";
import { BİNA_BİLGİSİ, SÖKÜM_ORANI, type Bina } from "../src/binalar/bina";
import { Harita } from "../src/dünya/harita";
import { Oyun } from "../src/oyun/oyun";

function ilerlet(oyun: Oyun, süre: number, adım = 0.05): void {
  for (let t = 0; t < süre; t += adım) oyun.güncelle(adım);
}

/** 40×30 açık harita, tek bölge; oyuncunun obası (8, 15), çadırı (20, 15), bir köylüsü. */
function kur(): { oyun: Oyun; çadır: Bina } {
  const harita = new Harita(40, 30, 0);
  harita.bölgeMerkezleri.push({ x: 10, z: 15 });
  harita.bölgeler.fill(0);
  const oyun = new Oyun(harita);
  oyun.binaKur("oba", 0, { x: 8, z: 15 });
  // Rakibin de bir binası olsun ki maç hemen bitmesin.
  oyun.binaKur("oba", 1, { x: 35, z: 25 });
  const çadır = oyun.binaKur("çadır", 0, { x: 20, z: 15 });
  oyun.birimYöneticisi.ekle("köylü", 0, { x: 18.5, z: 18.5 });
  return { oyun, çadır };
}

/** Bütün kaynakların toplamı; taşımanın bedeli olmadığını denetlemek için. */
function hazineToplamı(oyun: Oyun): number {
  const h = oyun.hazine(0);
  return h.miktar("yiyecek") + h.miktar("odun") + h.miktar("taş") + h.miktar("altın");
}

describe("Bina taşıma", () => {
  it("köylü binayı söker, yeni yere taşır ve orada baştan kurar; bedeli yoktur", () => {
    const { oyun, çadır } = kur();
    const önce = hazineToplamı(oyun);
    expect(oyun.taşı(çadır, 26, 6)).toBe("uygun");
    const yeni = çadır.taşımaHedefi!;
    expect(yeni.taşınan).toBe(çadır);
    expect(yeni.tamamlandı).toBe(false);
    const köylü = oyun.birimler.find((b) => b.takım === 0)!;
    expect(köylü.görev?.tür === "kurma" && köylü.görev.söküm).toBe(true);

    // Söküm sürerken eski bina ayakta, yeni temel ilerlemez.
    const söküm = BİNA_BİLGİSİ.çadır.süre * SÖKÜM_ORANI;
    ilerlet(oyun, söküm * 0.6);
    expect(oyun.binalar).toContain(çadır);
    expect(çadır.sökümİlerlemesi).toBeGreaterThan(0);
    expect(yeni.ilerleme).toBe(0);

    // Söküm biter, eski bina kalkar, köylü yeni temeli kurmaya gider.
    ilerlet(oyun, söküm);
    expect(oyun.binalar).not.toContain(çadır);
    expect(köylü.görev?.tür === "kurma" && köylü.görev.bina === yeni && !köylü.görev.söküm).toBe(
      true,
    );

    ilerlet(oyun, BİNA_BİLGİSİ.çadır.süre + 15);
    expect(yeni.tamamlandı).toBe(true);
    expect(hazineToplamı(oyun)).toBe(önce);
  });

  it("canı tam olmayan, üretimi süren bina ve oba taşınamaz", () => {
    const { oyun, çadır } = kur();
    çadır.can -= 10;
    expect(oyun.taşı(çadır, 26, 6)).toBe("canEksik");
    const oba = oyun.binalar.find((b) => b.tür === "oba" && b.takım === 0)!;
    expect(oyun.taşı(oba, 26, 6)).toBe("taşınamaz");
    oyun.hazine(0).ekle("yiyecek", 500);
    expect(oyun.üretimeEkle(oba, "köylü")).toBe("tamam");
    expect(oyun.taşı(oba, 26, 6)).toBe("taşınamaz");
    const kışla = oyun.binaKur("kışla", 0, { x: 14, z: 24 });
    oyun.hazine(0).ekle("odun", 500);
    oyun.hazine(0).ekle("altın", 500);
    expect(oyun.üretimeEkle(kışla, "mızraklı")).toBe("tamam");
    expect(oyun.taşı(kışla, 26, 6)).toBe("üretimVar");
  });

  it("taşıma iptal edilince yeni temel kalkar, bina yerinde kalır, iade yapılmaz", () => {
    const { oyun, çadır } = kur();
    const önce = hazineToplamı(oyun);
    expect(oyun.taşı(çadır, 26, 6)).toBe("uygun");
    const yeni = çadır.taşımaHedefi!;
    ilerlet(oyun, 3);
    oyun.taşımayıİptalEt(çadır);
    expect(oyun.binalar).toContain(çadır);
    expect(oyun.binalar).not.toContain(yeni);
    expect(çadır.sökülüyor).toBe(false);
    expect(çadır.sökümİlerlemesi).toBe(0);
    expect(hazineToplamı(oyun)).toBe(önce);
    const köylü = oyun.birimler.find((b) => b.takım === 0)!;
    ilerlet(oyun, 0.1);
    expect(köylü.görev).toBeNull();
  });

  it("söküm bittikten sonra yeni temel iptal edilirse bedel geri verilmez", () => {
    const { oyun, çadır } = kur();
    const önce = hazineToplamı(oyun);
    oyun.taşı(çadır, 26, 6);
    const yeni = çadır.taşımaHedefi!;
    ilerlet(oyun, BİNA_BİLGİSİ.çadır.süre * SÖKÜM_ORANI + 6);
    expect(oyun.binalar).not.toContain(çadır);
    oyun.temeliİptalEt(yeni);
    expect(hazineToplamı(oyun)).toBe(önce);
  });

  it("sökülen bina yıkılırsa yeni yerdeki temel de kalkar", () => {
    const { oyun, çadır } = kur();
    oyun.taşı(çadır, 26, 6);
    const yeni = çadır.taşımaHedefi!;
    oyun.binayıYık(çadır);
    ilerlet(oyun, 0.1);
    expect(oyun.binalar).not.toContain(yeni);
  });

  it("taşınan tarlanın kalan yiyeceği yeni tarlaya geçer", () => {
    const { oyun } = kur();
    const tarla = oyun.binaKur("tarla", 0, { x: 14, z: 6 });
    tarla.kalanYiyecek = 123;
    expect(oyun.taşı(tarla, 26, 22)).toBe("uygun");
    const yeni = tarla.taşımaHedefi!;
    ilerlet(oyun, BİNA_BİLGİSİ.tarla.süre * SÖKÜM_ORANI + 6);
    expect(oyun.binalar).not.toContain(tarla);
    expect(yeni.kalanYiyecek).toBe(123);
    // Yeniden kurulunca da dolmaz: kurulan köylü çalışmaya başlayınca azalır.
    ilerlet(oyun, BİNA_BİLGİSİ.tarla.süre + 15);
    expect(yeni.tamamlandı).toBe(true);
    expect(yeni.kalanYiyecek).toBeLessThanOrEqual(123);
  });
});
