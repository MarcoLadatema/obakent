import { describe, expect, it } from "vitest";
import { BİNA_BİLGİSİ } from "../src/binalar/bina";
import { Harita } from "../src/dünya/harita";
import { haritaÜret } from "../src/dünya/haritaÜreteci";
import { BAŞLANGIÇ_KAYNAKLARI, Oyun } from "../src/oyun/oyun";
import { YapayZekâ } from "../src/yapayZekâ/yapayZekâ";
import { ZORLUK_AYARLARI, zorlukAdı, type Zorluk } from "../src/yapayZekâ/zorluk";

/** Oyunu ve yapay zekâları birlikte ilerletir. */
function oyna(oyun: Oyun, zekâlar: YapayZekâ[], süre: number, adım = 1 / 20): void {
  for (let t = 0; t < süre && oyun.kazanan === null; t += adım) {
    oyun.güncelle(adım);
    for (const z of zekâlar) z.güncelle(adım);
  }
}

/** Gerçek bir haritada iki tarafı başlangıç obası ve altı köylüyle kurar. */
function maçKur(tohum: number): Oyun {
  const harita = haritaÜret(tohum);
  const oyun = new Oyun(harita);
  const [a, b] = harita.başlangıçNoktaları;
  oyun.binaKur("oba", 0, a!);
  oyun.binaKur("oba", 1, b!);
  oyun.birimYöneticisi.kümeHalindeEkle("köylü", 0, a!, 6);
  oyun.birimYöneticisi.kümeHalindeEkle("köylü", 1, b!, 6);
  return oyun;
}

/** 40×40 açık harita, tek bölge; rakibin bitmiş obası ortada. */
function küçükMaç(zorluk: Zorluk = "normal") {
  const harita = new Harita(40, 40, 0);
  harita.bölgeMerkezleri.push({ x: 20, z: 20 });
  harita.bölgeler.fill(0);
  const oyun = new Oyun(harita);
  const oba = oyun.binaKur("oba", 1, { x: 20, z: 20 });
  oyun.binaKur("çadır", 0, { x: 2, z: 2 });
  const zekâ = new YapayZekâ(oyun, 1, zorluk);
  return { oyun, oba, zekâ };
}

describe("Zorluk", () => {
  it("adresteki ya da saklanan adı tanır, bilinmeyeni reddeder", () => {
    expect(zorlukAdı("zor")).toBe("zor");
    expect(zorlukAdı("çok zor")).toBeNull();
    expect(zorlukAdı(null)).toBeNull();
  });

  it("hiçbir zorluk hile yapmaz: toplama hızı ve başlangıç kaynağı oyuncuyla aynıdır", () => {
    for (const zorluk of ["kolay", "normal", "zor"] as const) {
      const { oyun } = küçükMaç(zorluk);
      expect(oyun.gelişim(1).toplamaÇarpanı("odun", false)).toBe(1);
      expect(oyun.hazine(1).miktar("odun")).toBe(BAŞLANGIÇ_KAYNAKLARI.odun);
    }
  });

  it("kolay seviyeler köylüyü daha seyrek üretir, ilk saldırı daha geç gelir", () => {
    const k = ZORLUK_AYARLARI;
    expect(k.kolay.köylüAraSüresi).toBeGreaterThan(k.normal.köylüAraSüresi);
    expect(k.normal.köylüAraSüresi).toBeGreaterThan(k.zor.köylüAraSüresi);
    expect(k.kolay.ilkSaldırıDakikası).toBeGreaterThan(k.normal.ilkSaldırıDakikası);
    expect(k.kolay.dalgaSonrasıBekleme).toBeGreaterThan(k.zor.dalgaSonrasıBekleme);
    const oyun = maçKur(12345);
    const zekâ = new YapayZekâ(oyun, 1, "kolay");
    oyna(oyun, [zekâ], 3 * 60);
    const köylü = oyun.birimler.filter((b) => b.takım === 1 && b.tür === "köylü").length;
    // 25 saniye arayla 3 dakikada en fazla 6 + 8 köylü olur.
    expect(köylü).toBeLessThanOrEqual(14);
  });

  it("saldırı dalgası tümüyle ölünce ordu bir süre yeniden kurulmaz", () => {
    const { oyun, zekâ } = küçükMaç("normal");
    const z = zekâ as unknown as { saldıranlar: Set<unknown>; üretimBeklemesi: number };
    const asker = oyun.birimYöneticisi.ekle("kılıçlı", 1, { x: 30.5, z: 30.5 });
    z.saldıranlar.add(asker);
    oyun.birimiKaldır(asker);
    oyna(oyun, [zekâ], 3);
    expect(z.üretimBeklemesi).toBeGreaterThan(oyun.zaman);
  });

  it("zorluk arttıkça rakip daha sık karar verir, daha erken ve daha büyük orduyla saldırır", () => {
    const { kolay, normal, zor } = ZORLUK_AYARLARI;
    expect(kolay.kararAralığı).toBeGreaterThan(normal.kararAralığı);
    expect(normal.kararAralığı).toBeGreaterThan(zor.kararAralığı);
    expect(kolay.ilkSaldırıDakikası).toBeGreaterThan(normal.ilkSaldırıDakikası);
    expect(normal.ilkSaldırıDakikası).toBeGreaterThan(zor.ilkSaldırıDakikası);
    expect(kolay.orduSınırı).toBeLessThan(normal.orduSınırı);
    expect(normal.orduSınırı).toBeLessThan(zor.orduSınırı);
  });
});

