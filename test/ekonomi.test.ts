import type { Birim } from "../src/birimler/birim";
import { describe, expect, it } from "vitest";
import { Harita } from "../src/dünya/harita";
import { Hazine } from "../src/ekonomi/kaynak";
import { TAŞIMA_KAPASİTESİ, toplamaGörevi } from "../src/ekonomi/toplama";
import { BAŞLANGIÇ_KAYNAKLARI, Oyun } from "../src/oyun/oyun";

/** Köylü boşta mı: işi yok ya da toplanma alanında bekliyor. */
function boştaMı(köylü: Birim): boolean {
  return köylü.görev === null || köylü.görev.tür === "bekleme";
}

/** Oyunu `süre` saniye boyunca küçük adımlarla ilerletir. */
function ilerlet(oyun: Oyun, süre: number, adım = 0.05): void {
  for (let t = 0; t < süre; t += adım) oyun.güncelle(adım);
}

/** 20×20 açık harita, ortada (10,10) bir oba. */
function kur(): Oyun {
  const oyun = new Oyun(new Harita(20, 20, 0));
  oyun.binaKur("oba", 0, { x: 10, z: 10 });
  return oyun;
}

describe("Hazine", () => {
  it("bedeli karşılayamıyorsa hiçbir şeye dokunmaz", () => {
    const h = new Hazine({ yiyecek: 40, odun: 100 });
    expect(h.harca({ yiyecek: 50, odun: 10 })).toBe(false);
    expect(h.miktar("yiyecek")).toBe(40);
    expect(h.miktar("odun")).toBe(100);
  });
});

describe("Oba", () => {
  it("kapladığı 3×3 alan yürünemez olur", () => {
    const oyun = kur();
    for (let z = 9; z <= 11; z++)
      for (let x = 9; x <= 11; x++) {
        expect(oyun.harita.geçilebilirMi(x, z)).toBe(false);
      }
    expect(oyun.harita.geçilebilirMi(8, 10)).toBe(true);
  });

  it("köylü üretir: bedel hemen düşer, köylü süre dolunca çıkar", () => {
    const oyun = kur();
    const oba = oyun.binalar[0]!;
    expect(oyun.üretimeEkle(oba)).toBe("tamam");
    expect(oyun.hazine(0).miktar("yiyecek")).toBe(BAŞLANGIÇ_KAYNAKLARI.yiyecek! - 50);
    ilerlet(oyun, 9.5);
    expect(oyun.nüfus(0)).toBe(0);
    ilerlet(oyun, 1);
    expect(oyun.nüfus(0)).toBe(1);
    const köylü = oyun.birimler[0]!;
    expect(oyun.harita.geçilebilirMi(köylü.karo.x, köylü.karo.z)).toBe(true);
  });

  it("iptal edilen üretimin bedelini geri verir", () => {
    const oyun = kur();
    const oba = oyun.binalar[0]!;
    oyun.üretimeEkle(oba);
    oyun.üretimeEkle(oba);
    oyun.üretimiİptalEt(oba, 1);
    expect(oba.kuyruk).toHaveLength(1);
    expect(oyun.hazine(0).miktar("yiyecek")).toBe(BAŞLANGIÇ_KAYNAKLARI.yiyecek! - 50);
  });

  it("sıra sınırını ve yetersiz kaynağı bildirir", () => {
    const oyun = kur();
    const oba = oyun.binalar[0]!;
    oyun.hazine(0).ekle("yiyecek", 1000);
    for (let i = 0; i < 5; i++) expect(oyun.üretimeEkle(oba)).toBe("tamam");
    expect(oyun.üretimeEkle(oba)).toBe("sıraDolu");

    const yoksul = kur();
    yoksul.hazine(0).harca({ yiyecek: BAŞLANGIÇ_KAYNAKLARI.yiyecek! });
    expect(yoksul.üretimeEkle(yoksul.binalar[0]!)).toBe("kaynakYetersiz");
  });

  it("nüfus sınırı doluyken üretim bekler", () => {
    const oyun = kur();
    const oba = oyun.binalar[0]!;
    oyun.birimYöneticisi.kümeHalindeEkle("köylü", 0, { x: 3, z: 3 }, oyun.nüfusSınırı(0));
    oyun.üretimeEkle(oba);
    ilerlet(oyun, 15);
    expect(oba.bekliyor).toBe(true);
    expect(oba.kuyruk).toHaveLength(1);
  });

  it("toplanma noktası kaynaksa yeni köylü toplamaya başlar", () => {
    const oyun = kur();
    const oba = oyun.binalar[0]!;
    oyun.harita.kaynakYerleştir(15, 10, "çalı");
    oyun.toplanmaNoktasıKoy(oba, { x: 15, z: 10 });
    oyun.üretimeEkle(oba);
    ilerlet(oyun, 10.2);
    expect(toplamaGörevi(oyun.birimler[0]!)?.cins).toBe("yiyecek");
  });
});

