import { describe, expect, it } from "vitest";
import type { BirimTürü, Takım } from "../src/birimler/birim";
import { Harita } from "../src/dünya/harita";
import { haritaÜret } from "../src/dünya/haritaÜreteci";
import {
  ELE_GEÇİRME_SÜRESİ,
  GELİR_ARALIĞI,
  HEDİYE_ARALIĞI,
  KÖY_BOYUTU,
  KÖY_DİRENİŞİ,
  KÖY_KİMLİK_TABANI,
  KÖY_NÜFUSU,
  TESLİM_SÜRESİ,
} from "../src/köyler/köy";
import { köyeHasar } from "../src/köyler/köyYönetimi";
import { Oyun } from "../src/oyun/oyun";
import { saldırıyaBaşlat } from "../src/savaş/savaş";
import { YapayZekâ } from "../src/yapayZekâ/yapayZekâ";
import type { Zorluk } from "../src/yapayZekâ/zorluk";

function ilerlet(oyun: Oyun, süre: number, adım = 0.05): void {
  for (let t = 0; t < süre; t += adım) oyun.güncelle(adım);
}

/** 60×40 düz harita, (28, 18)'de tek köy; iki tarafın birer çadırı köşelerde. */
function köylüOyun(): Oyun {
  const harita = new Harita(60, 40, 0);
  harita.köyYerleri.push({ x: 28, z: 18 });
  const oyun = new Oyun(harita);
  oyun.binaKur("çadır", 0, { x: 2, z: 2 });
  oyun.binaKur("çadır", 1, { x: 57, z: 37 });
  return oyun;
}

function birim(oyun: Oyun, tür: BirimTürü, takım: Takım, x: number, z: number) {
  return oyun.birimYöneticisi.ekle(tür, takım, { x: x + 0.5, z: z + 0.5 });
}

describe("Tarafsız köyler: harita", () => {
  it("her haritada ayna simetrik dört köy vardır, yakaları dengelidir ve ızgarayı kapatırlar", () => {
    for (const tohum of [1, 77, 4242, 12345, 99991]) {
      const h = haritaÜret(tohum);
      expect(h.köyYerleri.length).toBe(4);
      for (const k of h.köyYerleri) {
        const eş = h.köyYerleri.find(
          (e) => e.x === h.genişlik - KÖY_BOYUTU - k.x && e.z === h.derinlik - KÖY_BOYUTU - k.z,
        );
        expect(eş).toBeDefined();
        for (let z = k.z; z < k.z + KÖY_BOYUTU; z++) {
          for (let x = k.x; x < k.x + KÖY_BOYUTU; x++) {
            expect(h.karaMı(x, z)).toBe(true);
            expect(h.kaynak(x, z)).toBeNull();
          }
        }
      }
      // Her yakada iki köy.
      const [a] = h.başlangıçNoktaları;
      const yakaA = h.yakalar[h.indeks(a!.x, a!.z)];
      const aYakasında = h.köyYerleri.filter((k) => h.yakalar[h.indeks(k.x, k.z)] === yakaA);
      expect(aYakasında.length).toBe(2);

      const oyun = new Oyun(h);
      expect(oyun.köyler.length).toBe(4);
      const ilk = oyun.köyler[0]!;
      expect(h.binaKimliği(ilk.x + 1, ilk.z + 1)).toBe(KÖY_KİMLİK_TABANI);
      expect(h.geçilebilirMi(ilk.x, ilk.z)).toBe(false);
      expect(oyun.köyBul(KÖY_KİMLİK_TABANI + 3)).toBe(oyun.köyler[3]);
    }
  });

  it("aynı tohum aynı köyleri verir", () => {
    expect(haritaÜret(31).köyYerleri).toEqual(haritaÜret(31).köyYerleri);
  });
});

