import { describe, expect, it } from "vitest";
import { BİNA_BİLGİSİ, EKİM_BEDELİ, EKİM_SÜRESİ, TARLA_HIZI } from "../src/binalar/bina";
import { ÇAĞ_ATLAMA } from "../src/çağlar/çağ";
import { GELİŞTİRME_BİLGİSİ } from "../src/çağlar/geliştirme";
import { Harita } from "../src/dünya/harita";
import { toplamaGörevi } from "../src/ekonomi/toplama";
import { Oyun } from "../src/oyun/oyun";

function ilerlet(oyun: Oyun, süre: number, adım = 0.05): void {
  for (let t = 0; t < süre; t += adım) oyun.güncelle(adım);
}

/** 40×30 açık harita, tek bölge; oyuncunun obası (8, 15). Hazine bol. */
function kur(miktar = 5000): Oyun {
  const harita = new Harita(40, 30, 0);
  harita.bölgeMerkezleri.push({ x: 10, z: 15 });
  harita.bölgeler.fill(0);
  const oyun = new Oyun(harita);
  oyun.binaKur("oba", 0, { x: 8, z: 15 });
  const h = oyun.hazine(0);
  for (const cins of ["yiyecek", "odun", "taş", "altın"] as const)
    h.ekle(cins, miktar - h.miktar(cins));
  return oyun;
}

const oba = (oyun: Oyun) => oyun.binalar.find((b) => b.tür === "oba")!;

describe("Çağ atlama", () => {
  it("Taş Devri'nde başlar; bedel düşer, süre dolunca Tunç Çağı'na geçilir", () => {
    const oyun = kur();
    expect(oyun.çağ(0)).toBe(0);
    expect(oyun.çağAtla(oba(oyun))).toBe("tamam");
    expect(oyun.hazine(0).miktar("yiyecek")).toBe(5000 - 400);
    ilerlet(oyun, ÇAĞ_ATLAMA[1].süre - 1);
    expect(oyun.çağ(0)).toBe(0);
    ilerlet(oyun, 1.2);
    expect(oyun.çağ(0)).toBe(1);
    expect(oyun.çağ(1)).toBe(0);
  });

  it("çağ atlarken oba köylü üretmez; sıradaki köylü sonra üretilir", () => {
    const oyun = kur();
    oyun.çağAtla(oba(oyun));
    oyun.üretimeEkle(oba(oyun));
    ilerlet(oyun, 30);
    expect(oyun.nüfus(0)).toBe(0);
    ilerlet(oyun, ÇAĞ_ATLAMA[1].süre - 30 + 10.5);
    expect(oyun.çağ(0)).toBe(1);
    expect(oyun.nüfus(0)).toBe(1);
  });

  it("aynı anda yalnızca bir çağ atlama sürer", () => {
    const oyun = kur();
    oyun.binaKur("oba", 0, { x: 30, z: 15 });
    const [a, b] = oyun.binalar.filter((x) => x.tür === "oba");
    expect(oyun.çağAtla(a!)).toBe("tamam");
    expect(oyun.çağAtla(b!)).toBe("sürüyor");
    expect(oyun.çağAtlamaDurumu(0)).toBe("sürüyor");
  });

  it("iptal edilen ya da obası yıkılan çağ atlamanın bedeli geri verilir", () => {
    const oyun = kur();
    const o = oba(oyun);
    oyun.çağAtla(o);
    oyun.üretimiİptalEt(o, 0);
    expect(oyun.hazine(0).miktar("yiyecek")).toBe(5000);
    oyun.çağAtla(o);
    oyun.binayıYık(o);
    expect(oyun.hazine(0).miktar("yiyecek")).toBe(5000);
  });

  it("Demir Çağı için Tunç Çağı'ndan 2 bitmiş bina gerekir; tarla sayılmaz", () => {
    const oyun = kur();
    oyun.gelişim(0).çağ = 1;
    expect(oyun.çağAtlamaDurumu(0)).toBe("binaEksik");
    oyun.binaKur("tarla", 0, { x: 20, z: 5 });
    oyun.binaKur("değirmen", 0, { x: 20, z: 20 });
    expect(oyun.çağAtlamaDurumu(0)).toBe("binaEksik");
    oyun.binaKur("değirmen", 0, { x: 25, z: 20 });
    expect(oyun.çağAtlamaDurumu(0)).toBe("uygun");
    expect(oyun.çağAtla(oba(oyun))).toBe("tamam");
    expect(oyun.hazine(0).miktar("altın")).toBe(5000 - 150);
  });

  it("Orta Çağ son çağdır", () => {
    const oyun = kur();
    oyun.gelişim(0).çağ = 3;
    expect(oyun.çağAtlamaDurumu(0)).toBe("sonÇağ");
    expect(oyun.çağAtla(oba(oyun))).toBe("sonÇağ");
  });

  it("çağı gelmemiş bina kurulamaz", () => {
    const oyun = kur();
    expect(oyun.temelKoy("değirmen", 0, 20, 20)).toBe("çağKilitli");
    expect(oyun.hazine(0).miktar("odun")).toBe(5000);
    oyun.gelişim(0).çağ = 1;
    expect(oyun.temelKoy("değirmen", 0, 20, 20)).toBe("uygun");
    expect(oyun.temelKoy("demirci", 0, 24, 20)).toBe("çağKilitli");
  });
});

