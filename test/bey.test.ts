import { describe, expect, it } from "vitest";
import type { Bina } from "../src/binalar/bina";
import { BİNA_BİLGİSİ } from "../src/binalar/bina";
import type { Birim, BirimTürü, Takım } from "../src/birimler/birim";
import { Harita } from "../src/dünya/harita";
import { Oyun } from "../src/oyun/oyun";
import { okSayısı } from "../src/oyun/sığınma";

function ilerlet(oyun: Oyun, süre: number, adım = 0.05): void {
  for (let t = 0; t < süre && oyun.kazanan === null; t += adım) oyun.güncelle(adım);
}

/** 60×40 açık harita; iki tarafın birer obası ve beyi var. */
function kur(): { oyun: Oyun; obalar: Record<Takım, Bina>; beyler: Record<Takım, Birim> } {
  const harita = new Harita(60, 40, 0);
  harita.bölgeMerkezleri.push({ x: 30, z: 20 });
  harita.bölgeler.fill(0);
  const oyun = new Oyun(harita);
  const obalar = {
    0: oyun.binaKur("oba", 0, { x: 8, z: 20 }),
    1: oyun.binaKur("oba", 1, { x: 52, z: 20 }),
  };
  const beyler = { 0: oyun.beyDoğur(0, obalar[0])!, 1: oyun.beyDoğur(1, obalar[1])! };
  return { oyun, obalar, beyler };
}

function ekle(oyun: Oyun, tür: BirimTürü, takım: Takım, x: number, z: number): Birim {
  return oyun.birimYöneticisi.ekle(tür, takım, { x: x + 0.5, z: z + 0.5 });
}

/** Tarafı çağa çıkarır (çağ atlama sırasını beklemeden). */
function çağaÇık(oyun: Oyun, oba: Bina, çağ: number): void {
  oyun.hazine(oba.takım).ekle("yiyecek", 10000);
  oyun.hazine(oba.takım).ekle("altın", 10000);
  while (oyun.çağ(oba.takım) < çağ) {
    oba.kuyruk.push({ tür: "çağAtla", kalanSüre: 0, toplamSüre: 1, maliyet: {} });
    oyun.güncelle(0.01);
  }
}

describe("Bey", () => {
  it("obanın yanında doğar, taraf başına bir tanedir", () => {
    const { oyun, obalar, beyler } = kur();
    expect(beyler[0].tür).toBe("bey");
    expect(oyun.beyDoğur(0, obalar[0])).toBe(beyler[0]);
    expect(oyun.birimler.filter((b) => b.tür === "bey").length).toBe(2);
    expect(beyler[0].bilgi.can).toBe(160);
  });

  it("beyi ölen taraf kaybeder", () => {
    const { oyun, beyler } = kur();
    oyun.birimeHasar(ekle(oyun, "kılıçlı", 1, 30, 30), beyler[0], 1000);
    oyun.güncelle(0.05);
    expect(oyun.kazanan).toBe(1);
    expect(oyun.zaferNedeni).toBe("bey");
  });

  it("kural kapalıyken beyin ölümü maçı bitirmez", () => {
    const { oyun, beyler } = kur();
    oyun.beyKuralı = false;
    oyun.birimeHasar(ekle(oyun, "kılıçlı", 1, 30, 30), beyler[0], 1000);
    oyun.güncelle(0.05);
    expect(oyun.kazanan).toBeNull();
    expect(oyun.beyler[0]).toBeNull();
  });

  it("çağ atlayınca atlı olur, canının oranı korunur", () => {
    const { oyun, obalar, beyler } = kur();
    beyler[0].can = 80;
    çağaÇık(oyun, obalar[0], 1);
    expect(beyler[0].bilgi.sınıf).toBe("atlı");
    expect(beyler[0].bilgi.can).toBe(220);
    expect(beyler[0].can).toBeCloseTo(110, 0);
  });

  it("10 saniye darbe almayan bey iyileşir", () => {
    const { oyun, beyler } = kur();
    beyler[0].can = 100;
    beyler[0].sonHasar = 0;
    ilerlet(oyun, 9);
    expect(beyler[0].can).toBe(100);
    ilerlet(oyun, 3);
    expect(beyler[0].can).toBeGreaterThan(101);
  });
});