describe("Tarafsız köyler: hediye", () => {
  it("elçi her hediyede bedeli öder; on hediyede köy katılır", () => {
    const oyun = köylüOyun();
    const köy = oyun.köyler[0]!;
    const hazine = oyun.hazine(0);
    hazine.iadeEt({ yiyecek: 1000, altın: 1000 });
    const önce = hazine.miktar("altın");
    const elçi = birim(oyun, "köylü", 0, 24, 19);
    expect(oyun.elçiGönder([elçi], köy)).toBe(1);
    // Varış birkaç saniye, ilk hediye varıştan bir aralık sonra.
    ilerlet(oyun, 5 + HEDİYE_ARALIĞI);
    expect(elçi.görev?.tür).toBe("elçi");
    expect(köy.bağlılık[0]).toBeCloseTo(0.1);
    expect(hazine.miktar("altın")).toBe(önce - 20);

    ilerlet(oyun, HEDİYE_ARALIĞI * 9 + 1);
    expect(köy.sahip).toBe(0);
    expect(köy.bağlılık[0]).toBe(0);
    expect(elçi.görev).toBeNull();
    expect(hazine.miktar("altın")).toBe(önce - 200);
  });

  it("hazine yetmezse elçi bekler ve hediye vermez", () => {
    const oyun = köylüOyun();
    const köy = oyun.köyler[0]!;
    oyun.hazine(0).harca({ yiyecek: oyun.hazine(0).miktar("yiyecek") });
    const elçi = birim(oyun, "köylü", 0, 24, 19);
    oyun.elçiGönder([elçi], köy);
    ilerlet(oyun, 6 + HEDİYE_ARALIĞI);
    expect(köy.bağlılık[0]).toBe(0);
    expect(elçi.görev?.tür === "elçi" && elçi.görev.kaynakYok).toBe(true);
  });

  it("emri yinelemek hediyeyi hızlandırmaz", () => {
    const oyun = köylüOyun();
    const köy = oyun.köyler[0]!;
    oyun.hazine(0).iadeEt({ yiyecek: 1000, altın: 1000 });
    const elçi = birim(oyun, "köylü", 0, 24, 19);
    for (let i = 0; i < 40; i++) {
      oyun.elçiGönder([elçi], köy);
      ilerlet(oyun, 0.5);
    }
    // 20 saniyede en çok iki hediye; köy katılmış olamaz.
    expect(köy.sahip).toBeNull();
    expect(köy.bağlılık[0]).toBeLessThanOrEqual(0.2 + 1e-9);
  });

  it("asker elçi olamaz; sahibi olan köye elçi gitmez", () => {
    const oyun = köylüOyun();
    const köy = oyun.köyler[0]!;
    expect(oyun.elçiGönder([birim(oyun, "mızraklı", 0, 24, 19)], köy)).toBe(0);
    köy.sahip = 1;
    expect(oyun.elçiGönder([birim(oyun, "köylü", 0, 24, 19)], köy)).toBe(0);
  });
});

