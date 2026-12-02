import type { Birim, DünyaNoktası } from "../birimler/birim";
import type { KaroKonumu } from "../dünya/harita";
import { KAYNAK_CİNSLERİ } from "../ekonomi/kaynak";
import {
  toplamayaBaşlat,
  tutulanYerler,
  VARIŞ_PAYI,
  YENİDEN_DENEME_SÜRESİ,
  YERDEN_KOPMA,
  yakındakiKaynak,
  yolUzunluğu,
  type DuruşYeri,
  type ToplamaOrtamı,
} from "../ekonomi/toplama";
import { yolBul } from "../yolBulma/aYıldız";
import type { Bina } from "./bina";

/** Her ek köylünün kurma hızına katkısı, tek köylünün hızına oranla. */
export const EK_KÖYLÜ_KATKISI = 0.6;
/** Temel bitince kuranlar bu yarıçap içindeki yarım temele geçer (karo). */
const YENİ_TEMEL_YARIÇAPI = 8;
/** Ambar bitince kuranlar bu yarıçap içindeki kaynağı toplamaya başlar (karo). */
const AMBAR_KAYNAK_YARIÇAPI = 6;
/** Duruş noktası, komşu karonun merkezinden binaya doğru bu kadar kaydırılır. */
const YER_KAYMASI = 0.24;
/** Duruş yeri seçerken gerçek yolu hesaplanan en fazla aday sayısı. */
const İNCELENEN_ADAY = 6;
/** Köşe karoda durmanın bedeli; kenar karo tercih edilir. */
const KÖŞE_CEZASI = 0.4;
/** Temele ulaşılamazsa köylü bu kadar denemeden sonra vazgeçer. */
const EN_FAZLA_DENEME = 4;

export type KurmaAşaması = "temeleGidiyor" | "kuruyor";

export interface KurmaGörevi {
  tür: "kurma";
  bina: Bina;
  aşama: KurmaAşaması;
  /** Temelin yanında bu köylüye ayrılmış yer; henüz seçilmediyse boş. */
  yer: DuruşYeri | null;
  bekleme: number;
  denemeler: number;
}

/** Kurma mantığının oyundan ihtiyaç duyduğu her şey. */
export interface KurmaOrtamı extends ToplamaOrtamı {
  readonly binalar: readonly Bina[];
}

/** Köylüyü bir temeli kurmaya yollar. Bina bitmişse ya da birim köylü değilse `false` döner. */
export function kurmayaBaşlat(birim: Birim, bina: Bina): boolean {
  if (birim.tür !== "köylü" || bina.tamamlandı || bina.takım !== birim.takım) return false;
  birim.dur();
  birim.görev = { tür: "kurma", bina, aşama: "temeleGidiyor", yer: null, bekleme: 0, denemeler: 0 };
  return true;
}

/** Bir temelin üzerinde o an çalışan köylü sayısı. */
export function kuranSayısı(birimler: readonly Birim[], bina: Bina): number {
  let adet = 0;
  for (const b of birimler) {
    if (b.görev?.tür === "kurma" && b.görev.bina === bina && b.görev.aşama === "kuruyor") adet++;
  }
  return adet;
}

/** `adet` köylünün birlikte kurma hızı, tek köylünün hızına oranla. */
export function kurmaHızı(adet: number): number {
  return adet <= 0 ? 0 : 1 + EK_KÖYLÜ_KATKISI * (adet - 1);
}

/** Bir köylünün kurma işini bir kare ilerletir. Binanın ilerlemesini oyun hesaplar. */
export function kurmaGüncelle(ortam: KurmaOrtamı, birim: Birim, dt: number): void {
  const görev = birim.görev;
  if (görev?.tür !== "kurma") return;
  if (görev.bekleme > 0) görev.bekleme -= dt;
  const { harita } = ortam;

  // Temel iptal edildi.
  if (!ortam.binalar.includes(görev.bina)) {
    birim.dur();
    birim.görev = null;
    return;
  }
  if (görev.bina.tamamlandı) {
    kurmaBitti(ortam, birim, görev.bina);
    return;
  }

  switch (görev.aşama) {
    case "temeleGidiyor": {
      if (görev.yer && !harita.geçilebilirMi(görev.yer.karo.x, görev.yer.karo.z)) görev.yer = null;
      if (görev.yer && uzaklık(birim, görev.yer.nokta) <= VARIŞ_PAYI) {
        birim.dur();
        görev.aşama = "kuruyor";
        return;
      }
      if (birim.hareketEdiyorMu || görev.bekleme > 0) return;
      if (yereYürü(ortam, birim, görev)) return;
      görev.bekleme = YENİDEN_DENEME_SÜRESİ;
      if (++görev.denemeler >= EN_FAZLA_DENEME) birim.görev = null;
      return;
    }

    case "kuruyor": {
      if (!görev.yer || uzaklık(birim, görev.yer.nokta) > YERDEN_KOPMA) {
        görev.aşama = "temeleGidiyor";
        return;
      }
      const merkez = görev.bina.merkez;
      birim.yön = Math.atan2(merkez.x - birim.x, merkez.z - birim.z);
      return;
    }
  }
}

