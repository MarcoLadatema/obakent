import { describe, expect, it } from "vitest";
import { kurmaHızı } from "../src/binalar/kurma";
import { SIĞ_HIZI } from "../src/birimler/birim";
import { Geçit, KÖPRÜ_BEDELİ, KÖPRÜ_CANI, KÖPRÜ_SÜRESİ } from "../src/dünya/geçit";
import { Harita } from "../src/dünya/harita";
import { haritaÜret, ulaşılabilirMi } from "../src/dünya/haritaÜreteci";
import { geçitlerUlaşılabilirMi } from "../src/dünya/nehirÜreteci";
import { saldırıyaBaşlat } from "../src/savaş/savaş";
import { BAŞLANGIÇ_KAYNAKLARI, Oyun } from "../src/oyun/oyun";
import { YapayZekâ } from "../src/yapayZekâ/yapayZekâ";

function ilerlet(oyun: Oyun, süre: number, zekâ?: YapayZekâ, adım = 0.05): void {
  for (let t = 0; t < süre; t += adım) {
    oyun.güncelle(adım);
    zekâ?.güncelle(adım);
  }
}

/**
 * 40×40 harita; x = 18–20 arasında yukarıdan aşağı bir nehir. Uzakta (z = 34–35)
 * bir taş köprü, yakında (z = 8–9) bir köprü yeri ve ortada (z = 20–22) bir sığ geçit.
 */
function nehirliHarita(sığ = false): { harita: Harita; köprüYeri: Geçit } {
  const harita = new Harita(40, 40, 0);
  for (let z = 0; z < 40; z++) {
    for (let x = 0; x < 40; x++) {
      const i = harita.indeks(x, z);
      if (x >= 18 && x <= 20) harita.araziler[i] = "su";
      harita.yakalar[i] = x > 19 ? 1 : 0;
    }
  }
  const taşKöprü = new Geçit(1, "taşKöprü", 18, 34, 20, 35, "x");
  const köprüYeri = new Geçit(2, "köprüYeri", 18, 8, 20, 9, "x");
  harita.geçitler.push(taşKöprü, köprüYeri);
  harita.köprüyüAç(taşKöprü);
  if (sığ) {
    const geçit = new Geçit(3, "sığ", 18, 20, 20, 22, "x");
    harita.geçitler.push(geçit);
    for (let z = 20; z <= 22; z++)
      for (let x = 18; x <= 20; x++) harita.araziler[harita.indeks(x, z)] = "sığ";
  }
  return { harita, köprüYeri };
}

