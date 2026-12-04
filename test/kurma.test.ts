import { describe, expect, it } from "vitest";
import { BİNA_BİLGİSİ, type Bina } from "../src/binalar/bina";
import { kurmaHızı } from "../src/binalar/kurma";
import { Harita } from "../src/dünya/harita";
import { toplamaGörevi } from "../src/ekonomi/toplama";
import { Oyun } from "../src/oyun/oyun";
import { yolBul, yolBütçesiVarMı } from "../src/yolBulma/aYıldız";

/** Oyunu `süre` saniye boyunca küçük adımlarla ilerletir. */
function ilerlet(oyun: Oyun, süre: number, adım = 0.05): void {
  for (let t = 0; t < süre; t += adım) oyun.güncelle(adım);
}

/** Bina bitene kadar ilerletir; geçen süreyi döndürür (en fazla `sınır` saniye). */
function bitene(oyun: Oyun, bina: Bina, sınır = 200, adım = 0.05): number {
  let t = 0;
  while (!bina.tamamlandı && t < sınır) {
    oyun.güncelle(adım);
    t += adım;
  }
  return t;
}

/**
 * 40×30 açık harita: x < 20 olan karolar 0, diğerleri 1 numaralı bölge.
 * Oyuncunun obası (8, 15), rakibin obası yok; 1. bölge sahipsizdir.
 */
function kur(hazine = 1000): Oyun {
  const harita = new Harita(40, 30, 0);
  harita.bölgeMerkezleri.push({ x: 10, z: 15 }, { x: 30, z: 15 });
  for (let z = 0; z < 30; z++)
    for (let x = 0; x < 40; x++) harita.bölgeler[harita.indeks(x, z)] = x < 20 ? 0 : 1;
  const oyun = new Oyun(harita);
  oyun.binaKur("oba", 0, { x: 8, z: 15 });
  const h = oyun.hazine(0);
  for (const cins of ["yiyecek", "odun", "taş"] as const) h.ekle(cins, hazine - h.miktar(cins));
  return oyun;
}

function köylüler(oyun: Oyun, adet: number, x = 12, z = 10) {
  return Array.from({ length: adet }, (_, i) =>
    oyun.birimYöneticisi.ekle("köylü", 0, { x: x + 0.5 + i, z: z + 0.5 }),
  );
}

describe("Yerleşim kuralları", () => {
  it("çadır yalnızca sahip olunan bölgeye kurulur", () => {
    const oyun = kur();
    expect(oyun.yerleşimDenetle("çadır", 0, 12, 20)).toBe("uygun");
    expect(oyun.yerleşimDenetle("çadır", 0, 25, 20)).toBe("bölgeSeninDeğil");
    expect(oyun.yerleşimDenetle("çadır", 1, 12, 20)).toBe("bölgeSeninDeğil");
  });

  it("bölge sınırına taşan bina kurulamaz", () => {
    expect(kur().yerleşimDenetle("çadır", 0, 19, 20)).toBe("sınırda");
  });

  it("oba yalnızca sahipsiz bölgeye kurulur", () => {
    const oyun = kur();
    expect(oyun.yerleşimDenetle("oba", 0, 12, 20)).toBe("obaVar");
    expect(oyun.yerleşimDenetle("oba", 0, 28, 14)).toBe("uygun");
    expect(oyun.yerleşimDenetle("oba", 1, 28, 14)).toBe("uygun");
  });

  it("kaynak, bina, su ya da harita dışı engeldir", () => {
    const oyun = kur();
    oyun.harita.kaynakYerleştir(13, 21, "ağaç");
    expect(oyun.yerleşimDenetle("çadır", 0, 12, 20)).toBe("engel");
    expect(oyun.yerleşimDenetle("çadır", 0, 8, 15)).toBe("engel");
    oyun.harita.araziler[oyun.harita.indeks(3, 3)] = "su";
    expect(oyun.yerleşimDenetle("çadır", 0, 2, 2)).toBe("engel");
    expect(oyun.yerleşimDenetle("çadır", 0, -1, 4)).toBe("engel");
  });

  it("kaynak yetmezse hiçbir şeye dokunmaz", () => {
    const oyun = kur(10);
    expect(oyun.temelKoy("çadır", 0, 12, 20)).toBe("kaynakYetersiz");
    expect(oyun.binalar).toHaveLength(1);
    expect(oyun.hazine(0).miktar("odun")).toBe(10);
    expect(oyun.harita.geçilebilirMi(12, 20)).toBe(true);
  });
});

