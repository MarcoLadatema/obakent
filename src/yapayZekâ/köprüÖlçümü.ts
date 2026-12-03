import { SIĞ_HIZI } from "../birimler/birim";
import type { Geçit } from "../dünya/geçit";
import type { Harita, KaroKonumu } from "../dünya/harita";
import { hedefleriDağıt } from "../yolBulma/aYıldız";

/** Bir uzaklık haritası bu süre geçerli sayılır (saniye). */
const ALAN_ÖMRÜ = 60;
/** Bir kararda en fazla bu kadar uzaklık haritası hesaplanır; her biri yarım haritayı tarar. */
const KARAR_BAŞINA_ALAN = 1;

/**
 * Bir noktadan, nehrin yalnızca o noktanın yakasında kalan karolarına yürüme
 * uzaklığı. Nehri aşmadığı için köprü açılıp kapanınca değişmez.
 */
export interface UzaklıkAlanı {
  readonly yaka: number;
  readonly uzaklık: Float32Array;
  zaman: number;
}

/**
 * Yapay zekânın köprü kararları için gerçek yürüme yolunu ölçer. İki yakadaki
 * iki nokta arasında bir geçitten giden yol: birinci noktadan geçidin bu
 * ucuna, geçidin boyu, geçidin öbür ucundan ikinci noktaya. Uzaklık haritaları
 * kararlara yayılarak hesaplanır ki tek karar birkaç milisaniyeyi geçmesin.
 */
export class KöprüÖlçümü {
  private readonly alanlar = new Map<number, UzaklıkAlanı>();
  private readonly havuz: Float32Array[] = [];
  private hak = KARAR_BAŞINA_ALAN;
  private readonly yığınKaro: number[] = [];
  private readonly yığınÖncelik: number[] = [];

  constructor(private readonly harita: Harita) {}

  /** Yeni karar: hesaplama hakkı yenilenir, eskiyen haritalar havuza döner. */
  kararBaşı(zaman: number): void {
    this.hak = KARAR_BAŞINA_ALAN;
    for (const [anahtar, alan] of this.alanlar) {
      if (zaman - alan.zaman <= ALAN_ÖMRÜ) continue;
      this.alanlar.delete(anahtar);
      this.havuz.push(alan.uzaklık);
    }
  }

  /**
   * Noktanın uzaklık haritası. Hazır değilse ve bu kararda hak kaldıysa
   * hesaplar; yoksa `null` döner, harita sonraki kararlarda gelir.
   */
  alan(nokta: { x: number; z: number }, zaman: number): UzaklıkAlanı | null {
    const { harita } = this;
    const karo = harita.karoBul(nokta.x, nokta.z);
    if (!harita.içindeMi(karo.x, karo.z)) return null;
    const anahtar = harita.indeks(karo.x, karo.z);
    const hazır = this.alanlar.get(anahtar);
    if (hazır) return hazır;
    if (this.hak <= 0) return null;
    this.hak--;
    // Bina ya da kaynağın içindeki nokta en yakın açık karodan başlar.
    const [başlangıç] = harita.geçilebilirMi(karo.x, karo.z)
      ? [karo]
      : hedefleriDağıt(harita, karo, 1);
    if (!başlangıç) return null;
    const uzaklık = this.havuz.pop() ?? new Float32Array(harita.genişlik * harita.derinlik);
    const yaka = harita.yakalar[harita.indeks(başlangıç.x, başlangıç.z)]!;
    this.taşır(başlangıç, yaka, uzaklık);
    const alan: UzaklıkAlanı = { yaka, uzaklık, zaman };
    this.alanlar.set(anahtar, alan);
    return alan;
  }

  /** Noktanın yakası. */
  yaka(nokta: { x: number; z: number }): number {
    const karo = this.harita.karoBul(nokta.x, nokta.z);
    return this.harita.yakalar[this.harita.indeks(karo.x, karo.z)] ?? 0;
  }

