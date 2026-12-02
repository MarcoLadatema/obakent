import { describe, expect, it } from "vitest";
import { Rastgele } from "../src/çekirdek/rastgele";

describe("Rastgele", () => {
  it("aynı tohumla aynı diziyi üretir", () => {
    const a = new Rastgele(42);
    const b = new Rastgele(42);
    for (let i = 0; i < 100; i++) expect(a.sonraki()).toBe(b.sonraki());
  });

  it("farklı tohumla farklı dizi üretir", () => {
    expect(new Rastgele(1).sonraki()).not.toBe(new Rastgele(2).sonraki());
  });

  it("tamSayı iki ucu da kapsar ve dışına çıkmaz", () => {
    const r = new Rastgele(7);
    const görülen = new Set<number>();
    for (let i = 0; i < 1000; i++) {
      const n = r.tamSayı(-2, 2);
      expect(n).toBeGreaterThanOrEqual(-2);
      expect(n).toBeLessThanOrEqual(2);
      görülen.add(n);
    }
    expect(görülen.size).toBe(5);
  });
});