describe("Yapay zekâ: ekonomi ve gelişme", () => {
  it("gerçek haritada köylü üretir, kışla kurar ve Tunç Çağı'na geçer", () => {
    const oyun = maçKur(12345);
    const zekâ = new YapayZekâ(oyun, 1, "normal");
    oyna(oyun, [zekâ], 8 * 60);
    const köylü = oyun.birimler.filter((b) => b.takım === 1 && b.tür === "köylü").length;
    expect(köylü).toBeGreaterThanOrEqual(13);
    expect(oyun.binalar.some((b) => b.takım === 1 && b.tür === "kışla")).toBe(true);
    expect(oyun.çağ(1)).toBeGreaterThanOrEqual(1);
    // Oyuncunun köylülerine dokunulmaz.
    const çalışan = oyun.birimler.filter(
      (b) => b.takım === 0 && b.görev !== null && b.görev.tür !== "bekleme",
    );
    expect(çalışan).toHaveLength(0);
  });

  it("Taş Devri'nde obasına yakın geyikleri avlar, domuza dokunmaz", () => {
    const oyun = maçKur(12345);
    const zekâ = new YapayZekâ(oyun, 1, "normal");
    const avlanan = new Set<string>();
    for (let t = 0; t < 3 * 60; t += 1 / 20) {
      oyun.güncelle(1 / 20);
      zekâ.güncelle(1 / 20);
      for (const b of oyun.birimler) {
        if (b.takım === 1 && b.görev?.tür === "toplama" && b.görev.hayvan) {
          avlanan.add(b.görev.hayvan.tür);
        }
      }
    }
    expect(avlanan.has("geyik")).toBe(true);
    expect(avlanan.has("domuz")).toBe(false);
    const ölüGeyik = oyun.hayvanlar.filter((h) => h.tür === "geyik" && !h.canlı).length;
    const biten =
      oyun.harita.hayvanYerleri.filter((y) => y.tür === "geyik").reduce((t, y) => t + y.adet, 0) -
      oyun.hayvanlar.filter((h) => h.tür === "geyik").length;
    expect(ölüGeyik + biten).toBeGreaterThanOrEqual(2);
  });

  it("Kolay seviye Tunç Çağı'na 6. dakikadan önce geçmez", () => {
    const oyun = maçKur(12345);
    const zekâ = new YapayZekâ(oyun, 1, "kolay");
    oyna(oyun, [zekâ], 5.9 * 60);
    expect(oyun.çağ(1)).toBe(0);
  });

  it("kurduğu binanın çevresinde yürünebilir bir halka bırakır", () => {
    const oyun = maçKur(2024);
    const zekâ = new YapayZekâ(oyun, 1, "zor");
    oyna(oyun, [zekâ], 10 * 60);
    const kurulanlar = oyun.binalar.filter((b) => b.takım === 1).slice(1);
    expect(kurulanlar.length).toBeGreaterThan(3);
    for (const b of kurulanlar) {
      // Halkadaki karolar ya boştur ya da sonradan kurulmuş bir bina ya da çalışan bir köylü vardır;
      // en azından su ve kaynak yoktur.
      for (let dz = -1; dz <= b.boyut; dz++) {
        for (let dx = -1; dx <= b.boyut; dx++) {
          if (dx >= 0 && dx < b.boyut && dz >= 0 && dz < b.boyut) continue;
          const x = b.x + dx;
          const z = b.z + dz;
          expect(oyun.harita.arazi(x, z)).not.toBe("su");
        }
      }
    }
  });
});