  /**
   * `a` yakasından `b` yakasına bu geçitten giden yolun uzunluğu (karo).
   * Geçit açık olsun olmasın ölçülür; uçlarına varılamazsa `Infinity`.
   */
  geçittenYol(geçit: Geçit, a: UzaklıkAlanı, b: UzaklıkAlanı): number {
    if (a.yaka === b.yaka) return Infinity;
    const { harita } = this;
    let enA = Infinity;
    let enB = Infinity;
    for (const k of geçit.uçKaroları()) {
      if (!harita.içindeMi(k.x, k.z)) continue;
      const i = harita.indeks(k.x, k.z);
      const yaka = harita.yakalar[i];
      if (yaka === a.yaka) enA = Math.min(enA, a.uzaklık[i]!);
      else if (yaka === b.yaka) enB = Math.min(enB, b.uzaklık[i]!);
    }
    const boy = (geçit.uzunluk + 1) / (geçit.tür === "sığ" ? SIĞ_HIZI : 1);
    return enA + enB + boy;
  }

  /** `a`'dan `b`'ye, açık geçitlerden (`hariç` dışında) en kısa yol. */
  enKısaYol(geçitler: readonly Geçit[], a: UzaklıkAlanı, b: UzaklıkAlanı, hariç?: Geçit): number {
    let enAz = Infinity;
    for (const g of geçitler) {
      if (!g.açık || g === hariç) continue;
      enAz = Math.min(enAz, this.geçittenYol(g, a, b));
    }
    return enAz;
  }

  /**
   * Başlangıçtan, aynı yakadaki karolara Dijkstra ile yürüme uzaklığı.
   * A* ile aynı kuralla yürür: sekiz yön, köşe kesilmez.
   */
  private taşır(başlangıç: KaroKonumu, yaka: number, uzaklık: Float32Array): void {
    const { harita } = this;
    const { genişlik, derinlik } = harita;
    uzaklık.fill(Infinity);
    const açık = (x: number, z: number) =>
      x >= 0 &&
      z >= 0 &&
      x < genişlik &&
      z < derinlik &&
      harita.yakalar[z * genişlik + x] === yaka &&
      harita.geçilebilirMi(x, z);
    const ilk = harita.indeks(başlangıç.x, başlangıç.z);
    uzaklık[ilk] = 0;
    this.ekle(ilk, 0);
    while (this.yığınKaro.length > 0) {
      const öncelik = this.yığınÖncelik[0]!;
      const i = this.çıkar();
      if (öncelik > uzaklık[i]!) continue;
      const x = i % genişlik;
      const z = (i - x) / genişlik;
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dz === 0) continue;
          const nx = x + dx;
          const nz = z + dz;
          if (!açık(nx, nz)) continue;
          const köşegen = dx !== 0 && dz !== 0;
          if (köşegen && (!açık(x + dx, z) || !açık(x, z + dz))) continue;
          // Dizi 32 bitliktir: yığına da yuvarlanmış değer girer, yoksa karo atlanır.
          const yeni = Math.fround(öncelik + (köşegen ? Math.SQRT2 : 1));
          const ni = nz * genişlik + nx;
          if (yeni >= uzaklık[ni]!) continue;
          uzaklık[ni] = yeni;
          this.ekle(ni, yeni);
        }
      }
    }
  }

  private ekle(karo: number, öncelik: number): void {
    const k = this.yığınKaro;
    const p = this.yığınÖncelik;
    let i = k.length;
    k.push(karo);
    p.push(öncelik);
    while (i > 0) {
      const ata = (i - 1) >> 1;
      if (p[ata]! <= öncelik) break;
      k[i] = k[ata]!;
      p[i] = p[ata]!;
      i = ata;
    }
    k[i] = karo;
    p[i] = öncelik;
  }

  private çıkar(): number {
    const k = this.yığınKaro;
    const p = this.yığınÖncelik;
    const üst = k[0]!;
    const sonKaro = k.pop()!;
    const sonÖncelik = p.pop()!;
    const n = k.length;
    if (n === 0) return üst;
    let i = 0;
    for (;;) {
      const sol = 2 * i + 1;
      if (sol >= n) break;
      const sağ = sol + 1;
      const küçük = sağ < n && p[sağ]! < p[sol]! ? sağ : sol;
      if (p[küçük]! >= sonÖncelik) break;
      k[i] = k[küçük]!;
      p[i] = p[küçük]!;
      i = küçük;
    }
    k[i] = sonKaro;
    p[i] = sonÖncelik;
    return üst;
  }
}