describe("Temel", () => {
  it("bedeli hemen düşer, alanı kapatır, bitene kadar nüfus vermez", () => {
    const oyun = kur();
    const [köylü] = köylüler(oyun, 1);
    expect(oyun.temelKoy("çadır", 0, 12, 20, [köylü!])).toBe("uygun");
    const çadır = oyun.binalar.at(-1)!;
    expect(çadır.tamamlandı).toBe(false);
    expect(oyun.hazine(0).miktar("odun")).toBe(1000 - BİNA_BİLGİSİ.çadır.maliyet.odun!);
    expect(oyun.harita.geçilebilirMi(13, 21)).toBe(false);
    expect(oyun.nüfusSınırı(0)).toBe(20);

    bitene(oyun, çadır);
    expect(çadır.tamamlandı).toBe(true);
    expect(oyun.nüfusSınırı(0)).toBe(25);
    expect(köylü!.görev).toBeNull();
  });

  it("tek köylü binayı tablodaki sürede kurar; ek köylüler hızlandırır", () => {
    expect(kurmaHızı(1)).toBe(1);
    expect(kurmaHızı(2)).toBeCloseTo(1.6);
    expect(kurmaHızı(3)).toBeCloseTo(2.2);

    // Köylüler temelin dibinde başlar ki yürüme süresi ölçümü bozmasın.
    const süre = (adet: number) => {
      const oyun = kur();
      const kuranlar = köylüler(oyun, adet, 12, 19);
      oyun.temelKoy("çadır", 0, 12, 20, kuranlar);
      return bitene(oyun, oyun.binalar.at(-1)!);
    };
    const tek = süre(1);
    expect(tek).toBeGreaterThan(BİNA_BİLGİSİ.çadır.süre);
    expect(tek).toBeLessThan(BİNA_BİLGİSİ.çadır.süre + 3);
    expect(süre(3)).toBeLessThan(BİNA_BİLGİSİ.çadır.süre / 2.2 + 3);
  });

  it("kuran yoksa ilerlemez", () => {
    const oyun = kur();
    oyun.temelKoy("çadır", 0, 12, 20);
    ilerlet(oyun, 5);
    expect(oyun.binalar.at(-1)!.ilerleme).toBe(0);
  });

  it("iptal edilince yapılmamış kısmın bedeli döner, alan açılır, kuranlar boşa çıkar", () => {
    const oyun = kur();
    const kuranlar = köylüler(oyun, 1, 12, 19);
    oyun.temelKoy("ambar", 0, 12, 20, kuranlar);
    const ambar = oyun.binalar.at(-1)!;
    while (ambar.ilerleme < 0.5) oyun.güncelle(0.05);
    const ilerleme = ambar.ilerleme;
    oyun.temeliİptalEt(ambar);
    expect(oyun.binalar).not.toContain(ambar);
    expect(oyun.hazine(0).miktar("odun")).toBe(1000 - 80 + Math.floor(80 * (1 - ilerleme)));
    expect(oyun.harita.geçilebilirMi(12, 20)).toBe(true);
    expect(kuranlar[0]!.görev).toBeNull();
  });

  it("içinde kalan birimi dışarı çıkarır", () => {
    const oyun = kur();
    const [köylü] = köylüler(oyun, 1, 12, 20);
    oyun.temelKoy("çadır", 0, 12, 20);
    expect(oyun.harita.geçilebilirMi(köylü!.karo.x, köylü!.karo.z)).toBe(true);
  });

  it("yolu temelden geçen birim yeni yol bulur", () => {
    const oyun = kur();
    const [köylü] = köylüler(oyun, 1, 11, 22);
    oyun.yürüt([köylü!], { x: 17, z: 22 });
    expect(oyun.temelKoy("ambar", 0, 13, 21)).toBe("uygun");
    for (let t = 0; t < 8; t += 0.05) {
      oyun.güncelle(0.05);
      expect(oyun.harita.geçilebilirMi(köylü!.karo.x, köylü!.karo.z)).toBe(true);
    }
    expect(köylü!.karo).toEqual({ x: 17, z: 22 });
  });

  it("yol bütçesi bittiyse yolu kesilen birimin yolu sonraki karede aranır", () => {
    const oyun = kur();
    const [köylü] = köylüler(oyun, 1, 11, 22);
    oyun.yürüt([köylü!], { x: 17, z: 22 });
    while (yolBütçesiVarMı()) yolBul(oyun.harita, { x: 0, z: 0 }, { x: 39, z: 29 });
    expect(oyun.temelKoy("ambar", 0, 13, 21)).toBe("uygun");
    // Bu karede arama yapılmadı: birim bekliyor ama işini unutmadı.
    expect(köylü!.bekleyenVarış).toEqual({ x: 17, z: 22 });
    expect(köylü!.hareketEdiyorMu).toBe(true);
    for (let t = 0; t < 8; t += 0.05) {
      oyun.güncelle(0.05);
      expect(oyun.harita.geçilebilirMi(köylü!.karo.x, köylü!.karo.z)).toBe(true);
    }
    expect(köylü!.karo).toEqual({ x: 17, z: 22 });
  });

  it("bitince kuranlar yakındaki yarım temele geçer", () => {
    const oyun = kur();
    const kuranlar = köylüler(oyun, 2, 12, 19);
    oyun.temelKoy("çadır", 0, 12, 20, kuranlar);
    oyun.temelKoy("çadır", 0, 15, 20);
    const [ilk, ikinci] = oyun.binalar.slice(-2);
    bitene(oyun, ilk!);
    expect(kuranlar.every((k) => k.görev?.tür === "kurma" && k.görev.bina === ikinci)).toBe(true);
    bitene(oyun, ikinci!);
    expect(ikinci!.tamamlandı).toBe(true);
  });

  it("temele sağ tıklanınca köylüler kurmaya gider", () => {
    const oyun = kur();
    oyun.temelKoy("çadır", 0, 12, 20);
    const temel = oyun.binalar.at(-1)!;
    expect(oyun.kurmayaGönder(köylüler(oyun, 2), temel)).toBe(2);
    expect(oyun.kurmayaGönder(köylüler(oyun, 1), oyun.binalar[0]!)).toBe(0);
  });
});

