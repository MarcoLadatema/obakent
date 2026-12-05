import type { BinaTürü } from "../binalar/bina";
import type { Çağ } from "../çağlar/çağ";
import type { Maliyet } from "../ekonomi/kaynak";
import type { BirimTürü } from "./birim";

/** Yakın: kılıç, mızrak, yumruk. Ok: okçu, mancınık ve binaların okları. */
export type SaldırıTürü = "yakın" | "ok";

/** Üstünlük hesabında birimlerin ait olduğu sınıf. */
export type BirimSınıfı = "köylü" | "piyade" | "okçu" | "atlı" | "kuşatma";

export interface BirimBilgisi {
  maliyet: Maliyet;
  /** Üretim süresi (saniye). */
  süre: number;
  /** Üretildiği bina. */
  bina: BinaTürü;
  /** Açıldığı çağ. */
  çağ: Çağ;
  sınıf: BirimSınıfı;
  can: number;
  saldırı: number;
  saldırıTürü: SaldırıTürü;
  /** İki darbe arasındaki süre (saniye). */
  aralık: number;
  /** Vurabildiği uzaklık (karo); yakın dövüşenler için gövdeler arası küçük bir pay. */
  menzil: number;
  zırh: Record<SaldırıTürü, number>;
  /** Saniyede yürüdüğü karo. */
  hız: number;
  /** Belli sınıflara karşı eklenen saldırı. */
  üstünlük: Partial<Record<BirimSınıfı, number>>;
  /** Binaya verdiği sabit hasar. */
  binaya: number;
  /** Hiç saldırmaz (kervan): darbe alınca köylü gibi kaçar. */
  saldırmaz?: boolean;
  /** Binada üretilmez (bey): maç başında doğar. */
  üretilmez?: boolean;
}

/** Yakın dövüşte gövdeler arasında kalabilecek boşluk (karo). */
export const YAKIN_MENZİL = 0.35;

export const BİRİM_BİLGİSİ: Record<BirimTürü, BirimBilgisi> = {
  köylü: {
    maliyet: { yiyecek: 50 },
    süre: 10,
    bina: "oba",
    çağ: 0,
    sınıf: "köylü",
    can: 25,
    saldırı: 3,
    saldırıTürü: "yakın",
    aralık: 1.5,
    menzil: YAKIN_MENZİL,
    zırh: { yakın: 0, ok: 0 },
    hız: 2.4,
    üstünlük: {},
    binaya: 2,
  },
  kervan: {
    maliyet: { yiyecek: 80, odun: 60 },
    süre: 30,
    bina: "oba",
    çağ: 1,
    sınıf: "köylü",
    can: 60,
    saldırı: 0,
    saldırıTürü: "yakın",
    aralık: 1,
    menzil: YAKIN_MENZİL,
    zırh: { yakın: 0, ok: 2 },
    hız: 2.4,
    üstünlük: {},
    binaya: 0,
    saldırmaz: true,
  },
  mızraklı: {
    maliyet: { yiyecek: 35, odun: 20 },
    süre: 18,
    bina: "kışla",
    çağ: 0,
    sınıf: "piyade",
    can: 45,
    saldırı: 4,
    saldırıTürü: "yakın",
    aralık: 1.5,
    menzil: YAKIN_MENZİL,
    zırh: { yakın: 0, ok: 0 },
    hız: 2.4,
    üstünlük: { atlı: 12 },
    binaya: 3,
  },
  okçu: {
    maliyet: { odun: 30, altın: 30 },
    süre: 22,
    bina: "atışAlanı",
    çağ: 1,
    sınıf: "okçu",
    can: 30,
    saldırı: 4,
    saldırıTürü: "ok",
    aralık: 2,
    menzil: 5,
    zırh: { yakın: 0, ok: 0 },
    hız: 2.4,
    üstünlük: { piyade: 4 },
    binaya: 1,
  },
  atlı: {
    maliyet: { yiyecek: 80, altın: 40 },
    süre: 25,
    bina: "ahır",
    çağ: 1,
    sınıf: "atlı",
    can: 80,
    saldırı: 6,
    saldırıTürü: "yakın",
    aralık: 1.8,
    menzil: YAKIN_MENZİL,
    zırh: { yakın: 0, ok: 2 },
    hız: 3.6,
    üstünlük: { okçu: 6 },
    binaya: 4,
  },
  kılıçlı: {
    maliyet: { yiyecek: 60, altın: 25 },
    süre: 20,
    bina: "kışla",
    çağ: 2,
    sınıf: "piyade",
    can: 70,
    saldırı: 8,
    saldırıTürü: "yakın",
    aralık: 1.5,
    menzil: YAKIN_MENZİL,
    zırh: { yakın: 1, ok: 1 },
    hız: 2.4,
    üstünlük: {},
    binaya: 8,
  },
  şövalye: {
    maliyet: { yiyecek: 100, altın: 80 },
    süre: 30,
    bina: "ahır",
    çağ: 3,
    sınıf: "atlı",
    can: 130,
    saldırı: 10,
    saldırıTürü: "yakın",
    aralık: 1.8,
    menzil: YAKIN_MENZİL,
    zırh: { yakın: 2, ok: 3 },
    hız: 3.4,
    üstünlük: { okçu: 8 },
    binaya: 10,
  },
  mancınık: {
    maliyet: { odun: 200, altın: 150 },
    süre: 40,
    bina: "kale",
    çağ: 3,
    sınıf: "kuşatma",
    can: 60,
    saldırı: 14,
    saldırıTürü: "ok",
    aralık: 5,
    menzil: 9,
    zırh: { yakın: 0, ok: 6 },
    hız: 1.2,
    üstünlük: {},
    binaya: 120,
  },
  /**
   * Bey: maç başında obanın yanında doğar, üretilmez. Buradaki Taş Devri
   * değerleridir; çağa ve özelliklere göre değişen değerler `bey.ts`'tedir.
   */
  bey: {
    maliyet: {},
    süre: 0,
    bina: "oba",
    çağ: 0,
    sınıf: "piyade",
    can: 160,
    saldırı: 9,
    saldırıTürü: "yakın",
    aralık: 1.6,
    menzil: YAKIN_MENZİL,
    zırh: { yakın: 1, ok: 1 },
    hız: 2.4,
    üstünlük: {},
    binaya: 6,
    üretilmez: true,
  },
};

export const BİRİM_TÜRLERİ = Object.keys(BİRİM_BİLGİSİ) as BirimTürü[];

/** Savaşan birim mi? Köylü ve kervan değildir. */
export function savaşçıMı(tür: BirimTürü): boolean {
  return tür !== "köylü" && !BİRİM_BİLGİSİ[tür].saldırmaz;
}

/** Bir binanın ürettiği birimler, tablo sırasıyla. */
export function binanınBirimleri(bina: BinaTürü): BirimTürü[] {
  return BİRİM_TÜRLERİ.filter((t) => BİRİM_BİLGİSİ[t].bina === bina && !BİRİM_BİLGİSİ[t].üretilmez);
}

/** Saldıranın hedef birime vereceği hasar: saldırı + üstünlük − zırh, en az 1. */
export function hasarHesapla(saldıran: BirimBilgisi, hedef: BirimBilgisi): number {
  const ham =
    saldıran.saldırı + (saldıran.üstünlük[hedef.sınıf] ?? 0) - hedef.zırh[saldıran.saldırıTürü];
  return Math.max(1, ham);
}
