import { describe, expect, it } from "vitest";
import type { Bina } from "../src/binalar/bina";
import type { Birim, BirimTürü, Takım } from "../src/birimler/birim";
import { Harita } from "../src/dünya/harita";
import { Oyun } from "../src/oyun/oyun";
import { OBA_SIĞINAK_YERİ, okEkHasarı, okSayısı } from "../src/oyun/sığınma";
import { hedefSeç } from "../src/savaş/savaş";

function ilerlet(oyun: Oyun, süre: number, adım = 0.05): void {
  for (let t = 0; t < süre && oyun.kazanan === null; t += adım) oyun.güncelle(adım);
}

/** 60×40 açık harita, tek bölge; oyuncunun obası ortada, rakibin uzakta bir çadırı var. */
function kur(): { oyun: Oyun; oba: Bina } {
  const harita = new Harita(60, 40, 0);
  harita.bölgeMerkezleri.push({ x: 30, z: 20 });
  harita.bölgeler.fill(0);
  const oyun = new Oyun(harita);
  const oba = oyun.binaKur("oba", 0, { x: 20, z: 20 });
  oyun.binaKur("çadır", 1, { x: 57, z: 37 });
  return { oyun, oba };
}

function ekle(oyun: Oyun, tür: BirimTürü, takım: Takım, x: number, z: number): Birim {
  return oyun.birimYöneticisi.ekle(tür, takım, { x: x + 0.5, z: z + 0.5 });
}

function köylüler(oyun: Oyun, adet: number, x0: number, z0: number): Birim[] {
  return Array.from({ length: adet }, (_, i) =>
    ekle(oyun, "köylü", 0, x0 + (i % 5), z0 + Math.floor(i / 5)),
  );
}

describe("Obaya sığınma", () => {
  it("askerden darbe alan köylü obaya koşar, içeride görünmez ve hedef olmaz", () => {
    const { oyun, oba } = kur();
    const köylü = ekle(oyun, "köylü", 0, 26, 20);
    const asker = ekle(oyun, "kılıçlı", 1, 27, 20);
    oyun.birimeHasar(asker, köylü, 1);
    expect(köylü.görev?.tür).toBe("sığınma");
    ilerlet(oyun, 4);
    expect(köylü.sığınak).toBe(oba);
    expect(oba.sığınanlar).toContain(köylü);
    expect(hedefSeç(oyun, asker, köylü.x, köylü.z, 10)).toBeNull();
  });

  it("içerideki köylünün canı dolar", () => {
    const { oyun, oba } = kur();
    const [köylü] = köylüler(oyun, 1, 24, 20);
    köylü!.can = 5;
    oyun.zilÇal(oba);
    ilerlet(oyun, 12);
    expect(köylü!.sığınak).toBe(oba);
    expect(köylü!.can).toBe(köylü!.bilgi.can);
  });

  it("her 5 köylü obaya bir ok ve oklara 2 hasar ekler", () => {
    const { oyun, oba } = kur();
    expect(okSayısı(oba)).toBe(1);
    köylüler(oyun, 10, 25, 18);
    oyun.zilÇal(oba);
    ilerlet(oyun, 10);
    expect(oba.sığınanlar.length).toBe(10);
    expect(okSayısı(oba)).toBe(3);
    expect(okEkHasarı(oba)).toBe(4);
  });

  it("dolu oba çoklu okla ayrı düşmanları vurur", () => {
    const { oyun, oba } = kur();
    köylüler(oyun, 20, 25, 16);
    oyun.zilÇal(oba);
    ilerlet(oyun, 12);
    expect(okSayısı(oba)).toBe(5);
    const düşmanlar = [0, 1, 2, 3, 4].map((i) => ekle(oyun, "mızraklı", 1, 16, 17 + i * 2));
    ilerlet(oyun, 0.1);
    for (const d of düşmanlar) expect(d.can).toBeLessThan(d.bilgi.can);
    // Tek ok 12 hasar: 4 + 4 × 2.
    expect(düşmanlar[0]!.can).toBe(45 - 12);
  });

  it("saldırgan köylü varmadan giderse köylü yine de sonunda çıkar", () => {
    const { oyun, oba } = kur();
    const köylü = ekle(oyun, "köylü", 0, 40, 20);
    const asker = ekle(oyun, "kılıçlı", 1, 41, 20);
    oyun.birimeHasar(asker, köylü, 1);
    expect(köylü.görev?.tür).toBe("sığınma");
    oyun.birimiKaldır(asker);
    ilerlet(oyun, 0.5);
    expect(oba.tehlikeGörüldü).toBe(true);
    ilerlet(oyun, 25);
    expect(köylü.sığınak).toBeNull();
    expect(oba.sığınanlar.length).toBe(0);
  });

  it("ölümcül yara alan köylü sığınağa girmez", () => {
    const { oyun, oba } = kur();
    const köylü = ekle(oyun, "köylü", 0, 23, 20);
    const asker = ekle(oyun, "kılıçlı", 1, 24, 21);
    oyun.zilÇal(oba);
    ilerlet(oyun, 0.2);
    expect(köylü.görev?.tür).toBe("sığınma");
    // Kapıya varmadan hemen önce ölümcül darbe alır; ölü birimin temizliği
    // aynı karenin sonunda, sığınma güncellemesinden sonra yapılır.
    oyun.birimeHasar(asker, köylü, 1000);
    köylü.x = oba.merkez.x + 1.5;
    köylü.z = oba.merkez.z;
    expect(oba.uzaklık(köylü)).toBeLessThanOrEqual(0.75);
    ilerlet(oyun, 0.1);
    expect(oba.sığınanlar).not.toContain(köylü);
    expect(oyun.birimler).not.toContain(köylü);
  });

  it("obaya en fazla 20 birim sığar", () => {
    const { oyun, oba } = kur();
    köylüler(oyun, 25, 25, 15);
    oyun.zilÇal(oba);
    ilerlet(oyun, 15);
    expect(oba.sığınanlar.length).toBe(OBA_SIĞINAK_YERİ);
  });
});

