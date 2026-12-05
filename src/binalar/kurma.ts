import type { Birim, DünyaNoktası } from "../birimler/birim";
import type { KaroKonumu } from "../dünya/harita";
import { KAYNAK_CİNSLERİ } from "../ekonomi/kaynak";
import {
  tarlayaBaşlat,
  toplamayaBaşlat,
  tutulanYerler,
  VARIŞ_PAYI,
  YENİDEN_DENEME_SÜRESİ,
  YERDEN_KOPMA,
  yakındakiKaynak,
  type DuruşYeri,
  type ToplamaOrtamı,
} from "../ekonomi/toplama";
import { yolBul, yolBulEnYakına, yolBütçesiVarMı } from "../yolBulma/aYıldız";
import { binaDuruşNoktası, köşeKarosuMu, type Bina } from "./bina";

/** Her ek köylünün kurma hızına katkısı, tek köylünün hızına oranla. */
export const EK_KÖYLÜ_KATKISI = 0.6;
/** Temel bitince kuranlar bu yarıçap içindeki yarım temele geçer (karo). */
const YENİ_TEMEL_YARIÇAPI = 8;
/** Ambar bitince kuranlar bu yarıçap içindeki kaynağı toplamaya başlar (karo). */
const AMBAR_KAYNAK_YARIÇAPI = 6;
/** Duruş noktası, komşu karonun merkezinden binaya doğru bu kadar kaydırılır. */
const YER_KAYMASI = 0.24;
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
  /** Bitmiş ve hasar görmüş binayı onarıyor; temeli kurmuyor. */
  onarım: boolean;
  /** Taşınacak binayı söküyor. Söküm bitince oyun köylüyü yeni temele yollar. */
  söküm: boolean;
}

/** Onarımın bedeli: binanın tam canını onarmak, bedelinin bu kadarıdır. */
export const ONARIM_BEDEL_ORANI = 0.5;

/** Kurma mantığının oyundan ihtiyaç duyduğu her şey. */
export type KurmaOrtamı = ToplamaOrtamı;

/** Köylüyü bir temeli kurmaya yollar. Bina bitmişse ya da birim köylü değilse `false` döner. */
export function kurmayaBaşlat(birim: Birim, bina: Bina): boolean {
  if (birim.tür !== "köylü" || bina.tamamlandı || bina.takım !== birim.takım) return false;
  birim.dur();
  birim.görev = {
    tür: "kurma",
    bina,
    aşama: "temeleGidiyor",
    yer: null,
    bekleme: 0,
    denemeler: 0,
    onarım: false,
    söküm: false,
  };
  return true;
}

/** Bina bitmiş ve canı eksik mi? Onarılabilecek bina budur. */
export function hasarlıMı(bina: Bina): boolean {
  return bina.tamamlandı && !bina.kaldırıldı && bina.can < bina.enYüksekCan - 0.01;
}

/** Köylüyü kendi tarafının hasarlı bitmiş binasını onarmaya yollar. */
export function onarmayaBaşlat(birim: Birim, bina: Bina): boolean {
  if (birim.tür !== "köylü" || bina.takım !== birim.takım || !hasarlıMı(bina)) return false;
  birim.dur();
  birim.görev = {
    tür: "kurma",
    bina,
    aşama: "temeleGidiyor",
    yer: null,
    bekleme: 0,
    denemeler: 0,
    onarım: true,
    söküm: false,
  };
  return true;
}

/** Köylüyü taşınmak üzere sökülen kendi binasını sökmeye yollar. */
export function sökmeyeBaşlat(birim: Birim, bina: Bina): boolean {
  if (birim.tür !== "köylü" || bina.takım !== birim.takım || !bina.sökülüyor) return false;
  birim.dur();
  birim.görev = {
    tür: "kurma",
    bina,
    aşama: "temeleGidiyor",
    yer: null,
    bekleme: 0,
    denemeler: 0,
    onarım: false,
    söküm: true,
  };
  return true;
}

/** Bir temelin (ya da onarılan binanın) üzerinde o an çalışan köylü sayısı; sökenler sayılmaz. */
export function kuranSayısı(birimler: readonly Birim[], bina: Bina): number {
  return çalışanSayısı(birimler, bina, false);
}

/** Taşınan binayı o an söken köylü sayısı. */
export function sökenSayısı(birimler: readonly Birim[], bina: Bina): number {
  return çalışanSayısı(birimler, bina, true);
}

function çalışanSayısı(birimler: readonly Birim[], bina: Bina, söküm: boolean): number {
  let adet = 0;
  for (const b of birimler) {
    const g = b.görev;
    if (g?.tür === "kurma" && g.bina === bina && g.aşama === "kuruyor" && g.söküm === söküm) adet++;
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
  if (görev.söküm) {
    // Taşıma iptal edildi; söküm bitince oyun köylüyü kendisi yeni temele yollar.
    if (!görev.bina.sökülüyor) {
      birim.dur();
      birim.görev = null;
      return;
    }
  } else if (görev.onarım) {
    if (!hasarlıMı(görev.bina)) {
      onarımBitti(ortam, birim, görev.bina);
      return;
    }
  } else if (görev.bina.tamamlandı) {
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
      if (birim.hareketEdiyorMu || görev.bekleme > 0 || !yolBütçesiVarMı()) return;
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

  // Biten tarlada ilk gelen köylü çalışmaya başlar.
  if (biten.tür === "tarla" && tarlayaBaşlat(ortam, birim, biten)) return;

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

/** Onarım bitti: tarlayı onaran köylü tarlada çalışmaya başlar, öteki boşa çıkar. */
function onarımBitti(ortam: KurmaOrtamı, birim: Birim, bina: Bina): void {
  birim.dur();
  birim.görev = null;
  if (bina.tür === "tarla" && !bina.kaldırıldı) tarlayaBaşlat(ortam, birim, bina);
}

/**
 * Köylüyü temelin çevresindeki bir duruş yerine yürütür. Önceden ayrılmış yer
 * varsa ona döner; yoksa başkasının tutmadığı çevre karolarından yürüme yolu
 * en kısa olanı seçer. Yer bulunamazsa `false` döner.
 */
function yereYürü(ortam: KurmaOrtamı, birim: Birim, görev: KurmaGörevi): boolean {
  const { harita } = ortam;
  if (görev.yer) {
    const yol = yolBul(harita, birim.karo, görev.yer.karo, birim.takım);
    if (yol !== null) {
      birim.yolAta(harita, yol, görev.yer.nokta);
      return true;
    }
    görev.yer = null;
  }

  const bina = görev.bina;
  const tutulan = tutulanYerler(ortam, birim);
  // Başkasının tutmadığı çevre karolarından yürüme yolu en kısa olan, tek aramayla.
  const adaylar = bina
    .çevreKaroları(harita, birim)
    .filter((k) => !tutulan.has(`${k.x},${k.z}`))
    .map((karo) => ({ karo, ceza: köşeKarosuMu(bina, karo) ? KÖŞE_CEZASI : 0 }));
  const bulunan = yolBulEnYakına(harita, birim.karo, adaylar, birim.takım);
  if (!bulunan) return false;

  const karo = adaylar[bulunan.hedef]!.karo;
  görev.yer = { karo, nokta: binaDuruşNoktası(bina, karo, YER_KAYMASI) };
  birim.yolAta(harita, bulunan.yol, görev.yer.nokta);
  return true;
}

function uzaklık(birim: Birim, nokta: DünyaNoktası): number {
  return Math.hypot(birim.x - nokta.x, birim.z - nokta.z);
}
