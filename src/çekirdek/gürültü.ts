import { Rastgele } from "./rastgele";

/**
 * Tohumlu iki boyutlu değer gürültüsü (value noise).
 *
 * Izgara köşelerine rastgele değerler atanır, aradaki noktalar yumuşak
 * biçimde ara değerlenir. Birkaç katman (oktav) üst üste bindirilerek
 * göl, orman ve taş kümeleri gibi doğal görünen şekiller elde edilir.
 */
export class Gürültü {
  private static readonly BOYUT = 256;
  private readonly değerler: Float32Array;

  constructor(tohum: number) {
    const rastgele = new Rastgele(tohum);
    this.değerler = new Float32Array(Gürültü.BOYUT * Gürültü.BOYUT);
    for (let i = 0; i < this.değerler.length; i++) {
      this.değerler[i] = rastgele.sonraki();
    }
  }

  private köşe(x: number, z: number): number {
    const b = Gürültü.BOYUT;
    const xi = ((x % b) + b) % b;
    const zi = ((z % b) + b) % b;
    return this.değerler[zi * b + xi] ?? 0;
  }

  /** Tek katman gürültü; sonuç [0, 1] aralığındadır. */
  örnek(x: number, z: number): number {
    const x0 = Math.floor(x);
    const z0 = Math.floor(z);
    const tx = yumuşat(x - x0);
    const tz = yumuşat(z - z0);

    const üst = karıştır(this.köşe(x0, z0), this.köşe(x0 + 1, z0), tx);
    const alt = karıştır(this.köşe(x0, z0 + 1), this.köşe(x0 + 1, z0 + 1), tx);
    return karıştır(üst, alt, tz);
  }

  /** Birden fazla oktavın toplamı; sonuç [0, 1] aralığına ölçeklenir. */
  katmanlı(x: number, z: number, oktav = 3): number {
    let toplam = 0;
    let genlik = 1;
    let sıklık = 1;
    let enBüyük = 0;
    for (let i = 0; i < oktav; i++) {
      toplam += this.örnek(x * sıklık, z * sıklık) * genlik;
      enBüyük += genlik;
      genlik *= 0.5;
      sıklık *= 2;
    }
    return toplam / enBüyük;
  }
}

function yumuşat(t: number): number {
  return t * t * (3 - 2 * t);
}

function karıştır(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
