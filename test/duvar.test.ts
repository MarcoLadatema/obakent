import { describe, expect, it } from "vitest";
import type { Bina } from "../src/binalar/bina";
import type { Birim, BirimTürü, Takım } from "../src/birimler/birim";
import { Harita } from "../src/dünya/harita";
import { duvarÇizgisi, Oyun } from "../src/oyun/oyun";
import { yolBul } from "../src/yolBulma/aYıldız";

function ilerlet(oyun: Oyun, süre: number, adım = 0.05): void {
  for (let t = 0; t < süre && oyun.kazanan === null; t += adım) oyun.güncelle(adım);
}

/** 40×30 açık harita, tek bölge; oyuncunun obası solda, rakibin çadırı sağ üstte. */
function kur(): { oyun: Oyun; oba: Bina } {
  const harita = new Harita(40, 30, 0);
  harita.bölgeMerkezleri.push({ x: 20, z: 15 });
  harita.bölgeler.fill(0);
  const oyun = new Oyun(harita);
  const oba = oyun.binaKur("oba", 0, { x: 5, z: 15 });
  oyun.binaKur("çadır", 1, { x: 37, z: 27 });
  oyun.hazine(0).ekle("odun", 5000);
  oyun.hazine(0).ekle("taş", 5000);
  return { oyun, oba };
}

function ekle(oyun: Oyun, tür: BirimTürü, takım: Takım, x: number, z: number): Birim {
  return oyun.birimYöneticisi.ekle(tür, takım, { x: x + 0.5, z: z + 0.5 });
}

/** x = 20 boyunca, haritayı ikiye bölen bitmiş bir duvar. */
function bölenDuvar(oyun: Oyun): Bina[] {
  const parçalar: Bina[] = [];
  for (let z = 0; z < 30; z++) parçalar.push(oyun.binaKur("duvar", 0, { x: 20, z }));
  return parçalar;
}

describe("Duvar çizgisi", () => {
  it("dörtlü komşulukla basamaklanır: art arda karolar kenar paylaşır", () => {
    const çizgi = duvarÇizgisi({ x: 0, z: 0 }, { x: 5, z: 3 });
    expect(çizgi[0]).toEqual({ x: 0, z: 0 });
    expect(çizgi.at(-1)).toEqual({ x: 5, z: 3 });
    expect(çizgi.length).toBe(9);
    for (let i = 1; i < çizgi.length; i++) {
      const a = çizgi[i - 1]!;
      const b = çizgi[i]!;
      expect(Math.abs(a.x - b.x) + Math.abs(a.z - b.z)).toBe(1);
    }
  });

  it("en çok 40 parça", () => {
    expect(duvarÇizgisi({ x: 0, z: 0 }, { x: 100, z: 0 }).length).toBe(40);
  });
});

describe("Duvar kurma", () => {
  it("çizgi boyunca temel konur, bedel düşer, köylüler kurar", () => {
    const { oyun } = kur();
    const köylüler = [ekle(oyun, "köylü", 0, 14, 10), ekle(oyun, "köylü", 0, 14, 11)];
    const önce = oyun.hazine(0).miktar("odun");
    expect(oyun.duvarÇiz(0, { x: 15, z: 8 }, { x: 15, z: 13 }, köylüler)).toBe(6);
    expect(önce - oyun.hazine(0).miktar("odun")).toBe(18);
    ilerlet(oyun, 25);
    const duvarlar = oyun.binalar.filter((b) => b.tür === "duvar");
    expect(duvarlar.length).toBe(6);
    for (const d of duvarlar) expect(d.tamamlandı).toBe(true);
  });

  it("kurulamayan karo atlanır; duvar binaya bitişik kurulabilir", () => {
    const { oyun } = kur();
    // Obanın sağ kenarına bitişik (x = 7) ve obanın içinden geçen çizgi.
    expect(oyun.duvarÇiz(0, { x: 7, z: 12 }, { x: 7, z: 18 })).toBe(7);
    expect(oyun.duvarÇiz(0, { x: 3, z: 20 }, { x: 8, z: 20 })).toBe(6);
    expect(oyun.duvarÇiz(0, { x: 5, z: 14 }, { x: 5, z: 17 })).toBe(1);
  });

  it("öbür binalar duvarı yürüme payında saymaz", () => {
    const { oyun } = kur();
    oyun.binaKur("duvar", 0, { x: 20, z: 5 });
    expect(oyun.yerleşimDenetle("çadır", 0, 21, 5)).toBe("uygun");
  });

  it("rakibin bölgesine duvar kurulmaz", () => {
    const { oyun } = kur();
    expect(oyun.yerleşimDenetle("duvar", 1, 20, 5)).toBe("bölgeSeninDeğil");
  });

  it("sahipsiz bölgeye duvar kurulmaz", () => {
    const harita = new Harita(40, 30, 0);
    harita.bölgeMerkezleri.push({ x: 10, z: 15 }, { x: 30, z: 15 });
    for (let z = 0; z < 30; z++) {
      for (let x = 0; x < 40; x++) harita.bölgeler[z * 40 + x] = x < 20 ? 0 : 1;
    }
    const oyun = new Oyun(harita);
    oyun.binaKur("oba", 0, { x: 5, z: 15 });
    expect(oyun.yerleşimDenetle("duvar", 0, 10, 5)).toBe("uygun");
    expect(oyun.yerleşimDenetle("duvar", 0, 30, 5)).toBe("bölgeSeninDeğil");
  });
});