describe("Nehir: harita", () => {
  const TOHUMLAR = [1, 77, 4242, 12345, 99991];

  it("her haritada bir taş köprü, iki sığ geçit ve dört köprü yeri vardır; hepsi ayna simetriktir", () => {
    for (const tohum of TOHUMLAR) {
      const h = haritaÜret(tohum);
      const say = (tür: string) => h.geçitler.filter((g) => g.tür === tür).length;
      expect(say("taşKöprü")).toBe(1);
      expect(say("sığ")).toBe(2);
      expect(say("köprüYeri")).toBe(4);
      for (const g of h.geçitler) {
        // Her geçidin aynadaki eşi de bir geçittir (taş köprü kendi eşidir).
        const eş = h.geçitler.find(
          (e) =>
            e.tür === g.tür &&
            e.x0 === h.genişlik - 1 - g.x1 &&
            e.z0 === h.derinlik - 1 - g.z1 &&
            e.x1 === h.genişlik - 1 - g.x0 &&
            e.z1 === h.derinlik - 1 - g.z0,
        );
        expect(eş).toBeDefined();
      }
    }
  });

  it("nehir iki başlangıcı ayırır: geçitler kapanınca birinden öbürüne yürünemez", () => {
    for (const tohum of TOHUMLAR) {
      const h = haritaÜret(tohum);
      const [a, b] = h.başlangıçNoktaları;
      expect(h.yakalar[h.indeks(a!.x, a!.z)]).not.toBe(h.yakalar[h.indeks(b!.x, b!.z)]);
      expect(ulaşılabilirMi(h, a!, b!)).toBe(true);
      h.köprülü.fill(0);
      for (let i = 0; i < h.araziler.length; i++) if (h.araziler[i] === "sığ") h.araziler[i] = "su";
      expect(ulaşılabilirMi(h, a!, b!)).toBe(false);
    }
  });

  it("sığ geçitler uzak bir dolambaçtır: başlangıçlara taş köprüden ve köprü yerlerinden uzaktır", () => {
    for (const tohum of TOHUMLAR) {
      const h = haritaÜret(tohum);
      for (const s of h.başlangıçNoktaları) {
        const uzaklık = (g: Geçit) => Math.hypot(g.merkez.x - s.x, g.merkez.z - s.z);
        const enYakın = (tür: string) =>
          Math.min(...h.geçitler.filter((g) => g.tür === tür).map(uzaklık));
        expect(enYakın("sığ")).toBeGreaterThan(enYakın("taşKöprü") + 15);
        expect(enYakın("sığ")).toBeGreaterThan(enYakın("köprüYeri") + 15);
      }
    }
  });

  it("bütün geçitlerin iki ucuna iki başlangıçtan da varılır", () => {
    for (const tohum of TOHUMLAR) {
      const h = haritaÜret(tohum);
      for (const s of h.başlangıçNoktaları) expect(geçitlerUlaşılabilirMi(h, s)).toBe(true);
    }
  });

  it("köprü ve sığ geçitte bina kurulmaz, bölge yoktur", () => {
    const { harita } = nehirliHarita(true);
    harita.bölgeMerkezleri.push({ x: 10, z: 20 });
    for (let i = 0; i < harita.bölgeler.length; i++)
      if (harita.karaMı(i % 40, Math.floor(i / 40))) harita.bölgeler[i] = 0;
    const oyun = new Oyun(harita);
    oyun.binaKur("oba", 0, { x: 8, z: 20 });
    expect(harita.bölge(19, 21)).toBeNull();
    expect(harita.bölge(19, 34)).toBeNull();
    expect(oyun.yerleşimDenetle("gözcüKulesi", 0, 19, 21)).toBe("engel");
    expect(oyun.yerleşimDenetle("gözcüKulesi", 0, 19, 34)).toBe("engel");
  });
});

describe("Nehir: geçitler", () => {
  it("taş köprüden yürünür, köprünün üstü tabliye yüksekliğindedir", () => {
    const { harita } = nehirliHarita();
    expect(harita.geçilebilirMi(19, 34)).toBe(true);
    expect(harita.geçilebilirMi(19, 8)).toBe(false);
    expect(harita.zeminYüksekliği(19.5, 34.5)).toBeGreaterThan(0);
    const oyun = new Oyun(harita);
    const [b] = oyun.birimYöneticisi.kümeHalindeEkle("mızraklı", 0, { x: 15, z: 34 }, 1);
    oyun.yürüt([b!], { x: 24, z: 34 });
    ilerlet(oyun, 10);
    expect(b!.karo).toEqual({ x: 24, z: 34 });
  });

  it("sığ geçitte birimler yavaş yürür", () => {
    const süre = (sığ: boolean) => {
      const harita = new Harita(30, 5, 0);
      if (sığ) for (let x = 5; x < 25; x++) harita.araziler[harita.indeks(x, 2)] = "sığ";
      const oyun = new Oyun(harita);
      const b = oyun.birimYöneticisi.ekle("mızraklı", 0, { x: 5.5, z: 2.5 });
      oyun.yürüt([b], { x: 24, z: 2 });
      let t = 0;
      while (b.hareketEdiyorMu && t < 60) {
        oyun.güncelle(0.05);
        t += 0.05;
      }
      return t;
    };
    const kuru = süre(false);
    expect(süre(true)).toBeCloseTo(kuru / SIĞ_HIZI, 0);
  });
});

