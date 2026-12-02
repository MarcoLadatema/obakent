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
