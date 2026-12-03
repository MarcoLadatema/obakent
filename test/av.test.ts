import { describe, expect, it } from "vitest";
import { HAYVAN_BİLGİSİ } from "../src/doğa/hayvan";
import { DOMUZ_KOVALAMA } from "../src/doğa/hayvanYöneticisi";
import { Harita } from "../src/dünya/harita";
import { haritaÜret } from "../src/dünya/haritaÜreteci";
import { BAŞLANGIÇ_KAYNAKLARI, Oyun } from "../src/oyun/oyun";

function ilerlet(oyun: Oyun, süre: number, adım = 0.05): void {
  for (let t = 0; t < süre; t += adım) oyun.güncelle(adım);
}

/** 40×40 açık harita, (10,10)'da bir oba. */
function kur(): Oyun {
  const oyun = new Oyun(new Harita(40, 40, 0));
  oyun.binaKur("oba", 0, { x: 10, z: 10 });
  return oyun;
}

describe("Av: harita", () => {
  it("hayvanları ayna simetrili ve tohuma bağlı yerleştirir", () => {
    const harita = haritaÜret(4242);
    const yerler = harita.hayvanYerleri;
    expect(yerler.filter((y) => y.tür === "geyik").length).toBeGreaterThanOrEqual(8);
    expect(yerler.filter((y) => y.tür === "domuz").length).toBeGreaterThanOrEqual(6);
    for (let i = 0; i < yerler.length; i += 2) {
      const a = yerler[i]!;
      const b = yerler[i + 1]!;
      expect(b.x).toBe(harita.genişlik - 1 - a.x);
      expect(b.z).toBe(harita.derinlik - 1 - a.z);
      expect(b.adet).toBe(a.adet);
      expect(harita.geçilebilirMi(a.x, a.z)).toBe(true);
      expect(harita.geçilebilirMi(b.x, b.z)).toBe(true);
    }
    expect(haritaÜret(4242).hayvanYerleri).toEqual(yerler);
  });

  it("uzak yer kalmayan küçük haritada da üretim biter", () => {
    const harita = haritaÜret(1, { genişlik: 32, derinlik: 32 });
    expect(harita.genişlik).toBe(32);
  });

  it("her başlangıcın yakınında bir geyik sürüsü vardır", () => {
    for (const tohum of [1, 77, 12345]) {
      const harita = haritaÜret(tohum);
      for (const b of harita.başlangıçNoktaları) {
        const yakın = harita.hayvanYerleri.some(
          (y) => y.tür === "geyik" && Math.hypot(y.x - b.x, y.z - b.z) <= 15,
        );
        expect(yakın).toBe(true);
      }
    }
  });

  it("oyun kurulunca hayvanlar haritadaki yerlerinde doğar", () => {
    const oyun = new Oyun(haritaÜret(4242));
    const toplam = oyun.harita.hayvanYerleri.reduce((t, y) => t + y.adet, 0);
    expect(oyun.hayvanlar.length).toBe(toplam);
  });
});