describe("Toplama", () => {
  it("köylü kaynağa gider, yükünü doldurur, obaya bırakır ve geri döner", () => {
    const oyun = kur();
    oyun.harita.kaynakYerleştir(16, 10, "ağaç");
    const köylü = oyun.birimYöneticisi.ekle("köylü", 0, { x: 13.5, z: 10.5 });
    const başlangıçOdunu = oyun.hazine(0).miktar("odun");

    expect(oyun.toplamayaGönder([köylü], { x: 16, z: 10 })).toBe(1);
    // Yürüme + 10 birim toplama (~18 sn) + bırakma.
    ilerlet(oyun, 25);
    expect(oyun.hazine(0).miktar("odun")).toBe(başlangıçOdunu + TAŞIMA_KAPASİTESİ);
    expect(köylü.görev).not.toBeNull();
    expect(oyun.harita.kaynakMiktarı(16, 10)).toBeLessThan(80);
  });

  it("kaynak tükenince karo açılır ve köylü yakındaki aynı türe geçer", () => {
    const oyun = kur();
    oyun.harita.kaynakYerleştir(16, 10, "çalı");
    oyun.harita.kaynakYerleştir(17, 13, "çalı");
    oyun.harita.kaynakMiktarları[oyun.harita.indeks(16, 10)] = 3;
    const köylü = oyun.birimYöneticisi.ekle("köylü", 0, { x: 14.5, z: 10.5 });
    oyun.toplamayaGönder([köylü], { x: 16, z: 10 });

    ilerlet(oyun, 12);
    expect(oyun.harita.kaynak(16, 10)).toBeNull();
    expect(oyun.harita.geçilebilirMi(16, 10)).toBe(true);
    expect(toplamaGörevi(köylü)?.kaynak).toEqual({ x: 17, z: 13 });
  });

  it("yakında kaynak kalmayınca yükünü bırakıp boşa çıkar", () => {
    const oyun = kur();
    oyun.harita.kaynakYerleştir(15, 10, "taş");
    oyun.harita.kaynakMiktarları[oyun.harita.indeks(15, 10)] = 4;
    const köylü = oyun.birimYöneticisi.ekle("köylü", 0, { x: 13.5, z: 10.5 });
    const başlangıç = oyun.hazine(0).miktar("taş");
    oyun.toplamayaGönder([köylü], { x: 15, z: 10 });

    ilerlet(oyun, 20);
    expect(oyun.hazine(0).miktar("taş")).toBe(başlangıç + 4);
    expect(boştaMı(köylü)).toBe(true);
    expect(oyun.boştakiKöylüler(0)).toContain(köylü);
  });

  it("kalabalık grubu yakındaki aynı cins kaynaklara dağıtır", () => {
    const oyun = kur();
    for (let x = 14; x <= 17; x++) oyun.harita.kaynakYerleştir(x, 3, "ağaç");
    const köylüler = oyun.birimYöneticisi.kümeHalindeEkle("köylü", 0, { x: 15, z: 6 }, 6);
    expect(oyun.toplamayaGönder(köylüler, { x: 15, z: 3 })).toBe(6);
    const hedefler = new Set(
      köylüler.map((k) => `${toplamaGörevi(k)!.kaynak.x},${toplamaGörevi(k)!.kaynak.z}`),
    );
    expect(hedefler.size).toBe(3);
  });

  it("yürü komutu süren işi bırakır", () => {
    const oyun = kur();
    oyun.harita.kaynakYerleştir(16, 10, "ağaç");
    const köylü = oyun.birimYöneticisi.ekle("köylü", 0, { x: 14.5, z: 10.5 });
    oyun.toplamayaGönder([köylü], { x: 16, z: 10 });
    oyun.yürüt([köylü], { x: 2, z: 2 });
    expect(boştaMı(köylü)).toBe(true);
  });

  it("yük taşırken yürütülen köylü, obaya gönderilince yükünü bırakıp boşa çıkar", () => {
    const oyun = kur();
    oyun.harita.kaynakYerleştir(16, 10, "çalı");
    const köylü = oyun.birimYöneticisi.ekle("köylü", 0, { x: 15.5, z: 11.5 });
    oyun.toplamayaGönder([köylü], { x: 16, z: 10 });
    ilerlet(oyun, 8);
    const taşınan = köylü.taşınan?.miktar ?? 0;
    expect(taşınan).toBeGreaterThan(0);

    oyun.yürüt([köylü], { x: 16, z: 16 });
    ilerlet(oyun, 4);
    expect(boştaMı(köylü)).toBe(true);

    const önce = oyun.hazine(0).miktar("yiyecek");
    expect(oyun.bırakmayaGönder([köylü])).toBe(1);
    ilerlet(oyun, 8);
    expect(oyun.hazine(0).miktar("yiyecek")).toBe(önce + taşınan);
    expect(köylü.taşınan).toBeNull();
    expect(boştaMı(köylü)).toBe(true);
  });
});

