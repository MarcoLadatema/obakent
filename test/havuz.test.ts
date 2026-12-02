import { describe, expect, it } from "vitest";
import { Harita } from "../src/dünya/harita";
import { Oyun } from "../src/oyun/oyun";
import { BinaGörünümü } from "../src/sahne/binaGörünümü";
import { BirimGörünümü } from "../src/sahne/birimGörünümü";
import { HedefİşaretiGösterici } from "../src/sahne/hedefİşareti";

function kur(): Oyun {
  const harita = new Harita(30, 30, 0);
  harita.bölgeMerkezleri.push({ x: 15, z: 15 });
  harita.bölgeler.fill(0);
  const oyun = new Oyun(harita);
  oyun.binaKur("oba", 0, { x: 10, z: 10 });
  return oyun;
}

describe("Hedef işareti", () => {
  it("her tıkta yeni halka oluşturmaz, sabit havuzu kullanır", () => {
    const işaret = new HedefİşaretiGösterici();
    const adet = işaret.grup.children.length;
    for (let i = 0; i < 50; i++) {
      işaret.göster(i, 0, i);
      işaret.güncelle(0.05);
    }
    expect(işaret.grup.children.length).toBe(adet);
    işaret.güncelle(1);
    expect(işaret.grup.children.every((h) => !h.visible)).toBe(true);
  });
});

describe("Birim modelleri", () => {
  it("ölen birimin modeli devrilip gömülür, sonra havuza döner ve yeniden kullanılır", () => {
    const oyun = kur();
    const görünüm = new BirimGörünümü(oyun.harita);
    const a = oyun.birimYöneticisi.ekle("köylü", 0, { x: 5.5, z: 5.5 });
    görünüm.güncelle(oyun.birimler, new Set(), 0.016, 0, 0);
    const kök = görünüm.grup.children[0]!;
    expect(görünüm.grup.children).toHaveLength(1);

    oyun.birimiKaldır(a);
    expect(a.canlı).toBe(false);
    görünüm.güncelle(oyun.birimler, new Set(), 0.2, 0, 0);
    // Animasyon sürerken model hâlâ görünür ve devriliyor.
    expect(kök.visible).toBe(true);
    for (let t = 0; t < 2; t += 0.1) görünüm.güncelle(oyun.birimler, new Set(), 0.1, t, 0);
    expect(kök.visible).toBe(false);

    // Yeni birim havuzdaki modeli alır; sahneye yeni nesne eklenmez.
    oyun.birimYöneticisi.ekle("köylü", 0, { x: 7.5, z: 7.5 });
    görünüm.güncelle(oyun.birimler, new Set(), 0.016, 3, 0);
    expect(görünüm.grup.children).toHaveLength(1);
    expect(kök.visible).toBe(true);
    expect(kök.position.x).toBeCloseTo(7.5);
  });
});

describe("Bina modelleri", () => {
  it("yıkılan binanın modeli çöktükten sonra havuza döner, aynı tür yeni bina onu kullanır", () => {
    const oyun = kur();
    const görünüm = new BinaGörünümü(oyun.harita);
    oyun.temelKoy("çadır", 0, 16, 10);
    görünüm.güncelle(oyun.binalar, null, 0, 0.016);
    const adet = görünüm.grup.children.length;

    oyun.temeliİptalEt(oyun.binalar.at(-1)!);
    for (let t = 0; t < 2; t += 0.1) görünüm.güncelle(oyun.binalar, null, t, 0.1);

    oyun.temelKoy("çadır", 0, 20, 20);
    görünüm.güncelle(oyun.binalar, null, 3, 0.016);
    expect(görünüm.grup.children.length).toBe(adet);
  });
});

describe("Seçim", () => {
  it("ölen birim seçimden düşer", async () => {
    const { SeçimDenetleyici } = await import("../src/girdi/seçimDenetleyici");
    const oyun = kur();
    const sahte = { addEventListener() {} } as unknown as HTMLCanvasElement;
    const seçim = new SeçimDenetleyici(sahte, {} as never, oyun, {} as never, {} as never);
    const a = oyun.birimYöneticisi.ekle("köylü", 0, { x: 5.5, z: 5.5 });
    const b = oyun.birimYöneticisi.ekle("köylü", 0, { x: 6.5, z: 5.5 });
    seçim.birimleriSeç([a, b]);
    oyun.birimiKaldır(a);
    expect([...seçim.seçim.birimler]).toEqual([b]);
  });
});
