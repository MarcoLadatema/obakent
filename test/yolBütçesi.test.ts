import { describe, expect, it } from "vitest";
import { Harita } from "../src/dünya/harita";
import { haritaÜret } from "../src/dünya/haritaÜreteci";
import { Oyun } from "../src/oyun/oyun";
import { yolBütçesiniYenile, yolBulEnYakına } from "../src/yolBulma/aYıldız";

describe("Çok hedefli yol bulma", () => {
  it("yol uzunluğu ile cezası toplamı en küçük hedefi seçer", () => {
    const harita = new Harita(30, 30, 0);
    const başlangıç = { x: 5, z: 5 };
    // Uzaklıklar: 15, 4 + 5 ceza = 9, 7. En küçük toplam üçüncü hedefte.
    const hedefler = [
      { karo: { x: 20, z: 5 } },
      { karo: { x: 9, z: 5 }, ceza: 5 },
      { karo: { x: 12, z: 5 } },
    ];
    const sonuç = yolBulEnYakına(harita, başlangıç, hedefler);
    expect(sonuç?.hedef).toBe(2);
    expect(sonuç!.yol.at(-1)).toEqual({ x: 12, z: 5 });
  });

  it("duvarın arkasındaki kuş uçuşu yakın hedef yerine yürüyerek yakın olanı seçer", () => {
    const harita = new Harita(30, 30, 0);
    for (let z = 0; z < 25; z++) harita.kaynakYerleştir(8, z, "ağaç");
    const sonuç = yolBulEnYakına(harita, { x: 5, z: 5 }, [
      { karo: { x: 10, z: 5 } },
      { karo: { x: 5, z: 14 } },
    ]);
    expect(sonuç?.hedef).toBe(1);
  });

  it("hiçbir hedefe yol yoksa null döner", () => {
    const harita = new Harita(10, 10, 0);
    for (let z = 0; z < 10; z++) harita.kaynakYerleştir(5, z, "ağaç");
    expect(yolBulEnYakına(harita, { x: 1, z: 1 }, [{ karo: { x: 8, z: 8 } }])).toBeNull();
  });
});

describe("Kare bütçesi", () => {
  it("çok sayıda uzak komut tek karede değil birkaç karede aranır, hepsi varır", () => {
    const harita = haritaÜret(777);
    const oyun = new Oyun(harita);
    const [p, r] = harita.başlangıçNoktaları as [
      { x: number; z: number },
      { x: number; z: number },
    ];
    oyun.binaKur("oba", 0, p);
    const köylüler = oyun.birimYöneticisi.kümeHalindeEkle("köylü", 0, p, 40);
    yolBütçesiniYenile();
    expect(oyun.yürüt(köylüler, { x: r.x - 5, z: r.z - 5 })).toBe(40);
    const ertelenen = köylüler.filter((k) => k.bekleyenVarış !== null).length;
    expect(ertelenen).toBeGreaterThan(0);
    // Ertelenenler de yürüyor sayılır, boşta görünmez.
    expect(oyun.boştakiKöylüler(0)).toHaveLength(0);
    for (let t = 0; t < 120; t += 0.05) oyun.güncelle(0.05);
    expect(köylüler.filter((k) => k.hareketEdiyorMu)).toHaveLength(0);
    expect(köylüler.every((k) => Math.hypot(k.x - r.x, k.z - r.z) < 14)).toBe(true);
  });
});
