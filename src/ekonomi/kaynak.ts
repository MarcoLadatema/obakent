import type { KaynakTürü } from "../dünya/harita";

/** Hazinede biriken kaynak cinsleri. Haritadaki kaynak türünden farklıdır: ağaç → odun. */
export type KaynakCinsi = "yiyecek" | "odun" | "taş" | "altın";

export const KAYNAK_CİNSLERİ: readonly KaynakCinsi[] = ["yiyecek", "odun", "taş", "altın"];

export const KAYNAĞIN_CİNSİ: Record<KaynakTürü, KaynakCinsi> = {
  ağaç: "odun",
  taş: "taş",
  çalı: "yiyecek",
  altın: "altın",
};

/** Bir şeyin bedeli; belirtilmeyen cins 0 sayılır. */
export type Maliyet = Partial<Record<KaynakCinsi, number>>;

/** Bir takımın kaynak deposu. */
export class Hazine {
  private readonly miktarlar: Record<KaynakCinsi, number> = {
    yiyecek: 0,
    odun: 0,
    taş: 0,
    altın: 0,
  };

  constructor(başlangıç: Maliyet = {}) {
    this.iadeEt(başlangıç);
  }

  miktar(cins: KaynakCinsi): number {
    return this.miktarlar[cins];
  }

  ekle(cins: KaynakCinsi, miktar: number): void {
    this.miktarlar[cins] += miktar;
  }

  karşılarMı(maliyet: Maliyet): boolean {
    return KAYNAK_CİNSLERİ.every((c) => this.miktarlar[c] >= (maliyet[c] ?? 0));
  }

  /** Bedel karşılanabiliyorsa düşer ve `true` döner; karşılanamıyorsa hiçbir şeye dokunmaz. */
  harca(maliyet: Maliyet): boolean {
    if (!this.karşılarMı(maliyet)) return false;
    for (const c of KAYNAK_CİNSLERİ) this.miktarlar[c] -= maliyet[c] ?? 0;
    return true;
  }

  iadeEt(maliyet: Maliyet): void {
    for (const c of KAYNAK_CİNSLERİ) this.miktarlar[c] += maliyet[c] ?? 0;
  }
}