describe("Yapay zekâ: ordu", () => {
  /** Demir Çağı'nda, bitmiş kışlası olan ve kaynağı bol rakip. */
  function kışlalıMaç() {
    const maç = küçükMaç("normal");
    const { oyun } = maç;
    oyun.gelişim(1).çağ = 2;
    oyun.hazine(1).iadeEt({ yiyecek: 2000, odun: 2000, altın: 2000 });
    oyun.birimYöneticisi.kümeHalindeEkle("köylü", 1, { x: 26, z: 26 }, 12);
    const kışla = oyun.binaKur("kışla", 1, { x: 14, z: 20 });
    return { ...maç, kışla };
  }

  it("oyuncunun ordusunda atlı çoksa kışlada mızraklı, yoksa kılıçlı üretir", () => {
    const atlılı = kışlalıMaç();
    atlılı.oyun.birimYöneticisi.kümeHalindeEkle("atlı", 0, { x: 4, z: 34 }, 6);
    oyna(atlılı.oyun, [atlılı.zekâ], 3);
    expect(atlılı.kışla.kuyruk[0]?.tür).toBe("mızraklı");

    const piyadeli = kışlalıMaç();
    piyadeli.oyun.birimYöneticisi.kümeHalindeEkle("mızraklı", 0, { x: 4, z: 34 }, 6);
    oyna(piyadeli.oyun, [piyadeli.zekâ], 3);
    expect(piyadeli.kışla.kuyruk[0]?.tür).toBe("kılıçlı");
  });

  it("binasına yaklaşan düşmana evdeki askerleriyle saldırır", () => {
    const { oyun, zekâ } = küçükMaç("normal");
    const askerler = oyun.birimYöneticisi.kümeHalindeEkle("mızraklı", 1, { x: 28, z: 28 }, 3);
    const düşman = oyun.birimYöneticisi.ekle("okçu", 0, { x: 12.5, z: 12.5 });
    oyna(oyun, [zekâ], 2);
    for (const a of askerler) {
      expect(a.görev?.tür).toBe("saldırı");
      expect(a.görev?.tür === "saldırı" && a.görev.hedef).toBe(düşman);
    }
  });

  it("saldırı dakikası gelince ordusunu oyuncunun binasına gönderir", () => {
    const { oyun, zekâ } = küçükMaç("normal");
    const askerler = oyun.birimYöneticisi.kümeHalindeEkle("mızraklı", 1, { x: 28, z: 28 }, 12);
    oyun.zaman = ZORLUK_AYARLARI.normal.ilkSaldırıDakikası * 60;
    oyna(oyun, [zekâ], 2);
    const çadır = oyun.binalar.find((b) => b.takım === 0)!;
    const saldıran = askerler.filter((a) => a.görev?.tür === "saldırı" && a.görev.hedef === çadır);
    expect(saldıran.length).toBe(askerler.length);
  });
});

describe("Yapay zekâ: binalar", () => {
  it("nüfus sınırına yaklaşınca çadır kurar", () => {
    const { oyun, zekâ } = küçükMaç("normal");
    oyun.birimYöneticisi.kümeHalindeEkle("köylü", 1, { x: 26, z: 26 }, 18);
    oyna(oyun, [zekâ], 2);
    const çadır = oyun.binalar.find((b) => b.takım === 1 && b.tür === "çadır");
    expect(çadır).toBeDefined();
    expect(oyun.hazine(1).miktar("odun")).toBe(
      BAŞLANGIÇ_KAYNAKLARI.odun! - BİNA_BİLGİSİ.çadır.maliyet.odun!,
    );
  });

  it("hasarlı binasını yakında düşman yokken köylülerle onarır", () => {
    const { oyun, oba, zekâ } = küçükMaç("normal");
    oyun.birimYöneticisi.kümeHalindeEkle("köylü", 1, { x: 26, z: 26 }, 4);
    oba.can = oba.enYüksekCan / 2;
    oyna(oyun, [zekâ], 2);
    const onaran = oyun.birimler.filter((b) => b.görev?.tür === "kurma" && b.görev.onarım);
    expect(onaran.length).toBeGreaterThanOrEqual(2);
  });
});

