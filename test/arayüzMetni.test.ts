import { describe, expect, it } from "vitest";
import en from "../src/arayüz/diller/en.json";
import tr from "../src/arayüz/diller/tr.json";

describe("Arayüz metinleri", () => {
  it.each([
    ["tr", tr],
    ["en", en],
  ])("%s: uzun ve yarım tire içermez", (_dil, sözlük) => {
    const tireli = Object.entries(sözlük).filter(([, metin]) => /[—–]/u.test(metin));
    expect(tireli).toEqual([]);
  });

  it("iki dilin anahtarları birebir aynıdır", () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(tr).sort());
  });
});

describe("Kurma menüsü", () => {
  it("kurulabilir her bina tam bir gruptadır", async () => {
    const { KURMA_GRUPLARI } = await import("../src/arayüz/hud");
    const { KURULABİLİR_BİNALAR } = await import("../src/binalar/bina");
    const gruptakiler = KURMA_GRUPLARI.flatMap(([, türler]) => türler);
    expect([...gruptakiler].sort()).toEqual([...KURULABİLİR_BİNALAR].sort());
  });
});