/**
 * Temel bitti: köylü yakındaki yarım bir temele geçer. Yoksa ve biten bina
 * bir ambarsa yakınındaki en yakın kaynağı toplamaya başlar; değilse boşa çıkar.
 */
export function kurmaBitti(ortam: KurmaOrtamı, birim: Birim, biten: Bina): void {
  birim.dur();
  birim.görev = null;

  let sonraki: Bina | null = null;
  let enYakın = YENİ_TEMEL_YARIÇAPI;
  for (const bina of ortam.binalar) {
    if (bina.tamamlandı || bina.takım !== birim.takım) continue;
    const u = bina.uzaklık(birim);
    if (u <= enYakın) {
      sonraki = bina;
      enYakın = u;
    }
  }
  if (sonraki) {
    kurmayaBaşlat(birim, sonraki);
    return;
  }

  if (biten.tür !== "ambar") return;
  const merkez = ortam.harita.karoBul(biten.merkez.x, biten.merkez.z);
  let kaynak: KaroKonumu | null = null;
  let kaynakUzaklığı = Infinity;
  for (const cins of KAYNAK_CİNSLERİ) {
    const k = yakındakiKaynak(ortam.harita, merkez, cins, undefined, AMBAR_KAYNAK_YARIÇAPI);
    if (!k) continue;
    const u = biten.uzaklık({ x: k.x + 0.5, z: k.z + 0.5 });
    if (u < kaynakUzaklığı) {
      kaynak = k;
      kaynakUzaklığı = u;
    }
  }
  if (kaynak) toplamayaBaşlat(birim, ortam.harita, kaynak);
}

/**
 * Köylüyü temelin çevresindeki bir duruş yerine yürütür. Önceden ayrılmış yer
 * varsa ona döner; yoksa başkasının tutmadığı çevre karolarından yürüme yolu
 * en kısa olanı seçer. Yer bulunamazsa `false` döner.
 */
function yereYürü(ortam: KurmaOrtamı, birim: Birim, görev: KurmaGörevi): boolean {
  const { harita } = ortam;
  if (görev.yer) {
    const yol = yolBul(harita, birim.karo, görev.yer.karo);
    if (yol !== null) {
      birim.yolAta(harita, yol, görev.yer.nokta);
      return true;
    }
    görev.yer = null;
  }

  const bina = görev.bina;
  const tutulan = tutulanYerler(ortam, birim);
  const adaylar = bina
    .çevreKaroları(harita, birim)
    .filter((k) => !tutulan.has(`${k.x},${k.z}`))
    .slice(0, İNCELENEN_ADAY);
  let enİyi: { karo: KaroKonumu; yol: KaroKonumu[]; maliyet: number } | null = null;
  for (const karo of adaylar) {
    const yol = yolBul(harita, birim.karo, karo);
    if (yol === null) continue;
    const maliyet = yolUzunluğu(birim, yol) + (köşeMi(bina, karo) ? KÖŞE_CEZASI : 0);
    if (!enİyi || maliyet < enİyi.maliyet) enİyi = { karo, yol, maliyet };
  }
  if (!enİyi) return false;

  görev.yer = { karo: enİyi.karo, nokta: duruşNoktası(bina, enİyi.karo) };
  birim.yolAta(harita, enİyi.yol, görev.yer.nokta);
  return true;
}

function köşeMi(bina: Bina, karo: KaroKonumu): boolean {
  const dışX = karo.x < bina.x || karo.x >= bina.x + bina.boyut;
  const dışZ = karo.z < bina.z || karo.z >= bina.z + bina.boyut;
  return dışX && dışZ;
}

/** Çevre karonun merkezinden binanın en yakın kenarına doğru kaydırılmış nokta. */
function duruşNoktası(bina: Bina, karo: KaroKonumu): DünyaNoktası {
  const ox = karo.x + 0.5;
  const oz = karo.z + 0.5;
  const yx = Math.min(Math.max(ox, bina.x), bina.x + bina.boyut);
  const yz = Math.min(Math.max(oz, bina.z), bina.z + bina.boyut);
  const dx = yx - ox;
  const dz = yz - oz;
  const uzunluk = Math.hypot(dx, dz) || 1;
  return { x: ox + (dx / uzunluk) * YER_KAYMASI, z: oz + (dz / uzunluk) * YER_KAYMASI };
}

function uzaklık(birim: Birim, nokta: DünyaNoktası): number {
  return Math.hypot(birim.x - nokta.x, birim.z - nokta.z);
}