describe("Av: geyik", () => {
  it("köylü geyiği avlar, leşten toplar ve yiyeceği obaya götürür", () => {
    const oyun = kur();
    const [geyik] = oyun.hayvanYöneticisi.sürüEkle("geyik", { x: 18, z: 10 }, 1);
    const [köylü] = oyun.birimYöneticisi.kümeHalindeEkle("köylü", 0, { x: 13, z: 10 }, 1);
    expect(oyun.avlanmayaGönder([köylü!], geyik!)).toBe(1);
    ilerlet(oyun, 60);
    expect(geyik!.canlı).toBe(false);
    expect(oyun.hazine(0).miktar("yiyecek")).toBeGreaterThanOrEqual(
      BAŞLANGIÇ_KAYNAKLARI.yiyecek! + 20,
    );
  });

  it("vurulan geyik sürüsüyle birlikte avcıdan uzağa kaçar", () => {
    const oyun = kur();
    const sürü = oyun.hayvanYöneticisi.sürüEkle("geyik", { x: 25, z: 25 }, 4);
    const [köylü] = oyun.birimYöneticisi.kümeHalindeEkle("köylü", 0, { x: 22, z: 25 }, 1);
    const önce = sürü.map((h) => Math.hypot(h.x - köylü!.x, h.z - köylü!.z));
    oyun.hayvanıVur(sürü[0]!, köylü!, 1);
    for (const h of sürü) expect(h.durum).toBe("kaçıyor");
    ilerlet(oyun, 3);
    sürü.forEach((h, i) => {
      expect(Math.hypot(h.x - köylü!.x, h.z - köylü!.z)).toBeGreaterThan(önce[i]! + 2);
    });
  });

  it("leş tükenince köylü aynı sürüden sıradaki geyiğe geçer, leş kaybolur", () => {
    const oyun = kur();
    const sürü = oyun.hayvanYöneticisi.sürüEkle("geyik", { x: 16, z: 10 }, 2);
    const köylüler = oyun.birimYöneticisi.kümeHalindeEkle("köylü", 0, { x: 13, z: 12 }, 4);
    oyun.avlanmayaGönder(köylüler, sürü[0]!);
    ilerlet(oyun, 90);
    expect(sürü[0]!.kaldırıldı).toBe(true);
    expect(oyun.hayvanlar).not.toContain(sürü[0]);
    expect(sürü[1]!.canlı).toBe(false);
    expect(oyun.hazine(0).miktar("yiyecek")).toBeGreaterThanOrEqual(
      BAŞLANGIÇ_KAYNAKLARI.yiyecek! + HAYVAN_BİLGİSİ.geyik.yiyecek,
    );
  });
});

describe("Av: domuz", () => {
  it("vurulan domuz avcıya saldırır; tek köylü yenilir", () => {
    const oyun = kur();
    const [domuz] = oyun.hayvanYöneticisi.sürüEkle("domuz", { x: 20, z: 20 }, 1);
    const [köylü] = oyun.birimYöneticisi.kümeHalindeEkle("köylü", 0, { x: 16, z: 20 }, 1);
    oyun.avlanmayaGönder([köylü!], domuz!);
    ilerlet(oyun, 3);
    expect(domuz!.durum).toBe("saldırıyor");
    ilerlet(oyun, 30);
    expect(köylü!.canlı).toBe(false);
    expect(domuz!.canlı).toBe(true);
  });

  it("dört köylü domuzu yener ve leşten toplar", () => {
    const oyun = kur();
    const [domuz] = oyun.hayvanYöneticisi.sürüEkle("domuz", { x: 18, z: 14 }, 1);
    const köylüler = oyun.birimYöneticisi.kümeHalindeEkle("köylü", 0, { x: 14, z: 14 }, 4);
    oyun.avlanmayaGönder(köylüler, domuz!);
    ilerlet(oyun, 20);
    expect(domuz!.canlı).toBe(false);
    expect(köylüler.filter((k) => k.canlı).length).toBeGreaterThanOrEqual(3);
    ilerlet(oyun, 40);
    expect(oyun.hazine(0).miktar("yiyecek")).toBeGreaterThan(BAŞLANGIÇ_KAYNAKLARI.yiyecek! + 50);
  });

  it("kaçan köylüyü yuvasından uzağa kovalamaz", () => {
    const oyun = kur();
    const [domuz] = oyun.hayvanYöneticisi.sürüEkle("domuz", { x: 30, z: 30 }, 1);
    const [köylü] = oyun.birimYöneticisi.kümeHalindeEkle("köylü", 0, { x: 27, z: 30 }, 1);
    oyun.hayvanıVur(domuz!, köylü!, 3);
    oyun.yürüt([köylü!], { x: 2, z: 30 });
    ilerlet(oyun, 20);
    expect(domuz!.durum).toBe("otluyor");
    expect(Math.hypot(domuz!.x - 30.5, domuz!.z - 30.5)).toBeLessThanOrEqual(DOMUZ_KOVALAMA + 1);
    expect(köylü!.canlı).toBe(true);
  });
});