describe("Nehir: köprü kurma", () => {
  function kur() {
    const { harita, köprüYeri } = nehirliHarita();
    const oyun = new Oyun(harita);
    const köylüler = oyun.birimYöneticisi.kümeHalindeEkle("köylü", 0, { x: 14, z: 8 }, 2);
    return { oyun, harita, köprüYeri, köylüler };
  }

  it("köylüler köprüyü kurar; bedel ödenir ve biten köprüden geçilir", () => {
    const { oyun, harita, köprüYeri, köylüler } = kur();
    expect(oyun.köprüKur(köylüler, köprüYeri, 0)).toBe("tamam");
    expect(oyun.hazine(0).miktar("odun")).toBe(BAŞLANGIÇ_KAYNAKLARI.odun! - KÖPRÜ_BEDELİ);
    expect(köprüYeri.durum).toBe("kuruluyor");
    ilerlet(oyun, 6);
    expect(köylüler.every((k) => k.görev?.tür === "köprü" && k.görev.aşama === "kuruyor")).toBe(
      true,
    );
    // İki köylüyle süre kurmaHızı(2) oranında kısalır.
    ilerlet(oyun, KÖPRÜ_SÜRESİ / kurmaHızı(2));
    expect(köprüYeri.durum).toBe("bitti");
    expect(harita.geçilebilirMi(19, 8)).toBe(true);
    expect(köylüler.every((k) => k.görev === null || k.görev.tür === "bekleme")).toBe(true);

    // Artık yakın köprüden karşıya geçilir: uzak taş köprüye dolanılmaz.
    const [asker] = oyun.birimYöneticisi.kümeHalindeEkle("mızraklı", 0, { x: 14, z: 12 }, 1);
    oyun.yürüt([asker!], { x: 25, z: 8 });
    ilerlet(oyun, 8);
    expect(asker!.karo).toEqual({ x: 25, z: 8 });
  });

  it("rakibin başlattığı köprüye katılınmaz; odun yetmezse köprü başlamaz", () => {
    const { oyun, köprüYeri, köylüler } = kur();
    const rakip = oyun.birimYöneticisi.kümeHalindeEkle("köylü", 1, { x: 25, z: 8 }, 1);
    expect(oyun.köprüKur(rakip, köprüYeri, 1)).toBe("tamam");
    expect(oyun.köprüKur(köylüler, köprüYeri, 0)).toBe("başkasının");
    expect(köylüler.every((k) => k.görev === null)).toBe(true);

    const ikinci = kur();
    ikinci.oyun.hazine(0).harca({ odun: BAŞLANGIÇ_KAYNAKLARI.odun! - 100 });
    expect(ikinci.oyun.köprüKur(ikinci.köylüler, ikinci.köprüYeri, 0)).toBe("kaynakYetersiz");
    expect(ikinci.köprüYeri.durum).toBe("boş");
  });
});

