import { describe, expect, it } from "vitest";
import { kurmaHızı } from "../src/binalar/kurma";
import { SIĞ_HIZI } from "../src/birimler/birim";
import { Geçit, KÖPRÜ_BEDELİ, KÖPRÜ_SÜRESİ } from "../src/dünya/geçit";
import { Harita } from "../src/dünya/harita";
import { haritaÜret, ulaşılabilirMi } from "../src/dünya/haritaÜreteci";
import { geçitlerUlaşılabilirMi } from "../src/dünya/nehirÜreteci";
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

  it("her haritada bir taş köprü, iki sığ geçit ve köprü yerleri vardır; hepsi ayna simetriktir", () => {
    for (const tohum of TOHUMLAR) {
      const h = haritaÜret(tohum);
      const say = (tür: string) => h.geçitler.filter((g) => g.tür === tür).length;
      expect(say("taşKöprü")).toBe(1);
      expect(say("sığ")).toBe(2);
      expect(say("köprüYeri")).toBeGreaterThanOrEqual(2);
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

describe("Nehir: yapay zekâ", () => {
  function maç(zorluk: "kolay" | "normal") {
    const { harita, köprüYeri } = nehirliHarita();
    harita.bölgeMerkezleri.push({ x: 30, z: 10 });
    for (let i = 0; i < harita.bölgeler.length; i++)
      if (harita.karaMı(i % 40, Math.floor(i / 40))) harita.bölgeler[i] = 0;
    const oyun = new Oyun(harita);
    oyun.binaKur("oba", 1, { x: 30, z: 10 });
    oyun.binaKur("çadır", 0, { x: 4, z: 30 });
    oyun.birimYöneticisi.kümeHalindeEkle("köylü", 1, { x: 30, z: 14 }, 20);
    oyun.gelişim(1).çağ = 1;
    oyun.hazine(1).iadeEt({ odun: 1000, yiyecek: 1000 });
    return { oyun, köprüYeri, zekâ: new YapayZekâ(oyun, 1, zorluk) };
  }

  it("Normal, obasına yakın köprü yerine köprü kurar ve bitirir", () => {
    const { oyun, köprüYeri, zekâ } = maç("normal");
    ilerlet(oyun, 4, zekâ);
    expect(köprüYeri.durum).toBe("kuruluyor");
    expect(köprüYeri.takım).toBe(1);
    ilerlet(oyun, 60, zekâ);
    expect(köprüYeri.durum).toBe("bitti");
  });

  it("Kolay köprü kurmaz", () => {
    const { oyun, köprüYeri, zekâ } = maç("kolay");
    ilerlet(oyun, 30, zekâ);
    expect(köprüYeri.durum).toBe("boş");
  });
});