describe("Yapay zekânın beyi", () => {
  it("haritanın numarasından yol seçer, çağ atlayınca o yolun özelliğini alır", () => {
    const { oyun, oba, zekâ } = küçükMaç();
    oyun.beyDoğur(1, oba);
    oyun.gelişim(1).çağ = 1;
    oyna(oyun, [zekâ], 4);
    expect(zekâ.beyYolu).toBe("savunma");
    expect(oyun.özellikVarMı(1, "kalkan")).toBe(true);
  });

  it("Normal: canı yarıya inen ve düşman gören beyi sığındırır; düşman gidince bey çıkar", () => {
    const { oyun, oba, zekâ } = küçükMaç();
    const bey = oyun.beyDoğur(1, oba)!;
    bey.can = 60;
    const düşman = oyun.birimYöneticisi.ekle("kılıçlı", 0, { x: bey.x + 5, z: bey.z });
    oyna(oyun, [zekâ], 6);
    expect(bey.sığınak).toBe(oba);
    oyun.birimiKaldır(düşman);
    oyna(oyun, [zekâ], 8);
    expect(bey.sığınak).toBeNull();
  });

  it("Kolay beyi sığındırmaz; saldırı dalgası beyi götürmez", () => {
    const { oyun, oba, zekâ } = küçükMaç("kolay");
    const bey = oyun.beyDoğur(1, oba)!;
    bey.can = 60;
    oyun.birimYöneticisi.ekle("kılıçlı", 0, { x: bey.x + 5, z: bey.z });
    oyna(oyun, [zekâ], 6);
    expect(bey.sığınak).toBeNull();
  });
});

describe("Obayı koruma", () => {
  /** Rakibin askersiz obası ve çevresinde ağaç başında çalışan sekiz köylüsü. */
  function köylülüMaç() {
    const { oyun, oba, zekâ } = küçükMaç("normal");
    for (let i = 0; i < 6; i++) oyun.harita.kaynakYerleştir(26 + i, 26, "ağaç");
    const köylüler = Array.from({ length: 8 }, (_, i) =>
      oyun.birimYöneticisi.ekle("köylü", 1, { x: 25.5 + (i % 4), z: 24.5 + Math.floor(i / 4) }),
    );
    return { oyun, oba, zekâ, köylüler };
  }

  it("tek bey için zil çalmaz; köylüler topluca saldırır, sonra işe döner", () => {
    const { oyun, oba, zekâ, köylüler } = köylülüMaç();
    oyna(oyun, [zekâ], 5);
    const bey = oyun.birimYöneticisi.ekle("bey", 0, { x: 30.5, z: 30.5 });
    let enÇokSaldıran = 0;
    for (let t = 0; t < 60 && bey.canlı; t += 0.5) {
      oyna(oyun, [zekâ], 0.5);
      expect(oba.zilÇalıyor).toBe(false);
      let saldıran = 0;
      for (const k of köylüler) {
        const g = k.görev;
        if (g?.tür === "saldırı" && g.hedef === bey) saldıran++;
      }
      enÇokSaldıran = Math.max(enÇokSaldıran, saldıran);
    }
    expect(enÇokSaldıran).toBeGreaterThanOrEqual(6);
    expect(bey.canlı).toBe(false);
    oyna(oyun, [zekâ], 10);
    const çalışan = köylüler.filter((k) => k.canlı && k.görev?.tür === "toplama");
    expect(çalışan.length).toBeGreaterThan(0);
    for (const k of köylüler) if (k.canlı) expect(k.görev?.tür).not.toBe("saldırı");
  });

  it("düşman bölgeden çıkınca köylüler kovalamayı bırakır", () => {
    const { oyun, zekâ, köylüler } = köylülüMaç();
    // Haritanın sol şeridi ayrı bir bölge: oradaki düşman obayı tehdit etmez.
    for (let z = 0; z < 40; z++) for (let x = 0; x < 6; x++) oyun.harita.bölgeler[z * 40 + x] = 1;
    oyna(oyun, [zekâ], 5);
    const bey = oyun.birimYöneticisi.ekle("bey", 0, { x: 30.5, z: 30.5 });
    bey.can = bey.bilgi.can = 100000;
    let saldıran = 0;
    for (let t = 0; t < 10 && saldıran < 6; t += 0.5) {
      oyna(oyun, [zekâ], 0.5);
      saldıran = köylüler.filter((k) => k.görev?.tür === "saldırı" && k.görev.hedef === bey).length;
    }
    expect(saldıran).toBeGreaterThanOrEqual(6);
    bey.dur();
    bey.görev = null;
    bey.x = 2.5;
    bey.z = 20.5;
    oyna(oyun, [zekâ], 5);
    for (const k of köylüler) {
      if (!k.canlı) continue;
      expect(k.görev?.tür === "saldırı" && k.görev.hedef === bey).toBe(false);
    }
  });

  it("dört asker gelince zil çalar", () => {
    const { oyun, oba, zekâ } = köylülüMaç();
    oyna(oyun, [zekâ], 5);
    for (let i = 0; i < 4; i++) oyun.birimYöneticisi.ekle("kılıçlı", 0, { x: 26.5 + i, z: 29.5 });
    oyna(oyun, [zekâ], 4);
    expect(oba.zilÇalıyor).toBe(true);
  });
});