describe("Nehir: köprü yıkma", () => {
  /** Köprü yerine rakibin (1) kurduğu bitmiş bir ahşap köprü. */
  function rakipKöprüsü() {
    const { harita, köprüYeri } = nehirliHarita();
    const oyun = new Oyun(harita);
    köprüYeri.durum = "bitti";
    köprüYeri.ilerleme = 1;
    köprüYeri.takım = 1;
    harita.köprüyüAç(köprüYeri);
    return { oyun, harita, köprüYeri };
  }

  it("askerler rakibin köprüsünü yıkar; köprü yeri boşalır ve üstündeki birim kıyıya çıkar", () => {
    const { oyun, harita, köprüYeri } = rakipKöprüsü();
    const askerler = oyun.birimYöneticisi.kümeHalindeEkle("kılıçlı", 0, { x: 14, z: 8 }, 4);
    const [yolcu] = oyun.birimYöneticisi.kümeHalindeEkle("köylü", 0, { x: 19, z: 9 }, 1);
    expect(oyun.saldırtGönder(askerler, köprüYeri)).toBe(4);
    ilerlet(oyun, 2);
    expect(köprüYeri.can).toBeLessThan(KÖPRÜ_CANI);
    ilerlet(oyun, 120);
    expect(köprüYeri.durum).toBe("boş");
    expect(köprüYeri.takım).toBeNull();
    expect(köprüYeri.can).toBe(KÖPRÜ_CANI);
    expect(harita.geçilebilirMi(19, 8)).toBe(false);
    expect(harita.geçilebilirMi(yolcu!.karo.x, yolcu!.karo.z)).toBe(true);
    expect(askerler.every((a) => a.görev?.tür !== "saldırı")).toBe(true);
    // Çöken köprü yeniden kurulabilir.
    const köylüler = oyun.birimYöneticisi.kümeHalindeEkle("köylü", 0, { x: 14, z: 8 }, 1);
    expect(oyun.köprüKur(köylüler, köprüYeri, 0)).toBe("tamam");
  });

  it("köprüye çapraz yaklaşan yakın dövüş askeri de köprüye vurur", () => {
    const { oyun, köprüYeri } = rakipKöprüsü();
    const asker = oyun.birimYöneticisi.ekle("kılıçlı", 0, { x: 15.5, z: 5.5 });
    expect(oyun.saldırtGönder([asker], köprüYeri)).toBe(1);
    ilerlet(oyun, 30);
    expect(köprüYeri.can).toBeLessThan(KÖPRÜ_CANI);
  });

  it("köylü köprüye saldırmaz; kendi köprüsüne ve taş köprüye saldırılmaz", () => {
    const { oyun, harita, köprüYeri } = rakipKöprüsü();
    const [köylü] = oyun.birimYöneticisi.kümeHalindeEkle("köylü", 0, { x: 14, z: 8 }, 1);
    const [kendi] = oyun.birimYöneticisi.kümeHalindeEkle("kılıçlı", 1, { x: 25, z: 8 }, 1);
    const [asker] = oyun.birimYöneticisi.kümeHalindeEkle("kılıçlı", 0, { x: 14, z: 30 }, 1);
    expect(saldırıyaBaşlat(köylü!, köprüYeri)).toBe(false);
    expect(saldırıyaBaşlat(kendi!, köprüYeri)).toBe(false);
    const taşKöprü = harita.geçitler.find((g) => g.tür === "taşKöprü")!;
    expect(saldırıyaBaşlat(asker!, taşKöprü)).toBe(false);
  });

  it("yolu köprüden geçen birim köprü çökünce yeni yol bulur", () => {
    const { oyun, köprüYeri } = rakipKöprüsü();
    const [yolcu] = oyun.birimYöneticisi.kümeHalindeEkle("mızraklı", 1, { x: 26, z: 8 }, 1);
    oyun.yürüt([yolcu!], { x: 12, z: 8 });
    ilerlet(oyun, 0.5);
    oyun.köprüyüYık(köprüYeri);
    ilerlet(oyun, 60);
    // Taş köprüden dolanarak yine varır.
    expect(yolcu!.karo).toEqual({ x: 12, z: 8 });
  });
});

