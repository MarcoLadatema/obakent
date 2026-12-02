import { describe, expect, it } from "vitest";
import { BİRİM_YARIÇAPI } from "../src/birimler/birim";
import { Harita } from "../src/dünya/harita";
import { Oyun } from "../src/oyun/oyun";

function ilerlet(oyun: Oyun, süre: number, gözlemci?: () => void, adım = 0.05): void {
  for (let t = 0; t < süre; t += adım) {
    oyun.güncelle(adım);
    gözlemci?.();
  }
}

describe("Takılma", () => {
  it("tek bir çalıya gönderilen altı köylünün hepsi kısa sürede işe başlar", () => {
    const oyun = new Oyun(new Harita(30, 30, 0));
    oyun.binaKur("oba", 0, { x: 6, z: 15 });
    oyun.harita.kaynakYerleştir(16, 15, "çalı");
    const köylüler = oyun.birimYöneticisi.kümeHalindeEkle("köylü", 0, { x: 10, z: 15 }, 6);
    oyun.toplamayaGönder(köylüler, { x: 16, z: 15 });

    const başladı = new Set<number>();
    ilerlet(oyun, 9, () => {
      for (const k of köylüler) if (k.görev?.aşama === "topluyor") başladı.add(k.kimlik);
    });
    expect(başladı.size).toBe(6);
  });

  it("yükünü bırakmaya dönen köylü çalışan arkadaşlarına takılmadan obaya varır", () => {
    const oyun = new Oyun(new Harita(30, 30, 0));
    oyun.binaKur("oba", 0, { x: 6, z: 15 });
    oyun.harita.kaynakYerleştir(16, 15, "çalı");
    oyun.harita.kaynakYerleştir(16, 16, "çalı");
    const köylüler = oyun.birimYöneticisi.kümeHalindeEkle("köylü", 0, { x: 12, z: 15 }, 6);
    oyun.toplamayaGönder(köylüler, { x: 16, z: 15 });
    const başlangıç = oyun.hazine(0).miktar("yiyecek");
    // Çalı başına 100 yiyecek; 45 saniyede birkaç tur dönülmüş olmalı.
    ilerlet(oyun, 45);
    expect(oyun.hazine(0).miktar("yiyecek") - başlangıç).toBeGreaterThanOrEqual(80);
  });

  it.each([
    ["karşı karşıya", { x: 5.5, z: 15.5 }, { x: 25, z: 15 }, { x: 25.5, z: 15.5 }, { x: 5, z: 15 }],
    ["dik açıyla", { x: 5.5, z: 15.5 }, { x: 25, z: 15 }, { x: 15.5, z: 5.5 }, { x: 15, z: 25 }],
    ["eğik açıyla", { x: 5.5, z: 12.5 }, { x: 25, z: 18 }, { x: 8.5, z: 22.5 }, { x: 24, z: 8 }],
  ])(
    "%s yürüyen iki köylü birbirinin etrafında dönmeden varır",
    (_ad, aBaş, aHedef, bBaş, bHedef) => {
      const oyun = new Oyun(new Harita(30, 30, 0));
      const a = oyun.birimYöneticisi.ekle("köylü", 0, aBaş);
      const b = oyun.birimYöneticisi.ekle("köylü", 0, bBaş);
      oyun.yürüt([a, b].slice(0, 1), aHedef);
      oyun.yürüt([b], bHedef);
      let enYakın = Infinity;
      // ~20 karo, 2,4 karo/sn: dolanmadan ~8,5 sn sürer.
      ilerlet(oyun, 11, () => (enYakın = Math.min(enYakın, Math.hypot(a.x - b.x, a.z - b.z))));
      expect(a.hareketEdiyorMu || b.hareketEdiyorMu).toBe(false);
      expect(Math.hypot(a.x - aHedef.x - 0.5, a.z - aHedef.z - 0.5)).toBeLessThan(1.6);
      expect(Math.hypot(b.x - bHedef.x - 0.5, b.z - bHedef.z - 0.5)).toBeLessThan(1.6);
      expect(enYakın).toBeGreaterThan(BİRİM_YARIÇAPI * 2 * 0.8);
    },
  );

  it("dar bir grubun içinden geçen köylü takılmadan karşıya varır", () => {
    const oyun = new Oyun(new Harita(30, 30, 0));
    // Yolun ortasında üç sıra boyunca duran köylüler.
    for (let z = 13; z <= 17; z++) oyun.birimYöneticisi.ekle("köylü", 0, { x: 15.5, z: z + 0.5 });
    const geçen = oyun.birimYöneticisi.ekle("köylü", 0, { x: 5.5, z: 15.5 });
    oyun.yürüt([geçen], { x: 25, z: 15 });
    ilerlet(oyun, 12);
    expect(geçen.karo).toEqual({ x: 25, z: 15 });
  });

  it("engelin köşesinden dönen sekiz kişilik grup köşe noktasının etrafında dönmeden varır", () => {
    const oyun = new Oyun(new Harita(40, 40, 0));
    for (let z = 10; z <= 24; z++) oyun.harita.kaynakYerleştir(20, z, "ağaç");
    const grup = oyun.birimYöneticisi.kümeHalindeEkle("köylü", 0, { x: 12, z: 18 }, 8);
    oyun.yürüt(grup, { x: 28, z: 18 });
    // Düzeltmeden önce üçü köşedeki ara noktanın çevresinde sonsuza dek dönüyordu.
    ilerlet(oyun, 14);
    expect(grup.filter((b) => b.hareketEdiyorMu)).toHaveLength(0);
  });

  it("gerçek bir haritada iki grup karşı obaya yürür ve hepsi varır", async () => {
    const { haritaÜret } = await import("../src/dünya/haritaÜreteci");
    // Bu tohumda düzeltmeden önce üç köylü 60 saniye sonra hâlâ yürüyordu.
    const harita = haritaÜret(412593);
    const oyun = new Oyun(harita);
    const [p, r] = harita.başlangıçNoktaları as [
      { x: number; z: number },
      { x: number; z: number },
    ];
    // Obalar ok atar; burada yalnızca aynı boyda engel gerekir, ok atmayan kışla kullanılır.
    oyun.binaKur("kışla", 0, p);
    oyun.binaKur("kışla", 1, r);
    const a = oyun.birimYöneticisi.kümeHalindeEkle("köylü", 0, p, 6);
    const b = oyun.birimYöneticisi.kümeHalindeEkle("köylü", 1, r, 6);
    oyun.yürüt(a, { x: r.x - 4, z: r.z - 4 });
    oyun.yürüt(b, { x: p.x + 4, z: p.z + 4 });
    // 128 × 128 haritada iki başlangıç arası yaklaşık bir dakikalık yürüyüştür.
    ilerlet(oyun, 90);
    expect([...a, ...b].filter((k) => k.hareketEdiyorMu)).toHaveLength(0);
  });
});