describe("Bey özellikleri", () => {
  it("her çağda bir özellik seçilir; çağı gelmeyen seçilemez", () => {
    const { oyun, obalar } = kur();
    expect(oyun.seçilecekÇağ(0)).toBeNull();
    expect(oyun.beyÖzelliğiSeç(0, "kalkan")).toBe(false);
    çağaÇık(oyun, obalar[0], 2);
    expect(oyun.seçilecekÇağ(0)).toBe(1);
    expect(oyun.beyÖzelliğiSeç(0, "kalkan")).toBe(true);
    expect(oyun.beyÖzelliğiSeç(0, "pehlivan")).toBe(false);
    expect(oyun.seçilecekÇağ(0)).toBe(2);
    expect(oyun.beyÖzelliğiSeç(0, "efsane")).toBe(false);
    expect(oyun.beyÖzelliğiSeç(0, "yarma")).toBe(true);
    expect(oyun.seçilecekÇağ(0)).toBeNull();
  });

  it("kalkan beye gelen hasarı %30 azaltır, pehlivan canı %50 artırır", () => {
    const { oyun, obalar, beyler } = kur();
    çağaÇık(oyun, obalar[0], 1);
    çağaÇık(oyun, obalar[1], 1);
    oyun.beyÖzelliğiSeç(0, "kalkan");
    oyun.beyÖzelliğiSeç(1, "pehlivan");
    expect(beyler[1].bilgi.can).toBe(330);
    expect(beyler[1].can).toBe(330);
    const vuran = ekle(oyun, "kılıçlı", 1, 30, 30);
    oyun.birimeHasar(vuran, beyler[0], 10);
    expect(beyler[0].can).toBeCloseTo(220 - 7);
  });

  it("yarma hedefin çevresindeki düşmanlara yarı hasar verir", () => {
    const { oyun, obalar, beyler } = kur();
    çağaÇık(oyun, obalar[0], 2);
    oyun.beyÖzelliğiSeç(0, "pehlivan");
    oyun.beyÖzelliğiSeç(0, "yarma");
    const hedef = ekle(oyun, "mızraklı", 1, 30, 20);
    const yanındaki = ekle(oyun, "mızraklı", 1, 31, 20);
    const uzaktaki = ekle(oyun, "mızraklı", 1, 34, 20);
    oyun.birimeHasar(beyler[0], hedef, 10);
    expect(hedef.can).toBe(hedef.bilgi.can - 10);
    expect(yanındaki.can).toBe(yanındaki.bilgi.can - 5);
    expect(uzaktaki.can).toBe(uzaktaki.bilgi.can);
  });

  it("efsane beyin yakınındaki düşmanların darbesini 2 azaltır", () => {
    const { oyun, obalar, beyler } = kur();
    çağaÇık(oyun, obalar[0], 3);
    for (const ö of ["kalkan", "yarma", "efsane"] as const) oyun.beyÖzelliğiSeç(0, ö);
    beyler[0].x = 30.5;
    beyler[0].z = 20.5;
    const köylü = ekle(oyun, "köylü", 0, 31, 20);
    const yakın = ekle(oyun, "kılıçlı", 1, 32, 20);
    const uzak = ekle(oyun, "kılıçlı", 1, 40, 20);
    oyun.birimeHasar(yakın, köylü, 6);
    expect(köylü.can).toBe(25 - 4);
    oyun.birimeHasar(uzak, köylü, 6);
    expect(köylü.can).toBe(25 - 4 - 6);
  });

  it("usta eller kurmayı %30 hızlandırır, tutumluluk bedeli %20 indirir", () => {
    const { oyun, obalar } = kur();
    çağaÇık(oyun, obalar[0], 2);
    oyun.beyÖzelliğiSeç(0, "ustaEller");
    oyun.beyÖzelliğiSeç(0, "tutumluluk");
    const asıl = BİNA_BİLGİSİ.ambar.maliyet.odun!;
    expect(oyun.binaBedeli("ambar", 0).odun).toBe(Math.round(asıl * 0.8));
    expect(oyun.binaBedeli("ambar", 1).odun).toBe(asıl);
    const öncesi = oyun.hazine(0).miktar("odun");
    const köylü = ekle(oyun, "köylü", 0, 20, 10);
    expect(oyun.temelKoy("ambar", 0, 20, 12, [köylü])).toBe("uygun");
    expect(öncesi - oyun.hazine(0).miktar("odun")).toBe(Math.round(asıl * 0.8));
    const ambar = oyun.binalar.find((b) => b.tür === "ambar")!;
    ilerlet(oyun, BİNA_BİLGİSİ.ambar.süre / 1.3 + 3);
    expect(ambar.tamamlandı).toBe(true);
  });

  it("hazine her dakika 100 altın getirir", () => {
    const { oyun, obalar } = kur();
    çağaÇık(oyun, obalar[0], 3);
    for (const ö of ["ustaEller", "tutumluluk", "hazine"] as const) oyun.beyÖzelliğiSeç(0, ö);
    const öncesi = oyun.hazine(0).miktar("altın");
    ilerlet(oyun, 61);
    expect(oyun.hazine(0).miktar("altın") - öncesi).toBe(100);
  });

  it("son kale: beyin sığındığı oba 2 kat ok atar ve yarı hasar alır", () => {
    const { oyun, obalar, beyler } = kur();
    çağaÇık(oyun, obalar[0], 3);
    for (const ö of ["kalkan", "surUstası", "sonKale"] as const) oyun.beyÖzelliğiSeç(0, ö);
    expect(oyun.sığınmayaGönder([beyler[0]])).toBe(1);
    ilerlet(oyun, 5);
    expect(beyler[0].sığınak).toBe(obalar[0]);
    expect(okSayısı(obalar[0])).toBe(2);
    const vuran = ekle(oyun, "kılıçlı", 1, 30, 30);
    const önce = obalar[0].can;
    oyun.binayaHasar(vuran, obalar[0], 10);
    expect(önce - obalar[0].can).toBe(5);
  });
});