describe("Nehir: yapay zekâ", () => {
  /**
   * Rakip (1) obası nehrin sağında, köprü yerinin karşısında. Oyuncunun binası
   * `oyuncu` noktasında: köprü yerinin karşısındaysa köprü saldırı yolunu
   * belirgin kısaltır, taş köprünün yanındaysa kısaltmaz.
   */
  function maç(
    zorluk: "kolay" | "normal" | "zor",
    oyuncu: { x: number; z: number } = { x: 4, z: 8 },
  ) {
    const { harita, köprüYeri } = nehirliHarita();
    // Köylüler boş kalıp hep bina kurmasın diye rakibin yakasında kaynak.
    for (let z = 20; z < 26; z++) {
      for (let x = 34; x < 38; x++) harita.kaynakYerleştir(x, z, "ağaç");
      harita.kaynakYerleştir(24, z, "çalı");
    }
    harita.bölgeMerkezleri.push({ x: 30, z: 10 });
    for (let i = 0; i < harita.bölgeler.length; i++)
      if (harita.karaMı(i % 40, Math.floor(i / 40))) harita.bölgeler[i] = 0;
    const oyun = new Oyun(harita);
    oyun.binaKur("oba", 1, { x: 30, z: 10 });
    oyun.binaKur("oba", 0, oyuncu);
    oyun.birimYöneticisi.kümeHalindeEkle("köylü", 1, { x: 30, z: 14 }, 20);
    oyun.gelişim(1).çağ = 1;
    oyun.hazine(1).iadeEt({ odun: 1000, yiyecek: 1000 });
    return { oyun, harita, köprüYeri, zekâ: new YapayZekâ(oyun, 1, zorluk) };
  }

  it("Normal, saldırı yolunu belirgin kısaltan köprüyü kurar ve bitirir", () => {
    const { oyun, köprüYeri, zekâ } = maç("normal");
    ilerlet(oyun, 8, zekâ);
    expect(köprüYeri.durum).toBe("kuruluyor");
    expect(köprüYeri.takım).toBe(1);
    ilerlet(oyun, 60, zekâ);
    expect(köprüYeri.durum).toBe("bitti");
  });

  it("Normal, yolu az kısaltan köprüyü kurmaz", () => {
    const { oyun, köprüYeri, zekâ } = maç("normal", { x: 4, z: 30 });
    ilerlet(oyun, 30, zekâ);
    expect(köprüYeri.durum).toBe("boş");
  });

  it("Kolay köprü kurmaz", () => {
    const { oyun, köprüYeri, zekâ } = maç("kolay");
    ilerlet(oyun, 30, zekâ);
    expect(köprüYeri.durum).toBe("boş");
  });

  it("Normal, oyuncunun üssüne açılan köprüsünü askerleriyle yıkar", () => {
    const { oyun, harita, köprüYeri, zekâ } = maç("normal");
    oyun.hazine(1).harca({ odun: oyun.hazine(1).miktar("odun") });
    köprüYeri.durum = "bitti";
    köprüYeri.ilerleme = 1;
    köprüYeri.takım = 0;
    harita.köprüyüAç(köprüYeri);
    oyun.birimYöneticisi.kümeHalindeEkle("kılıçlı", 1, { x: 27, z: 14 }, 4);
    ilerlet(oyun, 90, zekâ);
    expect(köprüYeri.durum).toBe("boş");
  });

  it("Zor, oyuncu taş köprüyü kuleyle tutunca yan köprüyü kurar ve dalgayı oradan geçirir", () => {
    // Oyuncunun obası taş köprünün karşısında: köprü yerinden giden yol ortadakinden uzundur.
    const { oyun, harita, köprüYeri, zekâ } = maç("zor", { x: 4, z: 36 });
    ilerlet(oyun, 10, zekâ);
    // Kule yokken köprü yolu kısaltmaz: kurulmaz.
    expect(köprüYeri.durum).toBe("boş");
    oyun.binaKur("gözcüKulesi", 0, { x: 14, z: 36 });
    ilerlet(oyun, 6, zekâ);
    expect(köprüYeri.durum).toBe("kuruluyor");
    ilerlet(oyun, 60, zekâ);
    expect(köprüYeri.durum).toBe("bitti");

    // Saldırı dalgası önce yan köprünün karşı ucuna yürür.
    const ordu = oyun.birimYöneticisi.kümeHalindeEkle("kılıçlı", 1, { x: 27, z: 20 }, 4);
    const saldıranlar = zekâ["saldıranlar"];
    for (const a of ordu) saldıranlar.add(a);
    ilerlet(oyun, 3, zekâ);
    for (const a of ordu) {
      const varış = a.varışNoktası;
      expect(varış).not.toBeNull();
      expect(varış!.x).toBeLessThan(20);
      expect(Math.abs(varış!.z - 9)).toBeLessThan(3);
    }
    expect(harita.geçilebilirMi(19, 8)).toBe(true);
  });
});