describe("Geliştirmeler", () => {
  it("çağı gelmeden ve önce gerekeni yapılmadan başlatılamaz", () => {
    const oyun = kur();
    const o = oba(oyun);
    expect(oyun.geliştir(o, "sepet")).toBe("çağKilitli");
    oyun.gelişim(0).çağ = 3;
    expect(oyun.geliştir(o, "heybe")).toBe("önceKilitli");
    expect(oyun.geliştir(o, "sepet")).toBe("tamam");
    expect(oyun.geliştir(o, "sepet")).toBe("sırada");
  });

  it("yalnızca kendi binasında yapılır", () => {
    const oyun = kur();
    oyun.gelişim(0).çağ = 1;
    expect(oyun.geliştir(oba(oyun), "saban")).toBe("sıraDolu");
  });

  it("sepet taşıma kapasitesini 13'e çıkarır; bir kez yapılır", () => {
    const oyun = kur();
    oyun.gelişim(0).çağ = 1;
    const o = oba(oyun);
    oyun.geliştir(o, "sepet");
    expect(oyun.gelişim(0).taşımaKapasitesi).toBe(10);
    ilerlet(oyun, GELİŞTİRME_BİLGİSİ.sepet.süre + 0.2);
    expect(oyun.gelişim(0).taşımaKapasitesi).toBe(13);
    expect(oyun.geliştirmeDurumu(0, "sepet")).toBe("yapıldı");
    expect(oyun.geliştir(o, "sepet")).toBe("yapıldı");
  });

  it("balta odun toplamayı %20 hızlandırır", () => {
    const oyun = kur();
    const harita = oyun.harita;
    for (let z = 2; z < 8; z++) harita.kaynakYerleştir(30, z, "ağaç");
    const toplanan = (balta: boolean) => {
      const o = kur();
      for (let z = 2; z < 8; z++) o.harita.kaynakYerleştir(30, z, "ağaç");
      if (balta) o.gelişim(0).yapılanlar.add("balta");
      const köylü = o.birimYöneticisi.ekle("köylü", 0, { x: 29.5, z: 4.5 });
      o.toplamayaGönder([köylü], { x: 30, z: 4 });
      ilerlet(o, 8);
      return köylü.taşınan?.miktar ?? 0;
    };
    expect(toplanan(true)).toBeGreaterThan(toplanan(false));
  });
});