describe("Tarafsız köyler: askerle ele geçirme", () => {
  it("köylü köye saldıramaz; kendi köyüne saldırılamaz", () => {
    const oyun = köylüOyun();
    const köy = oyun.köyler[0]!;
    expect(saldırıyaBaşlat(birim(oyun, "köylü", 0, 24, 19), köy)).toBe(false);
    köy.sahip = 0;
    expect(saldırıyaBaşlat(birim(oyun, "mızraklı", 0, 24, 19), köy)).toBe(false);
    expect(saldırıyaBaşlat(birim(oyun, "mızraklı", 1, 24, 21), köy)).toBe(true);
  });

  it("askerler direnişi bitirir, köy teslim olur ve yanında kalan tarafa geçer", () => {
    const oyun = köylüOyun();
    const köy = oyun.köyler[0]!;
    const askerler = [0, 1, 2, 3, 4, 5].map((i) => birim(oyun, "mızraklı", 0, 24, 16 + i));
    oyun.saldırtGönder(askerler, köy);
    let süre = 0;
    while (!köy.teslim && süre < 200) {
      ilerlet(oyun, 1);
      süre++;
    }
    expect(köy.teslim).toBe(true);
    expect(köy.sahip).toBeNull();
    // Kule saldıranlara ok attı.
    expect(oyun.atışSayısı).toBeGreaterThan(0);
    ilerlet(oyun, ELE_GEÇİRME_SÜRESİ + 1);
    expect(köy.sahip).toBe(0);
    expect(köy.teslim).toBe(false);
    expect(köy.direniş).toBe(KÖY_DİRENİŞİ);
  });

  it("hediyeyle kendi tarafına geçen köye askerler vurmayı bırakır", () => {
    const oyun = köylüOyun();
    const köy = oyun.köyler[0]!;
    const asker = birim(oyun, "mızraklı", 0, 26, 19);
    oyun.saldırtGönder([asker], köy);
    ilerlet(oyun, 3);
    expect(köy.direniş).toBeLessThan(KÖY_DİRENİŞİ);
    köy.bağlılık[0] = 0.95;
    oyun.hazine(0).iadeEt({ yiyecek: 100, altın: 100 });
    oyun.hediyeVer(köy, 0);
    expect(köy.sahip).toBe(0);
    ilerlet(oyun, 3);
    expect(asker.görev?.tür).not.toBe("saldırı");
    expect(köy.direniş).toBe(KÖY_DİRENİŞİ);
  });

  it("iki tarafın askeri varken ele geçirme durur", () => {
    const oyun = köylüOyun();
    const köy = oyun.köyler[0]!;
    köyeHasar(köy, KÖY_DİRENİŞİ, 0);
    const a = birim(oyun, "mızraklı", 0, 25, 19);
    const b = birim(oyun, "mızraklı", 1, 33, 19);
    // Birbirlerine saldırmasınlar diye yerlerinde tutulurlar.
    a.yerindeBekle = true;
    b.yerindeBekle = true;
    ilerlet(oyun, 1);
    const ilerleme = köy.eleGeçirme;
    // Biri ölene kadar köy kimsenin olmaz.
    expect(köy.sahip === null || !a.canlı || !b.canlı).toBe(true);
    expect(ilerleme).toBeLessThan(0.2);
  });

  it("kimse almazsa teslim olmuş köy toparlanır ve eski sahibine döner", () => {
    const oyun = köylüOyun();
    const köy = oyun.köyler[0]!;
    köy.sahip = 1;
    köyeHasar(köy, KÖY_DİRENİŞİ, 0);
    expect(köy.teslim).toBe(true);
    expect(köy.işliyor).toBe(false);
    ilerlet(oyun, TESLİM_SÜRESİ + 1);
    expect(köy.teslim).toBe(false);
    expect(köy.sahip).toBe(1);
    expect(köy.direniş).toBe(KÖY_DİRENİŞİ);
  });
});

describe("Tarafsız köyler: kazanç", () => {
  it("sahibi olan köy gelir ve nüfus verir; teslim olunca vermez", () => {
    const oyun = köylüOyun();
    const köy = oyun.köyler[0]!;
    const sınır = oyun.nüfusSınırı(0);
    köy.sahip = 0;
    expect(oyun.nüfusSınırı(0)).toBe(sınır + KÖY_NÜFUSU);
    const önce = oyun.hazine(0).miktar("altın");
    ilerlet(oyun, GELİR_ARALIĞI + 0.5);
    expect(oyun.hazine(0).miktar("altın")).toBe(önce + 5);
    köyeHasar(köy, KÖY_DİRENİŞİ, oyun.zaman);
    expect(oyun.nüfusSınırı(0)).toBe(sınır);
  });

  it("sahibi olan köyün kulesi yaklaşan düşmana ok atar; tarafsız köy saldırmayana atmaz", () => {
    const oyun = köylüOyun();
    const köy = oyun.köyler[0]!;
    const düşman = birim(oyun, "köylü", 1, 25, 19);
    düşman.yerindeBekle = true;
    ilerlet(oyun, 3);
    expect(düşman.can).toBe(düşman.bilgi.can);
    köy.sahip = 0;
    ilerlet(oyun, 3);
    expect(düşman.can).toBeLessThan(düşman.bilgi.can);
  });
});

