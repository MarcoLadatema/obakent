import { describe, expect, it } from "vitest";
import { Harita } from "../src/dünya/harita";
import { toplamaGörevi } from "../src/ekonomi/toplama";
import { Oyun, TOPLANMA_GECİKMESİ } from "../src/oyun/oyun";

function ilerlet(oyun: Oyun, süre: number, adım = 0.05): void {
  for (let t = 0; t < süre; t += adım) oyun.güncelle(adım);
}

/** 30×30 açık harita, tek bölge, (10, 10) merkezli bir oba. */
function kur(): Oyun {
  const harita = new Harita(30, 30, 0);
  harita.bölgeMerkezleri.push({ x: 15, z: 15 });
  harita.bölgeler.fill(0);
  const oyun = new Oyun(harita);
  oyun.binaKur("oba", 0, { x: 10, z: 10 });
  return oyun;
}

describe("Yük kaybolmaz", () => {
  it("başka cins kaynağa gönderilen köylü önce yükünü bırakır, sonra yeni kaynağı toplar", () => {
    const oyun = kur();
    oyun.harita.kaynakYerleştir(20, 10, "taş");
    const köylü = oyun.birimYöneticisi.ekle("köylü", 0, { x: 18.5, z: 18.5 });
    köylü.taşınan = { cins: "odun", miktar: 7 };
    const odun = oyun.hazine(0).miktar("odun");

    oyun.toplamayaGönder([köylü], { x: 20, z: 10 });
    expect(toplamaGörevi(köylü)?.aşama).toBe("bırakmayaGidiyor");
    ilerlet(oyun, 15);
    expect(oyun.hazine(0).miktar("odun")).toBe(odun + 7);
    expect(toplamaGörevi(köylü)?.cins).toBe("taş");
    expect(köylü.taşınan?.cins ?? "taş").toBe("taş");
  });

  it("aynı cins kaynağa gönderilen köylü yükünü korur ve toplamaya devam eder", () => {
    const oyun = kur();
    oyun.harita.kaynakYerleştir(20, 10, "taş");
    const köylü = oyun.birimYöneticisi.ekle("köylü", 0, { x: 18.5, z: 10.5 });
    köylü.taşınan = { cins: "taş", miktar: 4 };
    oyun.toplamayaGönder([köylü], { x: 20, z: 10 });
    expect(toplamaGörevi(köylü)?.aşama).toBe("kaynağaGidiyor");
    expect(köylü.taşınan?.miktar).toBe(4);
  });

  it("işi biten köylü toplanma alanına gitmeden önce yükünü bırakır", () => {
    const oyun = kur();
    const köylü = oyun.birimYöneticisi.ekle("köylü", 0, { x: 20.5, z: 20.5 });
    köylü.taşınan = { cins: "yiyecek", miktar: 6 };
    const yiyecek = oyun.hazine(0).miktar("yiyecek");
    ilerlet(oyun, TOPLANMA_GECİKMESİ + 15);
    expect(oyun.hazine(0).miktar("yiyecek")).toBe(yiyecek + 6);
    expect(köylü.taşınan).toBeNull();
    expect(köylü.görev?.tür).toBe("bekleme");
  });

  it("bırakma yeri yoksa başka cins kaynağa giden köylü eski yükü bırakıp toplamaya başlar", () => {
    const harita = new Harita(30, 30, 0);
    const oyun = new Oyun(harita);
    harita.kaynakYerleştir(12, 10, "taş");
    const köylü = oyun.birimYöneticisi.ekle("köylü", 0, { x: 10.5, z: 10.5 });
    köylü.taşınan = { cins: "odun", miktar: 5 };
    oyun.toplamayaGönder([köylü], { x: 12, z: 10 });
    ilerlet(oyun, 6);
    expect(köylü.taşınan?.cins).toBe("taş");
  });
});

describe("Toplanma noktası", () => {
  it("toplanma noktası yarım bir temelse yeni köylü kurmaya katılır", () => {
    const oyun = kur();
    const oba = oyun.binalar[0]!;
    oyun.temelKoy("çadır", 0, 16, 10);
    const çadır = oyun.binalar.at(-1)!;
    oyun.toplanmaNoktasıKoy(oba, { x: 16, z: 10 });
    oyun.üretimeEkle(oba);
    ilerlet(oyun, 11);
    const köylü = oyun.birimler[0]!;
    expect(köylü.görev?.tür).toBe("kurma");
    ilerlet(oyun, 25);
    expect(çadır.tamamlandı).toBe(true);
  });
});
