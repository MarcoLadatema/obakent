import { toplamaGörevi } from "../src/ekonomi/toplama";
import { describe, expect, it } from "vitest";
import { BİRİM_YARIÇAPI, type Birim } from "../src/birimler/birim";
import { Harita } from "../src/dünya/harita";
import { Oyun } from "../src/oyun/oyun";

function kur(): Oyun {
  const oyun = new Oyun(new Harita(24, 24, 0));
  oyun.binaKur("oba", 0, { x: 4, z: 4 });
  return oyun;
}

/** Oyunu ilerletir, her adımda gözlemciyi çağırır. */
function ilerlet(oyun: Oyun, süre: number, gözlemci?: () => void, adım = 0.05): void {
  for (let t = 0; t < süre; t += adım) {
    oyun.güncelle(adım);
    gözlemci?.();
  }
}

const kaynağaUzaklık = (b: Birim) =>
  Math.hypot(b.x - (toplamaGörevi(b)!.kaynak.x + 0.5), b.z - (toplamaGörevi(b)!.kaynak.z + 0.5));

describe("Toplama konumu", () => {
  it("köylü kaynağın dibindeki duruş yerine varmadan toplamaya başlamaz", () => {
    const oyun = kur();
    oyun.harita.kaynakYerleştir(15, 12, "ağaç");
    const köylü = oyun.birimYöneticisi.ekle("köylü", 0, { x: 9.5, z: 12.5 });
    oyun.toplamayaGönder([köylü], { x: 15, z: 12 });

    let enUzakToplama = 0;
    ilerlet(oyun, 12, () => {
      if (köylü.görev?.aşama !== "topluyor") return;
      enUzakToplama = Math.max(enUzakToplama, kaynağaUzaklık(köylü));
    });
    expect(köylü.taşınan?.miktar ?? 0).toBeGreaterThan(0);
    // Düz komşudan ~0,76; köşegen komşudan ~1,17. Eskiden 1,8'e kadar çıkıyordu.
    expect(enUzakToplama).toBeLessThan(1.2);
  });

  it("aynı kaynağa giden köylüler ayrı duruş yerleri alır ve birbirini itmez", () => {
    const oyun = kur();
    oyun.harita.kaynakYerleştir(15, 12, "çalı");
    const köylüler = oyun.birimYöneticisi.kümeHalindeEkle("köylü", 0, { x: 10, z: 12 }, 2);
    oyun.toplamayaGönder(köylüler, { x: 15, z: 12 });
    // İkisi aynı kaynağa gider (kalabalık değil, dağıtılmaz).
    expect(köylüler.every((k) => toplamaGörevi(k)!.kaynak.x === 15)).toBe(true);

    ilerlet(oyun, 6);
    const [a, b] = köylüler as [Birim, Birim];
    expect(a.görev!.aşama).toBe("topluyor");
    expect(b.görev!.aşama).toBe("topluyor");
    expect(`${a.görev!.yer!.karo.x},${a.görev!.yer!.karo.z}`).not.toBe(
      `${b.görev!.yer!.karo.x},${b.görev!.yer!.karo.z}`,
    );
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(BİRİM_YARIÇAPI * 2 - 0.01);
  });

  it("orman kenarında çalışan altı köylünün hepsinin duruş yeri farklıdır", () => {
    const oyun = kur();
    for (let x = 12; x <= 18; x++) oyun.harita.kaynakYerleştir(x, 16, "ağaç");
    const köylüler = oyun.birimYöneticisi.kümeHalindeEkle("köylü", 0, { x: 15, z: 11 }, 6);
    oyun.toplamayaGönder(köylüler, { x: 15, z: 16 });
    ilerlet(oyun, 8);
    const yerler = new Set(köylüler.map((k) => `${k.görev!.yer!.karo.x},${k.görev!.yer!.karo.z}`));
    expect(yerler.size).toBe(6);
    for (const k of köylüler) expect(kaynağaUzaklık(k)).toBeLessThan(1.2);
  });
});

describe("Yolda karşılaşma", () => {
  it("çalışan köylü, yanından geçen köylü yüzünden yerinden oynamaz", () => {
    const oyun = kur();
    oyun.harita.kaynakYerleştir(12, 13, "taş");
    const çalışan = oyun.birimYöneticisi.ekle("köylü", 0, { x: 11.5, z: 12.5 });
    oyun.toplamayaGönder([çalışan], { x: 12, z: 13 });
    ilerlet(oyun, 2);
    expect(çalışan.görev!.aşama).toBe("topluyor");
    const yer = { ...çalışan.görev!.yer!.nokta };

    // Yolu tam çalışanın üstünden geçen bir köylü.
    const geçen = oyun.birimYöneticisi.ekle("köylü", 0, { x: 6.5, z: 12.5 });
    oyun.yürüt([geçen], { x: 18, z: 12 });
    let enBüyükKayma = 0;
    ilerlet(oyun, 7, () => {
      enBüyükKayma = Math.max(enBüyükKayma, Math.hypot(çalışan.x - yer.x, çalışan.z - yer.z));
    });
    expect(enBüyükKayma).toBeLessThan(0.01);
    expect(çalışan.görev!.aşama).not.toBe("kaynağaGidiyor");
    expect(geçen.karo).toEqual({ x: 18, z: 12 });
  });

  it("karşıdan gelen iki köylü birbirinin içine girmeden yan yana geçer", () => {
    const oyun = kur();
    const a = oyun.birimYöneticisi.ekle("köylü", 0, { x: 8.5, z: 14.5 });
    const b = oyun.birimYöneticisi.ekle("köylü", 0, { x: 20.5, z: 14.5 });
    oyun.yürüt([a], { x: 20, z: 14 });
    oyun.yürüt([b], { x: 8, z: 14 });

    let enYakın = Infinity;
    ilerlet(oyun, 8, () => {
      enYakın = Math.min(enYakın, Math.hypot(a.x - b.x, a.z - b.z));
    });
    // Kaçınma olmadan burun buruna gelip itişiyorlardı (mesafe 0'a yaklaşıyordu).
    expect(enYakın).toBeGreaterThan(BİRİM_YARIÇAPI * 2 * 0.85);
    // a yola çıkarken b hâlâ (20,14)'te duruyordu; o yüzden a bir yanına varabilir.
    expect(Math.abs(a.karo.x - 20) + Math.abs(a.karo.z - 14)).toBeLessThanOrEqual(1);
    expect(b.karo).toEqual({ x: 8, z: 14 });
  });

  it("varış noktası, orada duran başka bir birimin karosu olarak seçilmez", () => {
    const oyun = kur();
    const duran = oyun.birimYöneticisi.ekle("köylü", 0, { x: 14.5, z: 14.5 });
    // Oyuncunun oraya bıraktığı köylü: toplanma alanına gitmez.
    duran.yerindeBekle = true;
    const gelen = oyun.birimYöneticisi.ekle("köylü", 0, { x: 9.5, z: 14.5 });
    oyun.yürüt([gelen], { x: 14, z: 14 });
    ilerlet(oyun, 5);
    expect(gelen.karo).not.toEqual({ x: 14, z: 14 });
    expect(Math.hypot(duran.x - 14.5, duran.z - 14.5)).toBeLessThan(0.05);
  });
});