describe("Yıkım", () => {
  it("bitmiş bina yıkılınca bedeli dönmez, alan açılır, nüfus düşer", () => {
    const oyun = kur();
    oyun.temelKoy("çadır", 0, 12, 20, köylüler(oyun, 1, 12, 19));
    const çadır = oyun.binalar.at(-1)!;
    bitene(oyun, çadır);
    const odun = oyun.hazine(0).miktar("odun");
    oyun.binayıYık(çadır);
    expect(oyun.binalar).not.toContain(çadır);
    expect(oyun.hazine(0).miktar("odun")).toBe(odun);
    expect(oyun.harita.geçilebilirMi(12, 20)).toBe(true);
    expect(oyun.nüfusSınırı(0)).toBe(20);
  });

  it("yıkılan obanın bölgesi boşalır, sıradaki köylülerin bedeli döner", () => {
    const oyun = kur();
    const oba = oyun.binalar[0]!;
    oyun.üretimeEkle(oba);
    oyun.üretimeEkle(oba);
    const yiyecek = oyun.hazine(0).miktar("yiyecek");
    oyun.binayıYık(oba);
    expect(oyun.hazine(0).miktar("yiyecek")).toBe(yiyecek + 100);
    expect(oyun.bölgeSahipleri()).toEqual([null, null]);
  });
});

describe("Temellerin çakışması", () => {
  it("art arda konan temeller birbirinin içine giremez, aralarında yürüme payı kalır", () => {
    const oyun = kur();
    expect(oyun.temelKoy("çadır", 0, 12, 20)).toBe("uygun");
    expect(oyun.temelKoy("çadır", 0, 13, 21)).toBe("engel");
    expect(oyun.temelKoy("ambar", 0, 11, 19)).toBe("engel");
    // Bitişik konamaz; bir karo boşluk bırakılınca konur.
    expect(oyun.temelKoy("çadır", 0, 14, 20)).toBe("bitişik");
    expect(oyun.temelKoy("çadır", 0, 15, 20)).toBe("uygun");
    expect(oyun.temelKoy("çadır", 0, 39, 5)).toBe("engel");
  });

  // Ne kadar sık kurulursa kurulsun, her binanın çevresindeki halka yürünebilir kalır.
  it("binalar en sık dizilişte bile çevrelerinde yürünecek yol bırakır", () => {
    const oyun = kur();
    const konanlar = [];
    for (let z = 14; z <= 30; z++) {
      for (let x = 8; x <= 30; x++) {
        if (oyun.yerleşimDenetle("çadır", 0, x, z) !== "uygun") continue;
        oyun.binaKur("çadır", 0, { x: x + 1, z: z + 1 });
        konanlar.push({ x, z });
      }
    }
    expect(konanlar.length).toBeGreaterThan(5);
    const { harita } = oyun;
    for (const { x, z } of konanlar) {
      for (let dz = -1; dz <= 2; dz++) {
        for (let dx = -1; dx <= 2; dx++) {
          if (dx >= 0 && dz >= 0 && dx < 2 && dz < 2) continue;
          expect(harita.binaKimliği(x + dx, z + dz)).toBe(0);
        }
      }
    }
  });
});