describe("Tarla", () => {
  function tarlalıOyun() {
    const oyun = kur();
    oyun.gelişim(0).çağ = 1;
    const tarla = oyun.binaKur("tarla", 0, { x: 15, z: 15 });
    return { oyun, tarla };
  }

  it("bir köylü çalışır, yiyeceği obaya taşır", () => {
    const { oyun, tarla } = tarlalıOyun();
    const köylü = oyun.birimYöneticisi.ekle("köylü", 0, { x: 13.5, z: 18.5 });
    expect(oyun.tarlayaGönder([köylü], tarla)).toBe(1);
    const önce = oyun.hazine(0).miktar("yiyecek");
    ilerlet(oyun, 40);
    expect(oyun.hazine(0).miktar("yiyecek")).toBeGreaterThan(önce);
    expect(tarla.kalanYiyecek).toBeLessThan(BİNA_BİLGİSİ.tarla.tarlaYiyeceği!);
    expect(toplamaGörevi(köylü)?.tarla).toBe(tarla);
  });

  it("dolu tarlaya gönderilen ikinci köylü yakındaki boş tarlaya geçer, yoksa başlamaz", () => {
    const { oyun, tarla } = tarlalıOyun();
    const [a, b, c] = [0, 1, 2].map((i) =>
      oyun.birimYöneticisi.ekle("köylü", 0, { x: 13.5 + i, z: 19.5 }),
    );
    const ikinci = oyun.binaKur("tarla", 0, { x: 19, z: 15 });
    expect(oyun.tarlayaGönder([a!, b!, c!], tarla)).toBe(2);
    const tarlalar = [a!, b!, c!].map((k) => toplamaGörevi(k)?.tarla ?? null);
    expect(tarlalar.filter((t) => t === tarla)).toHaveLength(1);
    expect(tarlalar.filter((t) => t === ikinci)).toHaveLength(1);
    expect(tarlalar.filter((t) => t === null)).toHaveLength(1);
  });

  it("tükenen tarla kalkmaz: otomatik ekim 40 odunla yeniden eker, köylü çalışmayı sürdürür", () => {
    const { oyun, tarla } = tarlalıOyun();
    tarla.kalanYiyecek = 4;
    oyun.hazine(0).ekle("odun", 100);
    const köylü = oyun.birimYöneticisi.ekle("köylü", 0, { x: 13.5, z: 18.5 });
    oyun.tarlayaGönder([köylü], tarla);
    const odun = oyun.hazine(0).miktar("odun");
    ilerlet(oyun, 25 + EKİM_SÜRESİ);
    expect(oyun.binalar.includes(tarla)).toBe(true);
    expect(oyun.hazine(0).miktar("odun")).toBe(odun - EKİM_BEDELİ.odun);
    expect(tarla.kalanYiyecek).toBeGreaterThan(BİNA_BİLGİSİ.tarla.tarlaYiyeceği! - 20);
    expect(toplamaGörevi(köylü)?.tarla).toBe(tarla);
  });

  it("otomatik ekim kapalıysa tarla ekim bekler, köylü yükünü bırakıp boşa çıkar", () => {
    const { oyun, tarla } = tarlalıOyun();
    tarla.kalanYiyecek = 4;
    oyun.otomatikEkDeğiştir(tarla);
    expect(tarla.otomatikEk).toBe(false);
    const köylü = oyun.birimYöneticisi.ekle("köylü", 0, { x: 13.5, z: 18.5 });
    oyun.tarlayaGönder([köylü], tarla);
    const önce = oyun.hazine(0).miktar("yiyecek");
    const odun = oyun.hazine(0).miktar("odun");
    ilerlet(oyun, 30);
    expect(oyun.binalar.includes(tarla)).toBe(true);
    expect(tarla.ekimBekliyor).toBe(true);
    expect(oyun.hazine(0).miktar("yiyecek")).toBe(önce + 4);
    expect(oyun.hazine(0).miktar("odun")).toBe(odun);
    expect(köylü.görev?.tür ?? null).not.toBe("toplama");
    // Boş tarlaya ekim bedeli ödenmeden köylü gönderilemez.
    expect(oyun.tarlayaGönder([köylü], tarla)).toBe(0);
  });

  it("el ile ekim bedeli öder; gönderilen köylü eker ve toplar", () => {
    const { oyun, tarla } = tarlalıOyun();
    tarla.kalanYiyecek = 0;
    tarla.otomatikEk = false;
    oyun.hazine(0).ekle("odun", -oyun.hazine(0).miktar("odun") + 30);
    expect(oyun.tarlayıEk(tarla)).toBe("kaynakYetmiyor");
    oyun.hazine(0).ekle("odun", 10);
    expect(oyun.tarlayıEk(tarla)).toBe("tamam");
    expect(oyun.hazine(0).miktar("odun")).toBe(0);
    const köylü = oyun.birimYöneticisi.ekle("köylü", 0, { x: 13.5, z: 18.5 });
    expect(oyun.tarlayaGönder([köylü], tarla)).toBe(1);
    ilerlet(oyun, 10 + EKİM_SÜRESİ);
    expect(tarla.ekimBekliyor).toBe(false);
    expect(tarla.kalanYiyecek).toBeLessThan(BİNA_BİLGİSİ.tarla.tarlaYiyeceği!);
  });

  it("köylü tarlanın içinde çalışır; tarlanın üstünden yürünür", () => {
    const { oyun, tarla } = tarlalıOyun();
    expect(oyun.harita.geçilebilirMi(16, 16)).toBe(true);
    const köylü = oyun.birimYöneticisi.ekle("köylü", 0, { x: 13.5, z: 18.5 });
    oyun.tarlayaGönder([köylü], tarla);
    ilerlet(oyun, 8);
    expect(toplamaGörevi(köylü)?.aşama).toBe("topluyor");
    expect(tarla.içerirMi(köylü.karo.x, köylü.karo.z)).toBe(true);
  });

  it("tarlalar yan yana, binalar tarlanın hemen yanına kurulabilir; tarlanın üstüne kurulamaz", () => {
    const { oyun } = tarlalıOyun();
    expect(oyun.yerleşimDenetle("tarla", 0, 18, 15)).toBe("uygun");
    expect(oyun.yerleşimDenetle("çadır", 0, 15, 18)).toBe("uygun");
    expect(oyun.yerleşimDenetle("çadır", 0, 16, 16)).toBe("engel");
  });

  it("tarlayı kuran köylü bitince orada çalışmaya başlar", () => {
    const oyun = kur();
    oyun.gelişim(0).çağ = 1;
    const köylü = oyun.birimYöneticisi.ekle("köylü", 0, { x: 13.5, z: 18.5 });
    expect(oyun.temelKoy("tarla", 0, 15, 15, [köylü])).toBe("uygun");
    ilerlet(oyun, BİNA_BİLGİSİ.tarla.süre + 5);
    const tarla = oyun.binalar.find((b) => b.tür === "tarla")!;
    expect(tarla.tamamlandı).toBe(true);
    expect(toplamaGörevi(köylü)?.tarla).toBe(tarla);
  });

  it("saban tarla hızını artırır", () => {
    const toplanan = (saban: boolean) => {
      const { oyun, tarla } = tarlalıOyun();
      if (saban) oyun.gelişim(0).yapılanlar.add("saban");
      const köylü = oyun.birimYöneticisi.ekle("köylü", 0, { x: 14.5, z: 14.5 });
      oyun.tarlayaGönder([köylü], tarla);
      ilerlet(oyun, 12);
      return köylü.taşınan?.miktar ?? 0;
    };
    expect(toplanan(true)).toBeGreaterThan(toplanan(false));
    expect(TARLA_HIZI).toBeLessThan(0.65);
  });
});

describe("Değirmen", () => {
  it("yalnızca yiyecek kabul eder", () => {
    const oyun = kur();
    const değirmen = oyun.binaKur("değirmen", 0, { x: 30, z: 5 });
    expect(değirmen.kabulEderMi("yiyecek")).toBe(true);
    expect(değirmen.kabulEderMi("odun")).toBe(false);
    oyun.binayıYık(oba(oyun));
    expect(oyun.bırakmaYeriVarMı(0, "yiyecek")).toBe(true);
    expect(oyun.bırakmaYeriVarMı(0, "odun")).toBe(false);
  });

  it("odun taşıyan köylü değirmeni geçip obaya gider", () => {
    const oyun = kur();
    oyun.binaKur("değirmen", 0, { x: 30, z: 5 });
    for (let z = 2; z < 9; z++) oyun.harita.kaynakYerleştir(33, z, "ağaç");
    const köylü = oyun.birimYöneticisi.ekle("köylü", 0, { x: 32.5, z: 5.5 });
    oyun.toplamayaGönder([köylü], { x: 33, z: 5 });
    const önce = oyun.hazine(0).miktar("odun");
    ilerlet(oyun, 60);
    expect(oyun.hazine(0).miktar("odun")).toBeGreaterThan(önce);
  });
});