describe("Kapı", () => {
  it("kendi birimleri kapıdan geçer, düşman geçemez", () => {
    const { oyun } = kur();
    const parçalar = bölenDuvar(oyun);
    expect(yolBul(oyun.harita, { x: 10, z: 10 }, { x: 30, z: 10 }, 0)).toBeNull();
    expect(oyun.kapıYap(parçalar[10]!)).toBe(true);
    expect(parçalar[10]!.tür).toBe("kapı");
    expect(yolBul(oyun.harita, { x: 10, z: 10 }, { x: 30, z: 10 }, 0)).not.toBeNull();
    expect(yolBul(oyun.harita, { x: 10, z: 10 }, { x: 30, z: 10 }, 1)).toBeNull();
    const köylü = ekle(oyun, "köylü", 0, 10, 10);
    oyun.yürüt([köylü], { x: 30, z: 10 });
    ilerlet(oyun, 15);
    expect(Math.hypot(köylü.x - 30.5, köylü.z - 10.5)).toBeLessThan(1);
  });
});

describe("Kule", () => {
  it("Tunç Çağı'ndan önce çevrilmez; çevrilince köylü kurar, temelin canı duvardan düşmez", () => {
    const { oyun } = kur();
    const duvar = oyun.binaKur("duvar", 0, { x: 20, z: 10 });
    expect(oyun.kuleyeÇevir(duvar)).toBe("çağKilitli");
    oyun.gelişim(0).çağ = 1;
    const köylü = ekle(oyun, "köylü", 0, 18, 10);
    const önce = oyun.hazine(0).miktar("odun");
    expect(oyun.kuleyeÇevir(duvar, [köylü])).toBe("tamam");
    expect(önce - oyun.hazine(0).miktar("odun")).toBe(60);
    expect(duvar.tür).toBe("kule");
    expect(duvar.tamamlandı).toBe(false);
    expect(duvar.can).toBe(200);
    ilerlet(oyun, 30);
    expect(duvar.tamamlandı).toBe(true);
    expect(duvar.can).toBeCloseTo(350);
    expect(duvar.bilgi.ok).toBeDefined();
  });

  it("iptal edilen çevirme duvara döner, bedelin kalanı geri gelir", () => {
    const { oyun } = kur();
    const duvar = oyun.binaKur("duvar", 0, { x: 20, z: 10 });
    oyun.gelişim(0).çağ = 1;
    const önce = oyun.hazine(0).miktar("odun");
    oyun.kuleyeÇevir(duvar);
    oyun.temeliİptalEt(duvar);
    expect(duvar.tür).toBe("duvar");
    expect(duvar.tamamlandı).toBe(true);
    expect(duvar.kaldırıldı).toBe(false);
    expect(oyun.hazine(0).miktar("odun")).toBe(önce);
  });
});

describe("Taş duvar", () => {
  it("geliştirme bütün parçaları taşa çevirir, can oranı korunur; yeni parçalar taştan", () => {
    const { oyun, oba } = kur();
    const duvar = oyun.binaKur("duvar", 0, { x: 20, z: 10 });
    duvar.can = 100;
    oyun.gelişim(0).çağ = 2;
    expect(oyun.geliştir(oba, "taşDuvar")).toBe("tamam");
    ilerlet(oyun, 41);
    expect(duvar.taşMı).toBe(true);
    expect(duvar.can).toBeCloseTo(350);
    expect(oyun.binaBedeli("duvar", 0)).toEqual({ taş: 4 });
  });

  it("taş parçaya gelen yakın dövüş hasarı yarıya iner", () => {
    const { oyun } = kur();
    const duvar = oyun.binaKur("duvar", 0, { x: 20, z: 10 });
    duvar.taşMı = true;
    duvar.can = 700;
    const asker = ekle(oyun, "kılıçlı", 1, 21, 10);
    oyun.binayaHasar(asker, duvar, 10);
    expect(duvar.can).toBe(695);
  });

  it("sur ustası duvarın canını %50 artırır", () => {
    const { oyun } = kur();
    const duvar = oyun.binaKur("duvar", 0, { x: 20, z: 10 });
    oyun.gelişim(0).çağ = 2;
    oyun.beyÖzelliğiSeç(0, "kalkan");
    oyun.beyÖzelliğiSeç(0, "surUstası");
    expect(duvar.can).toBe(300);
  });
});

describe("Duvar kırma", () => {
  it("hedefine yol bulamayan asker yolu kesen duvarı yıkar, sonra hedefine gider", () => {
    const { oyun, oba } = kur();
    const parçalar = bölenDuvar(oyun);
    const asker = ekle(oyun, "kılıçlı", 1, 30, 15);
    oyun.saldırtGönder([asker], oba);
    ilerlet(oyun, 3);
    const görev = asker.görev;
    expect(görev?.tür).toBe("saldırı");
    if (görev?.tür !== "saldırı") return;
    expect(parçalar).toContain(görev.hedef);
    expect(görev.asılHedef).toBe(oba);
    ilerlet(oyun, 60);
    expect(parçalar.some((p) => p.kaldırıldı)).toBe(true);
    expect(oba.can).toBeLessThan(oba.bilgi.can);
  });
});