describe("Zil", () => {
  it("zili susturmak köylüleri son işlerine döndürür", () => {
    const { oyun, oba } = kur();
    oyun.harita.kaynakYerleştir(30, 22, "ağaç");
    const işçiler = köylüler(oyun, 3, 28, 20);
    oyun.toplamayaGönder(işçiler, { x: 30, z: 22 });
    ilerlet(oyun, 3);
    oyun.zilÇal(oba);
    ilerlet(oyun, 8);
    for (const k of işçiler) expect(k.sığınak).toBe(oba);
    oyun.zilSustur(oba);
    for (const k of işçiler) {
      expect(k.sığınak).toBeNull();
      expect(k.görev?.tür).toBe("toplama");
      expect(oyun.harita.geçilebilirMi(Math.floor(k.x), Math.floor(k.z))).toBe(true);
    }
    expect(oba.sığınanlar.length).toBe(0);
  });

  it("düşman gelip gidince içeridekiler kendiliğinden çıkar", () => {
    const { oyun, oba } = kur();
    const işçiler = köylüler(oyun, 4, 26, 20);
    oyun.zilÇal(oba);
    ilerlet(oyun, 6);
    // Düşman yokken çalınan zilde köylüler içeride kalır.
    ilerlet(oyun, 8);
    for (const k of işçiler) expect(k.sığınak).toBe(oba);
    const düşman = ekle(oyun, "mızraklı", 1, 40, 30);
    ilerlet(oyun, 1);
    expect(oba.tehlikeGörüldü).toBe(true);
    oyun.birimiKaldır(düşman);
    ilerlet(oyun, 4);
    for (const k of işçiler) expect(k.sığınak).toBe(oba);
    ilerlet(oyun, 2);
    for (const k of işçiler) expect(k.sığınak).toBeNull();
    expect(oba.zilÇalıyor).toBe(false);
  });

  it("oba yıkılınca içeridekiler dışarı çıkar", () => {
    const { oyun, oba } = kur();
    const işçiler = köylüler(oyun, 5, 25, 20);
    oyun.zilÇal(oba);
    ilerlet(oyun, 8);
    oyun.binayıYık(oba);
    for (const k of işçiler) {
      expect(k.sığınak).toBeNull();
      expect(oyun.harita.geçilebilirMi(Math.floor(k.x), Math.floor(k.z))).toBe(true);
    }
  });

  it("emir verilen sığınaktaki köylü çıkar ve emri yapar", () => {
    const { oyun, oba } = kur();
    const [köylü] = köylüler(oyun, 1, 25, 20);
    oyun.zilÇal(oba);
    ilerlet(oyun, 6);
    expect(köylü!.sığınak).toBe(oba);
    oyun.yürüt([köylü!], { x: 40, z: 20 });
    expect(köylü!.sığınak).toBeNull();
    ilerlet(oyun, 10);
    expect(Math.hypot(köylü!.x - 40.5, köylü!.z - 20.5)).toBeLessThan(1.5);
  });
});