describe("Ambar", () => {
  it("bitince kuranlar yakındaki kaynağı toplamaya başlar", () => {
    const oyun = kur();
    oyun.harita.kaynakYerleştir(16, 25, "ağaç");
    const kuranlar = köylüler(oyun, 1, 12, 19);
    oyun.temelKoy("ambar", 0, 13, 23, kuranlar);
    bitene(oyun, oyun.binalar.at(-1)!);
    expect(toplamaGörevi(kuranlar[0]!)?.kaynak).toEqual({ x: 16, z: 25 });
  });

  it("köylüler yükü obaya değil yakındaki ambara bırakır; temel yük kabul etmez", () => {
    const oyun = kur();
    oyun.harita.kaynakYerleştir(17, 3, "taş");
    oyun.temelKoy("ambar", 0, 15, 3);
    const ambar = oyun.binalar.at(-1)!;
    const [köylü] = köylüler(oyun, 1, 18, 5);
    oyun.toplamayaGönder([köylü!], { x: 17, z: 3 });

    // Temel bitmemişken yük uzaktaki obaya gider.
    while (toplamaGörevi(köylü!)?.aşama !== "bırakmayaGidiyor") oyun.güncelle(0.05);
    ilerlet(oyun, 1);
    expect(ambar.uzaklık(köylü!)).toBeGreaterThan(1);

    ambar.ilerleme = 1;
    const öncekiTaş = oyun.hazine(0).miktar("taş");
    oyun.toplamayaGönder([köylü!], { x: 17, z: 3 });
    ilerlet(oyun, 40);
    expect(oyun.hazine(0).miktar("taş")).toBeGreaterThan(öncekiTaş);
    // Köylü obaya (8, 15) hiç yaklaşmadan topluyor.
    expect(oyun.binalar[0]!.uzaklık(köylü!)).toBeGreaterThan(5);
  });
});

describe("Bölge sahipliği", () => {
  it("temel bölgeyi sahiplenmez; oba bitince bölge sahiplenilir", () => {
    const oyun = kur();
    expect(oyun.bölgeSahipleri()).toEqual([0, null]);
    oyun.temelKoy("oba", 0, 28, 14, köylüler(oyun, 2, 26, 12));
    expect(oyun.bölgeSahipleri()).toEqual([0, null]);
    expect(oyun.yerleşimDenetle("çadır", 0, 34, 4)).toBe("bölgeSeninDeğil");
    bitene(oyun, oyun.binalar.at(-1)!);
    expect(oyun.bölgeSahipleri()).toEqual([0, 0]);
    expect(oyun.bölgeSayısı(0)).toBe(2);
    expect(oyun.yerleşimDenetle("oba", 1, 22, 4)).toBe("obaVar");
    expect(oyun.yerleşimDenetle("çadır", 0, 34, 4)).toBe("uygun");
  });

  it("bir taraf aynı bölgeye ikinci oba temeli koyamaz", () => {
    const oyun = kur();
    expect(oyun.temelKoy("oba", 0, 28, 14)).toBe("uygun");
    expect(oyun.yerleşimDenetle("oba", 0, 22, 4)).toBe("obaTemelinVar");
    expect(oyun.yerleşimDenetle("oba", 1, 22, 4)).toBe("uygun");
  });

  it("ilk biten oba bölgedeki öbür oba temellerini iptal ettirir, bedelin kalanı döner", () => {
    const oyun = kur();
    const h1 = oyun.hazine(1);
    h1.ekle("odun", 1000);
    h1.ekle("taş", 1000);
    oyun.temelKoy("oba", 0, 28, 14, köylüler(oyun, 3, 26, 12));
    expect(oyun.temelKoy("oba", 1, 30, 22)).toBe("uygun");
    const rakipTemeli = oyun.binalar.at(-1)!;
    rakipTemeli.ilerleme = 0.25;
    const öncekiOdun = h1.miktar("odun");
    bitene(
      oyun,
      oyun.binalar.find((b) => b.tür === "oba" && b.takım === 0 && !b.tamamlandı)!,
    );
    expect(oyun.binalar).not.toContain(rakipTemeli);
    expect(h1.miktar("odun")).toBe(öncekiOdun + Math.floor(200 * 0.75));
    expect(oyun.harita.geçilebilirMi(31, 23)).toBe(true);
    expect(oyun.bölgeSahipleri()).toEqual([0, 0]);
  });

  it("yeni bölgedeki oba temeli bitince köylü üretir", () => {
    const oyun = kur();
    oyun.temelKoy("oba", 0, 28, 14, köylüler(oyun, 3, 26, 12));
    const oba = oyun.binalar.at(-1)!;
    expect(oyun.üretimeEkle(oba)).toBe("sıraDolu");
    bitene(oyun, oba);
    expect(oyun.nüfusSınırı(0)).toBe(40);
    expect(oyun.üretimeEkle(oba)).toBe("tamam");
  });
});