describe("Yük bırakma", () => {
  it("binanın çapraz köşesindeki karoda duran köylü yükünü bırakır, takılmaz", () => {
    const oyun = new Oyun(new Harita(20, 20, 0));
    oyun.gelişim(0).çağ = 1;
    oyun.binaKur("değirmen", 0, { x: 11, z: 11 });
    oyun.harita.kaynakYerleştir(4, 4, "çalı");
    const köylü = oyun.birimYöneticisi.ekle("köylü", 0, { x: 9.15, z: 9.48 });
    oyun.toplamayaGönder([köylü], { x: 4, z: 4 });
    const görev = toplamaGörevi(köylü)!;
    görev.aşama = "bırakmayaGidiyor";
    köylü.dur();
    köylü.taşınan = { cins: "yiyecek", miktar: 10 };
    const önce = oyun.hazine(0).miktar("yiyecek");
    ilerlet(oyun, 2);
    expect(oyun.hazine(0).miktar("yiyecek")).toBe(önce + 10);
  });

  it("en yakın bırakma yerine yol yoksa ulaşılabilen öbürüne götürür", () => {
    const oyun = new Oyun(new Harita(30, 30, 0));
    // Oba ağaç halkasının içinde kalır; ambar açıkta.
    oyun.binaKur("oba", 0, { x: 5, z: 15 });
    for (let i = 1; i <= 9; i++) {
      for (const [x, z] of [
        [i, 11],
        [i, 19],
        [1, i + 10],
        [9, i + 10],
      ] as const) {
        oyun.harita.kaynakYerleştir(x, z, "ağaç");
      }
    }
    oyun.binaKur("ambar", 0, { x: 24, z: 15 });
    oyun.harita.kaynakYerleştir(14, 25, "çalı");
    const köylü = oyun.birimYöneticisi.ekle("köylü", 0, { x: 12.5, z: 15.5 });
    oyun.toplamayaGönder([köylü], { x: 14, z: 25 });
    const görev = toplamaGörevi(köylü)!;
    görev.aşama = "bırakmayaGidiyor";
    köylü.dur();
    köylü.taşınan = { cins: "yiyecek", miktar: 10 };
    const önce = oyun.hazine(0).miktar("yiyecek");
    ilerlet(oyun, 10);
    expect(oyun.hazine(0).miktar("yiyecek")).toBe(önce + 10);
  });
});

describe("Ulaşılamayan kaynak", () => {
  it("ağaçlarla çevrili çalılara gönderilen köylü birkaç denemeden sonra boşa çıkar", () => {
    const oyun = new Oyun(new Harita(30, 30, 0));
    oyun.binaKur("oba", 0, { x: 4, z: 4 });
    // 7×7'lik bir ağaç halkası; içi boş, ortasında üç çalı.
    for (let i = 17; i <= 23; i++) {
      for (const [x, z] of [
        [i, 17],
        [i, 23],
        [17, i],
        [23, i],
      ] as const) {
        oyun.harita.kaynakYerleştir(x, z, "ağaç");
      }
    }
    oyun.harita.kaynakYerleştir(20, 20, "çalı");
    oyun.harita.kaynakYerleştir(19, 20, "çalı");
    oyun.harita.kaynakYerleştir(21, 20, "çalı");
    const köylü = oyun.birimYöneticisi.ekle("köylü", 0, { x: 10.5, z: 10.5 });
    oyun.toplamayaGönder([köylü], { x: 20, z: 20 });
    ilerlet(oyun, 15);
    expect(toplamaGörevi(köylü)).toBeNull();
  });
});