describe("Tarafsız köyler: yapay zekâ", () => {
  /** Gerçek harita; rakibin obası, köylüleri ve Tunç Çağı'na yetecek hazinesi. */
  function zekâlıMaç(zorluk: Zorluk) {
    const harita = haritaÜret(1);
    const oyun = new Oyun(harita);
    const [a, b] = harita.başlangıçNoktaları;
    oyun.binaKur("oba", 0, a!);
    const oba = oyun.binaKur("oba", 1, b!);
    oyun.birimYöneticisi.kümeHalindeEkle("köylü", 1, b!, 8);
    oyun.gelişim(1).çağ = 1;
    oyun.hazine(1).iadeEt({ yiyecek: 2000, altın: 1000 });
    return { oyun, oba, zekâ: new YapayZekâ(oyun, 1, zorluk) };
  }

  it("Normal, kendi yakasındaki tarafsız köye tek elçi yollar", () => {
    const { oyun, oba, zekâ } = zekâlıMaç("normal");
    for (let t = 0; t < 5; t += 0.05) {
      oyun.güncelle(0.05);
      zekâ.güncelle(0.05);
    }
    const elçiler = oyun.birimler.filter((b) => b.görev?.tür === "elçi");
    expect(elçiler.length).toBe(1);
    const görev = elçiler[0]!.görev;
    if (görev?.tür !== "elçi") throw new Error("elçi yok");
    const yaka = (n: { x: number; z: number }) =>
      oyun.harita.yakalar[oyun.harita.indeks(Math.floor(n.x), Math.floor(n.z))];
    expect(yaka(görev.köy.merkez)).toBe(yaka(oba.merkez));
  });

  it("Kolay köylerle ilgilenmez", () => {
    const { oyun, zekâ } = zekâlıMaç("kolay");
    for (let t = 0; t < 10; t += 0.05) {
      oyun.güncelle(0.05);
      zekâ.güncelle(0.05);
    }
    expect(oyun.birimler.some((b) => b.görev?.tür === "elçi")).toBe(false);
  });

  it("teslim olmuş köyün öbür yanındaki, görüş dışındaki düşmana saldırır", () => {
    const { oyun, oba, zekâ } = zekâlıMaç("kolay");
    const köy = [...oyun.köyler].sort((x, y) => x.uzaklık(oba.merkez) - y.uzaklık(oba.merkez))[0]!;
    köyeHasar(köy, KÖY_DİRENİŞİ, 0);
    const orta = köy.z + KÖY_BOYUTU / 2;
    const bizim = oyun.birimYöneticisi.ekle("mızraklı", 1, { x: köy.x - 1.5, z: orta });
    const düşman = oyun.birimYöneticisi.ekle("mızraklı", 0, {
      x: köy.x + KÖY_BOYUTU + 1.5,
      z: orta,
    });
    // İkisi görüş mesafesinden uzak; çekişme sürdükçe köy kimsenin olmaz.
    expect(Math.hypot(bizim.x - düşman.x, bizim.z - düşman.z)).toBeGreaterThan(6);
    düşman.yerindeBekle = true;
    let saldırdı = false;
    for (let t = 0; t < 5 && !saldırdı; t += 0.05) {
      oyun.güncelle(0.05);
      zekâ.güncelle(0.05);
      const g = bizim.görev;
      if (g?.tür === "saldırı" && g.hedef === düşman) saldırdı = true;
    }
    expect(saldırdı).toBe(true);
  });

  it("teslim olmuş kendi köyüne evdeki askerleri yollar ve geri alır", () => {
    const { oyun, oba, zekâ } = zekâlıMaç("normal");
    // Rakibin yakasındaki, obasına en yakın köy.
    const köy = [...oyun.köyler].sort((x, y) => x.uzaklık(oba.merkez) - y.uzaklık(oba.merkez))[0]!;
    köy.sahip = 1;
    köy.öncekiSahip = 1;
    köyeHasar(köy, KÖY_DİRENİŞİ, 0);
    const m = oba.merkez;
    for (let i = 0; i < 4; i++) {
      oyun.birimYöneticisi.ekle("mızraklı", 1, { x: m.x + 3 + i * 0.6, z: m.z + 3 });
    }
    // Köy kendiliğinden de toparlanır; askerlerin onu ele geçirmeye başladığı görülmeli.
    let geriAlıyor = false;
    for (let t = 0; t < 60 && köy.teslim; t += 0.05) {
      oyun.güncelle(0.05);
      zekâ.güncelle(0.05);
      if (köy.eleGeçiren === 1) geriAlıyor = true;
    }
    expect(geriAlıyor).toBe(true);
    expect(köy.teslim).toBe(false);
    expect(köy.sahip).toBe(1);
  });
});
